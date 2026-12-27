// Arthur Gon: nove letras, uma por projeto. A faixa se abre debaixo da mão e as marcas acordam.
import D from "../dados.js";
import { $, COR, acaso, escrever, faixa, suave } from "../comum.js";
import { LISTRA, naLetra } from "../formas.js";

export const LETRAS = [
  { letra: "A", cor: COR.noite, sim: "acesa", nao: "apagada", fala: "Vigil: avisa quando a página muda." },
  { letra: "R", cor: COR.mata, sim: "milho", nao: "muda", fala: "Safra: quanto esta lavoura vai render?" },
  { letra: "T", cor: COR.rosa, sim: "doente", nao: "vulto", fala: "Sobrevida: de cada 100 internados, quantos morrem?" },
  { letra: "H", cor: COR.papel, sim: "realce", nao: "texto", fala: "ClaimCheck: o site afirma. A fonte confirma?" },
  { letra: "U", cor: COR.grama, sim: "gol", nao: "chute", fala: "Chance de gol: qualidade ou sorte?" },
  { letra: "R", cor: COR.laranja, sim: "celular", nao: "contorno", fala: "Celulares: ficha técnica ou marca?" },
  { letra: "G", cor: COR.ouro, sim: "xis", nao: "xis2", fala: "NFL: quanto dura uma carreira?" },
  { letra: "O", cor: COR.menta, sim: "cesta", nao: "marca", fala: "NBA: ele ganha pelo que joga?" },
  { letra: "N", cor: COR.boleto, sim: "risca", nao: "risca0", fala: "Em Dia: quanto do crédito rural está atrasado?" },
];
// que letras provam cada área
const AREAS = { analise: [4, 5, 6, 7, 8], ml: [1, 2, 4, 7], ia: [3, 8], engenharia: [0, 3, 8] };
const NASCE = 1500;

/** Tamanho da marca dentro da letra, tirado do dado: colheita, chance do chute, valor do aparelho, salário do jogador. */
const TAMANHO = {
  1: (n) => 0.8 + 0.5 * (D.milho.decimos[n % 10] - 2.6) / 4.8,
  4: (n) => 0.74 + 0.5 * Math.sqrt(D.chutes[n * 7 % D.chutes.length][2] / 0.79),
  5: (n) => 0.92 + 0.34 * Math.sqrt(Math.min(1, D.precos[n * 7 % D.precos.length] / 1200)),
  7: (n) => 0.72 + 0.42 * Math.sqrt(D.salarios[n * 7 % D.salarios.length] / 48),
};
const ALTURA = [0.95, 1.12, 1.5, 0.92, 0.92, 1.02, 0.92, 0.92, 1.12];

export default function abertura(palco) {
  const elos = [...document.querySelectorAll("#letras a")], legenda = $("#legenda"), areas = [...document.querySelectorAll("[data-area]")];
  const mao = { x: -999, y: -999, dentro: false };
  let blocos, faixas, folga, aceso, luz, sobre = -1, area = null, vida = palco.calmo ? NASCE : 0;

  /** Blocos das letras: ARTHUR em cima e GON embaixo; no celular, três linhas de três. */
  function dividir() {
    const { W, H, estreito, deitado } = palco;
    if (estreito) {
      const alto = Math.round(H * (H < 620 ? 0.148 : H < 700 ? 0.142 : H < 780 ? 0.155 : 0.17)), largo = W / 3;
      return LETRAS.map((l, i) => ({ ...l, linha: Math.floor(i / 3), x: (i % 3) * largo, w: largo, y: Math.floor(i / 3) * alto, h: alto }));
    }
    if (deitado) return LETRAS.map((l, i) => ({ ...l, linha: 0, x: i * W / 9, w: W / 9, y: 0, h: Math.round(H * 0.5) }));
    const alto = Math.round(H * 0.55), largo = W / 6;
    return LETRAS.map((l, i) => { const k = i < 6 ? 0 : 1; return { ...l, linha: k, x: (k ? i - 6 : i) * largo, w: largo, y: k ? alto : 0, h: k ? H - alto : alto }; });
  }

  function montar() {
    const { estreito, deitado, N } = palco, pequeno = estreito || deitado, rodape = pequeno ? 27 : 38;
    blocos = dividir();
    folga = pequeno ? 6 : 14;
    // o maior tamanho de célula que ainda cabe na população
    for (let lado = pequeno ? 4.6 : 8; ; lado += 0.2) {
      for (const b of blocos) { b.C = Math.max(9, Math.round((b.w - folga * 2) / lado)); b.R = Math.round((b.h - rodape - folga) / (lado * 1.24)); }
      if (blocos.reduce((s, b) => s + b.C * b.R, 0) <= N) break;
    }
    const vagas = [];
    blocos.forEach((b, k) => {
      const ch = (b.h - rodape - folga) / b.R, cw = (b.w - folga * 2) / b.C, s = b.C * (b.letra === "N" ? 0.25 : pequeno ? 0.27 : 0.29), q = s * cw / ch * 0.92;
      for (let r = 0; r < b.R; r++) for (let c = 0; c < b.C; c++) {
        const sim = naLetra(b.letra, c + 0.5, r + 0.5, b.C, b.R, s, q);
        if (pequeno && !sim && b.letra !== "N") continue; // no celular o fundo fica liso, para a letra se ler
        vagas.push({ k, sim, u: (c + 0.5) / b.C, t: TAMANHO[k]?.(vagas.length) ?? 1, x: b.x + folga + (c + 0.5) * cw, y: b.y + folga + (r + 0.5) * ch, w: b.letra === "N" ? cw * LISTRA[c % LISTRA.length] : cw, estica: b.letra === "N", h: ch * ALTURA[k], sprite: sim ? b.sim : b.nao });
      }
    });
    faixas = blocos.map((b) => ({ x: b.x, w: b.w }));
    aceso = new Float32Array(N); luz = new Float32Array(9).fill(1);
    const fim = blocos.at(-1);
    palco.palco.style.setProperty("--meio", `${estreito || deitado ? fim.y + fim.h : fim.y}px`);
    posicionar();
    return vagas;
  }

  const lugarX = (i) => { const v = eu.marcas.vagas[i], f = faixas[v.k]; return f.x + folga + v.u * (f.w - folga * 2); };
  function posicionar() {
    blocos.forEach((b, i) => { const e = elos[i].style; e.transform = `translate(${faixas[i].x}px,${b.y}px)`; e.width = `${faixas[i].w}px`; e.height = `${b.h}px`; });
  }

  /** Abre a faixa que está debaixo da mão ou do foco e estreita as vizinhas. Devolve as linhas que se mexeram. */
  function abrirFaixas(passo) {
    const mexeu = new Set();
    for (const linha of new Set(blocos.map((b) => b.linha))) {
      const ids = blocos.flatMap((b, i) => (b.linha === linha ? [i] : [])), total = ids.reduce((s, i) => s + blocos[i].w, 0);
      const peso = (i) => (i === sobre ? (ids.length > 3 ? 2.3 : 1.6) : 1), soma = ids.reduce((s, i) => s + peso(i), 0);
      let x = 0;
      for (const i of ids) {
        const quer = total * peso(i) / soma, f = faixas[i];
        if (Math.abs(quer - f.w) > 0.2) { f.w += (quer - f.w) * passo; mexeu.add(linha); } else f.w = quer;
        f.x = x; x += f.w;
      }
    }
    return mexeu;
  }

  function andar(dt) {
    const passo = palco.calmo ? 1 : 1 - Math.exp(-dt / 110), mexeu = abrirFaixas(passo);
    if (vida < NASCE) { vida += dt; blocos.forEach((b) => mexeu.add(b.linha)); }
    luz.forEach((v, k) => { const quer = area && !AREAS[area].includes(k) ? 0 : 1; if (Math.abs(quer - v) > 0.01) { luz[k] += (quer - v) * passo; mexeu.add(blocos[k].linha); } else luz[k] = quer; });
    const { vagas, y } = eu.marcas, raio = palco.estreito ? 54 : 105, cai = Math.exp(-dt / 420), sobe = 1 - Math.exp(-dt / 60);
    for (const i of eu.marcas.vistas) {
      let quer = 0;
      if (mao.dentro) { const d = Math.hypot(lugarX(i) - mao.x, y[i] - mao.y); if (d < raio) quer = (1 - (d / raio) ** 2) ** 1.5; }
      if (quer > aceso[i]) aceso[i] += (quer - aceso[i]) * sobe;
      else if (aceso[i] > 0.004) aceso[i] = Math.max(quer, aceso[i] * cai);
      else { aceso[i] = 0; continue; }
      mexeu.add(blocos[vagas[i].k].linha);
    }
    if (!mexeu.size) return false;
    posicionar();
    for (const b of blocos) if (mexeu.has(b.linha)) palco.sujar(0, b.y - 34, palco.W, b.y + b.h + 34);
    return true;
  }

  function estilo(v, i, e) {
    const b = blocos[v.k], a = aceso[i], larg = faixas[v.k].w / b.w, l = luz[v.k];
    let t = v.t;
    e.ox = lugarX(i) - v.x;
    if (v.sim && vida < NASCE) {
      const n = faixa((vida - 60 - v.x / palco.W * 620 - acaso(i) * 260) / 320);
      if (n < 0.5) e.sprite = b.nao;
      e.ex = Math.abs(1 - 2 * n) * 0.94 + 0.06;
      t *= 1 + 0.6 * Math.sin(Math.PI * n);
    }
    if (l < 1 && v.sim) { if (l < 0.5) e.sprite = b.nao; e.ex *= Math.abs(1 - 2 * l) * 0.94 + 0.06; t *= 0.8 + 0.2 * l; }
    if (a > 0.3 && !v.sim) e.sprite = b.sim;
    t *= v.sim ? 1 + a * 0.95 : (a > 0.3 ? 0.45 + a * 1.4 : 1 - a * 1.6);
    e.ex *= t * faixa(larg, 0.6, 1.45); e.ey = t * faixa(larg, 0.94, 1.22);
    if (a > 0.02) { const dx = v.x + e.ox - mao.x, dy = v.y - mao.y; e.ox += dx * a * 0.22; e.oy = dy * a * 0.22; }
  }

  function chao(p) {
    p.retangulo(0, 0, palco.W, palco.H, COR.tinta);
    blocos.forEach((b, i) => p.retangulo(faixas[i].x, b.y, faixas[i].w, b.h, b.cor));
  }

  const convite = () => innerWidth < 350 ? "Toque em uma letra." : (matchMedia("(hover: hover)").matches ? "Nove letras, nove projetos. Passe a mão." : "Passe o dedo pelas letras ou toque.");
  // no celular a legenda tem uma linha só: fica a pergunta, e o nome já está na letra acesa
  const falaDe = ({ fala }) => { const p = palco.estreito ? fala.slice(fala.indexOf(": ") + 2) : fala; return p[0].toUpperCase() + p.slice(1); };
  // a mão de demonstração acende as letras, mas no celular a fala só aparece para quem toca
  function escolher(i, mudo) { sobre = i; escrever(legenda, i < 0 || mudo ? convite() : falaDe(LETRAS[i])); palco.pedir(); }

  function mao_(x, y, gesto) {
    Object.assign(mao, { x, y, dentro: gesto !== "sai" && gesto !== "solta" });
    const i = mao.dentro ? blocos.findIndex((b, k) => x >= faixas[k].x && x < faixas[k].x + faixas[k].w && y >= b.y && y < b.y + b.h) : -1;
    if (i !== sobre) escolher(i, gesto === "mostra" && palco.estreito);
  }

  /** Uma mão de demonstração passa pelo nome uma vez, se ninguém mexeu. */
  function demonstrar() {
    const t0 = performance.now(), passo = (t) => {
      if (palco.mexeu || palco.mundo !== eu || palco.passagem) return;
      const q = (t - t0) / 2600;
      if (q >= 1) return mao_(-999, -999, "sai");
      const linha = blocos.filter((b) => b.linha === 0);
      mao_(palco.W * (0.02 + 0.96 * suave(q)), linha[0].h * (0.5 + 0.22 * Math.sin(q * 7)), "mostra");
      requestAnimationFrame(passo);
    };
    requestAnimationFrame(passo);
  }

  elos.forEach((e, i) => { e.addEventListener("focus", () => { if (e.matches(":focus-visible")) escolher(i); }); e.addEventListener("blur", () => escolher(-1)); });
  areas.forEach((b) => {
    const acender = (quem) => { area = quem; areas.forEach((o) => o.setAttribute("aria-pressed", o.dataset.area === quem)); palco.pedir(); };
    b.addEventListener("pointerenter", (ev) => ev.pointerType === "mouse" && acender(b.dataset.area));
    b.addEventListener("pointerleave", (ev) => ev.pointerType === "mouse" && acender(null));
    b.addEventListener("click", () => acender(area === b.dataset.area && !b.matches(":hover") ? null : b.dataset.area));
  });
  escrever(legenda, convite());
  if (!palco.calmo) setTimeout(demonstrar, 2300);

  const eu = { id: "abertura", ancoras: ["inicio"], rolagem: 0.5, montar, andar, estilo, chao, mao: mao_, sair() { mao.dentro = false; } };
  return eu;
}
