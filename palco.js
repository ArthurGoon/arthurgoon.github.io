// O palco: a rolagem escolhe o mundo, as marcas de um viram as do outro, e só há desenho quando algo muda.
//
// Todo mundo segue o mesmo contrato. Só `montar` é obrigatório.
//   montar()             devolve as vagas das marcas: { x, y, w, h, sprite, z?, estica? }
//   entrar(), sair()     a cena passou a ser a que está na tela, ou deixou de ser
//   andar(dt)            avança o que se mexe; devolve true enquanto houver movimento
//   chao(pintor)         pinta o que fica debaixo das marcas
//   estilo(vaga, i, e)   muda a marca na hora de desenhar: e.sprite, e.ex, e.ey, e.ox, e.oy
//   escritos(c)          escreve por cima das marcas
//   assentar()           termina na hora um movimento em curso; devolve true se havia algum
//   mao(x, y, gesto)     gesto é "passa", "aperta", "arrasta", "solta" ou "sai"; devolve o cursor
import { acaso, faixa, suave } from "./comum.js";
import { Pintor } from "./pintor.js";

const ONDA = 0.3;          // largura da faixa em que as marcas estão virando, em larguras de tela
const DURACAO = 580;       // de um mundo ao outro, em milissegundos
const SEM_QUADRO = 250;    // se o navegador não der um quadro neste prazo, a cena vai direto para o fim
const VOLTA = 0.08;        // folga na borda entre dois mundos, para a cena não ficar indo e vindo

/** Ordena as vagas da esquerda para a direita, para cada marca virar a vizinha dela, e completa a população com marcas escondidas. */
function arrumar(vagas, N, W) {
  if (vagas.length > N) throw new Error(`mais vagas (${vagas.length}) que marcas (${N})`);
  const vistas = vagas.length;
  for (let i = 0; i < N - vistas; i++) vagas.push({ ...vagas[Math.floor(acaso(i) * vistas)], w: 0, h: 0, extra: true });
  const passo = W / 48;
  for (const v of vagas) v.col = Math.floor(v.x / passo);
  vagas.sort((a, b) => a.col - b.col || a.y - b.y);
  const ordem = Uint16Array.from(vagas.keys()).sort((a, b) => (vagas[a].z ?? vagas[a].y) - (vagas[b].z ?? vagas[b].y));
  const lista = (campo) => Float32Array.from(vagas, (v) => v[campo]);
  return { vagas, ordem, vistas: ordem.filter((i) => !vagas[i].extra), x: lista("x"), y: lista("y"), w: lista("w"), h: lista("h") };
}

export class Palco {
  constructor(elementos, marcas) {
    Object.assign(this, elementos); // palco, tela, percurso, cenas e nome
    this.pintor = new Pintor(this.tela, marcas);
    this.c = this.pintor.c;
    this.quieto = matchMedia("(prefers-reduced-motion: reduce)");
    this.quadro = this.quadro.bind(this);
    this.sujeira = null;
    this.passagem = null; // { a, b, t, rumo }: a vem sempre antes de b na página
    this.k = 0;
    this.lentos = 0;
  }

  get calmo() { return this.quieto.matches; }
  get mundo() { return this.mundos[this.k]; }

  /** Começa já no mundo do endereço, se houver um. */
  abrir(mundos, chegada) {
    this.mundos = mundos;
    this.medir();
    chegada?.scrollIntoView({ behavior: "instant" });
    this.k = this.daRolagem(0);
    this.mostrarCena();
    this.mundo.entrar?.();
    addEventListener("scroll", () => this.pedir(), { passive: true });
    addEventListener("resize", () => this.medir());
    document.addEventListener("visibilitychange", () => { this.anterior = 0; this.pedir(); });
    this.quieto.addEventListener("change", () => this.pedir());
    this.ouvirMao();
  }

  // ---------- tamanho ----------
  medir(refazer = false) {
    const w = this.palco.clientWidth, h = this.palco.clientHeight;
    if (!refazer && w === this.W && h === this.H) return;
    this.W = w; this.H = h;
    this.estreito = w <= 760;
    this.deitado = h < 520 && w > h;
    this.baixo = !this.estreito && !this.deitado && h <= 760; // notebook comum, já sem a barra do navegador
    this.N = this.estreito || this.deitado ? 2600 : 4000;
    this.nitida = Math.min(devicePixelRatio || 1, this.estreito || this.deitado ? 3 : 1.5);
    this.densidade = this.nitida;
    this.pintor.tamanho(w, h, this.densidade);
    let y = 0;
    this.inicios = this.mundos.map((m) => { const de = y; y += m.rolagem * h; return de; });
    this.percurso.style.height = `${y + h}px`;
    for (const p of this.percurso.querySelectorAll(".parada")) {
      const k = this.mundos.findIndex((m) => m.ancoras.includes(p.id));
      p.style.top = `${this.inicios[k] + (k ? Math.min(0.24, this.mundos[k].rolagem * 0.4) * h : 0)}px`;
    }
    this.montados = this.mundos.map((m) => { const v = arrumar(m.montar(), this.N, w); m.marcas = v; return v; });
    this.adiantada = -1;
    this.sujar();
  }

  /** O mundo escolhido pela rolagem. Quem já está em cena só sai depois de passar um pouco da borda. */
  daRolagem(atual) {
    const y = scrollY - this.percurso.offsetTop, folga = VOLTA * this.H;
    let k = 0;
    while (k < this.inicios.length - 1 && y >= this.inicios[k + 1]) k++;
    if (k === atual + 1 && y < this.inicios[k] + folga) return atual;
    if (k === atual - 1 && y > this.inicios[atual] - folga) return atual;
    return k;
  }

  // ---------- quadros ----------
  pedir() {
    this.pedido ||= requestAnimationFrame(this.quadro);
    this.guarda ||= setTimeout(() => { this.guarda = 0; this.semQuadro(); }, SEM_QUADRO);
  }

  /** A página pulou para outro mundo: a passagem começa já, sem esperar a rolagem ser avisada. */
  ir() {
    if (document.hidden) return this.concluir();
    if (this.passagem || this.alvo() === this.k) return this.pedir();
    this.andar(16);
    this.anterior = performance.now();
    this.pedir();
  }

  /** Aba em segundo plano ou máquina travada: nada fica pela metade à espera de um quadro que não vem. */
  semQuadro() { if (this.passagem || this.sujeira || this.alvo() !== this.k || this.mundo.assentar) this.concluir(); }

  concluir() {
    const quer = this.alvo(), mudou = this.passagem || quer !== this.k;
    this.palco.classList.add("parado");
    if (mudou) {
      if (!this.passagem) { this.mundo.mao?.(-999, -999, "sai"); this.mundo.sair?.(); }
      this.passagem = null; this.k = quer; this.anterior = 0;
      this.mostrarCena();
      this.mundo.entrar?.();
    }
    if (!this.mundo.assentar?.() && !mudou && !this.sujeira) return;
    this.sujar();
    this.desenhar();
  }

  /** O mundo que a rolagem pede agora, contado a partir do que está chegando. */
  alvo() { const p = this.passagem; return this.daRolagem(p ? (p.rumo > 0 ? p.b : p.a) : this.k); }

  /** Marca um pedaço da tela para ser pintado de novo; sem medidas, a tela toda. */
  sujar(x0 = 0, y0 = 0, x1 = this.W, y1 = this.H) {
    const s = this.sujeira;
    this.sujeira = s ? [Math.min(s[0], x0), Math.min(s[1], y0), Math.max(s[2], x1), Math.max(s[3], y1)] : [x0, y0, x1, y1];
    this.pedir();
  }

  quadro(agora) {
    this.pedido = 0;
    clearTimeout(this.guarda); this.guarda = 0;
    if (document.hidden) return;
    this.palco.classList.remove("parado");
    const bruto = this.anterior ? agora - this.anterior : 16, dt = Math.min(100, bruto);
    const vivo = this.andar(dt, Math.min(400, bruto));
    if (this.sujeira) this.desenhar();
    if (vivo && this.anterior && bruto < 250) this.vigiarRitmo(bruto);
    this.anterior = vivo ? agora : 0;
    if (vivo) { clearTimeout(this.afina); this.pedir(); } else { this.afinar(); this.adiantar(); }
  }

  /** `real` é o tempo sem corte: a passagem dura o mesmo em máquina lenta, só com menos quadros. */
  andar(dt, real = dt) {
    const quer = this.alvo();
    let p = this.passagem;
    if (!p) {
      if (quer === this.k) return this.fora() ? false : Boolean(this.mundo.andar?.(dt));
      this.mundo.mao?.(-999, -999, "sai");
      this.mundo.sair?.();
      p = this.passagem = { a: Math.min(this.k, quer), b: Math.max(this.k, quer), t: quer > this.k ? 0 : 1, rumo: Math.sign(quer - this.k) };
      this.sujar();
      this.mostrarCena(quer);
    } else if (quer === p.a || quer === p.b) {
      const rumo = quer === p.b ? 1 : -1;
      if (rumo !== p.rumo) { p.rumo = rumo; this.mostrarCena(quer); }
    }
    const pressa = quer === p.a || quer === p.b ? 1 : 2.2;
    p.t = this.calmo ? (p.rumo > 0 ? 1 : 0) : faixa(p.t + p.rumo * real * pressa / DURACAO);
    if (p.t === 0 || p.t === 1) {
      this.k = p.t ? p.b : p.a;
      this.passagem = null;
      this.sujar();
      this.mostrarCena();
      this.mundo.entrar?.();
    } else this.sujarPassagem(p);
    return true;
  }

  /** O palco já saiu da tela e a pessoa está lendo o resto da página. */
  fora() { return scrollY > this.percurso.offsetTop + this.percurso.offsetHeight - this.H * 0.12; }

  /** Máquina lenta: menos pontos por quadro, mesma cena. */
  vigiarRitmo(ms) {
    this.lentos = ms > 26 ? this.lentos + 1 : Math.max(0, this.lentos - 0.5);
    const piso = Math.min(this.nitida, this.estreito || this.deitado ? 2 : 1); // no celular, abaixo de 2 a forma vira borrão
    if (this.lentos < 12 || this.densidade <= piso) return;
    this.lentos = 0;
    this.mudarNitidez(Math.max(piso, this.densidade - 1));
  }

  mudarNitidez(d) { this.densidade = d; this.pintor.tamanho(this.W, this.H, d); this.sujar(); }

  /** Parou de se mexer: a cena volta à nitidez cheia da tela, que é quando a pessoa lê. */
  afinar() {
    clearTimeout(this.afina);
    if (this.densidade < this.nitida) this.afina = setTimeout(() => { if (!this.passagem && !this.pedido) this.mudarNitidez(this.nitida); }, 180);
  }

  /** O título que sai some antes da virada, e o que entra aparece em 0,26 s, ou 0,36 s na volta, quando a virada chega ao texto por último: o prazo é da transição no estilo, não do desenho. */
  mostrarCena(indo) {
    const k = indo ?? this.k;
    this.cenas.forEach((e, i) => e.classList.toggle("atual", i === k));
    this.palco.classList.toggle("volta", this.passagem?.rumo < 0);
    this.nome.classList.toggle("visivel", k > 0);
    this.palco.dataset.mundo = this.mundos[k].id;
    this.aoTrocar?.(k);
  }

  // ---------- desenho ----------
  desenhar() {
    const { pintor, c, passagem: p } = this, [x0, y0, x1, y1] = this.sujeira;
    this.sujeira = null;
    this.palco.classList.add("pintado");
    pintor.limite(x0, y0, x1, y1);
    if (p) { this.desenharPassagem(p); return pintor.mostrar(); }
    const mundo = this.mundo, { vagas, vistas, x, y, w, h } = mundo.marcas, e = {};
    mundo.chao(pintor);
    for (const i of vistas) {
      const v = vagas[i];
      this.vestir(mundo, v, i, e);
      if (e.sprite) pintor.marca(pintor.marcas[e.sprite], x[i] + e.ox, y[i] + e.oy, this.largura(v, w[i], h[i], e) * e.ex, h[i] * e.ey);
    }
    pintor.mostrar();
    if (!mundo.escritos) return;
    c.save(); c.beginPath(); c.rect(x0, y0, x1 - x0, y1 - y0); c.clip(); mundo.escritos(c); c.restore();
  }

  vestir(mundo, v, i, e) {
    e.sprite = v.sprite; e.ex = e.ey = 1; e.ox = e.oy = 0;
    mundo.estilo?.(v, i, e);
  }

  /** Largura natural da marca dentro da vaga; as que preenchem a vaga se esticam. */
  largura(v, w, h, e) { return v.estica || !e.sprite ? w : Math.min(h * this.pintor.marcas[e.sprite].l, w * 1.22); }

  /** A borda entre os dois mundos, em pontos, e a frente da virada. */
  borda(t) { const frente = t * (1 + ONDA); return { frente, borda: faixa((frente - ONDA / 2) * this.W, 0, this.W) }; }

  /** Só a faixa que está virando precisa ser pintada. */
  sujarPassagem(p) {
    const { frente, borda } = this.borda(suave(p.t)), { W, H, N } = this, antes = p.pintada;
    p.pintada = { frente, borda };
    if (!antes) return this.sujar();
    const A = this.mundos[p.a].marcas.x, B = this.mundos[p.b].marcas.x, folga = this.estreito ? 40 : 90;
    let x0 = Math.min(borda, antes.borda), x1 = Math.max(borda, antes.borda);
    for (let i = 0; i < N; i++) {
      const meio = (A[i] + B[i]) / 2 / W, ta = faixa((antes.frente - meio) / ONDA), tb = faixa((frente - meio) / ONDA);
      if (ta === tb && (ta === 0 || ta === 1)) continue;
      x0 = Math.min(x0, A[i], B[i]); x1 = Math.max(x1, A[i], B[i]);
    }
    this.sujar(Math.max(0, x0 - folga), 0, Math.min(W, x1 + folga), H);
  }

  desenharPassagem(p) {
    const { pintor, W, H } = this, saindo = this.mundos[p.a], entrando = this.mundos[p.b], A = saindo.marcas, B = entrando.marcas, e = {};
    const { frente, borda } = this.borda(suave(p.t)), d = pintor.d, x0 = pintor.x0 / d, x1 = pintor.x1 / d;
    pintor.limite(Math.max(x0, borda), 0, x1, H); saindo.chao(pintor);
    pintor.limite(x0, 0, Math.min(borda, x1), H); entrando.chao(pintor);
    pintor.limite(x0, 0, x1, H);
    // primeiro as que ainda são do mundo que sai, depois as que já chegaram
    for (const chegou of [false, true]) {
      const M = chegou ? B : A, mundo = chegou ? entrando : saindo;
      for (const i of M.vistas) {
        const xa = A.x[i], xb = B.x[i], t = faixa((frente - (xa + xb) / 2 / W) / ONDA);
        if (t >= 0.5 !== chegou) continue;
        const v = M.vagas[i], parada = t === 0 || t === 1;
        if (parada && (M.x[i] < x0 - 160 || M.x[i] > x1 + 160)) continue;
        this.vestir(mundo, v, i, e);
        if (!e.sprite) continue;
        const m = pintor.marcas[e.sprite], larg = this.largura(v, M.w[i], M.h[i], e) * e.ex, alt = M.h[i] * e.ey;
        if (parada) { pintor.marca(m, M.x[i] + e.ox, M.y[i] + e.oy, larg, alt); continue; }
        const s = suave(t), salto = Math.sin(Math.PI * t), vira = Math.abs(Math.cos(Math.PI * t)) * 0.9 + 0.1, cresce = 1 + 0.6 * salto * (alt < 40);
        pintor.marca(m, xa + (xb - xa) * s + e.ox * (1 - salto), A.y[i] + (B.y[i] - A.y[i]) * s + e.oy * (1 - salto) - salto * (10 + 46 * acaso(i)), larg * vira * cresce, alt * cresce, true);
      }
    }
  }

  /** Com a tela parada, deixa prontos os tamanhos e o fundo que a próxima passagem vai pedir. */
  adiantar() {
    const k = this.k;
    if (this.adiantada === k || k + 1 >= this.mundos.length || this.calmo) return;
    this.adiantada = k;
    const { pintor } = this, passos = [];
    passos.push(() => { pintor.limite(0, 0, 0, 0); this.mundos[k + 1].chao(pintor); });
    // o mundo que vem, parado no lugar
    const vem = this.mundos[k + 1], parado = {}, POR = 40;
    for (let de = 0; de < vem.marcas.vistas.length; de += POR) passos.push(() => {
      const M = vem.marcas;
      for (const i of M.vistas.slice(de, de + POR)) { this.vestir(vem, M.vagas[i], i, parado); if (parado.sprite) pintor.aprontar(pintor.marcas[parado.sprite], this.largura(M.vagas[i], M.w[i], M.h[i], parado) * parado.ex, M.h[i] * parado.ey); }
    });
    for (let t = 0.04; t < 1; t += 0.05) for (const chegou of [false, true]) if (t >= 0.5 === chegou) passos.push(() => {
      const mundo = this.mundos[k + chegou], M = mundo.marcas, e = {}, d = pintor.d;
      const salto = Math.sin(Math.PI * t), vira = Math.abs(Math.cos(Math.PI * t)) * 0.9 + 0.1;
      for (let q = 0; q < M.vistas.length; q += 3) {
        const i = M.vistas[q], v = M.vagas[i];
        this.vestir(mundo, v, i, e);
        if (!e.sprite) continue;
        const cresce = 1 + 0.6 * salto * (M.h[i] < 40);
        const [w, h] = pintor.emVoo(this.largura(v, M.w[i], M.h[i], e) * e.ex * vira * cresce * d, M.h[i] * e.ey * cresce * d);
        if (w >= 1 && h >= 1) pintor.pronta(pintor.marcas[e.sprite], w, h);
      }
    });
    const passo = (prazo) => {
      while (passos.length && prazo.timeRemaining() > 4 && !this.passagem && this.k === k) passos.shift()();
      if (passos.length && this.k === k && !this.passagem) agendar(passo);
    };
    const agendar = window.requestIdleCallback ? (f) => requestIdleCallback(f) : (f) => setTimeout(() => f({ timeRemaining: () => 8 }), 60);
    agendar(passo);
  }

  // ---------- a mão ----------
  /** Mouse, dedo e caneta viram os mesmos gestos. O dedo que sobe ou desce só rola a página. */
  ouvirMao() {
    const { palco } = this;
    let dedo = null, apertada = false;
    const agir = (ev, gesto) => {
      this.mexeu = true;
      if (this.passagem || this.fora()) return;
      const r = palco.getBoundingClientRect();
      palco.style.cursor = this.mundo.mao?.(ev.clientX - r.left, ev.clientY - r.top, gesto) || "";
      this.pedir();
    };
    palco.addEventListener("pointerdown", (ev) => {
      const letra = ev.pointerType !== "mouse" && ev.target.closest("#letras a");
      if (ev.button || (!letra && ev.target.closest("a, button, input"))) return;
      if (ev.pointerType === "mouse") { apertada = true; agir(ev, "aperta"); } else dedo = { x: ev.clientX, y: ev.clientY, vale: false, letra };
    });
    palco.addEventListener("pointermove", (ev) => {
      if (ev.pointerType === "mouse") return agir(ev, apertada && ev.buttons ? "arrasta" : "passa");
      if (!dedo) return;
      if (!dedo.vale) {
        const dx = Math.abs(ev.clientX - dedo.x);
        if (dx < 10 || dx < Math.abs(ev.clientY - dedo.y)) return;
        dedo.vale = true;
        return agir(ev, "aperta");
      }
      agir(ev, "arrasta");
    });
    palco.addEventListener("pointerup", (ev) => {
      if (ev.pointerType === "mouse") { if (apertada) agir(ev, "solta"); apertada = false; return; }
      if (!dedo) return;
      if (dedo.letra) this.arrastou = dedo.vale ? performance.now() : 0; // quem passou o dedo queria ver, não abrir
      else if (!dedo.vale) agir(ev, "aperta");
      dedo = null;
      agir(ev, "solta");
    });
    const sair = () => { dedo = null; apertada = false; if (!this.passagem) this.mundo.mao?.(-999, -999, "sai"); this.pedir(); };
    palco.addEventListener("pointerleave", sair);
    palco.addEventListener("pointercancel", sair);
  }
}
