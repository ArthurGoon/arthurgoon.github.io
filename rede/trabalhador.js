// A rede faz as contas aqui, fora da tela, para o arraste não travar. Só o pedido mais novo interessa.
import { Leitora } from "./leitora.js";

let leitora, ultimo = 0;
self.onmessage = async ({ data }) => {
  if (data.pesos) { leitora = new Leitora(data.descricao, data.pesos); return self.postMessage({ pronta: true }); }
  ultimo = data.pedido;
  self.postMessage({ pedido: data.pedido, colheita: leitora.prever(data.falhas, true) });
  await new Promise((segue) => setTimeout(segue)); // dá vez a um pedido mais novo
  if (ultimo === data.pedido) self.postMessage({ pedido: data.pedido, colheita: leitora.prever(data.falhas) });
};
