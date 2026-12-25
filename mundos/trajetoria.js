// Trajetória: as marcas soltas entram de um lado e atravessam as quatro áreas. É desenho do trabalho, não gráfico: não há escala nem número.
import { COR, acaso, faixa, suave } from "../comum.js";

const TIPOS = ["ponto", "quadrado", "triangulo"], ANDARES = 12;
/** Alturas de enfeite do painel. */
const BARRAS = [0.42, 0.75, 0.5, 0.92, 0.67, 1, 0.58, 0.83, 0.42, 0.67, 1, 0.75, 0.5, 0.92];
/** A curva que separa os dois grupos, de -1 a 1. */
const curva = (u) => 0.42 * Math.sin(u * 5.2 + 0.5);

export default function trajetoria(palco) {
  const passos = [...document.querySelectorAll("[data-passo]")], cena = document.querySelector(".cena.trajetoria"), base = document.querySelector(".base"), lista = document.querySelector(".passos"), hoje = document.querySelector("#hoje");
  const peso = [0, 0, 1]; // painel, separação, linha inteira
  let faixaDe, estado = 2, corrida = 0, folego = 0, roteiro = [], visto = false;

  function montar() {
    const { W, H, estreito, deitado, baixo } = palco, vagas = [], n = estreito ? 330 : 760;
    // no celular a base em Estatística e os três passos descem para a parte da página que rola
    if (estreito || deitado) { if (lista.parentNode !== hoje) hoje.append(lista, base); } else if (lista.parentNode !== cena) { cena.querySelector(".topo").after(lista); cena.append(base); }
    const lado = deitado ? H * 0.36 : baixo ? Math.max(H * 0.445, 282) : Math.max(H * 0.39, 322);
    const fino = estreito && (H <= 620 || W <= 340); // tela muito pequena: a linha vira uma margem e o texto fica com o espaço
    faixaDe = estreito ? { em: fino ? 162 : Math.max(H * 0.235, 176), ate: H, lado: 18, largo: fino ? 26 : W * 0.27, pe: true } : { em: 0, ate: W, lado, largo: H * (deitado ? 0.58 : baixo ? 0.65 : 0.675) - lado, pe: false };
    const t = estreito ? 11 : Math.min(17, H * 0.02);
    for (let i = 0; i < n; i++) {
      const v = { i, u0: (i + acaso(i)) / n, r: acaso(i + 31), s: acaso(i + 77), tipo: Math.floor(acaso(i + 5) * 3), w: t, h: t, sprite: "ponto", estica: true, l: i % ANDARES, linha: Math.floor(i / 4) % 6, palavra: i % 4 === 0 };
      const [x, y] = lugar(v); Object.assign(v, { x, y });
      vagas.push(v);
    }
    return vagas;
  }

  /** Quanto cada trecho manda em u, de 0 a 1, com uma transição curta entre eles. */
  const trecho = (u, k) => faixa((u - k * 0.25) / 0.05 + 0.5) - faixa((u - (k + 1) * 0.25) / 0.05 + 0.5) * (k < 3);
  const painel = (v, u, quantas) => 1 - 2 * BARRAS[Math.min(quantas - 1, Math.floor(u * quantas))] * (v.l + 0.5) / ANDARES;
  /** Junta as marcas em duas fileiras por barra, com um vão entre as barras. */
  const alinhar = (u, quantas) => { const q = u * quantas, b = Math.min(quantas - 1, Math.floor(q)); return (b + 0.3 + 0.38 * (q - b >= 0.5)) / quantas; };
  const separa = (v, u) => { const lado = v.tipo === 1 ? 1 : -1, c = curva(u); return c + lado * (0.14 + (lado > 0 ? 0.86 - c : 0.86 + c) * v.r); };
  /** Posição da marca: u anda ao longo da linha e d, de -1 a 1, atravessa. */
  function lugar(v) {
    const u = (v.u0 + corrida) % 1, geral = faixaDe.pe ? 9 : 14, seis = faixaDe.pe ? 4 : 6;
    const solto = (v.r * 2 - 1) * (1.05 - 0.2 * u) + 0.12 * Math.sin(corrida * 60 + v.i), fila = (v.l + 0.5) / ANDARES * 1.8 - 0.9, junta = suave(faixa(u / 0.23));
    const bruto = solto * (1 - junta) + fila * junta, meio = faixa((u - 0.25) / 0.25), perto = faixa((u - 0.5) / 0.25), linha = (v.linha + 0.5) / 6 * 1.8 - 0.9;
    const inteira = bruto * trecho(u, 0) + painel(v, meio * 0.999, seis) * trecho(u, 1) + separa(v, perto) * trecho(u, 2) + linha * trecho(u, 3);
    const d = peso[0] * painel(v, u * 0.999, geral) + peso[1] * separa(v, u) + peso[2] * inteira;
    v.u = u;
    const p1 = peso[2] * trecho(u, 1), reta = u + peso[0] * (alinhar(u * 0.999, geral) - u) + p1 * (0.25 + 0.25 * alinhar(meio * 0.999, seis) - u);
    const ao = faixaDe.em + (faixaDe.ate - faixaDe.em) * reta, de = faixaDe.lado + faixaDe.largo * (d + 1) / 2;
    return faixaDe.pe ? [de, ao] : [ao, de];
  }

  function mostrar(k) { estado = k; passos.forEach((b, i) => { b.setAttribute("aria-pressed", i === k); }); folego = 9000; palco.pedir(); }
  passos.forEach((b, i) => { b.addEventListener("click", () => { visto = true; roteiro = []; mostrar(i); }); b.addEventListener("pointerenter", (ev) => { if (ev.pointerType === "mouse" && palco.mundo === eu && !palco.passagem && !palco.estreito) { roteiro = []; mostrar(i); } }); });

  function andar(dt) {
    if (roteiro.length) { roteiro[0].em -= dt; if (roteiro[0].em <= 0) mostrar(roteiro.shift().k); }
    let vivo = roteiro.length > 0;
    const passo = palco.calmo ? 1 : 1 - Math.exp(-dt / 190);
    peso.forEach((v, k) => { const quer = k === estado ? 1 : 0; if (Math.abs(quer - v) > 0.004) { peso[k] += (quer - v) * passo; vivo = true; } else peso[k] = quer; });
    // a linha anda por um tempo e descansa, para não gastar a bateria de quem está lendo
    if (folego > 0 && !palco.calmo) { folego -= dt; corrida += dt / 26000 * faixa(folego / 1500); vivo = true; }
    if (!vivo) return false;
    if (faixaDe.pe) palco.sujar(0, faixaDe.em - 20, faixaDe.lado + faixaDe.largo + 40, palco.H); else palco.sujar(0, faixaDe.lado - 30, palco.W, faixaDe.lado + faixaDe.largo + 30);
    return true;
  }

  const chao = (p) => p.retangulo(0, 0, palco.W, palco.H, COR.tomate);
  function estilo(v, i, e) {
    const [x, y] = lugar(v), u = v.u, fala = faixa((u - 0.74) / 0.03) * peso[2], separada = peso[1] + peso[2] * faixa((u - 0.5) / 0.04);
    e.ox = x - v.x; e.oy = y - v.y;
    e.sprite = separada > 0.5 ? (v.tipo === 1 ? "quadrado" : "ponto") : TIPOS[v.tipo];
    if (fala > 0.5) { e.sprite = v.palavra ? (v.tipo === 1 ? "fala2" : "fala") : ""; e.ex = faixaDe.pe ? 1.5 : 1.2 + 1.1 * v.s; e.ey = 0.8; }
    const borda = faixa(u / 0.02) * faixa((1 - u) / 0.02);
    e.ex *= borda; e.ey *= borda;
  }
  function escritos(c) {
    const forca = Math.max(peso[1], peso[2]), { em, ate, lado, largo, pe } = faixaDe;
    if (forca < 0.05) return;
    c.strokeStyle = COR.claro; c.globalAlpha = forca; c.lineWidth = palco.estreito ? 3 : 5; c.lineCap = "round"; c.beginPath();
    const de = 0.5 * peso[2] + 0.02, a = 1 - 0.26 * peso[2];
    for (let k = 0; k <= 40; k++) { const q = k / 40, u = de + (a - de) * q, d = curva(q), ao = em + (ate - em) * u, tr = lado + largo * (d + 1) / 2; if (pe) c.lineTo(tr, ao); else c.lineTo(ao, tr); }
    c.stroke(); c.globalAlpha = 1;
  }

  const eu = {
    id: "trajetoria", ancoras: ["trajetoria"], rolagem: 0.5, montar, andar, chao, estilo, escritos,
    entrar() {
      if (palco.calmo) return mostrar(2);
      if (visto) return mostrar(estado);
      visto = true;
      mostrar(2);
      if (!palco.estreito) roteiro = [{ em: 1500, k: 0 }, { em: 1900, k: 1 }, { em: 2100, k: 2 }];
    },
  };
  return eu;
}
