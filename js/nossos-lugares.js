// =====================================================================
//  Nossos lugares: integração com o mapa de restaurantes do Pedro
//  (outro site: github.com/pedroqueiroz657/mapa-restaurantes, com banco no Supabase).
//  É liberado pela missão especial "Pizza na Casa LDV" (missoes.js): a Marina ganha
//  um celular 📱 no jogo para ver os lugares, marcar um dia (o Pedro recebe aviso
//  no Telegram) e avaliar depois. Os restaurantes viram fachadas nas ruas de Fortaleza.
//
//  O banco só aceita INSERT pela chave pública e só deixa ler pelas funções
//  locais_publicos, edicoes_atuais e marcacoes_atuais. Sem internet (ou com o
//  projeto do Supabase pausado), o jogo usa a última cópia guardada no aparelho.
// =====================================================================

const NL = {
  url: 'https://tuyhllirezvbgzceibkg.supabase.co',
  key: 'sb_publishable_DOnYMZEARtdkWAeEFjcuQg_lqWBUSyN',   // chave pública (publishable), a mesma do config.js do site
  site: 'https://pedroqueiroz657.github.io/mapa-restaurantes/',
  cacheKey: 'marina-ceara-lugares',                        // cópia offline (fora do save: dá para baixar de novo)
};
const NL_LDV = 'local-ac4ab64c-4e98-4a66-9c5f-a366b8c7e532';   // a Casa LDV, como está cadastrada no site
// Cópia de restaurantes.js do site (para funcionar offline). O banco acrescenta lugares e edições por cima.
const NL_FIXOS = [
  { id: NL_LDV, nome: 'Casa LDV', endereco: 'Rua Tibúrcio Cavalcante, 1919', lat: -3.74161, lng: -38.50425, link: 'https://www.instagram.com/ladulcevitaoficial', foto: '762efc69-1dd8-46b6-a300-be6fe7b686b8' },
  { id: 'casa-bea', nome: 'Casa Beá Restaurante', endereco: 'Av. Desembargador Moreira, 615', lat: -3.7317, lng: -38.4967, link: 'https://www.instagram.com/casabearestaurante', foto: 'fotos/casa-bea.webp' },
  { id: 'nato-confeitaria', nome: 'Nato Confeitaria', endereco: 'Rua Tibúrcio Cavalcante, 1656', lat: -3.739378, lng: -38.503822, link: 'https://www.instagram.com/nato.confeitaria', foto: 'fotos/nato-confeitaria.png' },
  { id: 'padocaria-saudavel', nome: 'Padocaria Saudável', endereco: 'Rua Júlio Lima, 685', lat: -3.7954, lng: -38.499298, link: 'https://www.instagram.com/padocariasaudavel', foto: 'fotos/padocaria-saudavel.jpg' },
  { id: 'florenca-sem-gluten', nome: 'Florença sem glúten', endereco: 'Av. Barão de Studart, 2821', lat: -3.74877, lng: -38.510948, link: 'https://www.instagram.com/florencasemgluten', foto: 'fotos/florenca-sem-gluten.jpg' },
  { id: 'la-dulce-vita', nome: 'La Dulce Vita', endereco: 'Rua Antonina do Norte, 350', lat: -3.732, lng: -38.553699, link: 'https://www.instagram.com/ladulcevitaoficial', foto: 'fotos/la-dulce-vita.jpg' },
  { id: 'casannas', nome: 'Casannas', endereco: 'Rua Visconde de Mauá, 2140 · Aldeota', lat: -3.744117, lng: -38.502094, link: 'https://www.instagram.com/casannas_', foto: 'fotos/casannas.jpg' },
];
// as mesmas categorias do site (colunas da tabela avaliacoes)
const NL_CATEGORIAS = [{ id: 'musica', rotulo: '🎵 Música', dica: 'repertório e volume' }, { id: 'espaco', rotulo: '🪑 Espaço', dica: 'ambiente e conforto' }, { id: 'comida', rotulo: '🍽️ Comida', dica: 'sabor e apresentação' }];

const nlEsc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nlUrl = u => { try { const x = new URL(u); return /^https?:$/.test(x.protocol) ? x.href : ''; } catch (e) { return ''; } };
const nlId = () => (window.crypto && crypto.randomUUID) ? crypto.randomUUID()
  : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => { const r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); });
const nlFmtData = iso => new Date(iso).toLocaleString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
const nlFmtCurta = iso => new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
function nlFotoUrl(l) {
  if (!l.foto) return '';
  return l.foto.includes('/') ? NL.site + l.foto : `${NL.url}/storage/v1/object/public/fotos-lugares/${encodeURIComponent(l.foto)}-p.jpg`;
}

// ---------------------------------------------------------------------
//  Dados (Supabase + cópia offline)
// ---------------------------------------------------------------------
function nlVazio() { return { locais: [], edicoes: [], marc: [], at: 0, slots: {} }; }
function nlLerCache() {
  try { const c = JSON.parse(localStorage.getItem(NL.cacheKey)); if (c && Array.isArray(c.marc)) return Object.assign(nlVazio(), c); } catch (e) { }
  return nlVazio();
}
let nlDados = nlLerCache();
function nlGuardarCache() { try { localStorage.setItem(NL.cacheKey, JSON.stringify(nlDados)); } catch (e) { } }

async function nlFetch(path, body, extra = {}) {
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 12000);
  try {
    const r = await fetch(NL.url + path, { method: 'POST', signal: ctl.signal, headers: Object.assign({ apikey: NL.key, 'Content-Type': 'application/json' }, extra), body: JSON.stringify(body) });
    if (!r.ok) { const txt = await r.text().catch(() => ''); throw new Error(txt || 'HTTP ' + r.status); }
    return r.status === 204 ? null : r.json().catch(() => null);
  } finally { clearTimeout(t); }
}
const nlRpc = fn => nlFetch('/rest/v1/rpc/' + fn, {});
const nlInserir = (tabela, linha) => nlFetch('/rest/v1/' + tabela, linha, { Prefer: 'return=minimal' });   // sem SELECT: não pede a linha de volta

let nlCarregando = null, nlStatus = 'cache';   // cache | carregando | ok | erro
function nlCarregar() {
  if (nlCarregando) return nlCarregando;
  nlStatus = 'carregando';
  nlCarregando = Promise.all([nlRpc('locais_publicos'), nlRpc('edicoes_atuais'), nlRpc('marcacoes_atuais')]).then(([locais, edicoes, marc]) => {
    nlDados.locais = (locais || []).map(l => ({ id: l.id, nome: l.nome, endereco: l.endereco || '', lat: l.lat, lng: l.lng, link: l.link || '', foto: l.foto || '' }));
    nlDados.edicoes = (edicoes || []).filter(e => e && typeof e.nome === 'string' && isFinite(e.lat) && isFinite(e.lng))
      .map(e => ({ id: e.restaurante_id, nome: e.nome, endereco: e.endereco || '', lat: e.lat, lng: e.lng, link: e.link || '', foto: e.foto || '' }));
    nlDados.marc = (marc || []).map(m => ({ id: m.id, rid: m.restaurante_id, iso: m.data_hora, recado: m.comentario || '' }));
    nlDados.at = Date.now(); nlStatus = 'ok';
    nlGuardarCache(); nlMontar();
    if (S) updateHUD();
    nlRedesenhar();
  }).catch(err => { console.warn('Nossos lugares: usando a cópia do aparelho', err); nlStatus = 'erro'; nlRedesenhar(); })
    .finally(() => { nlCarregando = null; });
  return nlCarregando;
}

// lugares fixos + adicionados pelo site, com a edição mais recente por cima (como o site faz)
function nlLugares() {
  const porId = new Map();
  for (const l of NL_FIXOS) porId.set(l.id, Object.assign({}, l));
  for (const l of nlDados.locais) if (!porId.has(l.id)) porId.set(l.id, Object.assign({}, l));
  for (const e of nlDados.edicoes) {
    const r = porId.get(e.id); if (!r) continue;
    Object.assign(r, { nome: e.nome, endereco: e.endereco, lat: e.lat, lng: e.lng, link: e.link || r.link }, e.foto ? { foto: e.foto } : {});
  }
  return [...porId.values()];
}
const nlLugar = id => nlLugares().find(l => l.id === id);
const nlDatas = rid => nlDados.marc.filter(m => m.rid === rid).sort((a, b) => new Date(a.iso) - new Date(b.iso));
const nlProximas = () => nlDados.marc.filter(m => new Date(m.iso) > Date.now() && nlLugar(m.rid)).sort((a, b) => new Date(a.iso) - new Date(b.iso));
// datas que já passaram (até 30 dias) e ainda não foram avaliadas neste jogo
const nlParaAvaliar = () => S ? nlDados.marc.filter(m => { const t = new Date(m.iso).getTime(); return t < Date.now() && Date.now() - t < 30 * DAY && !S.avaliadas.includes(m.id) && nlLugar(m.rid); }) : [];

// ---------------------------------------------------------------------
//  Fachadas nas ruas de Fortaleza
// ---------------------------------------------------------------------
// Quarteirões vazios de Fortaleza (2x2 tiles de cidade, com rua na frente) onde dá para
// construir: a casa da Marina e as fachadas dos restaurantes. Calculado uma vez, depois do mapa.
let nlSlots = null, nlObjs = [];
const nlFachadas = new Map();   // id do lugar → índice em nlSlots
let nlCasaMarina = -1;
function nlCalcSlots() {
  const res = [], usados = new Set(), cidade = (x, y) => tiles[y * W + x] === T.CITY, rua = (x, y) => tiles[y * W + x] === T.ROAD;
  const ocupado = (x0, y0, x1, y1) => objects.some(o => x0 < o.x + o.w && x1 > o.x && y0 < o.y + o.h && y1 > o.y);
  for (let by = 12; by <= 21; by++) for (let bx = 22; bx <= 54; bx++) {
    if (![0, 1].every(dx => [0, 1].every(dy => cidade(bx + dx, by + dy) && !usados.has((bx + dx) + ',' + (by + dy))))) continue;
    if (!rua(bx, by + 2) && !rua(bx + 1, by + 2)) continue;   // a porta precisa dar para a rua
    if (ocupado(bx * TILE, by * TILE, bx * TILE + 32, by * TILE + 32)) continue;
    const cx = bx + 1, cy = by + 1;
    if (NPCS.some(n => dist(n.x + 0.5, n.y + 0.5, cx, cy) < 2)) continue;
    if (PROCESSOS.some(p => dist(p.site.x + 0.5, p.site.y + 0.5, cx, cy) < 2.2)) continue;
    if (PONTOS.some(l => dist(l.ir[0], l.ir[1], cx, cy + 1) < 1.8)) continue;
    if (plotAreas.some(a => bx + 1 >= a.x0 && bx <= a.x1 && by + 1 >= a.y0 && by <= a.y1)) continue;
    if (dist(PACOTI.encontro[0], PACOTI.encontro[1], cx, cy) < 2.5) continue;   // onde o Pedro espera na 1ª missão
    [0, 1].forEach(dx => [0, 1].forEach(dy => usados.add((bx + dx) + ',' + (by + dy))));
    res.push({ bx, by });
  }
  return res;
}
function nlMaisPerto(livres, x, y) {
  let best = -1, bd = 1e9;
  for (const i of livres) { const c = nlSlots[i], d = dist(c.bx + 1, c.by + 1, x, y); if (d < bd) { bd = d; best = i; } }
  return best;
}
function nlConstruir(spr, i) {
  const s = nlSlots[i], x = s.bx * TILE + 1, y = (s.by + 2) * TILE - 30;
  const o = { spr, x, y, w: 30, h: 30, col: { x0: x + 1, y0: y + 16, x1: x + 29, y1: y + 30 } };
  objects.push(o); colliders.push(o.col); nlObjs.push(o);
}
function nlMontar() {
  if (!tiles) return;
  if (!nlSlots) nlSlots = nlCalcSlots();
  for (const o of nlObjs) { objects.splice(objects.indexOf(o), 1); colliders.splice(colliders.indexOf(o.col), 1); }
  nlObjs = []; nlFachadas.clear();
  const livres = new Set(nlSlots.map((_, i) => i));
  if (nlCasaMarina < 0) nlCasaMarina = nlMaisPerto(livres, 23, 21);   // no fim da rua, mais sossegado
  if (nlCasaMarina < 0) return;
  livres.delete(nlCasaMarina);
  nlConstruir(DECOR.casas[3], nlCasaMarina);
  // antes do celular, só a Casa LDV aparece (ela é o cenário da missão)
  const vis = nlLugares().filter(l => celularLiberado() || l.id === NL_LDV);
  vis.sort((a, b) => (b.id === NL_LDV) - (a.id === NL_LDV));
  const slots = nlDados.slots;
  for (const l of vis) { const i = slots[l.id]; if (i !== undefined && livres.has(i)) { livres.delete(i); nlFachadas.set(l.id, i); } }
  for (const l of vis) {   // a Casa LDV fica perto do Centro (sem encostar no Theatro); os outros, em volta
    if (nlFachadas.has(l.id)) continue;
    const i = nlMaisPerto(livres, 30, 18);
    if (i < 0) break;   // sem quarteirão livre: o lugar continua no celular, só não ganha fachada
    livres.delete(i); slots[l.id] = i; nlFachadas.set(l.id, i);
  }
  for (const l of vis) { const i = nlFachadas.get(l.id); if (i !== undefined) nlConstruir(nlFachadaSpr(l), i); }
  nlGuardarCache();
  if (S && P.x && !canStand(P.x, P.y)) { const p = nearestWalkable(P.x, P.y); P.x = p.x; P.y = p.y; }   // um prédio novo não prende a Marina
}
// ponto na calçada, em frente à porta
function nlPortaCasa(i) { const s = nlSlots && nlSlots[i]; return s ? { x: s.bx * TILE + 16, y: (s.by + 2) * TILE + 4 } : null; }
function nlPorta(id) { return nlFachadas.has(id) ? nlPortaCasa(nlFachadas.get(id)) : null; }
function casaMarinaPorta() { return nlCasaMarina >= 0 ? nlPortaCasa(nlCasaMarina) : null; }

const nlSprCache = new Map();
function nlFachadaSpr(l) {
  const k = l.id + '|' + l.nome;
  if (nlSprCache.has(k)) return nlSprCache.get(k);
  let h = 0; for (const ch of l.id) h = (h * 31 + ch.charCodeAt(0)) | 0;
  const pal = [['#f4e4c8', '#c0392b', '#fff4e0'], ['#e8f0e0', '#2f7a46', '#f4fff0'], ['#f6dfe6', '#c0446e', '#fff0f5'], ['#e2ecf4', '#2a5ba8', '#f0f6ff'], ['#f6ecd0', '#d88a1a', '#fff8e8']];
  const [wall, cor, claro] = l.id === NL_LDV ? ['#f1e2c6', '#b8322a', '#fff4dc'] : pal[Math.abs(h) % pal.length];
  const spr = mkHD(60, 60, g => {
    R(g, 2, 12, 56, 48, wall); R(g, 50, 12, 8, 48, shade(wall, -24)); R(g, 0, 10, 60, 3, shade(wall, -40));
    // letreiro
    R(g, 3, 0, 54, 12, '#2a1e18'); R(g, 3, 0, 54, 1, '#5a4438'); R(g, 3, 11, 54, 1, '#120c08');
    g.fillStyle = '#ffe6a0'; g.textBaseline = 'middle'; g.textAlign = 'center';
    let fs = 8, txt = l.nome; g.font = `bold ${fs}px sans-serif`;
    while (g.measureText(txt).width > 50 && fs > 5) { fs--; g.font = `bold ${fs}px sans-serif`; }
    while (g.measureText(txt).width > 50 && txt.length > 3) txt = txt.slice(0, -2) + '…';
    g.fillText(txt, 30, 6.5);
    // toldo listrado com babado
    for (let x = 0; x < 60; x += 6) R(g, x, 16, 3, 9, cor), R(g, x + 3, 16, 3, 9, claro);
    for (let x = 1.5; x < 60; x += 6) { disc(g, x, 25, 1.6, cor); disc(g, x + 3, 25, 1.6, claro); }
    // vitrines com luz quente e porta
    for (const x of [6, 38]) { R(g, x, 31, 16, 15, '#f2c86a'); R(g, x, 31, 16, 2, '#fff0b8'); R(g, x + 7, 31, 1, 15, '#c89a4a'); R(g, x - 1, 46, 18, 2, '#d8d0c0'); }
    R(g, 24, 38, 12, 22, '#6a4a2a'); R(g, 24, 38, 12, 2, '#4a3020'); R(g, 26, 41, 8, 7, '#f2c86a'); R(g, 33, 51, 1, 2, '#f2c230');
    // vasinhos na calçada
    for (const x of [1, 53]) { R(g, x, 54, 6, 6, '#b5653a'); disc(g, x + 3, 52, 3.5, '#3f9a48'); disc(g, x + 2, 51, 2, '#6ac25a'); }
    if (l.id === NL_LDV) {   // varal de luzinhas na fachada da Casa LDV
      pline(g, 2, 14, 30, 16, '#3a3a3a', 1); pline(g, 30, 16, 58, 14, '#3a3a3a', 1);
      for (let x = 4; x < 58; x += 5) disc(g, x, 15 + Math.sin(x / 9) * 0.8 + 1, 1, ['#ffe680', '#ff9a6a', '#fff4c0'][x % 3]);
    }
    R(g, 0, 58, 60, 2, 'rgba(0,0,0,0.15)');
  });
  nlSprCache.set(k, spr);
  return spr;
}

// ---------------------------------------------------------------------
//  Ligações com o jogo
// ---------------------------------------------------------------------
function celularInteractables(out) {
  if (!S || !celularLiberado()) return;
  for (const [id] of nlFachadas) {
    const l = nlLugar(id), p = nlPorta(id); if (!l || !p) continue;
    out.push({ x: p.x, y: p.y - 4, label: l.nome, icon: '🍽️', fn: () => openCelular({ tela: 'lugar', id }) });
  }
}
function celularTasks(out) {
  if (!S || !celularLiberado()) return;
  for (const m of nlProximas().slice(0, 2)) {
    const l = nlLugar(m.rid), p = nlPorta(m.rid);
    out.unshift({ icon: '🍕', txt: `<b>Encontro com o Pedro:</b> ${nlEsc(l.nome)}`, where: `${nlFmtData(m.iso)} • Fortaleza`, go: p ? { x: p.x, y: p.y + 6 } : null, done: false, especial: true });
  }
  for (const m of nlParaAvaliar().slice(0, 2)) out.push({ icon: '⭐', txt: `Avaliar ${nlEsc(nlLugar(m.rid).nome)} no celular 📱`, where: `Fomos em ${nlFmtCurta(m.iso)}`, done: false, optional: true });
}
function celularHUD() {
  const b = $('#btnCel'); if (!b) return;
  b.hidden = !celularLiberado();
  b.classList.toggle('novo', celularLiberado() && !S.celVisto);   // pulsa até ela abrir o celular pela 1ª vez
}

// ---------------------------------------------------------------------
//  O celular
// ---------------------------------------------------------------------
let cel = null;   // { tela, id, notas, msg }
function openCelular(estado = { tela: 'home' }) {
  if (!celularLiberado()) return;
  cel = Object.assign({ msg: '' }, estado);
  if (!S.celVisto) { S.celVisto = true; save(); celularHUD(); }
  const m = openModal(`<div class="cel">
      <div class="celTopo"><span id="celHora"></span><i></i><span>📶 🔋</span></div>
      <div class="celTela" id="celTela"></div>
      <div class="celBarra"><button class="celHome" id="celHome" aria-label="Tela inicial"></button></div>
    </div>`, 'celModal');
  m.querySelector('#celHome').onclick = () => { if (cel.tela === 'home') closeModal(); else nlIr('home'); };
  nlRedesenhar();
  if (Date.now() - nlDados.at > 60e3) nlCarregar();
}
function nlIr(tela, extra = {}) { cel = Object.assign({ msg: '' }, { tela }, extra); nlRedesenhar(); const t = $('#celTela'); if (t) t.scrollTop = 0; }
function nlRedesenhar() {
  const t = $('#celTela'); if (!t || !cel) return;
  $('#celHora').textContent = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  t.classList.toggle('home', cel.tela === 'home');
  const f = { home: nlTelaHome, lista: nlTelaLista, lugar: nlTelaLugar, marcar: nlTelaMarcar, avaliar: nlTelaAvaliar, memorias: nlTelaMemorias }[cel.tela] || nlTelaHome;
  f(t);
}
function nlStatusHTML() {
  if (nlStatus === 'carregando') return '<p class="celInfo">🔄 Atualizando…</p>';
  if (nlStatus === 'erro') return `<p class="celInfo">📴 Sem conexão agora.${nlDados.at ? ` Mostrando o que foi visto em ${nlFmtCurta(new Date(nlDados.at).toISOString())}.` : ''}</p>`;
  return '';
}
function nlCab(titulo, voltar) {
  return `<div class="celCab">${voltar ? `<button class="celVoltar" data-volta="${voltar}">‹</button>` : '<span></span>'}<b>${titulo}</b><span></span></div>`;
}
function nlLigar(t) {
  t.querySelectorAll('[data-volta]').forEach(b => b.onclick = () => { const [tela, id] = b.dataset.volta.split(':'); nlIr(tela, { id }); });
}
function nlMiniatura(l, cls = 'celFoto') {
  const u = nlFotoUrl(l), ini = nlEsc((l.nome || '?').trim()[0] || '?');
  return `<div class="${cls}"><span>${ini}</span>${u ? `<img src="${nlEsc(u)}" alt="" loading="lazy" onerror="this.remove()">` : ''}</div>`;
}

function nlTelaHome(t) {
  const prox = nlProximas()[0];
  t.innerHTML = `<div class="celHomeTela">
      <div class="celRelogio">${new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}<small>${new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }).replace(/^./, c => c.toUpperCase())}</small></div>
      ${prox ? `<button class="celNotif" id="celProx">🍕 <span><b>Próximo encontro</b><br>${nlEsc(nlLugar(prox.rid).nome)} • ${nlFmtData(prox.iso)}</span></button>` : ''}
      <div class="celApps">
        <button class="celApp" id="appLugares"><i style="background:#c0392b">🍕</i>Nossos lugares</button>
        <button class="celApp" id="appMem"><i style="background:#c0446e">💛</i>Memórias</button>
        <a class="celApp" href="${NL.site}" target="_blank" rel="noopener"><i style="background:#2a5ba8">🗺️</i>Site</a>
      </div>
    </div>`;
  t.querySelector('#appLugares').onclick = () => nlIr('lista');
  t.querySelector('#appMem').onclick = () => nlIr('memorias');
  const p = t.querySelector('#celProx'); if (p) p.onclick = () => nlIr('lugar', { id: prox.rid });
}

function nlTelaLista(t) {
  const prox = new Map(); for (const m of nlProximas()) if (!prox.has(m.rid)) prox.set(m.rid, m);
  const ls = nlLugares().sort((a, b) => {
    const pa = prox.get(a.id), pb = prox.get(b.id);
    if (pa && pb) return new Date(pa.iso) - new Date(pb.iso);
    if (pa || pb) return pa ? -1 : 1;
    return a.nome.localeCompare(b.nome, 'pt-BR');
  });
  t.innerHTML = nlCab('🍕 Nossos lugares', 'home') + nlStatusHTML() + ls.map(l => {
    const p = prox.get(l.id), passadas = nlDatas(l.id).filter(m => new Date(m.iso) <= Date.now()).length;
    const tag = p ? `<em class="celTag on">📅 ${nlFmtCurta(p.iso)}</em>` : passadas ? `<em class="celTag">✔️ fomos ${passadas > 1 ? passadas + 'x' : ''}</em>` : '';
    return `<button class="celItem" data-l="${nlEsc(l.id)}">${nlMiniatura(l)}<span><b>${nlEsc(l.nome)}</b><small>${nlEsc(l.endereco)}</small>${tag}</span></button>`;
  }).join('') + '<p class="celInfo">Para adicionar ou editar um lugar, use o 🗺️ Site.</p>';
  nlLigar(t);
  t.querySelectorAll('[data-l]').forEach(b => b.onclick = () => nlIr('lugar', { id: b.dataset.l }));
}

function nlTelaLugar(t) {
  const l = nlLugar(cel.id); if (!l) return nlIr('lista');
  const ds = nlDatas(l.id), futuras = ds.filter(m => new Date(m.iso) > Date.now()), passadas = ds.filter(m => new Date(m.iso) <= Date.now()).reverse();
  const linha = (m, foi) => `<div class="celData"><b>${foi ? 'Foi em' : 'Marcado para'}</b> ${nlFmtData(m.iso)}${m.recado ? `<small>“${nlEsc(m.recado)}”</small>` : ''}${foi && S.avaliadas.includes(m.id) ? '<small>⭐ avaliado</small>' : ''}</div>`;
  const link = nlUrl(l.link), p = nlPorta(l.id);
  t.innerHTML = nlCab(nlEsc(l.nome), 'lista') + nlStatusHTML() + `
    ${nlMiniatura(l, 'celCapa')}
    <p class="celEnd">📍 ${nlEsc(l.endereco)}${link ? ` • <a href="${nlEsc(link)}" target="_blank" rel="noopener">Instagram/site</a>` : ''}</p>
    ${cel.msg ? `<div class="celMsg">${cel.msg}</div>` : ''}
    <div class="celBtns">
      <button class="btn" id="nlMarcar">📅 Marcar um dia</button>
      ${ds.length ? '<button class="btn ghost" id="nlAvaliar">⭐ Avaliar</button>' : ''}
      ${p ? '<button class="btn ghost" id="nlIrLa">🚙 Ir até lá</button>' : ''}
    </div>
    ${futuras.length ? `<h4>Próximas datas</h4>${futuras.map(m => linha(m, false)).join('')}` : ''}
    ${passadas.length ? `<h4>Já fomos</h4>${passadas.map(m => linha(m, true)).join('')}` : ''}
    ${!ds.length ? '<p class="celInfo">Ainda sem data marcada aqui.</p>' : ''}`;
  nlLigar(t);
  t.querySelector('#nlMarcar').onclick = () => nlIr('marcar', { id: l.id });
  const av = t.querySelector('#nlAvaliar'); if (av) av.onclick = () => nlIr('avaliar', { id: l.id });
  const ir = t.querySelector('#nlIrLa'); if (ir) ir.onclick = () => { closeModal(); travelTo(p.x, p.y + 6); };
}

const nlAgoraLocal = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 16); };
function nlTelaMarcar(t) {
  const l = nlLugar(cel.id); if (!l) return nlIr('lista');
  t.innerHTML = nlCab('📅 Marcar um dia', 'lugar:' + l.id) + `
    <p class="celEnd"><b>${nlEsc(l.nome)}</b><br>O Pedro recebe o aviso na hora. 📲</p>
    <label class="celCampo">Dia e hora<input type="datetime-local" id="nlQuando" min="${nlAgoraLocal()}"></label>
    <label class="celCampo">Recado (opcional)<textarea id="nlRecado" rows="3" maxlength="280" placeholder="ex.: bora? 😄"></textarea></label>
    <div class="celMsg erro" id="nlErro" hidden></div>
    <div class="celBtns"><button class="btn" id="nlEnviar">Marcar este dia</button></div>`;
  nlLigar(t);
  const btn = t.querySelector('#nlEnviar'), erro = t.querySelector('#nlErro');
  const falha = msg => { erro.textContent = msg; erro.hidden = false; btn.disabled = false; btn.textContent = 'Marcar este dia'; };
  btn.onclick = async () => {
    const val = t.querySelector('#nlQuando').value, d = new Date(val);
    if (!val || isNaN(d)) return falha('Escolha o dia e a hora.');
    const recado = t.querySelector('#nlRecado').value.trim(), id = nlId();
    btn.disabled = true; btn.textContent = 'Marcando…'; erro.hidden = true;
    try { await nlInserir('marcacoes', { id, restaurante_id: l.id, data_hora: d.toISOString(), comentario: recado || null }); }
    catch (e) { console.error(e); return falha('Não deu para marcar. Confira a internet e tente de novo.'); }
    nlDados.marc.push({ id, rid: l.id, iso: d.toISOString(), recado }); nlGuardarCache();
    sfx.ok(); updateHUD();
    nlIr('lugar', { id: l.id, msg: '✅ Marcado! O Pedro recebeu o aviso. 📲' });
  };
}

function nlTelaAvaliar(t) {
  const l = nlLugar(cel.id); if (!l) return nlIr('lista');
  const ds = nlDatas(l.id), passadas = ds.filter(m => new Date(m.iso) <= Date.now());
  const alvo = passadas.length ? passadas[passadas.length - 1] : ds[0];   // como no site: a visita mais recente que já passou
  if (!cel.notas) cel.notas = { musica: null, espaco: null, comida: null };
  t.innerHTML = nlCab('⭐ Avaliar', 'lugar:' + l.id) + `
    <p class="celEnd"><b>${nlEsc(l.nome)}</b>${alvo ? `<br><small>${new Date(alvo.iso) <= Date.now() ? 'Visita de' : 'Data marcada para'} ${nlFmtData(alvo.iso)}</small>` : ''}</p>
    ${NL_CATEGORIAS.map(c => `<div class="celNota"><span>${c.rotulo}<small>${c.dica}</small></span><div>${[1, 2, 3, 4, 5].map(n => `<button data-c="${c.id}" data-n="${n}" class="${(cel.notas[c.id] || 0) >= n ? 'on' : ''}" aria-label="${n} estrelas">★</button>`).join('')}</div></div>`).join('')}
    <label class="celCampo">Como foi? (opcional)<textarea id="nlComo" rows="3" maxlength="500"></textarea></label>
    <div class="celMsg erro" id="nlErro" hidden></div>
    <div class="celBtns"><button class="btn" id="nlEnviar">Enviar avaliação</button></div>`;
  nlLigar(t);
  t.querySelectorAll('[data-c]').forEach(b => b.onclick = () => {
    const c = b.dataset.c, n = +b.dataset.n;
    cel.notas[c] = cel.notas[c] === n ? null : n;   // tocar de novo na mesma estrela tira a nota
    t.querySelectorAll(`[data-c="${c}"]`).forEach(x => x.classList.toggle('on', (cel.notas[c] || 0) >= +x.dataset.n));
  });
  const btn = t.querySelector('#nlEnviar'), erro = t.querySelector('#nlErro');
  const falha = msg => { erro.textContent = msg; erro.hidden = false; btn.disabled = false; btn.textContent = 'Enviar avaliação'; };
  btn.onclick = async () => {
    if (NL_CATEGORIAS.every(c => cel.notas[c.id] == null)) return falha('Dê nota a pelo menos uma categoria.');
    const linha = { restaurante_id: l.id, marcacao_id: alvo ? alvo.id : null, comentario: t.querySelector('#nlComo').value.trim() || null };
    for (const c of NL_CATEGORIAS) linha[c.id] = cel.notas[c.id];
    btn.disabled = true; btn.textContent = 'Enviando…'; erro.hidden = true;
    try { await nlInserir('avaliacoes', linha); }
    catch (e) { console.error(e); return falha('Não deu para enviar. Confira a internet e tente de novo.'); }
    const primeira = alvo && !S.avaliadas.includes(alvo.id);
    if (alvo && primeira) S.avaliadas.push(alvo.id);
    sfx.ok(); save(); updateHUD();
    if (primeira) addStats({ soc: 2 });   // viver a cidade e apoiar o comércio local também é economia 🤝
    nlIr('lugar', { id: l.id, msg: '⭐ Avaliação enviada! Obrigado. 💛' });
  };
}

function nlTelaMemorias(t) {
  const mems = [];
  if (albumAberto()) mems.push({ id: 'pacoti', icon: '🌊', nome: 'Foz do Rio Pacoti', sub: 'Aquiraz', fn: () => openMemoriaPacoti(false) });
  if (ldvFeita()) mems.push({ id: 'ldv', icon: '🍕', nome: 'Pizza na Casa LDV', sub: 'Fortaleza • 28 de novembro de 2026', fn: () => openMemoriaLDV(false) });
  t.innerHTML = nlCab('💛 Memórias', 'home') + mems.map((m, i) => `<button class="celItem" data-m="${i}"><div class="celFoto"><span>${m.icon}</span></div><span><b>${m.nome}</b><small>${m.sub}</small></span></button>`).join('')
    + '<p class="celInfo">Os cartões-postais dos lugares do Ceará ficam no álbum do menu ⚙️.</p>';
  nlLigar(t);
  t.querySelectorAll('[data-m]').forEach(b => b.onclick = () => mems[+b.dataset.m].fn());
}
