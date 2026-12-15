// demo.ts — curta fictício determinístico "A Última Balsa".
import { duracaoEstimada, ordemDeFilmagem, resumir, type Plano } from "./storyboard.ts";

export const TITULO_DEMO = "A Última Balsa (curta)";

export const PLANOS_DEMO: Plano[] = [
  { id: "1A", cena: 1, enquadramento: "GPG", movimento: "grua", locacao: "Cais do rio",
    acao: "A balsa surge na neblina e encosta no cais vazio ao amanhecer",
    dialogo: "", personagens: [] },
  { id: "1B", cena: 1, enquadramento: "PM", movimento: "travelling", locacao: "Cais do rio",
    acao: "Marina caminha pelo cais arrastando uma mala de couro",
    dialogo: "Você prometeu que esperava até o sino tocar.", personagens: ["Marina"] },
  { id: "2A", cena: 2, enquadramento: "PP", movimento: "estatica", locacao: "Cabine da balsa",
    acao: "O rosto do barqueiro no espelho retrovisor da cabine",
    dialogo: "O rio não espera ninguém, menina.", personagens: ["Barqueiro"] },
  { id: "2B", cena: 2, enquadramento: "PA", movimento: "panoramica", locacao: "Cabine da balsa",
    acao: "A câmera varre os bilhetes pregados na parede da cabine",
    dialogo: "", personagens: ["Marina", "Barqueiro"] },
  { id: "3A", cena: 3, enquadramento: "PG", movimento: "dolly-in", locacao: "Convés",
    acao: "Marina sobe ao convés e encara a outra margem distante",
    dialogo: "Então me leva para o outro lado de uma vez.", personagens: ["Marina"] },
  { id: "3B", cena: 3, enquadramento: "DETALHE", movimento: "estatica", locacao: "Convés",
    acao: "A mão de Marina solta a corda que prende a balsa ao cais",
    dialogo: "", personagens: ["Marina"] },
  { id: "4A", cena: 4, enquadramento: "PM", movimento: "mao", locacao: "Cais do rio",
    acao: "Tomás chega correndo ao cais e grita para a balsa que parte",
    dialogo: "Marina! Espera! Eu trouxe a carta do teu pai!", personagens: ["Tomás"] },
  { id: "4B", cena: 4, enquadramento: "PPP", movimento: "zoom", locacao: "Convés",
    acao: "Os olhos de Marina se enchem de lágrimas ao ouvir a voz",
    dialogo: "Volta. Por favor, volta a balsa.", personagens: ["Marina"] },
];

export function executarDemo() {
  const resumo = resumir(PLANOS_DEMO);
  const ordem = ordemDeFilmagem(PLANOS_DEMO);
  return {
    titulo: TITULO_DEMO,
    planos: PLANOS_DEMO.map((p) => ({ ...p, duracaoSeg: duracaoEstimada(p) })),
    resumo,
    ordemDeFilmagem: ordem.blocos.map((b) => ({
      locacao: b.locacao, planos: b.planos.map((p) => p.id), duracaoSeg: b.duracaoSeg,
    })),
    deslocamentos: ordem.deslocamentos,
    deslocamentosNaOrdemNarrativa: ordem.deslocamentosNaOrdemNarrativa,
  };
}

export function relatorioDemo(): string {
  const d = executarDemo();
  const linhas = [
    `ARA 821 · Storyboards — demo "${d.titulo}"`,
    `${d.resumo.planos} planos · ${d.resumo.cenas} cenas · ${d.resumo.locacoes} locações · duração estimada ${d.resumo.duracaoFormatada}`,
    "",
    "Planos (ordem narrativa):",
    ...d.planos.map((p) =>
      `  ${p.id}  cena ${p.cena}  ${p.enquadramento.padEnd(7)} ${p.movimento.padEnd(11)} ${p.locacao.padEnd(16)} ${p.duracaoSeg.toFixed(1).replace(".", ",")}s`),
    "",
    "Ordem de filmagem (agrupada por locação):",
    ...d.ordemDeFilmagem.map((b, i) =>
      `  ${i + 1}. ${b.locacao}: ${b.planos.join(", ")} (${b.duracaoSeg.toFixed(1).replace(".", ",")}s)`),
    `Deslocamentos: ${d.deslocamentos} agrupando por locação contra ${d.deslocamentosNaOrdemNarrativa} na ordem narrativa.`,
    "",
    "Folha completa: ./bin/ara821 folha folha.svg   ·   Parede de produção: ./bin/ara821 serve",
    "",
  ];
  return linhas.join("\n");
}
