// Monta o palco com os mundos na ordem do nome e cuida do menu das letras, do contato e da passagem para as páginas dos projetos.
import { $, COR, escrever } from "./comum.js";
import { LISTRA, MARCAS, naLetra } from "./formas.js";
import { Palco } from "./palco.js";
import { Pintor } from "./pintor.js";
import abertura, { LETRAS } from "./mundos/abertura.js";
import vigil from "./mundos/vigil.js";
import safra from "./mundos/safra.js";
import sobrevida from "./mundos/sobrevida.js";
import claimcheck from "./mundos/claimcheck.js";
import gol from "./mundos/gol.js";
import tripla from "./mundos/tripla.js";
import emdia from "./mundos/emdia.js";
import trajetoria from "./mundos/trajetoria.js";

const palco = new Palco({ palco: $("#palco"), tela: $("#tela"), percurso: $("#percurso"), nome: $("#nome"), cenas: [...document.querySelectorAll(".cena")] }, MARCAS);
const mundos = [abertura, vigil, safra, sobrevida, claimcheck, gol, tripla, emdia, trajetoria].map((criar) => criar(palco));
const trio = mundos[6], elos = [...document.querySelectorAll("#nome a")];

palco.aoTrocar = (k) => {
  if (k !== undefined) for (const m of [mundos[k], mundos[k + 1]]) m?.aproximar?.();
  const mundo = mundos[k ?? palco.k], ancora = mundo === trio ? trio.ancoras[trio.aberta] : mundo.ancoras[0];
  elos.forEach((e) => (e.hash === `#${ancora}` ? e.setAttribute("aria-current", "true") : e.removeAttribute("aria-current")));
};

// As letras levam à cena em um toque: a página pula e o palco faz a passagem direta entre os dois mundos
for (const e of document.querySelectorAll("#letras a, #nome a, .ligacoes a[href='#trajetoria']")) e.addEventListener("click", (ev) => {
  if (ev.ctrlKey || ev.metaKey || ev.shiftKey) return;
  ev.preventDefault();
  if (performance.now() - (palco.arrastou || -1e4) < 400) return;
  trio.escolher(e.hash.slice(1));
  $(e.hash).scrollIntoView({ behavior: "instant" });
  palco.ir();
  history.replaceState(null, "", e.hash);
  // pelo teclado, o foco segue para a mesma letra no menu, que continua na tela
  if (!ev.detail) setTimeout(() => $(`#nome a[href="${e.hash}"]`).focus({ preventScroll: true }), 60);
});

palco.abrir(mundos, /^#[\w-]+$/.test(location.hash) ? $(location.hash) : null);
if (location.hash) { trio.escolher(location.hash.slice(1)); trio.assentar(); palco.sujar(); }
addEventListener("hashchange", () => { trio.escolher(location.hash.slice(1)); palco.ir(); });
document.fonts?.ready.then(() => palco.medir(true));

// ---------- fim da página ----------
/** O nome escrito com as marcas, uma última vez. */
function assinar() {
  const tela = $("#assinatura"), W = tela.clientWidth, H = tela.clientHeight;
  if (!W) return;
  const pintor = new Pintor(tela, MARCAS), linhas = palco.estreito ? [[0, 3], [3, 6], [6, 9]] : [[0, 9]], alto = H / linhas.length;
  pintor.tamanho(W, H, Math.min(devicePixelRatio || 1, 1.5));
  linhas.forEach(([de, ate], l) => {
    const largo = W / (palco.estreito ? 3 : 9);
    LETRAS.slice(de, ate).forEach((b, i) => {
      const lado = palco.estreito ? 5.4 : Math.max(7, largo / 17), C = Math.round((largo - 12) / lado), R = Math.round((alto - 12) / lado / 1.24), cw = (largo - 12) / C, ch = (alto - 12) / R, s = C * 0.29, x0 = i * largo;
      pintor.retangulo(x0, l * alto, largo + 1, alto + 1, b.cor);
      for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
        const m = pintor.marcas[naLetra(b.letra, c + 0.5, r + 0.5, C, R, s, s * cw / ch) ? b.sim : b.nao], h = ch * (b.letra === "T" ? 1.4 : b.letra === "N" ? 1.1 : 0.95);
        pintor.marca(m, x0 + 6 + (c + 0.5) * cw, l * alto + 6 + (r + 0.5) * ch, b.letra === "N" ? cw * LISTRA[c % LISTRA.length] : Math.min(h * m.l, cw * 1.2), h);
      }
    });
  });
  pintor.mostrar();
}
new IntersectionObserver((vistos, eu) => { if (vistos.some((v) => v.isIntersecting)) { assinar(); eu.disconnect(); } }, { rootMargin: "300px" }).observe($("#contato"));
let espera; addEventListener("resize", () => { clearTimeout(espera); espera = setTimeout(assinar, 250); });

const copiar = $("#copiar");
if (navigator.clipboard) {
  copiar.hidden = false;
  copiar.addEventListener("click", async () => { await navigator.clipboard.writeText("arthurp.gon@gmail.com"); escrever(copiar, "Copiado"); setTimeout(() => escrever(copiar, "Copiar"), 2000); });
}
document.documentElement.style.setProperty("--fim", COR.tinta);
delete sessionStorage[`recargas ${location.pathname}`];
