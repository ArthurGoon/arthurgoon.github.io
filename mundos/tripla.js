// Celulares, NFL e NBA dividem a tela em três faixas, como as letras da abertura. A que recebe a mão se abre.
import D from "../dados.js";
import { $, COR, acaso, escrever, etiqueta, faixa, lugarDe, virgula } from "../comum.js";

const CORES = [COR.laranja, COR.ouro, COR.menta], NOMES = ["celulares", "nfl", "nba"];

export default function tripla(palco) {
  const artigos = NOMES.map((n) => $(`.faixa.${n}`)), folhas = artigos.map((e) => e.querySelector(".miolo"));
  let aberta = 0, faixas, medida; // faixas: { p, t } é a posição e o tamanho no eixo em que elas se abrem

  // ---------- as três faixas ----------
  const total = () => (palco.estreito ? palco.H : palco.W);
  const mini = () => palco.estreito && palco.H <= 620; // tela muito pequena: a faixa aberta fica com mais altura
  const parteAberta = () => (palco.estreito ? (mini() ? 0.77 : 0.74) : 0.62);
  const tamanhoDe = (i) => total() * (i === aberta ? parteAberta() : mini() ? (aberta === 0 ? 0.115 : i === 0 ? 0.15 : 0.08) : !palco.estreito ? 0.19 : aberta === 0 ? 0.13 : i === 0 ? 0.155 : 0.105);
  function abrir(i) {
    if (i === aberta) return;
    aberta = i;
    artigos.forEach((e, k) => { e.classList.toggle("aberta", k === i); e.querySelector(".aba").setAttribute("aria-expanded", k === i); folhas[k].inert = k !== i; });
    palco.aoTrocar?.();
    if (i === 2) convidar();
    palco.pedir();
  }
  const colocar = () => faixas.forEach((f, i) => { const e = artigos[i].style; e.transform = palco.estreito ? `translateY(${f.p}px)` : `translateX(${f.p}px)`; e[palco.estreito ? "height" : "width"] = `${f.t}px`; });
  const qual = (x, y) => { const q = palco.estreito ? y : x; return faixas.findIndex((f) => q >= f.p && q < f.p + f.t); };

  // ---------- celulares: a mesma ficha em cada marca ----------
  const marcas = D.marcas, aparelhos = { k: marcas.findIndex(([nome]) => nome === "Apple"), pilha: 0 };
  // quanto a marca cobra acima ou abaixo da média pela mesma ficha
  const premio = (valor) => `${valor > 100 ? "+" : ""}${valor - 100}%`;
  function trocarMarca(k) {
    k = faixa(k, 0, marcas.length - 1);
    if (k === aparelhos.k) return;
    aparelhos.k = k;
    const [nome, valor] = marcas[k];
    escrever($("#c-numero"), premio(valor)); escrever($("#c-texto"), `é quanto a ${nome} custa a ${valor < 100 ? "menos" : "mais"} que a média das 17 marcas, com a mesma ficha`);
    $("#marca").value = k; $("#marca").setAttribute("aria-valuetext", `${nome}: ${premio(valor)}`);
    palco.pedir();
  }
  $("#marca").addEventListener("input", (e) => trocarMarca(+e.target.value));

  // ---------- NFL: cem corredores e a saída ao fim da temporada ----------
  const elenco = { quem: "reserva", foi: new Float32Array(100) };
  function trocarElenco(quem) {
    if (quem === elenco.quem) return;
    elenco.quem = quem;
    escrever($("#n-numero"), D.saidas[quem]); escrever($("#n-texto"), `em 100 ${quem === "reserva" ? "reservas que perderam 8 jogos ou mais" : "titulares que perderam até 1 jogo"} deixaram a liga ao fim da temporada`);
    escrever($("#n-base"), `${D.temporadas[quem]} temporadas assim`);
    document.querySelectorAll("[data-perfil]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.perfil === quem));
    palco.pedir();
  }
  document.querySelectorAll("[data-perfil]").forEach((b) => b.addEventListener("click", () => trocarElenco(b.dataset.perfil)));

  // ---------- NBA: cada bola é 1 milhão de dólares; em cima o que ele recebia, embaixo o que o modelo estima ----------
  const { ganha, vale } = D.haliburton, bola = { t: -1 }, CONTA = 1500;
  const contar = () => { bola.t = palco.calmo ? CONTA : 0; palco.pedir(); };
  function convidar() { if (bola.t < 0) setTimeout(() => { if (aberta === 2 && palco.mundo === eu && bola.t < 0) contar(); }, palco.calmo ? 0 : 350); }
  $("#arremessar").addEventListener("click", contar);

  // ---------- onde ficam as marcas dentro de cada faixa aberta ----------
  function montar() {
    const { W, H, estreito, deitado, baixo } = palco, vagas = [], L = total() * parteAberta(), larg = estreito ? W : L, alto = estreito ? L : H;
    if (!faixas || faixas.length) { let p = 0; faixas = [0, 1, 2].map((i) => { const t = tamanhoDe(i), f = { p, t }; p += t; return f; }); }
    folhas.forEach((e) => { e.style.width = `${larg}px`; e.style.height = `${alto}px`; });
    // largura fixa: o texto da faixa fechada não se rearruma enquanto ela abre
    artigos.forEach((e) => { e.querySelector(".aba").style.width = estreito ? "100%" : `${W * 0.19}px`; });
    const m = estreito ? 16 : 40, base = alto - (estreito ? 34 : 52);
    // o desenho começa onde o texto de cada faixa termina
    const seco = [], topos = folhas.map((e, i) => { const q = Math.max(alto * (estreito ? 0.5 : deitado ? 0.5 : baixo ? 0.59 : 0.55), Math.max(...[...e.children].map((f) => lugarDe(f).y1)) - lugarDe(e).y0 + (i === 0 ? 26 : 14)); seco[i] = base - q < 84; return seco[i] ? base - 12 : q; });
    medida = { larg, alto, m, topos, base, seco };
    // pilha de aparelhos: a linha marca a média, 100
    const cols = 25, cw = (larg - m * 2) / cols, ch = (base - topos[0]) / (200 / cols);
    for (let i = 0; i < 200; i++) { const r = Math.floor(i / cols), x = m + (i % cols + 0.5) * cw, y = base - (r + 0.5) * ch; vagas.push({ f: 0, i, a: x, b: y, w: Math.min(cw * 0.92, ch * 0.56), h: Math.min(ch * 0.96, cw * 1.6), sprite: "ficha" }); }
    medida.media = base - 100 / cols * ch;
    // cem corredores em formação
    const c2 = estreito ? 10 : 20, w2 = (larg * 0.86 - m) / c2, h2 = (base - topos[1]) / (100 / c2), x2 = Math.min(w2 * 1.02, h2 * 0.9);
    const sorte = Array.from({ length: 100 }, (_, i) => i).sort((a, b) => acaso(a + 200) - acaso(b + 200)), vez = [];
    sorte.forEach((q, n) => { vez[q] = n; });
    for (let i = 0; i < 100; i++) vagas.push({ f: 1, i: vez[i], a: m + (i % c2 + 0.5) * w2, b: topos[1] + (estreito ? 0 : 14) + (Math.floor(i / c2) + 0.5) * h2 * 0.97, w: x2, h: x2, sprite: "campo" });
    // as duas fileiras de bolas, com o nome de cada uma em cima
    const rot = estreito || deitado ? 25 : 34, espaco = estreito || deitado ? 8 : 18, livre = base + (estreito ? 22 : 30) - topos[2] - rot * 2 - espaco;
    // quantas bolas por linha deixam cada uma do maior tamanho possível
    const linhasDe = (c) => Math.ceil(Math.ceil(ganha) / c) + Math.ceil(Math.ceil(vale) / c), ladoDe = (c) => Math.min((larg - m * 2) / c, livre / linhasDe(c));
    let c3 = 6; for (let c = 7; c <= 26; c++) if (ladoDe(c) > ladoDe(c3)) c3 = c;
    const lado = ladoDe(c3), altura1 = Math.ceil(Math.ceil(ganha) / c3) * lado;
    medida.nba = { rot, y1: topos[2] + rot / 2, y2: topos[2] + rot + altura1 + espaco + rot / 2 };
    const fileira = (n, y, de) => { for (let i = 0; i < Math.ceil(n); i++) { const parte = Math.sqrt(Math.min(1, n - i)); vagas.push({ f: 2, n: de + i, a: m + (i % c3 + 0.5) * lado, b: y + (Math.floor(i / c3) + 0.5) * lado, w: lado * 0.92 * parte, h: lado * 0.92 * parte, sprite: "cesta" }); } };
    fileira(ganha, medida.nba.y1 + rot / 2, 0); fileira(vale, medida.nba.y2 + rot / 2, Math.ceil(ganha));
    medida.bolas = Math.ceil(ganha) + Math.ceil(vale);
    for (const v of vagas) { const p = faixas[v.f].p; v.x = estreito ? v.a : p + v.a; v.y = estreito ? p + v.b : v.b; v.z ??= v.y; }
    colocar();
    return vagas;
  }

  /** Faixas no tamanho final, sem movimento. */
  function assentar() {
    if (faixas.every((f, i) => f.t === tamanhoDe(i))) return false;
    let p = 0;
    faixas.forEach((f, k) => { f.t = tamanhoDe(k); f.p = p; p += f.t; });
    colocar();
    return true;
  }

  function andar(dt) {
    const passo = palco.calmo ? 1 : 1 - Math.exp(-dt / 105);
    let vivo = false, p = 0;
    for (let i = 0; i < 3; i++) { const quer = tamanhoDe(i), f = faixas[i]; if (Math.abs(quer - f.t) > 0.4) { f.t += (quer - f.t) * passo; vivo = true; } else f.t = quer; f.p = p; p += f.t; }
    if (vivo) { colocar(); palco.sujar(); }
    const limpar = (i) => { const f = faixas[i]; vivo = true; if (palco.estreito) palco.sujar(0, f.p, palco.W, f.p + f.t); else palco.sujar(f.p, 0, f.p + f.t, palco.H); };
    const pilha = marcas[aparelhos.k][1];
    if (Math.abs(pilha - aparelhos.pilha) > 0.05) { aparelhos.pilha += (pilha - aparelhos.pilha) * (palco.calmo ? 1 : passo * 0.7); limpar(0); } else aparelhos.pilha = pilha;
    if (aberta === 1) {
      const n = D.saidas[elenco.quem];
      let andou = false;
      elenco.foi.forEach((q, i) => { const quer = i < n ? 1 : 0; if (q !== quer) { elenco.foi[i] = palco.calmo ? quer : quer ? Math.min(1, q + dt / (700 + i * 12)) : Math.max(0, q - dt / 500); andou = true; } });
      if (andou) limpar(1);
    }
    if (bola.t >= 0 && bola.t < CONTA) { bola.t = Math.min(CONTA, bola.t + dt); limpar(2); }
    return vivo;
  }

  function chao(p) {
    const { W, H, estreito } = palco;
    faixas.forEach((f, i) => { if (estreito) p.retangulo(0, f.p, W, f.t + 1, CORES[i]); else p.retangulo(f.p, 0, f.t + 1, H, CORES[i]); });
    const { m, topos, base, larg, seco } = medida, topo = topos[1], dentro = (i, x, y, w, h, cor) => { const f = faixas[i], d = p.d; if (estreito) { const y1 = Math.min(f.t, y + h); if (y1 > y) p.retangulo(x, f.p + y, w, y1 - y, cor); } else { const x1 = Math.min(f.t, x + w); if (x1 > x) p.retangulo(f.p + x, y, x1 - x, h, cor); } };
    // jardas do campo e a boca do túnel
    if (!seco[1]) for (let k = 0; k <= 10; k++) dentro(1, m + (larg * 0.86 - m) * k / 10 - 1.5, topo + 6, 3, base - topo + 12, "#fbd367");
    if (!seco[1]) dentro(1, larg * 0.9, topo + 6, larg * 0.1, base - topo + 12, "#3a1b0c");
  }

  function estilo(v, i, e) {
    if (medida.seco[v.f]) { e.sprite = ""; return; } // sem espaço, fica o texto
    const f = faixas[v.f], tam = palco.estreito ? v.b : v.a;
    let a = v.a, b = v.b;
    if (v.f === 0) { const q = faixa(aparelhos.pilha - v.i); if (!q) { e.sprite = v.i < 100 ? "base" : ""; } else { e.sprite = "ficha"; e.ex = e.ey = 0.4 + 0.6 * q; } if (e.sprite === "base") e.ex = e.ey = 0.8; }
    if (v.f === 1) { const q = elenco.foi[v.i]; if (q) { a += (medida.larg * 1.06 - a) * q * q; b += Math.sin(q * 26 + v.i) * 5 * (1 - q); if (q === 1) { a = v.a; b = v.b; e.sprite = "giz"; } } }
    if (v.f === 2) { // as bolas entram uma a uma, com um quique
      const q = faixa((bola.t - v.n / medida.bolas * (CONTA - 260)) / 260);
      if (!q) { e.sprite = ""; return; }
      e.ex = e.ey = q < 0.7 ? q / 0.7 * 1.12 : 1.12 - 0.12 * (q - 0.7) / 0.3;
    }
    const limite = palco.estreito ? b : a;
    if (limite > f.t - v.w * 0.4 || limite < 0) { e.sprite = ""; return; }
    e.ox = (palco.estreito ? a : f.p + a) - v.x; e.oy = (palco.estreito ? f.p + b : b) - v.y;
  }

  function escritos(c) {
    const { estreito } = palco, { m, base, larg, media, seco } = medida, f = faixas[aberta], ox = estreito ? 0 : f.p, oy = estreito ? f.p : 0, corpo = estreito ? 16 : 18;
    if (f.t < tamanhoDe(aberta) * 0.97) return;
    c.save(); c.beginPath(); if (estreito) c.rect(0, f.p, larg, f.t); else c.rect(f.p, 0, f.t, palco.H); c.clip();
    c.font = `700 ${corpo}px Texto, Arial, sans-serif`; c.textBaseline = "middle"; c.textAlign = "left"; c.fillStyle = "#2a120a";
    if (aberta === 0) {
      if (!seco[0]) c.fillRect(ox + m, oy + media - 1.5, larg - m * 2, 3);
      if (!seco[0]) etiqueta(c, "média", ox + larg - m - 52, oy + media, "#2a120a", "#ffe9cf", 1e5, corpo);
      const larguraMarca = (larg - m * 2) / marcas.length;
      marcas.forEach(([nome], k) => { c.fillStyle = k === aparelhos.k ? "#2a120a" : "#b8430f"; c.fillRect(ox + m + k * larguraMarca + 1, oy + base + (estreito ? 8 : 12), larguraMarca - 2, 8); if (k === aparelhos.k) etiqueta(c, nome, faixa(ox + m + (k + 0.5) * larguraMarca, ox + m + 34, ox + larg - m - 40), oy + base + (estreito ? 18 : 28), "#2a120a", "#ffe9cf", 1e5, corpo); });
    }
    if (aberta === 1 && !seco[1]) { c.textAlign = "center"; c.fillStyle = "#fbd367"; c.save(); c.translate(ox + larg * 0.95, oy + (medida.topos[1] + base) / 2); c.rotate(-Math.PI / 2); c.fillText("fora da liga", 0, 0); c.restore(); }
    if (aberta === 2 && !seco[2]) {
      c.fillStyle = "#1c0f0c"; c.fillText(`Recebia: ${virgula(ganha)} milhões`, ox + m, oy + medida.nba.y1);
      c.fillText(`Jogava como quem ganha: ${virgula(vale)} milhões`, ox + m, oy + medida.nba.y2);
    }
    c.restore();
  }

  function mao(x, y, gesto) {
    if (gesto === "sai" || gesto === "solta") return "";
    const i = qual(x, y), f = faixas[i];
    if (i < 0) return "";
    if (i !== aberta) { if (gesto !== "arrasta") abrir(i); return "pointer"; }
    const a = palco.estreito ? x : x - f.p, b = palco.estreito ? y - f.p : y, { m, larg, topos, base } = medida;
    if (b < topos[i] - (palco.estreito ? 8 : 40)) return "";
    if (i === 0) { trocarMarca(Math.floor((a - m) / (larg - m * 2) * marcas.length)); return "ew-resize"; }
    if (i === 1 && gesto === "aperta") trocarElenco(elenco.quem === "reserva" ? "titular" : "reserva");
    if (i === 2 && gesto === "aperta") contar();
    return "pointer";
  }

  artigos.forEach((e, i) => e.querySelector(".aba").addEventListener("click", () => abrir(i)));
  artigos.forEach((e, k) => { e.classList.toggle("aberta", !k); folhas[k].inert = k > 0; });

  const eu = {
    id: "tripla", ancoras: NOMES, rolagem: 1.1, montar, andar, assentar, chao, estilo, escritos, mao,
    get aberta() { return aberta; },
    escolher(nome) { const i = NOMES.indexOf(nome); if (i >= 0) { abrir(i); if (palco.mundo !== eu) assentar(); } },
    entrar() { palco.pedir(); if (aberta === 2) convidar(); },
  };
  return eu;
}
