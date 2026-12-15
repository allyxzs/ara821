// storyboard.ts — núcleo do ARA 821 Storyboards.
// Planos de filmagem, quadro SVG procedural por plano (silhuetas, setas de
// movimento, regra dos terços), folha completa exportável, estimativa de
// duração e ordem de filmagem agrupada por locação. Determinístico, offline.

export const ENQUADRAMENTOS = ["GPG", "PG", "PM", "PA", "PP", "PPP", "DETALHE"] as const;
export const MOVIMENTOS = [
  "estatica", "panoramica", "tilt", "dolly-in", "dolly-out",
  "travelling", "grua", "mao", "zoom",
] as const;
export type Enquadramento = (typeof ENQUADRAMENTOS)[number];
export type Movimento = (typeof MOVIMENTOS)[number];

export interface Plano {
  id: string;            // ex.: "1A"
  cena: number;
  enquadramento: Enquadramento;
  movimento: Movimento;
  locacao: string;
  acao: string;
  dialogo: string;
  personagens: string[];
}

export class ErroStoryboard extends Error {}

const ROTULO_ENQ: Record<Enquadramento, string> = {
  GPG: "grande plano geral", PG: "plano geral", PM: "plano médio",
  PA: "plano americano", PP: "primeiro plano", PPP: "primeiríssimo plano",
  DETALHE: "plano detalhe",
};
export function rotuloEnquadramento(e: Enquadramento): string { return ROTULO_ENQ[e]; }

export function validarPlano(bruto: unknown): Plano {
  if (typeof bruto !== "object" || bruto === null) throw new ErroStoryboard("plano deve ser um objeto");
  const p = bruto as Record<string, unknown>;
  const texto = (campo: string): string => {
    const v = p[campo];
    if (typeof v !== "string" || v.trim() === "") throw new ErroStoryboard(`campo "${campo}" obrigatório (texto)`);
    return v.trim();
  };
  const id = texto("id");
  const cena = p.cena;
  if (typeof cena !== "number" || !Number.isInteger(cena) || cena < 1)
    throw new ErroStoryboard(`plano ${id}: cena deve ser inteiro >= 1`);
  const enq = texto("enquadramento").toUpperCase();
  if (!(ENQUADRAMENTOS as readonly string[]).includes(enq))
    throw new ErroStoryboard(`plano ${id}: enquadramento inválido "${enq}" (use ${ENQUADRAMENTOS.join("/")})`);
  const mov = texto("movimento").toLowerCase();
  if (!(MOVIMENTOS as readonly string[]).includes(mov))
    throw new ErroStoryboard(`plano ${id}: movimento inválido "${mov}" (use ${MOVIMENTOS.join("/")})`);
  const personagens = p.personagens ?? [];
  if (!Array.isArray(personagens) || personagens.some((x) => typeof x !== "string"))
    throw new ErroStoryboard(`plano ${id}: personagens deve ser lista de textos`);
  return {
    id, cena, enquadramento: enq as Enquadramento, movimento: mov as Movimento,
    locacao: texto("locacao"), acao: texto("acao"),
    dialogo: typeof p.dialogo === "string" ? p.dialogo.trim() : "",
    personagens: personagens.map((x) => (x as string).trim()).filter(Boolean),
  };
}

export function validarPlanos(bruto: unknown): Plano[] {
  const lista = Array.isArray(bruto) ? bruto
    : (bruto as { planos?: unknown })?.planos;
  if (!Array.isArray(lista) || lista.length === 0)
    throw new ErroStoryboard("esperado uma lista de planos (ou {\"planos\": [...]}) não vazia");
  const planos = lista.map(validarPlano);
  const ids = new Set<string>();
  for (const p of planos) {
    if (ids.has(p.id)) throw new ErroStoryboard(`id de plano duplicado: ${p.id}`);
    ids.add(p.id);
  }
  return planos;
}

function palavras(texto: string): number {
  return texto.trim() === "" ? 0 : texto.trim().split(/\s+/).length;
}

/**
 * Duração estimada em segundos (1 casa decimal):
 * diálogo a 2,5 palavras/s (150 ppm, ritmo de fala natural),
 * ação descrita a 3 palavras/s, +1 s de respiro de entrada/saída,
 * mínimo de 2 s por plano. Movimento de grua/dolly soma 1,5 s de trajeto.
 */
export function duracaoEstimada(p: Plano): number {
  const trajeto = ["grua", "dolly-in", "dolly-out", "travelling"].includes(p.movimento) ? 1.5 : 0;
  const bruto = palavras(p.dialogo) / 2.5 + palavras(p.acao) / 3 + 1 + trajeto;
  return Math.round(Math.max(2, bruto) * 10) / 10;
}

export interface Resumo {
  planos: number; cenas: number; locacoes: number;
  duracaoTotalSeg: number; duracaoFormatada: string;
  porEnquadramento: Record<string, number>;
  porMovimento: Record<string, number>;
  comDialogo: number;
}

export function formatarDuracao(seg: number): string {
  const m = Math.floor(seg / 60);
  const s = Math.round((seg - m * 60) * 10) / 10;
  return m > 0 ? `${m}min ${s.toFixed(1).replace(".", ",")}s` : `${s.toFixed(1).replace(".", ",")}s`;
}

export function resumir(planos: Plano[]): Resumo {
  const por = (chave: (p: Plano) => string): Record<string, number> => {
    const r: Record<string, number> = {};
    for (const p of planos) r[chave(p)] = (r[chave(p)] ?? 0) + 1;
    return r;
  };
  const total = Math.round(planos.reduce((s, p) => s + duracaoEstimada(p), 0) * 10) / 10;
  return {
    planos: planos.length,
    cenas: new Set(planos.map((p) => p.cena)).size,
    locacoes: new Set(planos.map((p) => p.locacao)).size,
    duracaoTotalSeg: total,
    duracaoFormatada: formatarDuracao(total),
    porEnquadramento: por((p) => p.enquadramento),
    porMovimento: por((p) => p.movimento),
    comDialogo: planos.filter((p) => p.dialogo !== "").length,
  };
}

export interface BlocoLocacao {
  locacao: string; planos: Plano[]; duracaoSeg: number;
}

/** Ordem de filmagem: agrupa por locação (ordem de primeira aparição),
 *  mantendo a ordem narrativa dentro de cada bloco — minimiza deslocamentos. */
export function ordemDeFilmagem(planos: Plano[]): { blocos: BlocoLocacao[]; deslocamentos: number; deslocamentosNaOrdemNarrativa: number } {
  const blocos: BlocoLocacao[] = [];
  const porLoc = new Map<string, BlocoLocacao>();
  for (const p of planos) {
    let b = porLoc.get(p.locacao);
    if (!b) { b = { locacao: p.locacao, planos: [], duracaoSeg: 0 }; porLoc.set(p.locacao, b); blocos.push(b); }
    b.planos.push(p);
    b.duracaoSeg = Math.round((b.duracaoSeg + duracaoEstimada(p)) * 10) / 10;
  }
  let narrativa = 0;
  for (let i = 1; i < planos.length; i++)
    if (planos[i].locacao !== planos[i - 1].locacao) narrativa++;
  return { blocos, deslocamentos: Math.max(0, blocos.length - 1), deslocamentosNaOrdemNarrativa: narrativa };
}

// ---------- quadro SVG procedural ----------

export function escaparXml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Hash determinístico simples (FNV-1a) para variar a composição por plano. */
export function hashTexto(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h;
}

// Escala da silhueta por enquadramento: fração da altura do quadro ocupada.
const ESCALA: Record<Enquadramento, number> = {
  GPG: 0.22, PG: 0.45, PM: 0.72, PA: 0.85, PP: 1.25, PPP: 1.9, DETALHE: 0.6,
};
const TONS = ["#2b2118", "#3d2c1e", "#54402a", "#241a12", "#6b543a"];

function silhueta(x: number, baseY: number, altura: number, tom: string, espelhar: boolean): string {
  const cabecaR = altura * 0.11;
  const ombroY = baseY - altura + cabecaR * 2.4;
  const larg = altura * 0.30;
  const dir = espelhar ? -1 : 1;
  const nariz = x + dir * cabecaR * 1.05;
  return [
    `<circle cx="${x.toFixed(1)}" cy="${(baseY - altura + cabecaR).toFixed(1)}" r="${cabecaR.toFixed(1)}" fill="${tom}"/>`,
    `<path d="M ${(x - larg / 2).toFixed(1)} ${baseY.toFixed(1)} L ${(x - larg / 2).toFixed(1)} ${ombroY.toFixed(1)} Q ${x.toFixed(1)} ${(ombroY - altura * 0.06).toFixed(1)} ${(x + larg / 2).toFixed(1)} ${ombroY.toFixed(1)} L ${(x + larg / 2).toFixed(1)} ${baseY.toFixed(1)} Z" fill="${tom}"/>`,
    `<circle cx="${nariz.toFixed(1)}" cy="${(baseY - altura + cabecaR * 1.15).toFixed(1)}" r="${(cabecaR * 0.22).toFixed(1)}" fill="${tom}"/>`,
  ].join("");
}

function setaMovimento(p: Plano, w: number, h: number): string {
  const cor = "#b3271e";
  const defs = `<defs><marker id="ponta-${p.id}" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0,0 L7,3 L0,6 Z" fill="${cor}"/></marker></defs>`;
  const linha = (d: string) =>
    `<path d="${d}" fill="none" stroke="${cor}" stroke-width="3" stroke-dasharray="7 4" marker-end="url(#ponta-${p.id})"/>`;
  const y = h * 0.82;
  switch (p.movimento) {
    case "estatica": return "";
    case "panoramica": return defs + linha(`M ${w * 0.18} ${y} Q ${w / 2} ${y - h * 0.16} ${w * 0.82} ${y}`);
    case "tilt": return defs + linha(`M ${w * 0.88} ${h * 0.78} Q ${w * 0.95} ${h / 2} ${w * 0.88} ${h * 0.22}`);
    case "dolly-in": return defs +
      `<rect x="${w * 0.08}" y="${h * 0.08}" width="${w * 0.84}" height="${h * 0.84}" fill="none" stroke="${cor}" stroke-width="2" stroke-dasharray="5 4"/>` +
      linha(`M ${w * 0.12} ${h * 0.88} L ${w * 0.34} ${h * 0.66}`) + linha(`M ${w * 0.88} ${h * 0.88} L ${w * 0.66} ${h * 0.66}`);
    case "dolly-out": return defs +
      `<rect x="${w * 0.3}" y="${h * 0.26}" width="${w * 0.4}" height="${h * 0.48}" fill="none" stroke="${cor}" stroke-width="2" stroke-dasharray="5 4"/>` +
      linha(`M ${w * 0.34} ${h * 0.66} L ${w * 0.12} ${h * 0.88}`) + linha(`M ${w * 0.66} ${h * 0.66} L ${w * 0.88} ${h * 0.88}`);
    case "travelling": return defs + linha(`M ${w * 0.1} ${y} L ${w * 0.9} ${y}`) +
      `<line x1="${w * 0.1}" y1="${y + 9}" x2="${w * 0.9}" y2="${y + 9}" stroke="${cor}" stroke-width="2"/>`;
    case "grua": return defs + linha(`M ${w * 0.14} ${h * 0.86} Q ${w * 0.5} ${h * 0.7} ${w * 0.82} ${h * 0.18}`);
    case "zoom": return defs +
      linha(`M ${w * 0.16} ${h * 0.16} L ${w * 0.36} ${h * 0.36}`) + linha(`M ${w * 0.84} ${h * 0.16} L ${w * 0.64} ${h * 0.36}`) +
      linha(`M ${w * 0.16} ${h * 0.84} L ${w * 0.36} ${h * 0.64}`) + linha(`M ${w * 0.84} ${h * 0.84} L ${w * 0.64} ${h * 0.64}`);
    case "mao": return defs + linha(`M ${w * 0.15} ${y} q ${w * 0.12} ${-h * 0.12} ${w * 0.24} 0 q ${w * 0.12} ${h * 0.12} ${w * 0.24} 0 q ${w * 0.1} ${-h * 0.1} ${w * 0.2} ${-h * 0.02}`);
  }
}

/** Quadro de storyboard de um plano (SVG autônomo, 320x200 por padrão). */
export function quadroSVG(p: Plano, w = 320, h = 200): string {
  const hash = hashTexto(p.id + p.acao);
  const horizonte = h * (0.52 + (hash % 5) * 0.03);
  const escala = ESCALA[p.enquadramento];
  const figuras = Math.max(1, Math.min(3, p.personagens.length || 1));
  const partes: string[] = [];
  partes.push(`<rect width="${w}" height="${h}" fill="#f4ead8"/>`);
  partes.push(`<rect y="${horizonte.toFixed(1)}" width="${w}" height="${(h - horizonte).toFixed(1)}" fill="#d9c49a"/>`);
  // sol/lua determinístico e montanhas ao fundo nos planos abertos
  const solX = w * (0.15 + (hash % 70) / 100);
  partes.push(`<circle cx="${solX.toFixed(1)}" cy="${(h * 0.2).toFixed(1)}" r="${(h * 0.07).toFixed(1)}" fill="#e0a458" opacity="0.85"/>`);
  if (p.enquadramento === "GPG" || p.enquadramento === "PG") {
    partes.push(`<path d="M0 ${horizonte.toFixed(1)} L ${w * 0.28} ${(horizonte - h * 0.3).toFixed(1)} L ${w * 0.5} ${horizonte.toFixed(1)} L ${w * 0.74} ${(horizonte - h * 0.22).toFixed(1)} L ${w} ${horizonte.toFixed(1)} Z" fill="#a98d63" opacity="0.7"/>`);
  }
  for (let i = 0; i < figuras; i++) {
    const frac = figuras === 1 ? (hash % 2 === 0 ? 1 / 3 : 2 / 3) : (i + 1) / (figuras + 1);
    const altura = h * escala * (1 - i * 0.08);
    const baseY = p.enquadramento === "PP" || p.enquadramento === "PPP" ? h * 1.12 : h * 0.94;
    partes.push(silhueta(w * frac, baseY, altura, TONS[(hash + i) % TONS.length], i % 2 === 1));
  }
  // regra dos terços
  for (const f of [1 / 3, 2 / 3]) {
    partes.push(`<line x1="${(w * f).toFixed(1)}" y1="0" x2="${(w * f).toFixed(1)}" y2="${h}" stroke="#8a6d3b" stroke-width="1" stroke-dasharray="3 5" opacity="0.65"/>`);
    partes.push(`<line x1="0" y1="${(h * f).toFixed(1)}" x2="${w}" y2="${(h * f).toFixed(1)}" stroke="#8a6d3b" stroke-width="1" stroke-dasharray="3 5" opacity="0.65"/>`);
  }
  partes.push(setaMovimento(p, w, h));
  partes.push(`<rect width="${w}" height="${h}" fill="none" stroke="#2b2118" stroke-width="3"/>`);
  partes.push(`<text x="8" y="20" font-family="monospace" font-size="14" font-weight="bold" fill="#2b2118">${escaparXml(p.id)} · ${p.enquadramento}</text>`);
  partes.push(`<text x="${w - 8}" y="20" text-anchor="end" font-family="monospace" font-size="12" fill="#b3271e">${escaparXml(p.movimento)}</text>`);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="Quadro do plano ${escaparXml(p.id)}">${partes.join("")}</svg>`;
}

function quebrar(texto: string, max: number): string[] {
  const linhas: string[] = [];
  let atual = "";
  for (const palavra of texto.split(/\s+/)) {
    if ((atual + " " + palavra).trim().length > max && atual) { linhas.push(atual); atual = palavra; }
    else atual = (atual + " " + palavra).trim();
  }
  if (atual) linhas.push(atual);
  return linhas;
}

/** Folha de storyboard completa (SVG): grade de quadros com legenda por plano. */
export function folhaSVG(planos: Plano[], titulo = "Storyboard"): string {
  const colunas = 3;
  const qw = 320, qh = 200, legenda = 92, margem = 24, topo = 78;
  const linhas = Math.ceil(planos.length / colunas);
  const W = margem * 2 + colunas * qw + (colunas - 1) * 18;
  const H = topo + linhas * (qh + legenda) + margem;
  const r = resumir(planos);
  const partes: string[] = [
    `<rect width="${W}" height="${H}" fill="#efe3cb"/>`,
    `<text x="${margem}" y="38" font-family="Georgia, serif" font-size="27" font-weight="bold" fill="#2b2118">${escaparXml(titulo)}</text>`,
    `<text x="${margem}" y="62" font-family="monospace" font-size="14" fill="#6b543a">${r.planos} planos · ${r.cenas} cenas · ${r.locacoes} locações · duração estimada ${escaparXml(r.duracaoFormatada)}</text>`,
  ];
  planos.forEach((p, i) => {
    const x = margem + (i % colunas) * (qw + 18);
    const y = topo + Math.floor(i / colunas) * (qh + legenda);
    partes.push(`<g transform="translate(${x},${y})">${quadroSVG(p, qw, qh)}</g>`);
    const ly = y + qh + 18;
    partes.push(`<text x="${x}" y="${ly}" font-family="monospace" font-size="13" font-weight="bold" fill="#2b2118">Cena ${p.cena} · ${escaparXml(p.locacao)} · ${duracaoEstimada(p).toFixed(1).replace(".", ",")}s</text>`);
    quebrar(p.acao, 44).slice(0, 2).forEach((l, j) =>
      partes.push(`<text x="${x}" y="${ly + 17 + j * 15}" font-family="Georgia, serif" font-size="13" fill="#3d2c1e">${escaparXml(l)}</text>`));
    if (p.dialogo)
      partes.push(`<text x="${x}" y="${ly + 17 + Math.min(2, quebrar(p.acao, 44).length) * 15}" font-family="Georgia, serif" font-style="italic" font-size="13" fill="#b3271e">“${escaparXml(p.dialogo.slice(0, 46))}${p.dialogo.length > 46 ? "…" : ""}”</text>`);
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${escaparXml(titulo)}">\n${partes.join("\n")}\n</svg>\n`;
}

/** Folha exportável em HTML autônomo (sem CDN), quadros embutidos. */
export function folhaHTML(planos: Plano[], titulo = "Storyboard"): string {
  const r = resumir(planos);
  const ordem = ordemDeFilmagem(planos);
  const cartoes = planos.map((p) => `
    <figure>${quadroSVG(p)}
      <figcaption><strong>${escaparXml(p.id)}</strong> · cena ${p.cena} · ${escaparXml(rotuloEnquadramento(p.enquadramento))}
      · ${escaparXml(p.movimento)} · ${escaparXml(p.locacao)} · ${duracaoEstimada(p).toFixed(1).replace(".", ",")}s<br>
      ${escaparXml(p.acao)}${p.dialogo ? `<br><em>“${escaparXml(p.dialogo)}”</em>` : ""}</figcaption>
    </figure>`).join("");
  const blocos = ordem.blocos.map((b) =>
    `<li><strong>${escaparXml(b.locacao)}</strong>: ${b.planos.map((p) => escaparXml(p.id)).join(", ")} (${formatarDuracao(b.duracaoSeg)})</li>`).join("");
  return `<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="utf-8"><title>${escaparXml(titulo)} — folha de storyboard</title>
<style>body{font-family:Georgia,serif;background:#efe3cb;color:#2b2118;margin:32px}
.grade{display:grid;grid-template-columns:repeat(auto-fill,320px);gap:22px}
figure{margin:0}figcaption{font-size:14px;margin-top:6px}</style></head>
<body><h1>${escaparXml(titulo)}</h1>
<p>${r.planos} planos · ${r.cenas} cenas · ${r.locacoes} locações · duração estimada ${escaparXml(r.duracaoFormatada)}</p>
<div class="grade">${cartoes}</div>
<h2>Ordem de filmagem por locação</h2><ol>${blocos}</ol>
<p>Gerado localmente pelo ARA 821 Storyboards.</p></body></html>\n`;
}
