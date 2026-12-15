import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { criarServidor } from "../src/servidor.ts";

let servidor: Server;
let base: string;

before(async () => {
  servidor = criarServidor();
  await new Promise<void>((resolve) => servidor.listen(0, "127.0.0.1", resolve));
  base = `http://127.0.0.1:${(servidor.address() as AddressInfo).port}`;
});
after(async () => { await new Promise<void>((r) => servidor.close(() => r())); });

test("GET / serve a parede de produção sem CDN", async () => {
  const r = await fetch(`${base}/`);
  assert.equal(r.status, 200);
  const html = await r.text();
  assert.match(html, /parede de produção/);
  assert.match(html, /barbante/);
  assert.match(html, /pregador/);
  assert.doesNotMatch(html, /https?:\/\/(?!127\.0\.0\.1)(?!www.w3.org)/);
});

test("health, demo e planos", async () => {
  const saude = await (await fetch(`${base}/api/health`)).json() as any;
  assert.deepEqual(
    { ok: saude.ok, agente: saude.agente, porta: saude.porta },
    { ok: true, agente: "ara821-storyboards", porta: 8210 });
  const demo = await (await fetch(`${base}/api/demo`)).json() as any;
  assert.equal(demo.resumo.planos, 8);
  assert.equal(demo.resumo.duracaoTotalSeg, 57);
  const folha = await fetch(`${base}/api/folha.svg`);
  assert.equal(folha.status, 200);
  assert.match(await folha.text(), /folha de storyboard|A Última Balsa/);
});

test("POST /api/planos prega cartão novo; duplicado e inválido dão 400", async () => {
  const novo = {
    id: "5A", cena: 5, enquadramento: "PG", movimento: "estatica",
    locacao: "Cais do rio", acao: "A balsa volta devagar na neblina",
    dialogo: "", personagens: ["Marina", "Tomás"],
  };
  const r = await fetch(`${base}/api/planos`, {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify(novo),
  });
  assert.equal(r.status, 201);
  const d = await r.json() as any;
  assert.equal(d.planos.length, 9);
  assert.ok(d.quadros["5A"].includes("<svg"));
  const dup = await fetch(`${base}/api/planos`, {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify(novo),
  });
  assert.equal(dup.status, 400);
  const ruim = await fetch(`${base}/api/planos`, {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ id: "6A" }),
  });
  assert.equal(ruim.status, 400);
});

test("rota desconhecida 404 e método errado 405", async () => {
  assert.equal((await fetch(`${base}/api/nada`)).status, 404);
  assert.equal((await fetch(`${base}/api/demo`, { method: "POST" })).status, 405);
});
