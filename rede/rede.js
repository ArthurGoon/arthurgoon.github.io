// Carrega a rede da Safra quando a cena se aproxima e responde a colheita de um campo com falhas.
/** Baixa um arquivo e tenta de novo se a internet falhar. */
async function baixar(nome, como) {
  for (let vez = 1; ; vez++) {
    try { const r = await fetch(new URL(nome, import.meta.url)); if (!r.ok) throw new Error(`${nome}: ${r.status}`); return await r[como](); }
    catch (erro) { if (vez === 3) throw erro; await new Promise((segue) => setTimeout(segue, vez * 500)); }
  }
}

export class Rede {
  constructor(responder, falhou) { this.responder = responder; this.falhou = falhou; this.pedido = 0; }

  async carregar() {
    if (this.chamada) return;
    this.chamada = true;
    try {
      const [descricao, pesos] = await Promise.all([baixar("pesos.json", "json"), baixar("pesos.bin", "arrayBuffer")]);
      this.trabalho = new Worker(new URL("trabalhador.js", import.meta.url), { type: "module" });
      this.trabalho.onerror = this.falhou;
      this.trabalho.onmessage = ({ data }) => {
        if (data.pronta) { this.pronta = true; if (this.espera) this.prever(this.espera); } else if (data.pedido === this.pedido) this.responder(data.colheita);
      };
      this.trabalho.postMessage({ descricao, pesos }, [pesos]);
    } catch { this.falhou(); }
  }

  prever(falhas) {
    if (!this.pronta) { this.espera = falhas; return; }
    this.trabalho.postMessage({ pedido: ++this.pedido, falhas });
  }
}
