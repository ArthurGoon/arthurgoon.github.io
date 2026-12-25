// ClaimCheck: a página inteira é texto. Riscar uma frase com o marca-texto manda procurar a fonte.
import { COR, acaso, faixa, lugarDe } from "../comum.js";

export default function claimcheck(palco) {
  const cena = document.querySelector(".cena.claimcheck"), frases = [...cena.querySelectorAll(".frases button")].map((e) => ({ e, risco: e.querySelector(".risco"), carimbo: e.querySelector(".carimbo"), q: 0, solto: false, feito: false }));
  let onda = null, segura = null, mostrou = false;

  /** Linhas de jornal em volta dos textos de verdade. */
  function montar() {
    const { W, H, N, estreito } = palco, colunas = estreito ? 2 : W > 1300 ? 6 : 5, margem = estreito ? 12 : 26, vao = estreito ? 14 : 26, larg = (W - margem * 2 - vao * (colunas - 1)) / colunas;
    const passo = estreito ? 21 : 25, alto = estreito ? 9 : 11, folgaTexto = estreito ? 14 : 30, ocupado = [cena.querySelector(".topo"), ...frases.map((f) => f.risco)].map((e) => lugarDe(e, folgaTexto)), vagas = [];
    // embaixo de cada frase fica o lugar da resposta
    for (const o of ocupado.slice(1)) { o.y1 += estreito ? 28 : 40; o.x0 -= estreito ? 0 : 20; o.x1 = W; }
    ocupado.push({ x0: 0, y0: 0, x1: W, y1: estreito ? 62 : 66 });
    for (let c = 0; c < colunas; c++) for (let l = 0; l * passo < H; l++) {
      const y = 16 + l * passo, x0 = margem + c * (larg + vao);
      if (l % 11 === 10) continue;
      for (let x = x0, k = 0; ; k++) {
        const n = c * 9973 + l * 131 + k, w = (estreito ? 14 : 18) + acaso(n) * (estreito ? 34 : 52);
        if (x + w > x0 + larg || (l % 11 === 9 && k > 1)) break;
        if (vagas.length < N && !ocupado.some((o) => x + w > o.x0 && x < o.x1 && y + alto > o.y0 && y - alto < o.y1)) vagas.push({ x: x + w / 2, y, w, h: alto, sprite: "palavra", estica: true });
        x += w + 8;
      }
    }
    return vagas;
  }

  // um começo de grifo convida a riscar
  frases.forEach((f) => { f.q = 0.07; });
  const pintar = (f) => f.risco.style.setProperty("--q", f.q);
  function conferir(f) {
    f.solto = true;
    if (f.feito) return;
    f.feito = true;
    const r = lugarDe(f.e);
    onda = { x: (r.x0 + r.x1) / 2, y: (r.y0 + r.y1) / 2, r: 0, f };
    palco.pedir();
  }
  function decidir(f) { f.carimbo.hidden = false; f.e.classList.add("decidida"); }

  function andar(dt) {
    let vivo = false;
    for (const f of frases) if (f.solto && f.q < 1) { f.q = palco.calmo ? 1 : Math.min(1, f.q + dt / 650); pintar(f); vivo = true; }
    if (onda && onda.f.q >= 1) {
      onda.r += dt * (palco.calmo ? 99 : 1.5);
      palco.sujar();
      if (onda.r > 520) decidir(onda.f);
      if (onda.r > palco.W * 1.1) onda = null;
      vivo = true;
    }
    return vivo;
  }

  const chao = (p) => p.retangulo(0, 0, palco.W, palco.H, COR.papel);
  /** A busca passa pela página como uma onda, e algumas palavras acendem no caminho. */
  function estilo(v, i, e) {
    if (!onda || !onda.r) return;
    const d = (onda.r - Math.hypot(v.x - onda.x, v.y - onda.y)) / 190;
    if (d <= 0 || d >= 1) return;
    if (acaso(i) > 0.72) { e.sprite = "achada"; e.ey = 1.5; } else e.ey = 1 + 0.35 * Math.sin(Math.PI * d);
  }

  frases.forEach(pintar);
  // riscar com a mão: a frase se pinta até onde o ponteiro chegou, e solta sozinha depois da metade
  for (const f of frases) {
    const ate = (ev) => {
      const linhas = [...f.risco.getClientRects()], total = linhas.reduce((s, r) => s + r.width, 0);
      let antes = 0;
      for (const r of linhas) { if (ev.clientY < r.bottom || r === linhas.at(-1)) { antes += faixa(ev.clientX - r.left, 0, r.width); break; } antes += r.width; }
      f.q = Math.max(f.q, antes / total); pintar(f);
      if (f.q > 0.5) { segura = null; conferir(f); }
    };
    f.e.addEventListener("pointerdown", (ev) => { if (!f.solto && ev.pointerType === "mouse") segura = f; });
    f.e.addEventListener("pointermove", (ev) => { if (segura === f && ev.buttons) ate(ev); });
    f.e.addEventListener("click", () => { mostrou = true; conferir(f); });
  }
  addEventListener("pointerup", () => { segura = null; });

  const eu = {
    id: "claimcheck", ancoras: ["claimcheck"], rolagem: 0.9, montar, andar, chao, estilo,
    entrar() { if (!mostrou) { mostrou = true; setTimeout(() => palco.mundo === eu && conferir(frases[0]), palco.calmo ? 0 : 500); } },
  };
  return eu;
}
