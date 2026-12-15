// main.ts — CLI do ARA 821 Storyboards.
//   bin/ara821 demo [--json]        curta fictício determinístico
//   bin/ara821 planos [arq.json]    lista planos (demo ou arquivo) + ordem
//   bin/ara821 folha [arq.svg|.html] folha completa (demo ou --planos arq)
//   bin/ara821 grafico [arquivo]    folha da demo em SVG (assets/grafico.svg)
//   bin/ara821 serve [--porta 8210] parede de produção em 127.0.0.1
import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { executarDemo, relatorioDemo, PLANOS_DEMO, TITULO_DEMO } from "./demo.ts";
import { gerarGrafico } from "./grafico.ts";
import { servir, PORTA_PADRAO } from "./servidor.ts";
import {
  duracaoEstimada, folhaHTML, folhaSVG, ordemDeFilmagem, resumir,
  validarPlanos, ErroStoryboard, type Plano,
} from "./storyboard.ts";

export const VERSAO = "1.0.0";

const AJUDA = `ARA 821 · Storyboards ${VERSAO}
Cenas desenhadas antes da câmera ligar.

Planos, quadros procedurais, folha de storyboard e ordem de filmagem
por locação — TypeScript no Node 22+, zero dependências, tudo local.

Uso:
  ./bin/ara821 demo                  demonstração "${TITULO_DEMO}"
  ./bin/ara821 demo --json           a mesma demo em JSON
  ./bin/ara821 planos                planos da demo + ordem de filmagem
  ./bin/ara821 planos meus.json      idem, a partir do seu arquivo
  ./bin/ara821 folha folha.svg       folha de storyboard (SVG)
  ./bin/ara821 folha folha.html      folha de storyboard (HTML)
  ./bin/ara821 folha --planos meus.json folha.svg
  ./bin/ara821 grafico               imprime assets/grafico.svg
  ./bin/ara821 grafico arq.svg       grava o gráfico em arq.svg
  ./bin/ara821 serve                 parede de produção em http://127.0.0.1:${PORTA_PADRAO}/
  ./bin/ara821 serve --porta 8210
  ./bin/ara821 help                  esta ajuda

Formato do arquivo de planos: lista JSON (ou {"planos": [...]}) com
{id, cena, enquadramento, movimento, locacao, acao, dialogo, personagens}.
Veja exemplo/planos.json.
`;

function opcao(args: string[], nome: string): string | undefined {
  const i = args.indexOf(nome);
  return i >= 0 ? args[i + 1] : undefined;
}

function carregarPlanos(caminho: string | undefined): { planos: Plano[]; titulo: string } {
  if (!caminho) return { planos: PLANOS_DEMO, titulo: TITULO_DEMO };
  let bruto: unknown;
  try {
    bruto = JSON.parse(readFileSync(caminho, "utf-8"));
  } catch (e) {
    throw new ErroStoryboard(`não consegui ler ${caminho}: ${e instanceof Error ? e.message : e}`);
  }
  const titulo = (bruto as { titulo?: unknown })?.titulo;
  return { planos: validarPlanos(bruto), titulo: typeof titulo === "string" ? titulo : "Storyboard" };
}

export function executar(argv: string[]): number {
  const [comando, ...args] = argv;
  try {
    switch (comando) {
      case undefined:
      case "help":
      case "--help":
      case "-h":
        console.log(AJUDA);
        return 0;
      case "--version":
      case "versao":
        console.log(`ara821-storyboards ${VERSAO}`);
        return 0;
      case "demo":
        if (args.includes("--json")) console.log(JSON.stringify(executarDemo(), null, 2));
        else process.stdout.write(relatorioDemo());
        return 0;
      case "planos": {
        const arquivo = args.find((a) => !a.startsWith("--"));
        const { planos, titulo } = carregarPlanos(arquivo);
        const r = resumir(planos);
        const ordem = ordemDeFilmagem(planos);
        console.log(`${titulo} — ${r.planos} planos · ${r.cenas} cenas · ${r.locacoes} locações · ${r.duracaoFormatada}`);
        for (const p of planos)
          console.log(`  ${p.id}  cena ${p.cena}  ${p.enquadramento.padEnd(7)} ${p.movimento.padEnd(11)} ${p.locacao}  ${duracaoEstimada(p).toFixed(1).replace(".", ",")}s  ${p.acao}`);
        console.log("Ordem de filmagem por locação:");
        ordem.blocos.forEach((b, i) =>
          console.log(`  ${i + 1}. ${b.locacao}: ${b.planos.map((p) => p.id).join(", ")}`));
        console.log(`Deslocamentos: ${ordem.deslocamentos} (contra ${ordem.deslocamentosNaOrdemNarrativa} na ordem narrativa)`);
        return 0;
      }
      case "folha": {
        const destino = args.filter((a) => !a.startsWith("--") && a !== opcao(args, "--planos"))[0];
        const { planos, titulo } = carregarPlanos(opcao(args, "--planos"));
        const html = destino?.endsWith(".html") || destino?.endsWith(".htm");
        const conteudo = html ? folhaHTML(planos, titulo) : folhaSVG(planos, titulo);
        if (destino) {
          writeFileSync(destino, conteudo);
          console.log(`Folha de storyboard gravada em ${destino} (${planos.length} planos)`);
        } else process.stdout.write(conteudo);
        return 0;
      }
      case "grafico": {
        const destino = args.find((a) => !a.startsWith("--"));
        if (destino) {
          writeFileSync(destino, gerarGrafico());
          console.log(`Gráfico gravado em ${destino}`);
        } else process.stdout.write(gerarGrafico());
        return 0;
      }
      case "serve": {
        const porta = Number(opcao(args, "--porta") ?? PORTA_PADRAO);
        if (!Number.isInteger(porta) || porta < 1 || porta > 65535)
          throw new ErroStoryboard(`porta inválida: ${opcao(args, "--porta")}`);
        servir(porta);
        return 0;
      }
      default:
        console.error(`Comando desconhecido: ${comando}\n`);
        console.error(AJUDA);
        return 2;
    }
  } catch (e) {
    console.error(`Erro: ${e instanceof Error ? e.message : String(e)}`);
    return 1;
  }
}

const executadoDireto =
  process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (executadoDireto) process.exitCode = executar(process.argv.slice(2));
