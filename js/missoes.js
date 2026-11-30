// =====================================================================
//  Missões especiais: memórias da vida real da Marina, revividas no jogo.
//  A primeira é "Um dia no Rio Pacoti": completar abre o Álbum de memórias,
//  e daí em diante os lugares especiais do Ceará viram lembranças.
// =====================================================================

// Pedro: cabelo cacheado, bigode e cavanhaque (da foto), roupa de praia
const PEDRO_LOOK = { cabelo: 'cacheado', baixo: 'short', barba: true, boca: 'fechada', pal: {
  S: '#e6b496', s: '#cf9878', t: '#b98262', H: '#1a120e', h: '#2c1f18', L: '#4a372c', l: '#5e483a', R: '#b5675c', r: '#c98a7a', P: '#e6b496', B: '#5a3018',
  C: '#2f6f8f', c: '#24586f', U: '#f4f0e4', Y: '#f2c230', G: '#5fa84a', O: '#e2453a', J: '#d8c9a0', j: '#b8a880', F: '#2a2a2a', f: '#151515' } };
const PEDRO_PHOTO = '<img src="assets/pedro.jpg" alt="Pedro" class="photo">';
let PEDRO = null;

// posições (em tiles) na Foz do Rio Pacoti e em Fortaleza
const PACOTI = {
  encontro: [54.5, 16.7],        // Pedro espera no fim da Beira-Mar
  chegada: [67.6, 22.7],         // onde a viatura deixa a Marina
  pedroMargem: [68.5, 21.7],
  entrada: [67.2, 21.7],         // "Entrar no rio"
  noRio: [65.8, 21.7],           // Marina dentro d'água
  pedroRio: [65.2, 22.7],
  peixes: [[65.5, 20.6], [64.6, 22.6], [66.4, 23.5]],
  canga: [68.3, 23.0],           // canga com as uvas
  pedroCanga: [69.3, 22.9],
  agua: [64, 20, 66, 23],        // trecho de rio raso onde dá para entrar (tiles x0, y0, x1, y1)
};
const tp = ([x, y]) => ({ x: x * TILE, y: y * TILE });

function mp() { if (!S.missoes) S.missoes = {}; return S.missoes.pacoti || (S.missoes.pacoti = { etapa: 0, peixes: [] }); }
function albumAberto() { return !!(S && S.missoes && S.missoes.pacoti && S.missoes.pacoti.etapa >= 5); }

// rio raso liberado para banho durante a missão
function aguaLiberada(tx, ty) {
  if (!S || !S.missoes || !S.missoes.pacoti) return false;
  const e = S.missoes.pacoti.etapa, [x0, y0, x1, y1] = PACOTI.agua;
  return (e === 2 || e === 3) && tx >= x0 && tx <= x1 && ty >= y0 && ty <= y1 && tiles[ty * W + tx] === T.RIVER;
}

// ---------------------------------------------------------------------
//  Cenas
// ---------------------------------------------------------------------
// tela de transição com texto (viagem, passagem de tempo)
function cena(txt, meio, fim) {
  const f = $('#fade');
  f.innerHTML = `<div class="cenaTxt">${txt}</div>`; f.classList.add('on', 'cena');
  setTimeout(() => {
    if (meio) meio();
    setTimeout(() => { f.classList.remove('on'); setTimeout(() => { f.innerHTML = ''; f.classList.remove('cena'); if (fim) fim(); }, 420); }, 2300);
  }, 420);
}
let porDoSol = 0, porDoSolAlvo = 0;   // luz dourada do fim da tarde no final da missão

function falarPedro(lines, cb) { say(lines.map(([who, text]) => ({ who: who === 'p' ? 'pedro' : who === 'm' ? 'marina' : 'sistema', text })), cb); }

function conviteRio() {
  falarPedro([
    ['p', 'Oi, Marina! 😄 Lembra daquele dia na Foz do Rio Pacoti, lá em Aquiraz?'],
    ['m', 'Como esquecer? Foi um dia lindo!'],
    ['p', 'Bora relembrar? Pega as tuas uvas que a gente vai daqui de Fortaleza até lá. 🚗'],
    ['m', 'Uvas na bolsa! Bora! 🍇'],
  ], () => cena('🚗 De Fortaleza até a Foz do Rio Pacoti, em Aquiraz…', () => {
    mp().etapa = 1;
    const c = nearestWalkable(PACOTI.chegada[0] * TILE, PACOTI.chegada[1] * TILE); P.x = c.x; P.y = c.y; P.dir = 'right';
    curRegion = null; save(); updateHUD();
  }));
}
function chegadaRio() {
  falarPedro([
    ['p', 'Chegamos! Aqui é onde o Rio Pacoti encontra o mar, entre Fortaleza e Aquiraz.'],
    ['p', 'Sabia que ele nasce lá na Serra de Baturité? Desce a serra, atravessa o sertão e vem terminar bem aqui.'],
    ['p', 'E essa região toda é a APA do Rio Pacoti, uma Área de Proteção Ambiental do estado. Ou seja: um pedacinho do teu trabalho na SEMA! 🌿'],
    ['m', 'Hoje eu tô de folga… mas de olho! 😄 Bora pro rio?'],
  ], () => { mp().etapa = 2; save(); updateHUD(); toast('🌊 Entre no rio pela margem e procure os peixes!', 4000); });
}
function entrarNoRio() {
  const p = tp(PACOTI.noRio); P.x = p.x; P.y = p.y; P.dir = 'down';
  sfx.plant(); save();
  falarPedro([['m', 'Que água gostosa! Tá geladinha e bem rasinha. 🌊'], ['p', 'Olha com calma… dá pra ver os peixinhos passando!']]);
}
const FALAS_PEIXES = [
  [['m', 'Pedro, olha! Peixinhos passando bem pertinho do meu pé! 🐟'], ['p', 'Eles adoram essa água rasinha. O mangue aqui da foz é um berçário: muito peixe nasce e cresce protegido entre as raízes.']],
  [['m', 'Ali tem mais! Parecem prateados com o sol batendo.'], ['p', 'Aqui a água é salobra: mistura a água doce do rio com a salgada do mar. Por isso aparece peixe de rio e peixe de mar no mesmo lugar.']],
  [['m', 'Um cardumezinho inteiro! Nem acredito que dá pra ver daqui de cima.'], ['p', 'E esse mesmo rio ajuda a matar a sede de Fortaleza: o Açude Pacoti, rio acima, faz parte do sistema que leva água pra cidade.']],
];
function verPeixes(i) {
  const m = mp();
  if (m.peixes.includes(i)) return;
  m.peixes.push(i); save(); sfx.ok();
  const fim = m.peixes.length >= PACOTI.peixes.length;
  falarPedro(FALAS_PEIXES[m.peixes.length - 1].concat(fim ? [['p', 'Que banho bom… mas já tô ficando com fome.'], ['m', 'Ainda bem que eu trouxe uvas! Vem, vamos sentar na canga. 🍇']] : []),
    () => { if (fim) { m.etapa = 3; save(); updateHUD(); toast('🍇 Saia do rio e vá até a canga dividir as uvas', 4000); } else updateHUD(); });
}
function dividirUvas() {
  const m = mp();
  falarPedro([
    ['m', 'Uvinhas pra gente! 🍇'],
    ['p', 'Banho de rio e uva depois… não tem combinação melhor. Valeu por lembrar de trazer!'],
    ['p', 'Olha como o sol fica bonito refletindo na água. Daqui dá pra ver o rio, o mangue e o mar ao mesmo tempo.'],
  ], () => {
    m.etapa = 4; save(); porDoSolAlvo = 1;
    setTimeout(() => falarPedro([
      ['p', 'Sabe, Marina… fiquei muito feliz de ter vivido esse dia aqui com você.'],
      ['p', 'No meio de tanta correria no dia a dia, reservar um tempo da nossa vida para as pessoas que amamos faz com que a vida seja mais linda e valiosa.'],
      ['p', 'E nada mais justo do que revisitar essas boas memórias e momentos felizes juntos, que vamos guardar para sempre, relembrando os bons sentimentos que sentimos.'],
      ['p', 'Vou guardar esse dia sempre na memória. 💛'],
      ['m', 'Eu também, Pedro. Foi um dia muito especial. 😊'],
    ], () => { m.etapa = 5; save(); sfx.ok(); updateHUD(); openMemoriaPacoti(true); avisarMissao(); setTimeout(() => { porDoSolAlvo = 0; }, 1500); }), 900);
  });
}

// ---------------------------------------------------------------------
//  A memória guardada (com uma "foto" desenhada do momento)
// ---------------------------------------------------------------------
function polaroidPacoti() {
  if (!PEDRO) PEDRO = buildMarina(PEDRO_LOOK);
  const cv = mkCanvas(240, 150, g => {
    g.imageSmoothingEnabled = false;
    const sky = g.createLinearGradient(0, 0, 0, 60); sky.addColorStop(0, '#f6b36a'); sky.addColorStop(1, '#ffe2a8');
    g.fillStyle = sky; g.fillRect(0, 0, 240, 60);
    disc(g, 180, 50, 14, '#fff2c0');
    R(g, 0, 52, 240, 18, '#3a8fc4'); R(g, 0, 52, 240, 2, '#f8d8a0'); for (let x = 4; x < 240; x += 14) R(g, x, 58 + (x % 3), 6, 1, '#bfe4f6');
    R(g, 0, 70, 240, 80, '#ecd89c'); R(g, 0, 70, 240, 3, '#f9edc4');
    // rio com os dois dentro
    g.fillStyle = '#3a95cf'; g.beginPath(); g.ellipse(100, 108, 70, 22, 0, 0, 7); g.fill();
    g.fillStyle = '#4aa6dc'; g.beginPath(); g.ellipse(96, 104, 56, 14, 0, 0, 7); g.fill();
    for (const [x, y] of [[60, 112], [130, 100], [92, 120], [118, 116]]) { R(g, x, y, 5, 2, '#f2d27a'); R(g, x - 2, y, 2, 2, '#d8b45a'); }
    const meio = (spr, x, y) => { g.drawImage(spr, 0, 0, 32, 31, x, y, 32 * 1.1, 31 * 1.1); R(g, x - 2, y + 33, 40, 2, 'rgba(255,255,255,0.7)'); };
    meio(MARINA.down[0], 70, 70); meio(PEDRO.down[0], 104, 72);
    // canga e uvas
    R(g, 178, 104, 46, 24, '#e2453a'); for (let x = 178; x < 224; x += 8) R(g, x, 104, 4, 24, '#fffdf4');
    for (const [x, y] of [[196, 110], [200, 110], [198, 114], [202, 114], [194, 114], [198, 118]]) disc(g, x, y, 2, '#6a2a7a');
    // mangue ao fundo
    for (const x of [6, 22, 214, 230]) { disc(g, x, 64, 9, '#2f6a3a'); disc(g, x - 2, 61, 5, '#4a8a4a'); }
  });
  return cv.toDataURL();
}
function openMemoriaPacoti(primeiraVez) {
  openModal(`<div class="memoria">
    <div class="polaroid"><img src="${polaroidPacoti()}" alt="Marina e Pedro no Rio Pacoti"><span>Rio Pacoti 💛</span></div>
    <h2>💛 Foz do Rio Pacoti</h2>
    <p class="muted center">Aquiraz, Ceará</p>
    <ul class="memList"><li>🚗 A ida de Fortaleza até o rio</li><li>🌊 O banho na água rasinha</li><li>🐟 Os peixinhos que a Marina viu</li><li>🍇 As uvas que ela levou</li></ul>
    <blockquote>“No meio de tanta correria no dia a dia, reservar um tempo da nossa vida para as pessoas que amamos faz com que a vida seja mais linda e valiosa. E nada mais justo do que revisitar essas boas memórias e momentos felizes juntos, que vamos guardar para sempre, relembrando os bons sentimentos que sentimos.”<cite>Pedro</cite></blockquote>
    ${primeiraVez ? '<div class="box ok small">📸 <b>Álbum de memórias aberto!</b> Agora cada lugar especial do Ceará que você visitar vira uma lembrança no álbum (menu ⚙️). Esta é a primeira.</div>' : ''}
    <div class="row"><button class="btn" data-close>Guardar no coração 💛</button></div>
  </div>`, 'memModal');
}

// ---------------------------------------------------------------------
//  Ligações com o jogo
// ---------------------------------------------------------------------
// Onde o Pedro está: nas missões, no lugar da cena; fora delas ele fica sempre em
// algum lugar do jogo (a Marina pediu): seguindo a Marina, na porta do próximo
// encontro marcado no 📱 ou, sem data marcada, na Casa LDV.
function pedroPos() {
  const e = mp().etapa;
  if (e === 0) return tp(PACOTI.encontro);
  if (e === 1) return tp(PACOTI.pedroMargem);
  if (e === 2) return tp(PACOTI.pedroRio);
  if (e === 3 || e === 4) return tp(PACOTI.pedroCanga);
  if (!ldvFeita()) return ldvPedroPos() || tp(PACOTI.encontro);
  if (pedroSeguindo() && PF.on) return PF;
  const prox = nlProximas().find(m => nlPorta(m.rid));
  const porta = prox ? nlPorta(prox.rid) : null;
  if (porta) return { x: porta.x + 12, y: porta.y + 2 };
  const L = ldvPos();
  return L ? L.pedro : tp(PACOTI.encontro);
}
function emAgua(x, y) { const t = tileAt(x, y - 2); return t === T.RIVER || t === T.SHALLOW || t === T.LAKE; }
function missaoInteractables(out) {
  if (!S) return;
  const m = mp(), e = m.etapa, pp = pedroPos();
  if (e === 0) out.push({ x: pp.x, y: pp.y, label: 'Conversar • Pedro', icon: '💛', fn: conviteRio });
  if (e === 1) out.push({ x: pp.x, y: pp.y, label: 'Conversar • Pedro', icon: '💛', fn: chegadaRio });
  if (e === 2 && !emAgua(P.x, P.y)) { const p = tp(PACOTI.entrada); out.push({ x: p.x, y: p.y, label: 'Entrar no rio', icon: '🌊', fn: entrarNoRio }); }
  if (e === 2) PACOTI.peixes.forEach((f, i) => { if (!m.peixes.includes(i)) { const p = tp(f); out.push({ x: p.x, y: p.y + 4, label: 'Olhar os peixinhos', icon: '🐟', fn: () => verPeixes(i) }); } });
  const c = tp(PACOTI.canga);
  if (e === 3) out.push({ x: c.x, y: c.y + 6, label: 'Dividir as uvas', icon: '🍇', fn: dividirUvas });
  if (e >= 5) out.push({ x: c.x, y: c.y + 6, label: 'Relembrar o dia no Pacoti', icon: '💛', fn: () => openMemoriaPacoti(false) });
  if (e >= 5) ldvInteractables(out, pp);
}
function missaoTasks(out) {
  if (!S) return;
  const m = mp(), e = m.etapa;
  if (e >= 5) return ldvTasks(out);
  const txt = ['encontrar o Pedro no fim da Beira-Mar', 'conversar com o Pedro na Foz do Rio Pacoti', `entrar no rio e procurar os peixinhos (${m.peixes.length}/3)`, 'dividir as uvas com o Pedro 🍇', 'aproveitar o fim de tarde'][e];
  const go = e === 0 ? tp(PACOTI.encontro) : tp(PACOTI.chegada);
  out.unshift({ icon: '💛', txt: `<b>Missão especial:</b> ${txt}`, where: e === 0 ? 'Fortaleza' : 'Foz do Rio Pacoti • Aquiraz', go: { x: go.x - 14, y: go.y + 2 }, done: false, especial: true });
}
function missaoMapMarkers(dot) {
  if (!S) return;
  if (mp().etapa < 5) { const p = mp().etapa === 0 ? PACOTI.encontro : PACOTI.chegada; dot(p[0] * 4, p[1] * 4, '#ff7ab0', 6); return; }
  const pp = pedroPos(); if (pp) dot(pp.x / TILE * 4, pp.y / TILE * 4, '#ff7ab0', ldvFeita() ? 4 : 6);
}

// ---------------------------------------------------------------------
//  Pedro fora das missões: conversa e "vem comigo"
// ---------------------------------------------------------------------
const PF = { x: 0, y: 0, dir: 'down', moving: false, animT: 0, on: false };   // posição do Pedro quando segue a Marina
function pedroSeguindo() { return !!(S && S.pedroSegue && ldvFeita()); }
function missaoUpdate(dt) {
  if (!pedroSeguindo()) { PF.on = false; return; }
  const atras = { down: [0, -12], up: [0, 12], left: [12, 0], right: [-12, 0] }[P.dir] || [0, -12];
  const tx = P.x + atras[0], ty = P.y + atras[1];
  if (!PF.on || dist(PF.x, PF.y, tx, ty) > 140) { PF.x = tx; PF.y = ty; PF.on = true; PF.dir = P.dir; }   // viagem de viatura: ele vai junto
  const d = dist(PF.x, PF.y, tx, ty);
  if (d > 4) {
    const sp = Math.min(d, SPEED * (d > 30 ? 1.9 : 1.05) * dt), dx = (tx - PF.x) / d, dy = (ty - PF.y) / d;
    PF.x += dx * sp; PF.y += dy * sp;
    PF.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
    PF.moving = true; PF.animT += dt * 9;
  } else { PF.moving = false; PF.dir = P.dir; }
}
function falasPedro() {
  const op = [], est = estacao(), prox = nlProximas()[0];
  if (S.fires.length) op.push([['p', `Vi que tem queimada em ${regionById(S.fires[0].region).name}. Vai com cuidado e chama a brigada, viu? 🔥`]]);
  if (prox) op.push([['p', `Tô contando os dias pra ${nlLugar(prox.rid).nome}: ${nlFmtData(prox.iso)}! 😄`]]);
  else op.push([['p', 'Bora marcar o próximo lugar? É só escolher no 📱 que eu recebo o aviso na hora.']]);
  op.push([['p', est.sede ? `${est.icon} Tempo seco, hein? Não esquece de regar as mudas. 💧` : `${est.icon} Com essa chuva, as mudas crescem sozinhas. O sertão fica todo verde!`]]);
  op.push([['p', 'E aí, muito parecer pra assinar hoje na SEMA?'], ['m', 'Sempre tem! Mas tô dando conta. 💪']]);
  op.push([['p', 'Lembrei da pizza de frango da Casa LDV agora… 🍕'], ['m', 'Nem me fala! 😋']]);
  return op[Math.floor(Math.random() * op.length)];
}
function pedroMenu() {
  const segue = !!S.pedroSegue;
  const m = openModal(`<div class="mHead"><h2>💛 Pedro</h2><button class="x" data-close>✕</button></div>
    <button class="btn block ghost" id="pConv">💬 Conversar</button>
    <button class="btn block ghost" id="pSeg">${segue ? '📍 Pode me esperar por aqui' : '🚶 Vem comigo?'}</button>
    <button class="btn block ghost" id="pCel">📱 Ver nossos lugares</button>`);
  m.querySelector('#pConv').onclick = () => { closeModal(); falarPedro(falasPedro()); };
  m.querySelector('#pCel').onclick = () => openCelular({ tela: 'lista' });
  m.querySelector('#pSeg').onclick = () => {
    closeModal(); S.pedroSegue = !segue; save();
    if (S.pedroSegue) falarPedro([['p', 'Bora! Vou contigo. 😄']]);
    else { const prox = nlProximas()[0]; falarPedro([['p', prox ? `Tá bom! Te espero lá na ${nlLugar(prox.rid).nome}. 😉` : 'Tá bom! Vou ficar te esperando lá na Casa LDV. 😉']]); }
  };
}

// ---------------------------------------------------------------------
//  Missão especial 2: "Pizza na Casa LDV" (28 de novembro de 2026)
//  O Pedro busca a Marina em casa, chegam cedo, começam pela torta de
//  chocolate Rocher, conversam sobre a vida e então chega a pizza de frango
//  que ela queria tanto. Completar libera o celular 📱 (nossos-lugares.js).
// ---------------------------------------------------------------------
function ml() { if (!S.missoes) S.missoes = {}; return S.missoes.ldv || (S.missoes.ldv = { etapa: 0 }); }
function ldvFeita() { return !!(S && S.missoes && S.missoes.ldv && S.missoes.ldv.etapa >= 5); }
function celularLiberado() { return ldvFeita(); }
// cenário montado na calçada da fachada da Casa LDV
function ldvPos() {
  const d = nlPorta(NL_LDV); if (!d) return null;
  return { porta: d, mesa: { x: d.x + 20, y: d.y + 3 }, pedro: { x: d.x + 31, y: d.y + 6 }, marina: { x: d.x + 9, y: d.y + 6 } };
}
function ldvPedroPos() {
  if (!albumAberto() || ldvFeita()) return null;
  if (ml().etapa === 0) { const c = casaMarinaPorta(); return c ? { x: c.x + 16, y: c.y + 2 } : null; }
  const L = ldvPos(); return L ? L.pedro : null;
}
function buscarMarina() {
  falarPedro([
    ['p', 'Oi, Marina! Cheguei! 🚗 Vim te buscar em casa.'],
    ['m', 'Já tô pronta! Hoje é dia da pizza de frango! 🍕'],
    ['p', 'Bora, que hoje a gente vai chegar cedinho na Casa LDV. 😄'],
  ], () => cena('🚗 O Pedro te buscou em casa e vocês chegaram cedinho na Casa LDV…', () => {
    ml().etapa = 1;
    const L = ldvPos(); if (L) { P.x = L.marina.x; P.y = L.marina.y; P.dir = 'right'; }
    curRegion = null; save(); updateHUD();
  }));
}
function ldvTorta() {
  falarPedro([
    ['p', 'Chegamos cedo! Enquanto a pizza não sai… bora começar por uma torta de chocolate com Rocher?'],
    ['m', 'Começar pela sobremesa? Eu aprovo! 🍫'],
  ], () => { ml().etapa = 2; save(); updateHUD(); sfx.ok(); toast('🍫 A torta chegou! Vá até a mesa provar', 3500); });
}
function ldvProvarTorta() {
  falarPedro([
    ['m', 'Hmmm… chocolate com Rocher. Que torta! 🤤'],
    ['p', 'Valeu a pena ter chegado cedo, né?'],
  ], () => cena('☕ Entre uma garfada e outra, vocês ficaram conversando sobre a vida…', () => { ml().etapa = 3; save(); }, () => {
    setTimeout(() => { if (ml().etapa !== 3) return; ml().etapa = 4; save(); updateHUD(); sfx.plant(); toast('🍕 Olha o que tá chegando na mesa…', 4000); }, 900);
  }));
}
let brilho = 0, brilhoAlvo = 0;   // olhar brilhando e "raiar do sol" quando chega a pizza
function ldvPizza() {
  falarPedro([
    ['m', 'Pedro… é ela! A pizza de frango que eu tava querendo tanto! 🍕😍'],
    ['p', 'Chegou! Pode pegar o primeiro pedaço. 😄'],
  ], () => {
    brilhoAlvo = 1; sfx.ok();
    setTimeout(() => falarPedro([
      ['p', 'Marina…'],
      ['p', 'Ver o seu olhar brilhar e o seu sorriso aparecer, como o raiar do sol na praia de manhã, fez eu ganhar o meu dia.'],
      ['p', 'Espero cada vez mais presenciar esses momentos e poder proporcionar esses sentimentos a você. 💛'],
      ['m', 'Ai, Pedro… 🥹 Obrigada por esse dia.'],
    ], () => {
      ml().etapa = 5; save(); sfx.ok();
      nlMontar(); updateHUD(); nlCarregar();
      openMemoriaLDV(true);
      // quando ela fechar a memória, o Pedro entrega o celular
      queue(() => falarPedro([
        ['p', 'Ah, e toma: agora os nossos lugares estão no teu celular. Marca o próximo que eu apareço lá! 📱'],
        ['m', 'Já tô de olho no próximo! 😄'],
      ], () => toast('📱 Toque no <b>celular</b> no topo da tela para ver os nossos lugares', 5000)));
      setTimeout(() => { brilhoAlvo = 0; }, 1500);
    }), 1400);
  });
}
function ldvInteractables(out, pp) {
  const L = ldvPos();
  if (ldvFeita()) {
    if (pp) out.push({ x: pp.x, y: pp.y, label: 'Pedro', icon: '💛', fn: pedroMenu });
    if (L) out.push({ x: L.mesa.x, y: L.mesa.y + 4, label: 'Relembrar a pizza na Casa LDV', icon: '🍕', fn: () => openMemoriaLDV(false) });
    return;
  }
  const e = ml().etapa;
  if (e === 0 && pp) out.push({ x: pp.x, y: pp.y, label: 'Conversar • Pedro', icon: '💛', fn: buscarMarina });
  if (!L) return;
  if (e === 1) out.push({ x: L.pedro.x, y: L.pedro.y, label: 'Conversar • Pedro', icon: '💛', fn: ldvTorta });
  if (e === 2) out.push({ x: L.mesa.x, y: L.mesa.y + 4, label: 'Provar a torta de chocolate Rocher', icon: '🍫', fn: ldvProvarTorta });
  if (e === 4) out.push({ x: L.mesa.x, y: L.mesa.y + 4, label: 'A pizza de frango chegou!', icon: '🍕', fn: ldvPizza });
}
function ldvTasks(out) {
  if (ldvFeita() || !albumAberto()) return;
  const e = ml().etapa, L = ldvPos(), casa = casaMarinaPorta();
  const txt = ['esperar o Pedro em frente de casa 🚗', 'conversar com o Pedro na mesa', 'provar a torta de chocolate Rocher 🍫', 'conversar sobre a vida', 'a pizza de frango chegou! 🍕'][Math.min(e, 4)];
  const go = e === 0 ? casa : L && L.porta;
  out.unshift({ icon: '💛', txt: `<b>Missão especial:</b> ${txt}`, where: e === 0 ? 'Casa da Marina • Fortaleza' : 'Casa LDV • Fortaleza', go: go ? { x: go.x - 10, y: go.y + 4 } : null, done: false, especial: true });
}
function ldvObjetivo() {
  if (!albumAberto() || ldvFeita()) return '';
  const e = ml().etapa, L = ldvPos();
  if (e === 0 || !L) return '';
  const t = e === 1 ? '💬 Fale com o Pedro na mesa' : e === 2 ? '🍫 Prove a torta na mesa' : e === 4 ? '🍕 A pizza chegou! Vá até a mesa' : '';
  if (t && dist(P.x, P.y, L.mesa.x, L.mesa.y) > 12 * TILE) return '💛 Volte ao encontro: agenda 📋 → Ir 🚙';
  return t;
}

// a lembrança da Casa LDV (foto desenhada da mesa)
function polaroidLDV() {
  if (!PEDRO) PEDRO = buildMarina(PEDRO_LOOK);
  const cv = mkCanvas(240, 150, g => {
    g.imageSmoothingEnabled = false;
    const wall = g.createLinearGradient(0, 0, 0, 100); wall.addColorStop(0, '#f6dcae'); wall.addColorStop(1, '#e9bf86');
    g.fillStyle = wall; g.fillRect(0, 0, 240, 100);
    // raios de sol atrás da Marina (o "raiar do sol")
    g.fillStyle = 'rgba(255,236,160,0.55)';
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; g.beginPath(); g.moveTo(92, 48); g.lineTo(92 + Math.cos(a) * 70, 48 + Math.sin(a) * 70); g.lineTo(92 + Math.cos(a + 0.18) * 70, 48 + Math.sin(a + 0.18) * 70); g.fill(); }
    // varal de luzinhas
    g.strokeStyle = '#4a3a2e'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, 8); g.quadraticCurveTo(120, 30, 240, 8); g.stroke();
    for (let x = 8; x < 240; x += 16) { const y = 8 + Math.sin(x / 240 * Math.PI) * 11 + 3; disc(g, x, y, 2.5, ['#ffe680', '#ff9a6a', '#fff4c0'][(x / 16 | 0) % 3]); }
    // os dois atrás da mesa
    const meio = (spr, x, y) => g.drawImage(spr, 0, 0, 32, 31, x, y, 32 * 1.6, 31 * 1.6);
    meio(MARINA.down[0], 66, 38); meio(PEDRO.down[0], 124, 40);
    // brilho no olhar
    for (const [x, y] of [[80, 54], [104, 54], [92, 40]]) { R(g, x - 3, y, 7, 1, '#fff'); R(g, x, y - 3, 1, 7, '#fff'); R(g, x - 1, y - 1, 3, 3, '#fff6c0'); }
    // mesa com toalha xadrez
    R(g, 0, 96, 240, 54, '#b5322a'); for (let x = 0; x < 240; x += 10) for (let y = 96; y < 150; y += 10) if (((x + y) / 10) % 2 === 0) R(g, x, y, 10, 10, '#f6efe2');
    R(g, 0, 96, 240, 2, '#7a1f18');
    // pizza de frango
    g.fillStyle = '#c9884a'; g.beginPath(); g.ellipse(112, 120, 44, 18, 0, 0, 7); g.fill();
    g.fillStyle = '#f2cf72'; g.beginPath(); g.ellipse(112, 119, 38, 14, 0, 0, 7); g.fill();
    for (const [x, y] of [[92, 116], [104, 124], [118, 113], [130, 122], [100, 110], [124, 128], [140, 116], [84, 122]]) { R(g, x, y, 5, 3, '#e8cfa0'); R(g, x + 1, y, 3, 1, '#f6e4c0'); }
    for (const [x, y] of [[96, 120], [112, 118], [128, 114], [108, 128], [136, 124], [90, 114]]) R(g, x, y, 2, 1, '#4a8a3a');
    g.strokeStyle = '#b07a3a'; g.beginPath(); g.moveTo(74, 119); g.lineTo(150, 119); g.moveTo(112, 102); g.lineTo(112, 137); g.stroke();
    // fumacinha
    g.strokeStyle = 'rgba(255,255,255,0.7)'; for (const x of [100, 116, 130]) { g.beginPath(); g.moveTo(x, 104); g.quadraticCurveTo(x - 5, 96, x, 90); g.quadraticCurveTo(x + 5, 84, x, 78); g.stroke(); }
    // prato da torta de chocolate Rocher
    g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(196, 124, 24, 9, 0, 0, 7); g.fill();
    g.fillStyle = '#4a2614'; g.beginPath(); g.moveTo(184, 126); g.lineTo(210, 122); g.lineTo(200, 112); g.closePath(); g.fill();
    R(g, 192, 113, 10, 2, '#2e160a');
    for (const [x, y] of [[196, 112], [201, 114]]) { disc(g, x, y, 2.5, '#c8962a'); R(g, x - 1, y - 1, 1, 1, '#f2d27a'); }
  });
  return cv.toDataURL();
}
function openMemoriaLDV(primeiraVez) {
  const m = openModal(`<div class="memoria">
    <div class="polaroid"><img src="${polaroidLDV()}" alt="Marina e Pedro na mesa da Casa LDV, com a pizza de frango"><span>Casa LDV 🍕💛</span></div>
    <h2>🍕 Pizza na Casa LDV</h2>
    <p class="muted center">Fortaleza • 28 de novembro de 2026</p>
    <ul class="memList"><li>🚗 O Pedro foi te buscar em casa</li><li>⏰ Vocês chegaram cedinho</li><li>🍫 Começaram pela torta de chocolate Rocher</li><li>💬 Ficaram conversando sobre a vida</li><li>🍕 E chegou a pizza de frango que você queria tanto</li></ul>
    <blockquote>“Ver o seu olhar brilhar e o seu sorriso aparecer, como o raiar do sol na praia de manhã, fez eu ganhar o meu dia. Espero cada vez mais presenciar esses momentos e poder proporcionar esses sentimentos a você.”<cite>Pedro</cite></blockquote>
    ${primeiraVez ? '<div class="box ok small">📱 <b>Celular desbloqueado!</b> No botão 📱 ficam os nossos lugares: os restaurantes de Fortaleza aparecem nas ruas do jogo, dá para marcar o próximo encontro (o Pedro recebe o aviso) e avaliar depois. E o Pedro agora fica sempre por perto: toque nele para conversar ou chamar ele para ir com você.</div>' : ''}
    <div class="row"><button class="btn" data-close>Guardar no coração 💛</button></div>
  </div>`, 'memModal');
  return m;
}
// convite em forma de carta, sem contar qual é o passeio
function avisarMissao() {
  if (!S) return;
  if (mp().etapa < 5) { if (!S.avisoPacoti) queue(() => { S.avisoPacoti = true; save(); abrirCarta(CARTA_PACOTI); }); return; }
  if (!ldvFeita() && !S.avisoLDV) queue(() => { S.avisoLDV = true; save(); abrirCarta(CARTA_LDV); });
}
const CARTA_PACOTI = [
  'No meio de tanto parecer, vistoria e correria, achei que valia uma pausa.',
  'Tenho um convite pra você: um passeio especial, daqueles que a gente guarda na memória.',
  'Me encontra no fim da Beira-Mar, em Fortaleza. O resto é surpresa. 😉',
];
const CARTA_LDV = [
  'Lembra daquela pizza de frango que você queria (precisava!) comer?',
  'Bora matar essa vontade. E dessa vez eu passo aí pra te buscar. 🚗',
  'Me espera em frente de casa, aqui em Fortaleza. 😉',
];
function abrirCarta(paragrafos) {
  const m = openModal(`<div class="envelope" id="envelope" role="button" aria-label="Abrir a carta">
      <div class="envAba"></div><div class="envSelo">💛</div>
      <div class="envPara">Para: <b>Marina</b></div>
      <div class="envDica">toque para abrir</div>
    </div>`, 'cartaModal');
  m.querySelector('#envelope').onclick = () => {
    sfx.ok();
    m.innerHTML = `<div class="carta">
      <p>Marina,</p>
      ${paragrafos.map(p => `<p>${p}</p>`).join('')}
      <p class="assina">Te espero,<br>Pedro 💛</p>
    </div>
    <div class="box small cartaDica">📋 O convite ficou na sua <b>agenda</b> como missão especial.</div>
    <div class="row"><button class="btn" data-close>Guardar a carta</button></div>`;
    m.querySelector('[data-close]').onclick = closeModal;
  };
}
// faixa fixa embaixo com o próximo passo do encontro (para ela não se perder)
let objTxt = null;
function atualizarObjetivo() {
  const el = $('#objetivo');
  let t = '';
  if (S && !uiBusy()) {
    const m = mp(), e = m.etapa;
    if (e === 1) t = '💬 Fale com o Pedro';
    else if (e === 2) t = emAgua(P.x, P.y) ? `🐟 Procure os peixes (${m.peixes.length}/3)` : '🌊 Entre no rio pela margem';
    else if (e === 3) t = emAgua(P.x, P.y) ? '🍇 Saia do rio e vá até a canga' : '🍇 Vá até a canga dividir as uvas';
    if (t && e >= 1 && dist(P.x, P.y, PACOTI.chegada[0] * TILE, PACOTI.chegada[1] * TILE) > 12 * TILE) t = '💛 Volte ao passeio: agenda 📋 → Ir 🚙';
    if (!t) t = ldvObjetivo();
  }
  if (t === objTxt) return;
  objTxt = t; el.textContent = t; el.hidden = !t;
}

// desenho de uma pessoa: na água aparece só da cintura pra cima, com marolinha
function drawPessoa(spr, x, y, lift = 0) {
  const X = Math.round(x * 2) / 2 - 8;
  if (emAgua(x, y)) {
    const b = Math.sin(time * 3 + x * 0.1) * 0.4;
    ctx.drawImage(spr, 0, 0, 32, 31, X, y - 17.5 + b, 16, 15.5);
    ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fillRect(X - 1, y - 2.5 + b, 18, 1);
    ctx.fillStyle = 'rgba(255,255,255,0.3)'; ctx.fillRect(X - 3 + ((time * 6) % 4), y - 1.5 + b, 3, 1); ctx.fillRect(X + 15 - ((time * 5) % 4), y - 1.5 + b, 3, 1);
  } else { shadow(x, y); ctx.drawImage(spr, X, Math.round(y * 2) / 2 - 23.5 - lift, 16, 24); }
}
let cangaSpr = null;
function missaoDraws(draws, inView) {
  if (!S) return;
  const m = mp(), e = m.etapa;
  // peixinhos sempre nadando na foz
  PACOTI.peixes.forEach((f, i) => {
    const c = tp(f); if (!inView(c.x - 12, c.y - 8, 24, 16)) return;
    draws.push({ y: c.y - 6, f: () => {
      for (let k = 0; k < 4; k++) {
        const a = time * (1 + k * 0.17) + k * 1.7 + i, fx = c.x + Math.cos(a) * (5 + k), fy = c.y + Math.sin(a * 1.3) * 2.5 + 2, dir = -Math.sin(a) > 0 ? 1 : -1;
        R(ctx, fx - 1.5, fy, 3, 1, k % 2 ? '#e8d48a' : '#cfe0ea'); R(ctx, fx - 1.5 - dir * 1.5, fy - 0.5, 1, 2, '#9ab4c4');
      }
      if (e === 2 && !m.peixes.includes(i) && Math.sin(time * 5 + i) > 0.2) { R(ctx, c.x - 0.5, c.y - 9, 1, 3, '#fff'); R(ctx, c.x - 1.5, c.y - 8, 3, 1, '#fff'); }
    } });
  });
  // canga com as uvas (fica como lembrança depois da missão)
  if (e >= 3) {
    if (!cangaSpr) cangaSpr = mkHD(44, 28, g => {
      R(g, 0, 4, 44, 22, '#e2453a'); for (let x = 0; x < 44; x += 8) R(g, x, 4, 4, 22, '#fffdf4'); R(g, 0, 4, 44, 2, '#f2c230'); R(g, 0, 24, 44, 2, '#f2c230');
      disc(g, 30, 14, 6, '#c8a06a'); disc(g, 30, 13, 5, '#e0c08a');
      for (const [x, y] of [[28, 11], [31, 11], [29, 14], [32, 14], [27, 14], [30, 17], [33, 12]]) { disc(g, x, y, 1, '#6a2a7a'); R(g, x, y - 1, 1, 1, '#a868b8'); }
      R(g, 30, 7, 1, 3, '#5a8a3a');
      R(g, 6, 8, 12, 8, '#f4ecd8'); R(g, 6, 8, 12, 2, '#d8c8a8');
    });
    const c = tp(PACOTI.canga);
    if (inView(c.x - 12, c.y - 8, 24, 16)) draws.push({ y: c.y - 10, f: () => {
      ctx.drawImage(cangaSpr, c.x - 11, c.y - 7, 22, 14);
      if (e >= 5 && Math.sin(time * 3) > 0) { R(ctx, c.x - 1, c.y - 13, 1, 1, '#ff7ab0'); R(ctx, c.x + 1, c.y - 13, 1, 1, '#ff7ab0'); R(ctx, c.x - 2, c.y - 12, 5, 1, '#ff7ab0'); R(ctx, c.x - 1, c.y - 11, 3, 1, '#ff7ab0'); R(ctx, c.x, c.y - 10, 1, 1, '#ff7ab0'); }
    } });
  }
  ldvDraws(draws, inView);
  // Pedro
  const pp = pedroPos();
  if (pp && inView(pp.x - 8, pp.y - 24, 16, 26)) {
    if (!PEDRO) PEDRO = buildMarina(PEDRO_LOOK);
    let spr;
    if (pp === PF) spr = PEDRO[PF.dir][PF.moving ? [0, 1, 0, 2][Math.floor(PF.animT) % 4] : 0];
    else { const dx = P.x - pp.x, dy = P.y - pp.y; spr = PEDRO[Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up')][0]; }
    draws.push({ y: pp.y, f: () => drawPessoa(spr, pp.x, pp.y) });
  }
}
// carro do Pedro na porta da Marina, mesa da Casa LDV e o brilho no olhar dela
let carroSpr = null, mesaSpr = null;
function ldvDraws(draws, inView) {
  if (!albumAberto()) return;
  const e = ldvFeita() ? 5 : ml().etapa;
  if (e === 0) {
    const c = casaMarinaPorta();
    if (c && inView(c.x - 40, c.y - 20, 40, 24)) {
      if (!carroSpr) carroSpr = mkHD(64, 34, g => {
        R(g, 4, 16, 56, 12, '#c4c9cf'); R(g, 4, 26, 56, 2, '#8e949b'); R(g, 14, 6, 30, 11, '#c4c9cf');
        R(g, 17, 8, 11, 8, '#6a8eaa'); R(g, 30, 8, 11, 8, '#6a8eaa'); R(g, 17, 8, 11, 2, '#a8c8e0'); R(g, 30, 8, 11, 2, '#a8c8e0');
        R(g, 56, 18, 4, 3, '#fff6c0'); R(g, 4, 18, 3, 3, '#d8463a'); R(g, 28, 18, 1, 8, '#8e949b');
        for (const x of [16, 48]) { disc(g, x, 28, 5, '#222'); disc(g, x, 28, 2.5, '#9a9a9a'); }
      });
      draws.push({ y: c.y + 2, f: () => { ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.fillRect(c.x - 36, c.y, 30, 3); ctx.drawImage(carroSpr, c.x - 38, c.y - 16, 32, 17); } });
    }
    return;
  }
  const L = ldvPos(); if (!L) return;
  const { x, y } = L.mesa;
  if (inView(x - 16, y - 20, 32, 26)) {
    if (!mesaSpr) mesaSpr = mkHD(40, 30, g => {
      R(g, 4, 6, 7, 14, '#6a4424'); R(g, 29, 6, 7, 14, '#6a4424'); R(g, 4, 6, 7, 2, '#8a5a32'); R(g, 29, 6, 7, 2, '#8a5a32');   // cadeiras
      g.fillStyle = '#b5322a'; g.beginPath(); g.ellipse(20, 12, 13, 7, 0, 0, 7); g.fill();
      for (const [a, b] of [[12, 9], [20, 7], [26, 11], [16, 14], [24, 15]]) R(g, a, b, 3, 2, '#f6efe2');
      R(g, 7, 12, 26, 6, '#b5322a'); R(g, 19, 18, 2, 10, '#3a2a1e'); R(g, 15, 27, 10, 2, '#3a2a1e');
    });
    draws.push({ y: y + 2, f: () => {
      ctx.drawImage(mesaSpr, x - 10, y - 12, 20, 15);
      if (e === 2) { disc(ctx, x + 3, y - 7, 2.5, '#fff'); R(ctx, x + 1.5, y - 9, 3, 2, '#4a2614'); R(ctx, x + 2, y - 9.5, 1, 1, '#c8962a'); }
      if (e === 3) disc(ctx, x + 3, y - 7, 2.5, '#fff');
      if (e >= 4) {
        disc(ctx, x - 1, y - 7, 4, e === 4 ? '#c9884a' : '#d8d0c0'); if (e === 4) disc(ctx, x - 1, y - 7.2, 3.2, '#f2cf72');
        if (e === 4) { R(ctx, x - 3, y - 8, 1, 1, '#e8cfa0'); R(ctx, x, y - 6, 1, 1, '#e8cfa0'); R(ctx, x + 1, y - 9, 1, 1, '#4a8a3a'); }
        if (e === 4 && Math.sin(time * 4) > 0) { R(ctx, x - 2, y - 13 - (time * 6) % 3, 1, 2, 'rgba(255,255,255,0.7)'); R(ctx, x + 1, y - 14 - (time * 5) % 3, 1, 2, 'rgba(255,255,255,0.6)'); }
        if (e >= 5 && Math.sin(time * 3) > 0) { R(ctx, x - 1, y - 18, 1, 1, '#ff7ab0'); R(ctx, x + 1, y - 18, 1, 1, '#ff7ab0'); R(ctx, x - 2, y - 17, 5, 1, '#ff7ab0'); R(ctx, x - 1, y - 16, 3, 1, '#ff7ab0'); R(ctx, x, y - 15, 1, 1, '#ff7ab0'); }
      }
    } });
  }
  // olhar brilhando: estrelinhas em volta do rosto da Marina
  if (brilho > 0.05) draws.push({ y: P.y + 1, f: () => {
    ctx.globalAlpha = brilho;
    for (let i = 0; i < 4; i++) {
      const a = time * 1.6 + i * Math.PI / 2, sx = P.x + Math.cos(a) * 9, sy = P.y - 19 + Math.sin(a) * 5, s = (Math.sin(time * 6 + i) + 1) * 0.6 + 0.4;
      R(ctx, sx - s, sy, s * 2 + 1, 1, '#fff6c0'); R(ctx, sx, sy - s, 1, s * 2 + 1, '#fff6c0');
    }
    ctx.globalAlpha = 1;
  } });
}
// brilho dourado do fim de tarde (por cima de tudo, em espaço de tela)
let porDoSolT = 0;
function missaoTela() {
  const now = performance.now(), dt = Math.min(0.2, (now - (porDoSolT || now)) / 1000); porDoSolT = now;
  porDoSol += (porDoSolAlvo - porDoSol) * Math.min(1, dt * 1.5);
  brilho += (brilhoAlvo - brilho) * Math.min(1, dt * 1.2);
  if (brilho > 0.01) {   // "como o raiar do sol na praia de manhã": luz dourada subindo do horizonte
    const r = ctx.createLinearGradient(0, VH, 0, 0);
    r.addColorStop(0, `rgba(255,190,110,${0.34 * brilho})`); r.addColorStop(0.5, `rgba(255,170,150,${0.14 * brilho})`); r.addColorStop(1, 'rgba(255,220,180,0)');
    ctx.fillStyle = r; ctx.fillRect(0, 0, VW, VH);
  }
  if (porDoSol < 0.01) return;
  const g = ctx.createLinearGradient(0, 0, 0, VH);
  g.addColorStop(0, `rgba(255,140,60,${0.34 * porDoSol})`); g.addColorStop(1, `rgba(255,200,120,${0.12 * porDoSol})`);
  ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH);
}
