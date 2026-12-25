// Vigil: uma noite na cidade. O letreiro muda na hora em que a pessoa toca, e a próxima conferência, de cinco em cinco minutos, percebe.
import { $, acaso, escrever, etiqueta, faixa, suave } from "../comum.js";

const PONTOS = {
  E: "11111 10000 10000 11110 10000 10000 11111", S: "01111 10000 10000 01110 00001 00001 11110", G: "01110 10001 10000 10111 10001 10001 01110",
  O: "01110 10001 10001 10001 10001 10001 01110", T: "11111 00100 00100 00100 00100 00100 00100", A: "01110 10001 10001 11111 10001 10001 10001",
  D: "11110 10001 10001 10001 10001 10001 11110", V: "10001 10001 10001 10001 01010 01010 00100", N: "10001 11001 11001 10101 10011 10011 10001", " ": "00 00 00 00 00 00 00",
};
const NOITE = 780, COMUM = 582; // das 18h às 7h, em minutos; 3h42 se ninguém tocar
const CEU = [[0, "#8a3a1e"], [90, "#4a2018"], [240, "#24120f"], [560, "#1f100e"], [690, "#5a2718"], [780, "#8f3c1c"]];
const LUZES = ["acesa", "cortina", "planta", "gato", "estante", "vidro", "cortina", "acesa"];

const hora = (m) => { const t = (18 * 60 + Math.floor(m)) % 1440; return `${Math.floor(t / 60)}h${String(t % 60).padStart(2, "0")}`; };
/** Colunas acesas da palavra: letras de cinco pontos de largura por sete de altura, com um de intervalo. */
function escrita(palavra) {
  const colunas = [];
  for (const l of palavra) { const linhas = PONTOS[l].split(" "); for (let c = 0; c < linhas[0].length; c++) colunas.push(linhas.map((x) => x[c] === "1")); colunas.push(Array(7).fill(false)); }
  return colunas.slice(0, -1);
}
const mistura = (a, b, t) => "#" + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, "0")).join("");

export default function vigil(palco) {
  const fala = $("#v-fala"), botao = $("#letreiro");
  const noite = { t: 0, correndo: false, muda: null, avisa: null, desde: 0, volta: 0 };
  let g; // medidas da cidade

  function montar() {
    const { W, H, estreito, deitado, baixo, N } = palco, compacto = estreito || deitado, px = compacto ? 1 : 2, py = deitado ? 1 : 2;
    const cw = Math.max(5, Math.floor(W * (deitado ? 0.53 : estreito ? 0.95 : 0.9) / (47 * px))), ch = Math.min(Math.round(cw * (estreito ? 1.9 : compacto ? 1.45 : 1.36)), baixo ? Math.floor(H * 0.55 / 20) : 99);
    const cols = Math.ceil(W / cw), x0 = Math.floor((W - cols * cw) / 2), cima = deitado || baixo ? 4 : 5;
    const rows = Math.min(Math.floor(N / cols), cima + 7 * py + (compacto ? 7 : baixo ? 2 : 5), estreito ? Math.floor(H * 0.42 / ch) : 99), y0 = H - rows * ch + 2;
    const palavras = ["ESGOTADO", "A VENDA"].map((p) => { const e = escrita(p); return { e, de: Math.round((cols - e.length * px) / 2) }; });
    const na = (p, c, r) => { const i = Math.floor((c - p.de) / px), j = Math.floor((r - cima) / py); return c >= p.de && r >= cima && Boolean(p.e[i]?.[j]); };
    // a crase do À, em cima da primeira letra
    const crase = (c, r) => (r === cima - 2 && (c - palavras[1].de) / px >= 1 && (c - palavras[1].de) / px < 2) || (r === cima - 1 && (c - palavras[1].de) / px >= 2 && (c - palavras[1].de) / px < 3);
    // telhados: prédios vizinhos com alturas diferentes
    const telhado = [], predio = [];
    for (let c = 0, p = 0; c < cols; p++) { const l = 5 + Math.floor(acaso(p + 40) * 8), alto = Math.floor(acaso(p + 7) * (cima - 1)); for (let i = 0; i < l && c < cols; i++, c++) { telhado.push(alto); predio.push(p); } }
    const vagas = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      if (r < telhado[c] && !crase(c, r)) continue;
      const n = r * cols + c, letreiro = r >= cima - 1 && r < cima + 7 * py + 1, a = acaso(n);
      const sono = 60 + acaso(n + 3) * 420, cedo = 600 + acaso(n + 5) * 200;
      vagas.push({ c, r, um: na(palavras[0], c, r), dois: na(palavras[1], c, r) || crase(c, r), acende: letreiro ? 0 : a < 0.62 ? 1 : 0, ate: a < 0.05 ? 900 : sono, cedo: a < 0.3 ? cedo : 999, luz: LUZES[Math.floor(acaso(n + 9) * LUZES.length)],
        x: x0 + (c + 0.5) * cw, y: y0 + (r + 0.5) * ch, w: Math.round(cw * 0.72), h: Math.round(ch * 0.74), sprite: "apagada", estica: true });
    }
    g = { cw, ch, cols, rows, x0, y0, telhado, letra: { x0: x0 + palavras[1].de * cw, x1: x0 + (palavras[1].de + palavras[1].e.length * px) * cw, y0: y0 + (cima - 2) * ch, y1: y0 + (cima + 7 * py) * ch } };
    Object.assign(botao.style, { left: `${x0 + palavras[0].de * cw}px`, top: `${y0 + cima * ch}px`, width: `${47 * px * cw}px`, height: `${7 * py * ch}px` });
    if (palco.calmo) fechar();
    return vagas;
  }

  function anoitecer() { Object.assign(noite, { t: 0, correndo: true, muda: null, avisa: null, desde: 0, volta: 0 }); escrever(fala, "Toque no letreiro quando quiser."); palco.pedir(); }
  function mudar() {
    noite.muda = Math.floor(noite.t); noite.avisa = Math.floor(noite.muda / 5) * 5 + 5; noite.desde = 0;
    escrever(fala, `O site mudou às ${hora(noite.muda)}. Aviso às ${hora(noite.avisa)}.`);
    palco.pedir();
  }
  function fechar() { noite.t = COMUM; mudar(); Object.assign(noite, { t: NOITE, correndo: false, desde: 9999, volta: 1 }); }
  /** Tocar muda o letreiro; tocar depois do aviso começa outra noite. */
  function tocar() {
    if (palco.calmo) return;
    if (noite.muda === null) return mudar();
    if (noite.volta >= 1) anoitecer();
  }
  botao.addEventListener("click", tocar);

  function andar(dt) {
    if (!noite.correndo) return false;
    const avisado = noite.avisa !== null && noite.t >= noite.avisa;
    // a noite passa depressa; entre a mudança e o aviso ela quase para, para dar tempo de ver
    noite.t += dt * (noite.muda === null ? 0.13 : avisado ? (noite.volta < 1 ? 0.004 : 0.11) : (noite.avisa - noite.muda) / 900);
    if (noite.muda === null && noite.t >= COMUM) mudar();
    if (noite.muda !== null) noite.desde += dt;
    if (avisado) noite.volta = Math.min(1, noite.volta + dt / 700);
    if (noite.t >= NOITE) { noite.t = NOITE; noite.correndo = false; }
    palco.sujar();
    return true;
  }

  function ceu(t) { let k = 0; while (k < CEU.length - 2 && t > CEU[k + 1][0]) k++; const [a, ca] = CEU[k], [b, cb] = CEU[k + 1]; return mistura(ca, cb, faixa((t - a) / (b - a))); }
  function chao(p) {
    const { W, H } = palco, cor = ceu(noite.t), baixo = mistura(cor, "#c4562a", 0.10 + 0.55 * faixa(1 - noite.t / 150) + 0.75 * faixa((noite.t - 600) / 180)), n = 40;
    for (let i = 0; i < n; i++) p.retangulo(0, g.y0 * 1.25 * i / n, W, g.y0 * 1.25 / n + 1, mistura(cor, baixo, suave(i / (n - 1))));
    // o corpo dos prédios de uma vez, e por cima só as colunas que passam do telhado mais baixo
    const raso = Math.max(...g.telhado);
    p.retangulo(0, g.y0 + raso * g.ch - 5, W, H, "#1a0d0a");
    for (let c = 0, ate; c < g.cols; c = ate) {
      for (ate = c + 1; ate < g.cols && g.telhado[ate] === g.telhado[c];) ate++;
      if (g.telhado[c] < raso) p.retangulo(g.x0 + c * g.cw, g.y0 + g.telhado[c] * g.ch - 5, (ate - c) * g.cw, (raso - g.telhado[c]) * g.ch, "#1a0d0a");
    }
  }
  /** A lua leva a hora de um lado ao outro do céu. */
  const lua = () => { const { W, estreito } = palco, u = noite.t / NOITE; return estreito ? [W * (0.14 + 0.3 * u), g.y0 - (palco.H < 620 ? 42 : 48) - (palco.H < 620 ? 2 : palco.H < 720 ? 12 : 44) * Math.sin(Math.PI * faixa(u * 0.9 + 0.05))] : [W * (0.55 + 0.25 * u), g.y0 * (0.52 - 0.3 * Math.sin(Math.PI * u))]; };

  function estilo(v, i, e) {
    const trocou = noite.muda !== null, q = trocou ? faixa((noite.desde - (v.c / g.cols) * 260) / 220) : 0;
    const palavra = trocou && q >= 0.5 ? v.dois : v.um;
    if (v.um !== v.dois && q > 0 && q < 1) e.ex = Math.abs(1 - 2 * q) * 0.94 + 0.06;
    if (palavra) { e.sprite = trocou && q >= 0.5 ? "novo" : "letreiro"; if (q > 0 && q < 1) e.ey = 1 + 0.3 * Math.sin(Math.PI * q); return; }
    const t = noite.t;
    e.sprite = v.acende && (t < v.ate || t > v.cedo) ? v.luz : v.acende ? "apagada" : "escura";
  }

  function escritos(c) {
    const [x, y] = lua(), grande = palco.estreito ? 58 : Math.min(76, palco.H * 0.085), r = palco.estreito ? 32 : Math.min(54, palco.H * 0.06);
    c.fillStyle = "#fff3e0"; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.font = `700 ${grande}px Titulo, "Arial Narrow", sans-serif`; c.textBaseline = "middle"; c.textAlign = "left";
    c.fillText(hora(noite.t), x + r + 16, y + 3);
    if (!noite.volta) return;
    // o círculo à caneta, como a pessoa marca a página no Vigil
    const { x0, x1, y0, y1 } = g.letra, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, rx = (x1 - x0) / 2 * 1.12, ry = (y1 - y0) / 2 * 1.36, passos = 128 * suave(noite.volta);
    // um pouco mais quadrado que uma elipse, para dar a volta sem riscar as letras nem a crase
    const cheio = (v) => Math.sign(v) * Math.abs(v) ** 0.72;
    c.strokeStyle = "#ff4b33"; c.lineWidth = palco.estreito ? 5 : 9; c.lineCap = c.lineJoin = "round"; c.beginPath();
    for (let q = 0; q <= passos; q++) { const a = -2.2 + q / 115 * 6.283, s = 1 + 0.022 * Math.sin(q * 0.11) + q * 0.0004; c.lineTo(faixa(cx + cheio(Math.cos(a)) * rx * s, 5, palco.W - 5), Math.min(palco.H - 7, cy + cheio(Math.sin(a)) * ry * s)); }
    c.stroke();
    if (noite.volta === 1) etiqueta(c, `${hora(noite.avisa)}, mudou`, cx + rx * 0.55, cy - ry * 1.02, "#ff4b33", "#1c0f0c", palco.W, palco.estreito ? 17 : 22);
  }

  return { id: "vigil", ancoras: ["vigil"], rolagem: 0.95, montar, andar, chao, estilo, escritos, entrar() { if (!palco.calmo) anoitecer(); }, sair() { noite.correndo = false; } };
}
