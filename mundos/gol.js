// Chance de gol: os 37 chutes de Mbappé, de onde saíram. Cada toque joga todos de novo, com a chance de cada um.
import D from "../dados.js";
import { $, COR, acaso, escrever, faixa } from "../comum.js";

const VOO = 620, ESPERA = 42, VOLTA = 520;

export default function gol(palco) {
  const numero = $("#g-numero"), vez = $("#g-vez"), chutes = D.mbappe;
  let campo, jogada = null, jogos = [], tempo = 0, visto = false, contada = false;

  /** O campo visto de cima, com o gol à direita; no celular, meio campo com o gol embaixo. */
  function montar() {
    const { W, H, N, estreito } = palco, vagas = [];
    if (estreito) { const e = W / 80, fundo = H - 20; campo = { e, meio: true, ponto: (x, y) => [y * e, fundo - (120 - x) * e], deitado: false }; } else { const e = Math.max(H / 80, (W - 34) / 117), y0 = (H - 80 * e) / 2, x1 = W - 34; campo = { e, ponto: (x, y) => [x1 - (120 - x) * e, y0 + y * e], deitado: true }; }
    const salto = estreito ? 3 : 1, minimo = estreito ? 74 : 62;
    D.chutes.forEach(([x, y, chance], i) => {
      if (i % salto || x < minimo || vagas.length > N - 60) return;
      const [px, py] = campo.ponto(x, y), t = (estreito ? 5 : 9) + (estreito ? 9 : 15) * Math.sqrt(chance);
      vagas.push({ x: px, y: py, z: 0, w: t, h: t, sprite: "chute2" });
    });
    chutes.forEach(([x, y, , entrou], n) => { const [px, py] = campo.ponto(x, y), t = estreito ? 17 : 29; vagas.push({ n, entrou, x: px, y: py, z: 1e4 + n, w: t, h: t, sprite: entrou ? "entrou" : "bola" }); });
    return vagas;
  }

  function jogar() {
    jogada = chutes.map(([, , chance], n) => { const entra = Math.random() < chance; return { entra, y: entra ? 36.8 + 6.4 * Math.random() : Math.random() < 0.5 ? 40 + (Math.random() < 0.5 ? -1 : 1) * (5.5 + 9 * Math.random()) : 37 + 6 * Math.random(), x: 0, n }; });
    for (const j of jogada) j.x = j.entra ? 121.4 : j.y > 36 && j.y < 44 ? 117.6 : 121;
    tempo = 0; contada = false; escrever(vez, "Nesta simulação"); palco.pedir();
  }
  const chegada = () => VOO + ESPERA * chutes.length, fim = () => chegada() + 500 + VOLTA;
  function andar(dt) {
    if (!jogada || tempo >= fim()) return false;
    tempo = palco.calmo ? fim() : tempo + dt;
    const chegou = jogada.filter((j) => j.entra && tempo >= j.n * ESPERA + VOO).length;
    escrever(numero, chegou);
    if (tempo >= chegada() && !contada) { contada = true; jogos.push(chegou); if (jogos.length > 60) jogos.shift(); }
    palco.sujar();
    return true;
  }
  const voo = (n) => (jogada ? faixa((tempo - n * ESPERA) / VOO) : 0);

  function chao(p) {
    p.camada("gol", (c, W, H) => {
      const { e, ponto, deitado } = campo;
      c.fillStyle = COR.grama; c.fillRect(0, 0, W, H);
      c.fillStyle = "#13924792";
      for (let x = 0; x < 120; x += 12) { const [a, b] = ponto(x, 0), [q, r] = ponto(x + 6, 80); c.fillRect(Math.min(a, q), Math.min(b, r), Math.abs(q - a), Math.abs(r - b)); }
      c.strokeStyle = "#e9f7dd"; c.lineWidth = deitado ? 4 : 2.5;
      const caixa = (x0, y0, x1, y1) => { const [a, b] = ponto(x0, y0), [q, r] = ponto(x1, y1); c.strokeRect(Math.min(a, q), Math.min(b, r), Math.abs(q - a), Math.abs(r - b)); };
      if (!campo.meio || H > 700) caixa(campo.meio ? 60 : 0, 0, 120, 80); caixa(102, 18, 120, 62); caixa(114, 30, 120, 50);
      const arco = (x, y, r, dentro) => { const [a, b] = ponto(x, y); c.save(); if (dentro) { const [m] = ponto(102, 0), [, n] = ponto(102, 0); c.beginPath(); if (deitado) c.rect(0, 0, m, H); else c.rect(0, 0, W, n); c.clip(); } c.beginPath(); c.arc(a, b, r * e, 0, 7); c.stroke(); c.restore(); };
      arco(108, 40, 10, true); if (!campo.meio && !palco.deitado) arco(60, 40, 10);
      if (!campo.meio) caixa(60, 0, 60.01, 80);
      // a rede do gol
      const [a, b] = ponto(120, 36), [q, r] = ponto(122.6, 44), x0 = Math.min(a, q), y0 = Math.min(b, r), lx = Math.abs(q - a), ly = Math.abs(r - b);
      c.fillStyle = "#0c4a26"; c.fillRect(x0, y0, lx, ly); c.lineWidth = 1; c.strokeStyle = "#bfe3c0"; c.beginPath();
      for (let i = 0; i <= lx; i += 6) { c.moveTo(x0 + i, y0); c.lineTo(x0 + i, y0 + ly); } for (let i = 0; i <= ly; i += 6) { c.moveTo(x0, y0 + i); c.lineTo(x0 + lx, y0 + i); } c.stroke();
      c.lineWidth = deitado ? 7 : 4; c.strokeStyle = "#fff"; c.strokeRect(x0, y0, lx, ly);
    });
  }

  function estilo(v, i, e) {
    if (v.n === undefined || !jogada) return;
    // depois do último chute, todas voltam para o lugar de onde saíram; em amarelo, as que entraram
    const j = jogada[v.n], volta = faixa((tempo - chegada() - 500) / VOLTA), t = volta ? 1 - volta : voo(v.n);
    if (!t) { e.sprite = volta && j.entra ? "entrou" : "bola"; return; }
    const [x, y] = campo.ponto(j.x, j.y), q = 1 - (1 - t) ** 2;
    e.ox = (x - v.x) * q; e.oy = (y - v.y) * q - Math.sin(Math.PI * t) * 26;
    e.ex = e.ey = (1 + 0.5 * Math.sin(Math.PI * t)) * (t === 1 ? (j.entra ? 1 : 0.62) : 1);
    e.sprite = j.entra && (t > 0.85 || volta) ? "entrou" : "bola";
  }

  /** Cada Copa rejogada deixa uma bola na coluna do seu número de gols. */
  function escritos(c) {
    if (jogada && tempo >= fim()) {
      c.strokeStyle = "#ffe32e"; c.lineWidth = palco.estreito ? 2 : 3; c.globalAlpha = 0.75; c.beginPath();
      for (const j of jogada) if (j.entra) { const [x, y] = campo.ponto(...chutes[j.n]), [a, b] = campo.ponto(120, j.y); c.moveTo(x, y); c.lineTo(a, b); }
      c.stroke(); c.globalAlpha = 1;
    }
    if (palco.estreito || palco.deitado || palco.H < 620 || !jogos.length) return;
    const { H } = palco, x0 = 44, passo = Math.min(42, palco.W * 0.03), y = H - 34, contas = Array(13).fill(0);
    c.textAlign = "center"; c.textBaseline = "middle"; c.font = "700 17px Texto, Arial, sans-serif";
    for (const n of jogos) { const k = Math.min(12, n), x = x0 + (k + 0.4) * passo, alto = y - 24 - contas[k]++ * 11; if (contas[k] > 9) continue; c.fillStyle = "#fff8d8"; c.strokeStyle = "#0c4a26"; c.lineWidth = 2; c.beginPath(); c.arc(x, alto, 9, 0, 7); c.fill(); c.stroke(); }
    c.textAlign = "left"; c.fillStyle = "#06331a"; c.fillText("gols", x0 + 13.4 * passo, y); c.textAlign = "center";
    for (let k = 0; k <= 12; k++) { c.fillStyle = k === 10 ? "#ffe32e" : "#06331a"; c.fillText(k, x0 + (k + 0.4) * passo, y); }
  }
  function mao(x, y, gesto) { if (gesto === "aperta" && (!jogada || tempo >= fim())) { visto = true; jogar(); } return "pointer"; }
  $("#rejogar").addEventListener("click", () => { visto = true; jogar(); });

  const eu = { id: "gol", ancoras: ["gol"], rolagem: 0.9, montar, andar, chao, estilo, escritos, mao, entrar() { if (!visto) setTimeout(() => palco.mundo === eu && !visto && !jogada && jogar(), palco.calmo ? 0 : 900); } };
  return eu;
}
