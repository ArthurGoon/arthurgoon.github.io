// As letras do nome, descritas em células, e as marcas de cada mundo, desenhadas em código.

const dentro = (x, y, x0, y0, x1, y1, r) => {
  if (x < x0 || x > x1 || y < y0 || y > y1) return false;
  const dx = Math.max(x0 + r - x, 0, x - x1 + r), dy = Math.max(y0 + r - y, 0, y - y1 + r);
  return dx * dx + dy * dy <= r * r;
};
const anel = (x, y, x0, y0, x1, y1, s, q, r) => dentro(x, y, x0, y0, x1, y1, r) && !dentro(x, y, x0 + s, y0 + q, x1 - s, y1 - q, Math.max(0, r - Math.min(s, q)));

/** Diz se a célula (x, y) faz parte da letra, em uma grade de C colunas por R linhas com traço de s por q células. */
export function naLetra(letra, x, y, C, R, s, q) {
  const r = C * 0.34, meio = Math.round(R * 0.5);
  switch (letra) {
    case "A": return anel(x, y, 0, 0, C, R * 2, s, q, r) || (y > R * 0.56 && y < R * 0.56 + q && x > s && x < C - s);
    case "R": {
      const fim = meio + q / 2;
      if (x < s) return true;
      if (y < fim) return dentro(x, y, -C, 0, C, fim, r) && !dentro(x, y, s, q, C - s, fim - q, r * 0.4);
      const eixo = C * 0.42 + (C - s - C * 0.42) * Math.min(1, (y - fim) / (R - fim) * 1.15);
      return x > eixo && x < eixo + s;
    }
    case "T": return y < q || Math.abs(x - C / 2) < s / 2 + 0.01;
    case "H": return x < s || x > C - s || Math.abs(y - R / 2) < q / 2;
    case "U": return anel(x, y, 0, -R, C, R, s, q, r);
    case "G": return (anel(x, y, 0, 0, C, R, s, q, r) && !(x > C / 2 && y > R * 0.3 && y < meio)) || (y >= meio && y < meio + q * 0.8 && x > C * 0.5 && x < C);
    case "O": return anel(x, y, 0, 0, C, R, s, q, r);
    case "N": {
      const eixo = (C - s * 1.15) * (y / R);
      return x < s || x > C - s || (x > eixo && x < eixo + s * 1.15);
    }
  }
}

const caixa = (c, x, y, w, h, r = 0) => { c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
const bola = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, 7); };

// Cada marca é desenhada em uma caixa de 100 de altura; `l` é a largura dela.
const janela = (vidro, caixilho) => ({ l: 72, d(c) {
  c.fillStyle = vidro; caixa(c, 2, 2, 68, 96);
  if (caixilho) { c.fillStyle = caixilho; c.fillRect(32, 2, 7, 96); c.fillRect(2, 42, 68, 7); }
} });
const pe = (folha, luz, espiga) => ({ l: 76, d(c) {
  c.lineCap = "round"; c.strokeStyle = folha; c.lineWidth = 8;
  c.beginPath(); c.moveTo(38, 100); c.lineTo(38, 18); c.stroke();
  c.fillStyle = folha;
  const f = (y, lado, alt) => { c.beginPath(); c.moveTo(38, y); c.quadraticCurveTo(38 + lado * 22, y - alt * 1.5, 38 + lado * 37, y - alt * 0.35); c.quadraticCurveTo(38 + lado * 18, y - alt * 0.65, 38, y + 13); c.fill(); };
  f(86, -1, 30); f(74, 1, 32); f(50, -1, 28);
  c.fillStyle = luz; f(58, 1, 30); f(34, -1, 22); f(30, 1, 20);
  if (espiga) { c.fillStyle = espiga; c.beginPath(); c.ellipse(38, 14, 7, 14, 0, 0, 7); c.fill(); }
} });
const toco = (cor) => ({ l: 76, d(c) { c.strokeStyle = cor; c.lineWidth = 9; c.lineCap = "round"; c.beginPath(); c.moveTo(38, 100); c.lineTo(36, 74); c.moveTo(38, 96); c.lineTo(58, 82); c.stroke(); } });
const pessoa = (roupa, pele, calca = roupa) => ({ l: 44, d(c) {
  c.fillStyle = pele; bola(c, 22, 12, 11); c.fill();
  c.fillStyle = roupa; caixa(c, 4, 25, 36, 40, 12); caixa(c, 3, 34, 9, 34, 4); caixa(c, 32, 34, 9, 34, 4);
  c.fillStyle = calca; caixa(c, 10, 54, 11, 46, 3); caixa(c, 23, 54, 11, 46, 3);
} });
const linha = (realce, tinta) => ({ l: 100, d(c) {
  if (realce) { c.fillStyle = realce; c.beginPath(); c.moveTo(0, 14); c.lineTo(100, 6); c.lineTo(98, 90); c.lineTo(3, 96); c.fill(); }
  c.fillStyle = tinta; c.fillRect(8, 28, 84, realce ? 17 : 13); c.fillRect(8, 60, realce ? 58 : 50, realce ? 17 : 13);
} });
const bolaCheia = (cor, borda) => ({ l: 100, d(c) { c.fillStyle = cor; bola(c, 50, 50, 45); c.fill(); if (borda) { c.strokeStyle = borda; c.lineWidth = 9; c.stroke(); } } });
const argola = (cor) => ({ l: 100, d(c) { c.strokeStyle = cor; c.lineWidth = 11; bola(c, 50, 50, 34); c.stroke(); } });
const aparelho = (corpo, visor) => ({ l: 58, d(c) { c.fillStyle = corpo; caixa(c, 2, 2, 54, 96, 11); if (visor) { c.fillStyle = visor; caixa(c, 9, 13, 40, 66, 3); bola(c, 29, 89, 5); c.fill(); } } });
const xis = (cor, g) => ({ l: 100, d(c) { c.strokeStyle = cor; c.lineWidth = g; c.beginPath(); c.moveTo(16, 16); c.lineTo(84, 84); c.moveTo(84, 16); c.lineTo(16, 84); c.stroke(); } });
const basquete = (cor, risco) => ({ l: 100, d(c) {
  c.fillStyle = cor; bola(c, 50, 50, 47); c.fill(); c.save(); c.clip(); c.strokeStyle = risco; c.lineWidth = 7;
  c.beginPath(); c.moveTo(0, 50); c.lineTo(100, 50); c.moveTo(50, 0); c.lineTo(50, 100); c.stroke();
  bola(c, -8, 50, 38); c.stroke(); bola(c, 108, 50, 38); c.stroke(); c.restore();
} });
const vida = (vidro, sombra, tipo) => ({ l: 72, d(c) {
  c.fillStyle = vidro; caixa(c, 2, 2, 68, 96); c.fillStyle = sombra;
  if (tipo === "cortina") { c.beginPath(); c.moveTo(2, 2); c.lineTo(30, 2); c.quadraticCurveTo(26, 54, 2, 70); c.moveTo(70, 2); c.lineTo(42, 2); c.quadraticCurveTo(46, 54, 70, 70); c.fill(); }
  if (tipo === "planta") { caixa(c, 24, 76, 24, 22); c.beginPath(); c.ellipse(26, 56, 9, 24, -0.5, 0, 7); c.ellipse(46, 56, 9, 24, 0.5, 0, 7); c.ellipse(36, 48, 8, 28, 0, 0, 7); c.fill(); }
  if (tipo === "gato") { c.beginPath(); c.ellipse(34, 82, 17, 20, 0, 0, 7); bola2(c, 38, 56, 12); c.moveTo(27, 52); c.lineTo(28, 34); c.lineTo(37, 46); c.moveTo(40, 45); c.lineTo(50, 34); c.lineTo(50, 54); c.fill(); }
  if (tipo === "estante") { c.fillRect(2, 32, 68, 6); c.fillRect(2, 66, 68, 6); for (let i = 0; i < 6; i++) { c.fillRect(8 + i * 10, 10 + i % 3 * 5, 6, 22 - i % 3 * 5); c.fillRect(8 + i * 10, 44 + i % 2 * 6, 6, 22 - i % 2 * 6); } }
} });
const bola2 = (c, x, y, r) => { c.moveTo(x + r, y); c.arc(x, y, r, 0, 7); };
const gente = (roupa, pele, calca, cabelo, saia) => ({ l: 46, d(c) {
  c.fillStyle = pele; bola(c, 23, 12, 10); c.fill(); caixa(c, 19, 18, 8, 10);
  if (cabelo) { c.fillStyle = cabelo; c.beginPath(); c.arc(23, 11, 11, Math.PI * 0.95, Math.PI * 2.05); c.fill(); if (saia) { caixa(c, 11, 9, 5, 17, 2); caixa(c, 30, 9, 5, 17, 2); } }
  c.fillStyle = calca; caixa(c, 12, 54, 10, 46, 3); caixa(c, 24, 54, 10, 46, 3);
  c.fillStyle = roupa; caixa(c, 7, 25, 32, saia ? 46 : 36, 9); caixa(c, 3, 27, 8, 36, 4); caixa(c, 35, 27, 8, 36, 4);
} });
/** Pedaço de uma barra do código de barras: empilhado sem vão, vira uma barra só. */
const tira = (cor) => ({ l: 40, d(c) { c.fillStyle = cor; c.fillRect(0, 0, 40, 100); } });
/** Larguras das colunas da letra feita de código de barras. */
export const LISTRA = [0.95, 0.42, 0.7, 0.3, 0.85, 0.5, 0.3, 0.9, 0.55, 0.36, 0.75];
const barra = (cor) => ({ l: 62, d(c) { c.fillStyle = cor; c.fillRect(3, 3, 56, 94); } });

export const MARCAS = {
  acesa: janela("#ffb62e", "#8a4a16"), vidro: janela("#ffb62e"), apagada: janela("#4b2c21"), penumbra: janela("#6b4029"), penumbra2: janela("#7f4d2d"), trocada: janela("#a63a26"), conferida: janela("#ff8f52"), aviso: janela("#fff3e0"),
  milho: pe("#6f9f35", "#d5e85a", "#f5c542"), milho2: pe("#4f8430", "#a9c944", "#e9b63a"), muda: pe("#34693b", "#3e7844"), toco: toco("#a97b45"),
  doente: pessoa("#7b1437", "#5c0f2a", "#4d0d23"), doente2: pessoa("#9c2148", "#6b1230", "#5c0f2a"), viva: pessoa("#fff6f2", "#d98d8c", "#e9a5a3"), viva2: pessoa("#fbe3df", "#c97a7c", "#dc9492"), vulto: pessoa("#e5a19f", "#e5a19f"),
  realce: linha("#ffe100", "#161210"), texto: linha(null, "#b9beb8"),
  gol: bolaCheia("#ffe32e", "#0c4a26"), chute: argola("#5cc07f"),
  celular: aparelho("#2a120a", "#ffe9cf"), contorno: aparelho("#d8531b"),
  xis: xis("#3a1b0c", 25), xis2: xis("#d99a10", 13),
  cesta: basquete("#e0561b", "#4d1a08"), marca: argola("#84c3af"),
  cortina: vida("#f0a030", "#a8551c", "cortina"), planta: vida("#ffc04a", "#4c5a1e", "planta"), gato: vida("#ffb23a", "#3a1a10", "gato"), estante: vida("#e08c2c", "#7a3a14", "estante"), letreiro: janela("#ffd25e"), novo: janela("#fff3e0"), escura: janela("#3a211a"),
  viva3: gente("#fff6f2", "#c77f72", "#d98d8c", "#7b4038"), viva4: gente("#ffe9e2", "#e0a08f", "#cf7f80", "#a3584c", true), viva5: gente("#fffaf7", "#9c5a4c", "#e09c99", "#4d241d"), viva6: gente("#fbdcd6", "#d9917f", "#c67375", "#5c2c24", true),
  morta3: gente("#7b1437", "#5c0f2a", "#4d0d23", "#3b0a1b"), morta4: gente("#8c1a40", "#641130", "#560e28", "#420b1e", true), morta5: gente("#6e1131", "#540d26", "#450b1f", "#360818"), morta6: gente("#9c2148", "#6b1230", "#5c0f2a", "#480c20", true),
  palavra: { l: 300, d(c) { c.fillStyle = "#b7bdb6"; caixa(c, 0, 8, 300, 84); } }, achada: { l: 300, d(c) { c.fillStyle = "#ffe100"; caixa(c, 0, 0, 300, 100); } },
  chute2: argola("#4dc07c"), bola: bolaCheia("#fff8d8", "#0c4a26"), entrou: bolaCheia("#ffe32e", "#0c4a26"),
  ficha: aparelho("#2a120a", "#ffe9cf"), base: aparelho("#c94d17", "#e25d22"), campo: xis("#3a1b0c", 22), giz: xis("#e0a313", 12), aro: argola("#7fbfab"),
  ponto: bolaCheia("#fff3e0"), quadrado: barra("#1c0f0c"), triangulo: { l: 100, d(c) { c.fillStyle = "#ffd25e"; c.beginPath(); c.moveTo(50, 8); c.lineTo(96, 90); c.lineTo(4, 90); c.fill(); } }, fala: { l: 300, d(c) { c.fillStyle = "#fff3e0"; caixa(c, 0, 8, 300, 84); } }, fala2: { l: 300, d(c) { c.fillStyle = "#1c0f0c"; caixa(c, 0, 8, 300, 84); } },
  risca: tira("#111312"), risca0: tira("#dfe3e1"), atraso: tira("#d0021b"),
};
