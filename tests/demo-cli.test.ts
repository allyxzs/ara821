import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { executarDemo } from "../src/demo.ts";
import { gerarGrafico } from "../src/grafico.ts";

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), "..");
const rodar = (...args: string[]) =>
  execFileSync(join(RAIZ, "bin/ara821"), args, { encoding: "utf-8" });

test("demo determinística com valores fixos", () => {
  const d = executarDemo();
  assert.equal(d.resumo.planos, 8);
  assert.equal(d.resumo.duracaoTotalSeg, 57);
  assert.deepEqual(d.ordemDeFilmagem.map((b) => b.planos), [["1A", "1B", "4A"], ["2A", "2B"], ["3A", "3B", "4B"]]);
  assert.equal(JSON.stringify(executarDemo()), JSON.stringify(d));
});

test("CLI demo, planos, versão e ajuda", () => {
  assert.match(rodar("demo"), /8 planos · 4 cenas · 3 locações · duração estimada 57,0s/);
  assert.match(rodar("demo", "--json"), /"duracaoTotalSeg": 57/);
  assert.match(rodar("planos"), /Ordem de filmagem/);
  assert.match(rodar("planos", join(RAIZ, "exemplo/planos.json")), /Deslocamentos: 2/);
  assert.match(rodar("--version"), /ara821-storyboards 1\.0\.0/);
  assert.match(rodar("--help"), /parede de produção/);
});

test("CLI folha e grafico; grafico confere com assets/grafico.svg", () => {
  assert.match(rodar("folha"), /<svg/);
  const gravado = readFileSync(join(RAIZ, "assets/grafico.svg"), "utf-8");
  assert.equal(gerarGrafico(), gravado);
  assert.equal(rodar("grafico"), gravado);
});
