// O que todos os mundos usam.
export const $ = (seletor) => document.querySelector(seletor);

export const COR = { noite: "#2b1813", mata: "#1f4a2a", rosa: "#f3b9b7", papel: "#dde0dc", grama: "#159a4c", laranja: "#f2672a", ouro: "#f5b921", menta: "#a9dccb", tomate: "#e2452e", boleto: "#ffffff", tinta: "#1c0f0c", claro: "#fff3e0" };

/** Sorteio que dá sempre o mesmo valor para o mesmo n: a cena sai igual em toda visita. */
export const acaso = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
export const faixa = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const suave = (t) => t * t * (3 - 2 * t);
export const virgula = (v, casas = 1) => v.toFixed(casas).replace(".", ",");
/** Troca o texto só quando ele muda. */
export const escrever = (e, texto) => { if (e.textContent !== String(texto)) e.textContent = texto; };

/** Etiqueta com fundo, centrada em x e presa dentro da tela. */
export function etiqueta(c, texto, x, y, fundo, cor, W, corpo = 18) {
  c.font = `700 ${corpo}px Texto, Arial, sans-serif`; c.textBaseline = "middle"; c.textAlign = "left";
  const w = c.measureText(texto).width + corpo, px = faixa(x - w / 2, 4, W - w - 4);
  c.fillStyle = fundo; c.fillRect(px, y - corpo * 0.85, w, corpo * 1.7);
  c.fillStyle = cor; c.fillText(texto, px + corpo / 2, y + 1);
}

/** Posição de um bloco de texto da cena dentro do palco, com uma folga em volta. */
export function lugarDe(e, folga = 0) {
  const p = $("#palco").getBoundingClientRect(), r = e.getBoundingClientRect();
  return { x0: r.left - p.left - folga, y0: r.top - p.top - folga, x1: r.right - p.left + folga, y1: r.bottom - p.top + folga };
}
