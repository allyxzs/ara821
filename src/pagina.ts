// pagina.ts — UI-objeto: PAREDE DE PRODUÇÃO.
// Cortiça com cartões de cena presos por pregadores, barbante vermelho
// ligando os cartões na ordem narrativa (como parede de investigação).
// Clicar num cartão abre a ficha; o formulário prega um plano novo via API.
import { quadroSVG, type Plano } from "./storyboard.ts";
import { PLANOS_DEMO, TITULO_DEMO } from "./demo.ts";

export function paginaHTML(): string {
  const quadros: Record<string, string> = {};
  for (const p of PLANOS_DEMO) quadros[p.id] = quadroSVG(p, 240, 150);
  const dados = JSON.stringify({ titulo: TITULO_DEMO, planos: PLANOS_DEMO, quadros });
  return `<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>ARA 821 · Storyboards — parede de produção</title>
<style>
  *{box-sizing:border-box}
  body{margin:0;font-family:Georgia,'Times New Roman',serif;color:#2b2118;
    background:radial-gradient(circle at 30% 20%,#8a6a44,#6e5233 55%,#573f26);}
  header{padding:18px 26px 4px;display:flex;flex-wrap:wrap;gap:14px;align-items:baseline}
  h1{margin:0;font-size:30px;letter-spacing:.04em;color:#fdf6e3;text-shadow:0 2px 3px #0008}
  h1 small{display:block;font-size:14px;font-style:italic;font-weight:normal;color:#f0dcb2}
  #placar{font-family:'Courier New',monospace;background:#fdf6e3;padding:8px 14px;
    transform:rotate(-1.2deg);box-shadow:2px 3px 6px #0007;font-size:14px}
  main{display:grid;grid-template-columns:1fr 330px;gap:20px;padding:16px 26px 30px}
  @media(max-width:900px){main{grid-template-columns:1fr}}
  #parede{position:relative;min-height:560px;border:14px solid #4a341d;border-radius:4px;
    background:
      radial-gradient(circle at 12% 30%,#0002 0 3px,transparent 4px),
      radial-gradient(circle at 78% 66%,#0002 0 3px,transparent 4px),
      radial-gradient(circle at 55% 12%,#fff2 0 2px,transparent 3px),
      repeating-linear-gradient(37deg,#b98d57 0 7px,#ad814e 7px 14px),
      #b98d57;
    box-shadow:inset 0 0 60px #0006, 0 10px 24px #0008}
  #barbante{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
  .cartao{position:absolute;width:252px;background:#fdf6e3;padding:22px 10px 10px;cursor:pointer;
    box-shadow:3px 5px 9px #0007;transition:transform .15s}
  .cartao:hover{transform:rotate(0deg) scale(1.03)!important;z-index:5}
  .cartao.ativo{outline:3px solid #b3271e;z-index:6}
  .cartao svg{display:block;width:100%;height:auto}
  .cartao .legenda{font-family:'Courier New',monospace;font-size:12.5px;margin-top:6px;line-height:1.35}
  .pregador{position:absolute;top:-14px;left:50%;transform:translateX(-50%);width:16px;height:34px;
    background:linear-gradient(90deg,#c9a15c 40%,#8a6a34 40% 60%,#c9a15c 60%);
    border-radius:3px 3px 6px 6px;box-shadow:1px 2px 3px #0006}
  .pregador::after{content:"";position:absolute;left:2px;right:2px;top:12px;height:4px;background:#7a7a7a;border-radius:2px}
  .alfinete{position:absolute;top:6px;right:8px;width:14px;height:14px;border-radius:50%;
    background:radial-gradient(circle at 35% 30%,#ff8a7a,#b3271e 70%);box-shadow:1px 2px 3px #0008}
  aside{background:#fdf6e3;padding:18px 20px;box-shadow:3px 5px 12px #0008;transform:rotate(.6deg);align-self:start}
  aside h2{margin:0 0 8px;font-size:20px;border-bottom:2px solid #b3271e;padding-bottom:6px}
  aside label{display:block;font-family:'Courier New',monospace;font-size:12px;margin:10px 0 3px}
  aside input,aside select,aside textarea{width:100%;padding:7px;border:1px solid #a98d63;background:#fffdf4;font-family:inherit}
  aside button{margin-top:14px;width:100%;padding:10px;background:#b3271e;color:#fdf6e3;border:0;
    font-family:'Courier New',monospace;font-size:15px;cursor:pointer}
  aside button:hover{background:#8f1d15}
  #ficha{font-size:15px;line-height:1.5}
  #ficha em{color:#b3271e}
  #erro{color:#b3271e;font-family:'Courier New',monospace;font-size:13px;min-height:18px}
  footer{padding:0 26px 22px;color:#f0dcb2;font-style:italic}
  a{color:#ffd9a0}
</style></head><body>
<header>
  <h1>ARA 821 · Storyboards<small>parede de produção — cenas desenhadas antes da câmera ligar</small></h1>
  <div id="placar">carregando a parede…</div>
</header>
<main>
  <section id="parede" aria-label="Parede de produção com cartões de cena">
    <svg id="barbante" preserveAspectRatio="none"></svg>
  </section>
  <aside>
    <h2 id="ficha-titulo">Ficha do plano</h2>
    <div id="ficha">Clique num cartão pregado na cortiça.</div>
    <h2 style="margin-top:22px">Pregar plano novo</h2>
    <form id="form">
      <label>id (ex.: 5A) <input name="id" required maxlength="8"></label>
      <label>cena <input name="cena" type="number" min="1" value="5" required></label>
      <label>enquadramento <select name="enquadramento">
        <option>GPG</option><option>PG</option><option selected>PM</option><option>PA</option>
        <option>PP</option><option>PPP</option><option>DETALHE</option></select></label>
      <label>movimento <select name="movimento">
        <option>estatica</option><option>panoramica</option><option>tilt</option>
        <option>dolly-in</option><option>dolly-out</option><option>travelling</option>
        <option>grua</option><option>mao</option><option>zoom</option></select></label>
      <label>locação <input name="locacao" required placeholder="Convés"></label>
      <label>ação <textarea name="acao" required rows="2"></textarea></label>
      <label>diálogo <input name="dialogo"></label>
      <label>personagens (separados por vírgula) <input name="personagens"></label>
      <button type="submit">Pregar na parede</button>
      <div id="erro"></div>
    </form>
  </aside>
</main>
<footer>Tudo local, em 127.0.0.1 — nenhum plano sai desta máquina.
Folha completa: <a href="/api/folha.svg">/api/folha.svg</a> · dados: <a href="/api/demo">/api/demo</a></footer>
<script>
const INICIAL = ${dados};
let planos = INICIAL.planos, quadros = INICIAL.quadros;
const parede = document.getElementById('parede');
const barbante = document.getElementById('barbante');
const POS = [[2,3],[27,9],[52,2],[76,8],[4,52],[29,58],[54,50],[77,57]];
function posicao(i){ const p = POS[i % POS.length]; const volta = Math.floor(i / POS.length);
  return [p[0] + volta*3, p[1] + volta*4]; }
function desenhar(ativoId){
  parede.querySelectorAll('.cartao').forEach(e => e.remove());
  const W = parede.clientWidth, H = parede.clientHeight;
  barbante.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
  let pontos = [];
  planos.forEach((p, i) => {
    const [px, py] = posicao(i);
    const x = px/100*W, y = py/100*H;
    pontos.push([x + 126, y + 8]);
    const el = document.createElement('article');
    el.className = 'cartao' + (p.id === ativoId ? ' ativo' : '');
    el.style.left = x + 'px'; el.style.top = y + 'px';
    el.style.transform = 'rotate(' + ((i*37)%7 - 3) + 'deg)';
    el.innerHTML = '<div class="pregador"></div><div class="alfinete"></div>' +
      (quadros[p.id] || '') +
      '<div class="legenda"><strong>' + p.id + '</strong> · cena ' + p.cena + ' · ' +
      p.enquadramento + ' · ' + p.movimento + '<br>' + p.locacao + '</div>';
    el.onclick = () => { desenhar(p.id); ficha(p); };
    parede.appendChild(el);
  });
  barbante.innerHTML = pontos.length > 1
    ? '<polyline points="' + pontos.map(q => q.join(',')).join(' ') +
      '" fill="none" stroke="#b3271e" stroke-width="2.5" stroke-dasharray="1 0" opacity="0.85"/>' +
      pontos.map(q => '<circle cx="' + q[0] + '" cy="' + q[1] + '" r="4" fill="#b3271e"/>').join('')
    : '';
}
function ficha(p){
  document.getElementById('ficha-titulo').textContent = 'Plano ' + p.id + ' — cena ' + p.cena;
  document.getElementById('ficha').innerHTML =
    '<strong>' + p.enquadramento + '</strong> · ' + p.movimento + ' · ' + p.locacao + '<br>' +
    p.acao + (p.dialogo ? '<br><em>“' + p.dialogo + '”</em>' : '') +
    (p.personagens && p.personagens.length ? '<br>Em quadro: ' + p.personagens.join(', ') : '');
}
async function placar(){
  const d = await (await fetch('/api/demo')).json();
  document.getElementById('placar').textContent =
    d.titulo + ' — ' + d.resumo.planos + ' planos · ' + d.resumo.cenas + ' cenas · ' +
    d.resumo.locacoes + ' locações · ' + d.resumo.duracaoFormatada;
}
document.getElementById('form').addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const f = new FormData(ev.target);
  const corpo = { id: f.get('id'), cena: Number(f.get('cena')),
    enquadramento: f.get('enquadramento'), movimento: f.get('movimento'),
    locacao: f.get('locacao'), acao: f.get('acao'), dialogo: f.get('dialogo'),
    personagens: String(f.get('personagens') || '').split(',').map(s => s.trim()).filter(Boolean) };
  const r = await fetch('/api/planos', { method: 'POST',
    headers: {'content-type': 'application/json'}, body: JSON.stringify(corpo) });
  const d = await r.json();
  const erro = document.getElementById('erro');
  if (!r.ok) { erro.textContent = d.erro || 'não deu para pregar'; return; }
  erro.textContent = '';
  planos = d.planos; quadros = d.quadros;
  desenhar(corpo.id); ficha(planos[planos.length - 1]); placar();
});
window.addEventListener('resize', () => desenhar());
desenhar(planos[0] && planos[0].id); if (planos[0]) ficha(planos[0]); placar();
</script></body></html>`;
}
