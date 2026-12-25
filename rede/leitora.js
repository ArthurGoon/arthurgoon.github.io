// A parte da rede do projeto Safra que lê o mapa do campo, com os pesos em números de um byte.
// As contas são as de safra-multimodal/docs/rede.js; quem separa e confere é ferramentas/exportar_rede.mjs.

const LADO = 16;
export const MAX_FALHAS = 7; // a base quase não tem campos com mais que isso

// erro da aproximação menor que 2e-7 (Abramowitz e Stegun, 7.1.26)
function erf(x) {
  const a = Math.abs(x), t = 1 / (1 + 0.3275911 * a);
  const y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-a * a);
  return x < 0 ? -y : y;
}
const gelu = (v) => {
  for (let i = 0; i < v.length; i++) v[i] *= 0.5 * (1 + erf(v[i] * Math.SQRT1_2));
  return v;
};

export class Leitora {
  constructor(descricao, buffer) {
    this.d = descricao;
    this.p = {};
    for (const { nome, linhas, passo, escala, em } of descricao.tensores) {
      if (passo === 1) { this.p[nome] = new Float32Array(buffer, em, linhas); continue; }
      const q = new Int8Array(buffer, em, linhas * passo), e = new Float32Array(buffer, escala, linhas);
      this.p[nome] = Float32Array.from(q, (v, i) => v * e[Math.floor(i / passo)]);
    }
  }

  linear(nome, x) {
    const w = this.p[`${nome}.weight`], b = this.p[`${nome}.bias`], saida = new Float32Array(b.length);
    for (let i = 0, k = 0; i < b.length; i++) {
      let s = b[i];
      for (let j = 0; j < x.length; j++) s += w[k++] * x[j];
      saida[i] = s;
    }
    return saida;
  }

  conv(nome, x, entrada, lado) {
    const w = this.p[`${nome}.weight`], b = this.p[`${nome}.bias`], saida = b.length, area = lado * lado;
    const L = lado + 2, borda = new Float32Array(entrada * L * L), y = new Float32Array(saida * area);
    for (let e = 0; e < entrada; e++) for (let i = 0; i < lado; i++) {
      borda.set(x.subarray(e * area + i * lado, e * area + (i + 1) * lado), e * L * L + (i + 1) * L + 1);
    }
    for (let o = 0, k = 0; o < saida; o++) {
      y.fill(b[o], o * area, (o + 1) * area);
      for (let e = 0; e < entrada; e++, k += 9) {
        const w0 = w[k], w1 = w[k + 1], w2 = w[k + 2], w3 = w[k + 3], w4 = w[k + 4];
        const w5 = w[k + 5], w6 = w[k + 6], w7 = w[k + 7], w8 = w[k + 8];
        for (let i = 0, alvo = o * area; i < lado; i++) {
          let c = e * L * L + i * L;
          for (let j = 0; j < lado; j++, alvo++, c++) {
            y[alvo] += w0 * borda[c] + w1 * borda[c + 1] + w2 * borda[c + 2]
              + w3 * borda[c + L] + w4 * borda[c + L + 1] + w5 * borda[c + L + 2]
              + w6 * borda[c + 2 * L] + w7 * borda[c + 2 * L + 1] + w8 * borda[c + 2 * L + 2];
          }
        }
      }
    }
    return y;
  }

  resumir(mapa) {
    let x = canais(mapa, this.d), entrada = 3, lado = LADO;
    for (const [bloco, saida] of [[0, 32], [2, 64], [4, 128]]) {
      if (bloco) [x, lado] = [reduzir(x, entrada, lado), lado / 2];
      x = gelu(this.conv(`cnn.${bloco}.0`, x, entrada, lado));
      x = gelu(this.conv(`cnn.${bloco}.3`, x, saida, lado));
      entrada = saida;
    }
    const area = lado * lado, resumo = new Float32Array(2 * entrada);
    for (let c = 0; c < entrada; c++) {
      const parte = x.subarray(c * area, (c + 1) * area);
      resumo[c] = parte.reduce((a, b) => a + b, 0) / area;
      resumo[entrada + c] = Math.max(...parte);
    }
    return this.linear("mapa", resumo);
  }

  /** Toneladas por hectare de um campo com falhas em [linha, coluna], de 0 a 15. A rápida olha o mapa de um lado só; a completa, de oito. */
  prever(falhas, rapida = false) {
    const mapa = desenharMapa(this.d.solo, falhas), lados = rapida ? [mapa] : orientacoes(mapa);
    const soma = lados.reduce((total, m) => {
      const x = [...this.d.fixo, ...this.resumir(m), ...this.d.cultura];
      return total + this.linear("final.5", gelu(this.linear("final.3", gelu(this.linear("final.0", x)))))[0];
    }, 0);
    return Math.max(soma / lados.length, 0.1);
  }
}

// sorteio com semente fixa, para o mesmo talhão ter sempre o mesmo mapa
function sorteio(semente) {
  return () => {
    semente = (semente + 0x6d2b79f5) | 0;
    let t = Math.imul(semente ^ (semente >>> 15), 1 | semente);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Mapa de vegetação de 16 por 16, de 0 a 255, com menos verde em volta de cada falha. */
function desenharMapa(solo, falhas) {
  const r = sorteio(7), normal = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
  const mapa = new Float32Array(LADO * LADO);
  for (let i = 0; i < LADO; i++) for (let j = 0; j < LADO; j++) {
    const relevo = 14 * Math.sin(i / 5 + 0.6) + 12 * Math.cos(j / 6 - 0.4), v = 72 + 104 * solo + relevo + 10 * normal();
    let falha = 0;
    for (const [a, b] of falhas) falha = Math.max(falha, 85 * Math.exp(-((i - a) ** 2 + (j - b) ** 2) / (2 * 1.1 ** 2)));
    mapa[i * LADO + j] = Math.round(Math.min(255, Math.max(0, v - falha)));
  }
  return mapa;
}

function deslizar(x, k, operacao) {
  const antes = k >> 1, limite = (v) => Math.min(LADO - 1, Math.max(0, v)), y = new Float32Array(LADO * LADO);
  for (let i = 0; i < LADO; i++) for (let j = 0; j < LADO; j++) {
    let v = x[limite(i - antes) * LADO + limite(j - antes)];
    for (let a = 0; a < k; a++) for (let b = 0; b < k; b++) {
      v = operacao(v, x[limite(i - antes + a) * LADO + limite(j - antes + b)]);
    }
    y[i * LADO + j] = v;
  }
  return y;
}

// mapa original, falhas em relação ao entorno e só as falhas compactas
function canais(mapa, { pixel_media, pixel_desvio }) {
  const area = LADO * LADO, x = new Float32Array(3 * area), brilho = Float32Array.from(mapa, (v) => v / 255);
  const fechado = deslizar(deslizar(brilho, 7, Math.max), 7, Math.min), falhas = fechado.map((v, i) => v - brilho[i]);
  const compactas = deslizar(deslizar(falhas, 2, Math.min), 2, Math.max);
  for (let i = 0; i < area; i++) {
    x[i] = (mapa[i] - pixel_media) / pixel_desvio;
    x[area + i] = falhas[i] * 8 - 1;
    x[2 * area + i] = compactas[i] * 8 - 1;
  }
  return x;
}

function reduzir(x, canaisX, lado) {
  const m = lado / 2, y = new Float32Array(canaisX * m * m);
  for (let c = 0; c < canaisX; c++) for (let i = 0; i < m; i++) for (let j = 0; j < m; j++) {
    const o = c * lado * lado + 2 * i * lado + 2 * j;
    y[c * m * m + i * m + j] = Math.max(x[o], x[o + 1], x[o + lado], x[o + lado + 1]);
  }
  return y;
}

function orientacoes(mapa) {
  const girado = (m) => m.map((_, k) => m[(k % LADO) * LADO + LADO - 1 - Math.floor(k / LADO)]);
  const espelhado = (m) => m.map((_, k) => m[k - (k % LADO) + LADO - 1 - (k % LADO)]);
  const lista = [Float32Array.from(mapa)];
  for (let v = 0; v < 3; v++) lista.push(girado(lista[v]));
  return lista.flatMap((m) => [m, espelhado(m)]);
}
