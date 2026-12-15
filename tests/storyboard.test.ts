import { test } from "node:test";
import assert from "node:assert/strict";
import {
  duracaoEstimada, folhaHTML, folhaSVG, ordemDeFilmagem, quadroSVG,
  resumir, validarPlano, validarPlanos, ErroStoryboard, type Plano,
} from "../src/storyboard.ts";
import { PLANOS_DEMO } from "../src/demo.ts";

const base: Plano = {
  id: "9A", cena: 9, enquadramento: "PM", movimento: "estatica",
  locacao: "Estúdio", acao: "Ela abre a porta devagar", dialogo: "", personagens: ["Ela"],
};

test("validação aceita plano bom e normaliza caixa", () => {
  const p = validarPlano({ ...base, enquadramento: "pm", movimento: "ESTATICA" });
  assert.equal(p.enquadramento, "PM");
  assert.equal(p.movimento, "estatica");
});

test("validação recusa enquadramento, movimento, cena e duplicados", () => {
  assert.throws(() => validarPlano({ ...base, enquadramento: "XX" }), ErroStoryboard);
  assert.throws(() => validarPlano({ ...base, movimento: "voando" }), ErroStoryboard);
  assert.throws(() => validarPlano({ ...base, cena: 0 }), ErroStoryboard);
  assert.throws(() => validarPlano({ ...base, acao: "  " }), ErroStoryboard);
  assert.throws(() => validarPlanos([base, base]), /duplicado/);
  assert.throws(() => validarPlanos([]), ErroStoryboard);
  assert.equal(validarPlanos({ planos: [base] }).length, 1);
});

test("duração: diálogo a 2,5 palavras/s, ação a 3/s, respiro e trajeto", () => {
  // 5 palavras de diálogo (2s) + 6 de ação (2s) + 1s respiro = 5s
  const p = { ...base, acao: "um dois tres quatro cinco seis", dialogo: "um dois tres quatro cinco" };
  assert.equal(duracaoEstimada(p), 5);
  assert.equal(duracaoEstimada({ ...p, movimento: "grua" as const }), 6.5);
  assert.equal(duracaoEstimada({ ...base, acao: "corre" }), 2); // mínimo
});

test("resumo e ordem de filmagem da demo conferem", () => {
  const r = resumir(PLANOS_DEMO);
  assert.equal(r.planos, 8);
  assert.equal(r.cenas, 4);
  assert.equal(r.locacoes, 3);
  assert.equal(r.duracaoTotalSeg, 57);
  assert.equal(r.comDialogo, 5);
  const ordem = ordemDeFilmagem(PLANOS_DEMO);
  assert.deepEqual(ordem.blocos.map((b) => b.locacao), ["Cais do rio", "Cabine da balsa", "Convés"]);
  assert.deepEqual(ordem.blocos[0].planos.map((p) => p.id), ["1A", "1B", "4A"]);
  assert.equal(ordem.deslocamentos, 2);
  assert.equal(ordem.deslocamentosNaOrdemNarrativa, 4);
});

test("quadro SVG: terços, silhueta, seta só quando há movimento", () => {
  const parado = quadroSVG(base);
  assert.match(parado, /<svg/);
  assert.match(parado, /stroke-dasharray="3 5"/); // regra dos terços
  assert.doesNotMatch(parado, /marker-end/);
  const mexendo = quadroSVG({ ...base, movimento: "panoramica" });
  assert.match(mexendo, /marker-end/);
  assert.equal(quadroSVG(base), parado); // determinístico
  // enquadramentos diferentes = composições diferentes
  assert.notEqual(quadroSVG({ ...base, enquadramento: "GPG" }), quadroSVG({ ...base, enquadramento: "PPP" }));
});

test("folha SVG e HTML trazem todos os planos e escapam texto", () => {
  const folha = folhaSVG(PLANOS_DEMO, "Teste");
  for (const p of PLANOS_DEMO) assert.ok(folha.includes(p.id), p.id);
  assert.match(folha, /8 planos · 4 cenas · 3 locações/);
  const html = folhaHTML([{ ...base, acao: "<script>alert(1)</script>" }], "X");
  assert.doesNotMatch(html, /<script>alert/);
  assert.match(html, /&lt;script&gt;/);
  assert.doesNotMatch(html, /https?:\/\/(?!www.w3.org)/);
});
