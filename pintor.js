// Desenha milhares de marcas por quadro sem placa de vídeo: escreve direto nos pontos da tela.
// Cada marca é reduzida uma vez para cada tamanho inteiro e depois só copiada.

const emCor = (hex) => { const n = parseInt(hex.slice(1), 16); return (0xff000000 | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)) | 0; };
const cores = new Map();
export const cor = (hex) => { let v = cores.get(hex); if (v === undefined) cores.set(hex, v = emCor(hex)); return v; };

/** Pontos da marca com a cor já multiplicada pela opacidade. */
function modelo({ l, d }, alto) {
  const h = alto, w = Math.ceil(alto * l / 100), t = document.createElement("canvas");
  t.width = w; t.height = h;
  const c = t.getContext("2d", { willReadFrequently: true });
  c.scale(w / l, h / 100);
  d(c);
  const p = c.getImageData(0, 0, w, h).data;
  for (let i = 0; i < p.length; i += 4) { const a = p[i + 3] / 255; p[i] *= a; p[i + 1] *= a; p[i + 2] *= a; }
  return { w, h, p };
}

/** Reduz pela média da área, para a forma continuar limpa em doze pontos de altura. */
function reduzir({ w: W, h: H, p }, w, h) {
  const saida = new Int32Array(w * h), px = W / w, py = H / h;
  for (let y = 0; y < h; y++) {
    const y0 = Math.floor(y * py), y1 = Math.max(y0 + 1, Math.floor((y + 1) * py));
    for (let x = 0; x < w; x++) {
      const x0 = Math.floor(x * px), x1 = Math.max(x0 + 1, Math.floor((x + 1) * px));
      let r = 0, g = 0, b = 0, a = 0;
      for (let j = y0; j < y1; j++) for (let i = (j * W + x0) * 4, f = (j * W + x1) * 4; i < f; i += 4) { r += p[i]; g += p[i + 1]; b += p[i + 2]; a += p[i + 3]; }
      const n = (y1 - y0) * (x1 - x0);
      saida[y * w + x] = ((a / n) << 24 | (b / n) << 16 | (g / n) << 8 | r / n) | 0;
      if (a / n > 250) saida[y * w + x] |= 0xff000000;
    }
  }
  return saida;
}

export class Pintor {
  constructor(tela, marcas) {
    this.c = tela.getContext("2d", { alpha: false, willReadFrequently: true });
    this.marcas = {};
    for (const [nome, m] of Object.entries(marcas)) this.marcas[nome] = { l: m.l / 100, origem: m, grande: modelo(m, 120), pequeno: modelo(m, 40), prontas: new Map() };
    this.guardadas = 0;
    this.camadas = new Map();
  }

  tamanho(w, h, densidade) {
    this.d = densidade;
    this.W = this.c.canvas.width = Math.round(w * densidade);
    this.H = this.c.canvas.height = Math.round(h * densidade);
    this.imagem = this.c.createImageData(this.W, this.H);
    this.p = new Int32Array(this.imagem.data.buffer);
    this.camadas.clear();
    this.limite(0, 0, w, h);
  }

  /** Só pinta dentro deste retângulo. */
  limite(x0, y0, x1, y1) {
    const d = this.d;
    this.x0 = Math.max(0, Math.round(x0 * d)); this.x1 = Math.min(this.W, Math.round(x1 * d));
    this.y0 = Math.max(0, Math.round(y0 * d)); this.y1 = Math.min(this.H, Math.round(y1 * d));
  }

  retangulo(x, y, w, h, hex) {
    const d = this.d, a = Math.max(this.x0, Math.round(x * d)), b = Math.min(this.x1, Math.round((x + w) * d)), v = cor(hex);
    if (b <= a) return;
    const { p, W } = this, j0 = Math.max(this.y0, Math.round(y * d)), j1 = Math.min(this.y1, Math.round((y + h) * d));
    if (j1 <= j0) return;
    // de ponta a ponta é um trecho só da memória; o estreito sai mais barato ponto a ponto
    if (b - a === W) return void p.fill(v, j0 * W, j1 * W);
    for (let j = j0; j < j1; j++) { const de = j * W + a, ate = j * W + b; if (b - a > 24) p.fill(v, de, ate); else for (let i = de; i < ate; i++) p[i] = v; }
  }

  elipse(x, y, rx, ry, hex) {
    const d = this.d, v = cor(hex);
    x *= d; y *= d; rx *= d; ry *= d;
    for (let j = Math.max(this.y0, Math.ceil(y - ry)), f = Math.min(this.y1 - 1, y + ry); j <= f; j++) {
      const m = rx * Math.sqrt(Math.max(0, 1 - ((j - y) / ry) ** 2)), a = Math.max(this.x0, Math.round(x - m)), b = Math.min(this.x1, Math.round(x + m));
      if (b > a) this.p.fill(v, j * this.W + a, j * this.W + b);
    }
  }

  /** Fundo desenhado uma vez com `desenha(c, largura, altura)` e depois só copiado. Guarda os quatro mais recentes. */
  camada(nome, desenha) {
    let pronta = this.camadas.get(nome);
    this.camadas.delete(nome);
    if (!pronta) {
      const t = document.createElement("canvas"), d = this.d;
      t.width = this.W; t.height = this.H;
      const c = t.getContext("2d", { willReadFrequently: true });
      c.scale(d, d);
      desenha(c, this.W / d, this.H / d);
      pronta = new Int32Array(c.getImageData(0, 0, this.W, this.H).data.buffer);
      if (this.camadas.size >= 4) this.camadas.delete(this.camadas.keys().next().value);
    }
    this.camadas.set(nome, pronta);
    if (this.x1 <= this.x0) return;
    for (let j = this.y0; j < this.y1; j++) { const a = j * this.W; this.p.set(pronta.subarray(a + this.x0, a + this.x1), a + this.x0); }
  }

  /** Marca centrada em (x, y), com largura e altura em pontos da página. */
  marca(m, x, y, w, h, voando) {
    const d = this.d, W = this.W, p = this.p;
    w = Math.round(w * d); h = Math.round(h * d);
    if (w < 1 || h < 1) return;
    // em voo ninguém nota um ponto a mais: menos tamanhos diferentes para preparar
    [w, h] = voando ? this.emVoo(w, h) : this.parada(w, h);
    const X = Math.round(x * d - w / 2), Y = Math.round(y * d - h / 2);
    const i0 = Math.max(0, this.x0 - X), i1 = Math.min(w, this.x1 - X), j0 = Math.max(0, this.y0 - Y), j1 = Math.min(h, this.y1 - Y);
    if (i0 >= i1 || j0 >= j1) return;
    const s = this.pronta(m, w, h);
    for (let j = j0; j < j1; j++) {
      let k = j * w + i0, q = (Y + j) * W + X + i0;
      for (let i = i0; i < i1; i++, k++, q++) {
        const v = s[k], a = v >>> 24;
        if (a === 255) p[q] = v;
        else if (a > 4) {
          const f = p[q], n = 256 - a;
          p[q] = (v + ((Math.imul(f & 0xff00ff, n) >>> 8) & 0xff00ff) + (((Math.imul((f >>> 8) & 0xff, n) >>> 8) & 0xff) << 8)) | 0xff000000;
        }
      }
    }
  }

  parada(w, h) { return [w > 28 ? w & ~1 : w, h > 28 ? h & ~1 : h]; }

  /** Deixa reduzida, sem desenhar, a marca que vai aparecer com este tamanho. */
  aprontar(m, w, h) { [w, h] = this.parada(Math.round(w * this.d), Math.round(h * this.d)); if (w > 0 && h > 0) this.pronta(m, w, h); }

  /** Tamanhos em voo, de 4 em 4 pontos; nas marcas grandes, de 8 em 8 ou de 16 em 16. */
  emVoo(w, h) {
    const passo = h > 130 ? 4 : h > 60 ? 3 : 2;
    w = Math.round(w); h = Math.round(h);
    return [w >> passo ? (w >> passo) << passo : (w >> 2) << 2 || w, h < 6 ? h : (h >> passo) << passo];
  }

  /** A marca reduzida para w por h pontos. */
  pronta(m, w, h) {
    const chave = w * 4096 + h;
    let s = m.prontas.get(chave);
    if (!s) {
      if (++this.guardadas > 9000) { for (const n in this.marcas) this.marcas[n].prontas.clear(); this.guardadas = 1; }
      m.prontas.set(chave, s = reduzir(h <= 20 ? m.pequeno : h <= 120 ? m.grande : (m.enorme ??= modelo(m.origem, 360)), w, h));
    }
    return s;
  }

  /** Leva para a tela só o pedaço pintado e deixa o resto como estava. */
  mostrar() {
    const { c, d, x0, y0, x1, y1 } = this;
    c.setTransform(1, 0, 0, 1, 0, 0);
    if (x1 > x0 && y1 > y0) c.putImageData(this.imagem, 0, 0, x0, y0, x1 - x0, y1 - y0);
    c.setTransform(d, 0, 0, d, 0, 0);
  }
}
