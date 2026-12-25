// Sobrevida: cem pessoas. A régua embaixo escolhe a idade, e em vinho ficam as que morrem em 28 dias.
import D from "../dados.js";
import { $, COR, acaso, escrever, faixa, lugarDe } from "../comum.js";

const IDADES = D.idades, VIVAS = ["viva3", "viva4", "viva5", "viva6"], MORTAS = ["morta3", "morta4", "morta5", "morta6"];
const quantos = (g) => Math.round(IDADES[g][2] * 100);

export default function sobrevida(palco) {
  const cena = document.querySelector(".cena.sobrevida"), numero = $("#m-numero"), texto = $("#m-texto"), controle = $("#idade");
  let g = 9, regua, mortos = quantos(9), virada = new Float32Array(100), realce = new Float32Array(IDADES.length);

  function montar() {
    const { W, H, estreito, deitado, baixo } = palco, linhas = estreito ? (H < 620 ? 3 : 5) : deitado ? 2 : 4, cols = 100 / linhas;
    // no celular as pessoas ocupam o que sobra entre o texto e o número grande
    const topo = estreito ? lugarDe(cena.querySelector(".pe")).y1 + 10 : H * (deitado ? 0.38 : baixo ? (H < 620 ? 0.455 : 0.42) : 0.36), fundo = estreito ? lugarDe(cena.querySelector(".gigante")).y0 - 8 : H * 0.74, h = Math.max(1, fundo - topo) / (1 + (linhas - 1) * 0.46), margem = estreito ? 14 : W * 0.03, passo = (W - margem * 2) / (cols + 0.5), vagas = [];
    // quem morre primeiro na conta é sorteado uma vez só: a mesma pessoa muda de cor quando a idade sobe
    const fila = Array.from({ length: 100 }, (_, i) => i).sort((a, b) => acaso(a * 3 + 1) - acaso(b * 3 + 1)), vez = [];
    fila.forEach((pessoa, n) => { vez[pessoa] = n; });
    for (let i = 0; i < 100; i++) {
      const r = Math.floor(i / cols), c = i % cols, alto = h * (0.9 + 0.13 * acaso(i + 50)), pe = topo + h + r * h * 0.46;
      vagas.push({ n: vez[i], tipo: Math.floor(acaso(i + 11) * 4), x: margem + (c + 0.5 + (r % 2) * 0.5) * passo + (acaso(i + 70) - 0.5) * passo * 0.16, y: pe - alto / 2, z: pe, w: alto * 0.46, h: alto, sprite: "viva3" });
    }
    const x0 = estreito ? 14 : W * 0.31, x1 = W - (estreito ? 14 : W * 0.03);
    regua = { x0, x1, larg: (x1 - x0) / IDADES.length, y1: H - (estreito ? 34 : 40), alto: H * (estreito ? 0.075 : 0.1), topo, fundo };
    vagas.forEach((v) => { virada[v.n] = v.n < mortos ? 1 : 0; });
    realce.fill(0); realce[g] = 1;
    return vagas;
  }

  function escolher(novo) {
    novo = faixa(novo, 0, IDADES.length - 1);
    if (novo === g) return;
    g = novo; mortos = quantos(g);
    const fala = `de ${IDADES[g][0]} a ${IDADES[g][0] + 4} anos`;
    escrever(texto, fala); escrever(numero, mortos);
    controle.value = g; controle.setAttribute("aria-valuetext", `${fala}: ${mortos} de cada 100`);
    palco.pedir();
  }
  controle.addEventListener("input", () => escolher(+controle.value));

  function andar(dt) {
    let vivo = false;
    const passo = palco.calmo ? 1 : dt / 340;
    for (let n = 0; n < 100; n++) { const quer = n < mortos ? 1 : 0; if (virada[n] !== quer) { virada[n] = quer ? Math.min(1, virada[n] + passo) : Math.max(0, virada[n] - passo); vivo = true; } }
    if (vivo) palco.sujar(0, regua.topo - 30, palco.W, regua.fundo + 12);
    let mexeu = false;
    realce.forEach((v, i) => { const quer = i === g ? 1 : 0; if (v !== quer) { realce[i] = Math.abs(quer - v) < 0.02 ? quer : v + (quer - v) * (palco.calmo ? 1 : 1 - Math.exp(-dt / 70)); mexeu = true; } });
    if (mexeu) palco.sujar(regua.x0 - 20, regua.fundo, palco.W, palco.H);
    return vivo || mexeu;
  }

  function chao(p) {
    p.retangulo(0, 0, palco.W, palco.H, COR.rosa);
    IDADES.forEach(([, , morte], i) => {
      const alto = regua.alto * morte / IDADES.at(-1)[2], x = regua.x0 + i * regua.larg, cor = realce[i] > 0.5 ? "#7b1437" : "#dc8f94", sobe = realce[i] * 10;
      p.retangulo(x + 2, regua.y1 - alto - sobe, regua.larg - 4, alto + sobe, cor);
    });
  }
  function estilo(v, i, e) {
    const q = virada[v.n];
    e.sprite = (q >= 0.5 ? MORTAS : VIVAS)[v.tipo];
    if (q > 0 && q < 1) { e.ex = Math.abs(1 - 2 * q) * 0.92 + 0.08; e.ey = 1 + 0.08 * Math.sin(Math.PI * q); e.oy = -v.h * 0.04 * Math.sin(Math.PI * q); }
  }
  function escritos(c) {
    const pular = palco.estreito ? 2 : 1;
    c.textBaseline = "middle"; c.textAlign = "center";
    IDADES.forEach(([de], i) => {
      if (i % pular && i !== g || (pular > 1 && Math.abs(i - g) === 1)) return;
      c.font = `700 ${i === g ? 20 : 17}px Texto, Arial, sans-serif`; c.fillStyle = i === g ? "#7b1437" : "#6b2a38";
      c.fillText(de, regua.x0 + (i + 0.5) * regua.larg, regua.y1 + 19);
    });
  }
  function mao(x, y, gesto) {
    const perto = y > regua.fundo && x > regua.x0 - 10;
    if (gesto !== "sai" && gesto !== "solta" && (perto || (gesto !== "passa" && y > regua.topo))) escolher(Math.floor((x - regua.x0) / regua.larg));
    return perto ? "ew-resize" : "";
  }

  return { id: "sobrevida", ancoras: ["sobrevida"], rolagem: 0.9, montar, andar, chao, estilo, escritos, mao };
}
