// Safra: a mão abre falhas no milharal e a rede neural do projeto refaz a previsão. O lugar da falha importa.
import D from "../dados.js";
import { $, COR, acaso, escrever, faixa, lugarDe, virgula } from "../comum.js";
import { Rede } from "../rede/rede.js";

const MAXIMO = 7; // a base da rede quase não tem campos com mais falhas
const INTEIRO = 6.8; // o campo sem falhas, pela rede

export default function safra(palco) {
  const texto = $("#s-texto"), numero = $("#s-numero"), fonte = $("#s-fonte");
  let campo, caiu, falhas = [], mostrado = INTEIRO, quer = INTEIRO, visto = false, demonstrando = false;
  const responder = (colheita) => { quer = colheita; palco.pedir(); };
  // sem a rede, o número volta a ser a média da base, e o texto diz isso
  const rede = new Rede(responder, () => { rede.muda = true; escrever(fonte, "Média dos talhões da base com esse número de falhas."); prever(); });

  /** Fileiras de milho em perspectiva. A altura de cada pé é a colheita média de um décimo dos talhões. */
  function montar() {
    const { W, H, N, estreito, deitado, baixo } = palco, compacto = estreito || deitado;
    const topo = deitado ? 0.67 : baixo ? 0.55 : 0.52, y0 = estreito ? Math.max(H * 0.56, lugarDe($(".safra .gigante")).y1 + 14) : H * topo, y1 = H * 1.03, fileiras = compacto ? 13 : 19, vagas = [];
    const escala = (f) => 0.6 + 1.9 * f ** 1.5, es = Array.from({ length: fileiras }, (_, r) => escala(r / (fileiras - 1)));
    const pesos = es.reduce((s, e) => s + 1 / e, 0), soma = es.reduce((a, b) => a + b), chaos = [];
    let y = 0;
    es.forEach((e, r) => {
      const n = Math.floor((compacto ? Math.min(N * 0.95, W * 2.9) : N * 0.66) / pesos / e), passo = W / n;
      y += e / soma * (y1 - y0); chaos.push(y0 + y);
      for (let c = 0; c < n; c++) {
        const k = vagas.length, colheita = D.milho.decimos[Math.floor(acaso(k) * 10)], h = (compacto ? 24 : 29) * e * (0.42 + 0.62 * colheita / 7.4), base = y0 + y + (acaso(k + 9) - 0.5) * 3;
        vagas.push({ x: (c + 0.5 + (r % 2) * 0.35) * passo + (acaso(k + 5) - 0.5) * passo * 0.3, y: base - h / 2, z: base, w: h * 0.62, h, sprite: acaso(k + 3) > 0.45 ? "milho" : "milho2" });
      }
    });
    campo = { y0, y1, chaos };
    caiu = new Float32Array(N); falhas = [];
    return vagas;
  }

  const raio = (y) => (palco.estreito ? 46 : palco.deitado ? 58 : 100) * (0.65 + 0.75 * faixa((y - campo.y0) / (campo.y1 - campo.y0)));
  /** O ponto da tela no mapa de 16 por 16 que a rede lê: as fileiras do fundo são as primeiras linhas. */
  function noMapa({ x, y }) {
    let r = campo.chaos.findIndex((c) => c >= y);
    if (r < 0) r = campo.chaos.length - 1;
    return [r / (campo.chaos.length - 1) * 15, faixa(x / palco.W) * 15];
  }

  function falhar(x, y) {
    if (y < campo.y0 + 14 || y > palco.H || x < 0 || x > palco.W) return;
    const r = raio(y);
    if (falhas.some((f) => Math.hypot(f.x - x, (f.y - y) * 2) < (f.r + r) * 0.98)) return;
    falhas.push({ x, y, r, t: 0 });
    if (falhas.length > MAXIMO) falhas.shift();
    prever();
  }
  function prever() {
    const n = falhas.length;
    texto.innerHTML = `Toneladas de milho por hectare,<br> ${n === 0 ? "campo sem falhas" : n === 1 ? "1 falha aberta" : `${n} falhas abertas`}`;
    if (rede.muda) responder(D.milho.falhas[Math.min(5, n)]); else rede.prever(falhas.map(noMapa));
    palco.pedir();
  }
  const replantar = () => { falhas = []; prever(); };
  $("#replantar").addEventListener("click", replantar);
  $("#falhar").addEventListener("click", () => {
    for (let k = 0, n = falhas.length; k < 60 && falhas.length === n; k++) falhar(palco.W * (0.08 + 0.84 * Math.random()), campo.y0 + (campo.y1 - campo.y0) * (0.25 + 0.6 * Math.random()));
  });

  function andar(dt) {
    const passo = palco.calmo ? 1 : 1 - Math.exp(-dt / 95), { vistas, x, h, w, vagas } = eu.marcas;
    let vivo = false, x0 = 1e9, x1 = -1e9, y0 = 1e9;
    const incluir = (a, b, c) => { vivo = true; x0 = Math.min(x0, a); x1 = Math.max(x1, b); y0 = Math.min(y0, c); };
    for (const f of falhas) if (f.t < 1) { f.t = palco.calmo ? 1 : Math.min(1, f.t + dt / 260); incluir(f.x - f.r, f.x + f.r, f.y - f.r); }
    for (const i of vistas) {
      const v = vagas[i];
      let alvo = 0;
      for (const f of falhas) { const dx = (x[i] - f.x) / f.r, dy = (v.z - h[i] * 0.42 - f.y) / (f.r * 0.62); if (dx * dx + dy * dy < f.t) { alvo = 1; break; } }
      if (alvo === caiu[i]) continue;
      caiu[i] += (alvo - caiu[i]) * passo;
      if (Math.abs(alvo - caiu[i]) < 0.01) caiu[i] = alvo;
      incluir(x[i] - w[i], x[i] + w[i], v.z - h[i] * 1.2);
    }
    // só o pedaço do campo em volta do que mexeu
    if (vivo) palco.sujar(x0 - 110, y0 - 60, x1 + 110, palco.H);
    if (Math.abs(quer - mostrado) > 0.004) { mostrado += (quer - mostrado) * (palco.calmo ? 1 : passo * 0.6); vivo = true; } else mostrado = quer;
    escrever(numero, virgula(mostrado));
    return vivo;
  }

  function chao(p) {
    p.retangulo(0, 0, palco.W, palco.H, COR.mata);
    for (const f of falhas) { p.elipse(f.x, f.y, f.r * f.t, f.r * 0.6 * f.t, "#4b2d14"); p.elipse(f.x, f.y + f.r * 0.04, f.r * 0.93 * f.t, f.r * 0.53 * f.t, "#7a4a22"); }
  }

  function estilo(v, i, e) {
    const q = caiu[i];
    if (q < 0.02) return;
    if (q > 0.5) { e.sprite = "toco"; e.ey = 0.15 + 0.6 * (q - 0.5) * 2; } else e.ey = 1 - q * 1.7;
    e.oy = v.h * (1 - e.ey) / 2;
  }

  function mao(x, y, gesto) {
    if (gesto === "aperta" || gesto === "arrasta") { visto = true; falhar(x, y); }
    return y > campo.y0 ? "crosshair" : "";
  }

  const eu = {
    id: "safra", ancoras: ["safra"], rolagem: 0.95, montar, andar, chao, estilo, mao,
    aproximar: () => rede.carregar(),
    entrar() {
      rede.carregar(); prever();
      if (visto || demonstrando) return;
      demonstrando = true;
      // a primeira falha se abre sozinha, para mostrar o que a mão faz
      setTimeout(() => { if (!visto && palco.mundo === eu && !falhas.length) falhar(palco.W * 0.58, campo.y0 + (campo.y1 - campo.y0) * 0.5); }, palco.calmo ? 0 : 700);
    },
  };
  return eu;
}
