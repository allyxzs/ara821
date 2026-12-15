// servidor.ts — HTTP local (127.0.0.1) da parede de produção.
import { createServer, type Server } from "node:http";
import { executarDemo, PLANOS_DEMO, TITULO_DEMO } from "./demo.ts";
import { paginaHTML } from "./pagina.ts";
import {
  duracaoEstimada, folhaSVG, ordemDeFilmagem, quadroSVG, resumir,
  validarPlano, ErroStoryboard, type Plano,
} from "./storyboard.ts";

export const PORTA_PADRAO = 8210;

export function criarServidor(): Server {
  const planos: Plano[] = [...PLANOS_DEMO];
  const quadros = () => Object.fromEntries(planos.map((p) => [p.id, quadroSVG(p, 240, 150)]));
  return createServer((req, res) => {
    const url = new URL(req.url ?? "/", "http://127.0.0.1");
    const json = (codigo: number, obj: unknown) => {
      const corpo = JSON.stringify(obj);
      res.writeHead(codigo, { "content-type": "application/json; charset=utf-8" });
      res.end(corpo);
    };
    const erro = (codigo: number, msg: string) => json(codigo, { erro: msg });
    try {
      if (url.pathname === "/" && req.method === "GET") {
        res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
        res.end(paginaHTML());
      } else if (url.pathname === "/api/health" && req.method === "GET") {
        json(200, { ok: true, agente: "ara821-storyboards", porta: PORTA_PADRAO, planos: planos.length });
      } else if (url.pathname === "/api/demo" && req.method === "GET") {
        json(200, executarDemo());
      } else if (url.pathname === "/api/planos" && req.method === "GET") {
        json(200, {
          titulo: TITULO_DEMO,
          planos: planos.map((p) => ({ ...p, duracaoSeg: duracaoEstimada(p) })),
          resumo: resumir(planos),
          ordemDeFilmagem: ordemDeFilmagem(planos).blocos.map((b) => ({
            locacao: b.locacao, planos: b.planos.map((p) => p.id), duracaoSeg: b.duracaoSeg,
          })),
          quadros: quadros(),
        });
      } else if (url.pathname === "/api/planos" && req.method === "POST") {
        let corpo = "";
        req.on("data", (c) => { corpo += c; if (corpo.length > 65536) req.destroy(); });
        req.on("end", () => {
          try {
            const novo = validarPlano(JSON.parse(corpo || "{}"));
            if (planos.some((p) => p.id === novo.id))
              throw new ErroStoryboard(`já há um cartão ${novo.id} na parede`);
            planos.push(novo);
            json(201, { plano: { ...novo, duracaoSeg: duracaoEstimada(novo) }, planos, quadros: quadros() });
          } catch (e) {
            erro(400, e instanceof Error ? e.message : String(e));
          }
        });
      } else if (url.pathname === "/api/folha.svg" && req.method === "GET") {
        res.writeHead(200, { "content-type": "image/svg+xml; charset=utf-8" });
        res.end(folhaSVG(planos, TITULO_DEMO));
      } else if (["/", "/api/health", "/api/demo", "/api/planos", "/api/folha.svg"].includes(url.pathname)) {
        erro(405, `método ${req.method} não permitido em ${url.pathname}`);
      } else {
        erro(404, `rota desconhecida: ${url.pathname}`);
      }
    } catch (e) {
      erro(400, e instanceof Error ? e.message : String(e));
    }
  });
}

export function servir(porta = PORTA_PADRAO): Server {
  const servidor = criarServidor();
  servidor.listen(porta, "127.0.0.1", () => {
    console.log(`ARA 821 Storyboards — parede de produção em http://127.0.0.1:${porta}/ (Ctrl+C para sair)`);
  });
  return servidor;
}
