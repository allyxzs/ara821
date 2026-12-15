// grafico.ts — assets/grafico.svg: folha de storyboard da demo,
// gerada pelo próprio código (determinística byte a byte).
import { PLANOS_DEMO, TITULO_DEMO } from "./demo.ts";
import { folhaSVG } from "./storyboard.ts";

export function gerarGrafico(): string {
  return folhaSVG(PLANOS_DEMO, `${TITULO_DEMO} — folha de storyboard`);
}
