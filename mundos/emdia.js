// Em Dia: cem barras, uma para cada real de R$ 100. O mês anda debaixo da mão, e as que atrasaram caem.
import { $, COR, acaso, escrever, faixa, lugarDe, suave, virgula } from "../comum.js";

/** Reais atrasados em cada R$ 100 do crédito rural de pessoas físicas, de jan/2023 a out/2026. Fonte: docs/dados/credito.json do Em Dia. */
const RURAL = [0.49, 0.51, 0.51, 0.51, 0.52, 0.51, 0.58, 0.68, 0.72, 0.8, 0.83, 0.89, 1.01, 1.05, 1.1, 1.14, 1.2, 1.2, 1.51, 1.89, 1.95, 1.99, 2.09, 2.23, 2.58, 2.76, 2.71, 2.97, 3.13, 3.22, 4.02, 4.91, 5.03, 5.77, 6.25, 6.03, 6.84, 7.12, 6.6, 6.87, 7.01, 6.8, 7.89, 8.7, 7.84, 8.75];
const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
const ULTIMO = RURAL.length - 1, CAEM = Math.round(Math.max(...RURAL));
const LARGURAS = [5, 3, 8, 3, 5, 10, 3, 6, 4, 8], TINTA = "#111312", ATRASO = "#d0021b";
const DEMONSTRA = 3200, QUEDA = 560; // milissegundos
const nome = (m) => `${MESES[m % 12]} de ${2023 + Math.floor(m / 12)}`, curto = (m) => `${MESES[m % 12].slice(0, 3)}/${2023 + Math.floor(m / 12)}`;

export default function emdia(palco) {
  const numero = $("#e-numero"), quando = $("#e-mes"), controle = $("#mes"), folha = $(".emdia .folha"), chave = $(".emdia .chave");
  const caida = new Float32Array(CAEM); // a barra 0 é a da ponta direita; 0 em pé, 1 no chão
  let campo, mes = ULTIMO, demo = -1, visto = false, segurando = false;

  /** O código de barras começa onde o texto acaba. As que caem se empilham ao lado dele ou, no celular, embaixo. */
  function montar() {
    const { W, H, N, estreito, deitado } = palco, compacto = estreito || deitado, vagas = [], pedacos = compacto ? Math.floor(N / 100) - 2 : 24;
    const m = estreito ? 18 : faixa(W * 0.028, 18, 44), regua = H - (compacto ? 46 : 54), piso = regua - (compacto ? 26 : 32), t = estreito ? (H < 700 ? 7 : 9) : deitado ? 8 : Math.min(17, H * 0.018);
    const topo = lugarDe(folha).y1 + (compacto ? 14 : 24), pe = estreito ? piso - CAEM * t - 12 : piso, alto = Math.max(30, pe - topo), deitada = deitado ? W * 0.25 : Math.min(alto, W * (estreito ? 0.5 : 0.25));
    const larg = W - m * 2 - (estreito ? 0 : deitada + 34), larguras = Array.from({ length: 100 }, (_, i) => LARGURAS[(i * 7 + (i >> 2)) % 10]);
    const escala = larg / 1200, vao = (larg - larguras.reduce((a, b) => a + b) * escala) / 99, xs = [];
    let x = m;
    larguras.forEach((l, b) => {
      const w = Math.max(1, l * escala), h = alto / pedacos;
      xs.push(x + l * escala / 2); x += l * escala + vao;
      for (let s = 0; s < pedacos; s++) vagas.push({ b, s, x: xs[b], y: topo + (s + 0.5) * h, w, h: h + 1.5, sprite: "risca", estica: true });
    });
    campo = { topo, pe, piso, alto, deitada, t, xs, larguras: larguras.map((l) => Math.max(1, l * escala)), pedacos, regua, x0: m, x1: W - m, lado: estreito ? -1 : 1, pilha: estreito ? W - m : m + larg + 34 };
    // a explicação das barras fica no vão que sobra ao lado ou por cima da pilha
    Object.assign(chave.style, estreito ? { left: `${m}px`, top: `${pe + 10}px`, width: `${W - m * 2 - deitada - 12}px` } : { left: `${campo.pilha}px`, top: `${topo - 4}px`, width: `${W - m - campo.pilha}px` });
    return vagas;
  }

  function escolher(m) {
    m = faixa(m, 0, ULTIMO);
    if (m === mes) return;
    mes = m;
    escrever(numero, virgula(RURAL[m], 2)); escrever(quando, nome(m));
    controle.value = m; controle.setAttribute("aria-valuetext", `${nome(m)}: R$ ${virgula(RURAL[m], 2)} em cada R$ 100`);
    palco.sujar(0, campo.topo - 40, palco.W, palco.H);
  }
  const mexer = (m) => { visto = true; demo = -1; escolher(m); };
  controle.addEventListener("input", () => mexer(+controle.value));
  for (const q of ["focus", "blur"]) controle.addEventListener(q, () => palco.sujar());

  function andar(dt) {
    let vivo = false;
    if (demo >= 0) {
      demo = Math.min(1, demo + dt / DEMONSTRA); vivo = true;
      escolher(Math.round(suave(demo) * ULTIMO));
      if (demo === 1) { demo = -1; visto = true; }
    }
    const quantas = Math.round(RURAL[mes]), passo = palco.calmo ? 1 : dt / QUEDA, antes = Float32Array.from(caida);
    // uma puxa a outra: cada barra espera a vizinha começar
    for (let j = 0; j < CAEM; j++) {
      const cai = j < quantas, livre = palco.calmo || (cai ? !j || antes[j - 1] > 0.14 : j === CAEM - 1 || antes[j + 1] < 0.86);
      if (caida[j] === (cai ? 1 : 0)) continue;
      vivo = true;
      if (livre) caida[j] = faixa(caida[j] + (cai ? passo : -passo * 1.5));
    }
    if (vivo) palco.sujar(0, campo.topo - 40, palco.W, palco.H);
    return vivo;
  }

  /** Onde está a barra j no meio da queda: tomba pela base, encosta na pilha e quica um pouco. */
  function queda(j) {
    const { xs, pe, piso, alto, deitada, t, lado, pilha, larguras } = campo, q = caida[j], s = suave(q);
    const tombo = q < 0.72 ? (q / 0.72) ** 2 : 1 - 0.07 * Math.sin(Math.PI * (q - 0.72) / 0.28), angulo = lado * tombo * (Math.PI / 2 + (acaso(j + 3) - 0.5) * 0.024);
    const x = xs[99 - j] + (pilha + lado * acaso(j + 8) * 6 - xs[99 - j]) * s, y = pe + (piso - (j + 0.5) * t - pe) * s, tam = alto + (deitada - 6 - alto) * s, esp = larguras[99 - j] + (t * 0.72 - larguras[99 - j]) * s;
    return { x: x + Math.sin(angulo) * tam / 2, y: y - Math.cos(angulo) * tam / 2, angulo, tam, esp };
  }

  const chao = (p) => p.retangulo(0, 0, palco.W, palco.H, COR.boleto);
  function estilo(v, i, e) {
    const j = 99 - v.b;
    if (j >= CAEM || !caida[j]) return;
    // parada, a barra caída é desenhada inteira em escritos; na passagem, ela voa em pedaços como as outras
    if (!palco.passagem) { e.sprite = ""; return; }
    const { x, y, angulo, tam, esp } = queda(j), a = (0.5 - (v.s + 0.5) / campo.pedacos) * tam, sen = Math.sin(angulo), cos = Math.cos(angulo), h = tam / campo.pedacos + 1.5;
    e.sprite = "atraso"; e.ox = x + sen * a - v.x; e.oy = y - cos * a - v.y;
    e.ex = (Math.abs(sen) * h + Math.abs(cos) * esp) / v.w; e.ey = (Math.abs(cos) * h + Math.abs(sen) * esp) / v.h;
  }

  function escritos(c) {
    for (let j = 0; j < CAEM; j++) if (caida[j]) {
      const { x, y, angulo, tam, esp } = queda(j);
      c.save(); c.translate(x, y); c.rotate(angulo); c.fillStyle = caida[j] > 0.1 ? ATRASO : TINTA; c.fillRect(-esp / 2, -tam / 2, esp, tam); c.restore();
    }
    const { x0, x1, regua } = campo, noMes = (m) => x0 + (x1 - x0) * m / ULTIMO, corpo = palco.estreito || palco.deitado ? 17 : 20;
    c.fillStyle = TINTA; c.fillRect(x0, regua - 1.5, x1 - x0, 3);
    c.font = `400 ${corpo - 1}px Texto, Arial, sans-serif`; c.textBaseline = "middle"; c.textAlign = "left";
    for (let m = 0; m <= ULTIMO; m += 12) { c.fillRect(noMes(m), regua, 3, 14); c.fillText(2023 + m / 12, noMes(m) + 8, regua + 27); }
    // a alça traz o mês e uma seta para cada lado
    c.font = `700 ${corpo}px Texto, Arial, sans-serif`;
    const w = c.measureText("mmm/2026").width + corpo * 2.6, h = corpo * 1.75, x = faixa(noMes(mes), x0 + w / 2, x1 - w / 2);
    c.fillStyle = TINTA; c.fillRect(x - w / 2, regua - h / 2, w, h);
    if (controle.matches(":focus-visible")) { c.strokeStyle = ATRASO; c.lineWidth = 4; c.strokeRect(x - w / 2 - 5, regua - h / 2 - 5, w + 10, h + 10); }
    c.fillStyle = COR.boleto; c.textAlign = "center"; c.fillText(curto(mes), x, regua + 1);
    for (const l of [-1, 1]) { if (l < 0 ? !mes : mes === ULTIMO) continue; const p = x + l * (w / 2 - 6); c.beginPath(); c.moveTo(p, regua); c.lineTo(p - l * 8, regua - 6); c.lineTo(p - l * 8, regua + 6); c.fill(); }
  }

  function mao(x, y, gesto) {
    const perto = y > campo.topo - 6;
    if (gesto === "aperta") segurando = perto;
    if (segurando && (gesto === "aperta" || gesto === "arrasta")) mexer(Math.round((x - campo.x0) / (campo.x1 - campo.x0) * ULTIMO));
    return perto ? "ew-resize" : "";
  }

  return {
    id: "emdia", ancoras: ["emdia"], rolagem: 0.9, montar, andar, chao, estilo, escritos, mao,
    /** Na primeira visita, a cena chega em janeiro de 2023 e anda sozinha até o fim. */
    aproximar() { if (!visto && !palco.calmo && demo < 0 && campo) escolher(0); },
    entrar() { if (!visto && !palco.calmo) demo = Math.max(0, demo); palco.pedir(); },
    assentar() {
      const quantas = () => Math.round(RURAL[mes]), mexia = demo >= 0 || caida.some((q, j) => q !== (j < quantas() ? 1 : 0));
      if (demo >= 0) { demo = -1; visto = true; escolher(ULTIMO); }
      caida.forEach((_, j) => { caida[j] = j < quantas() ? 1 : 0; });
      return mexia;
    },
  };
}
