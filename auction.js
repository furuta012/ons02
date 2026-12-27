/* โหมดประมูล 20 รอบ (ใช้ร่วมกับ index.html และ online.js) */
(() => {
  // เพดาน ONS ของแต่ละระดับ และโควตาตามจำนวนรอบ
  const TIERS = [500, 10000, 35000, 350000, 650000, Infinity];
  const QUOTA = { 10: [2,2,2,2,1,1], 15: [3,3,3,3,2,1], 20: [4,4,4,5,2,1] };
  const CAP = 40, BONUS = 500;
  const STARS = /Gokuu|Saitama|Rimuru|Gojou|Luffy/;
  let ROUNDS = 20;
  let S = null, me = 0, online = false, timer = null, H = null, shown = '', revealTimer = null, watchdog = null;

  const $ = id => document.getElementById(id);
  const char = id => CHARACTERS.find(c => c.id === id);
  const tierOf = c => TIERS.findIndex(t => c.ons <= t);
  const mix = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const send = p => online && sendOnlinePacket(p);

  document.head.insertAdjacentHTML('beforeend', `<style>
  #auc{position:fixed;inset:0;z-index:95;background:#070b18;color:#e2e8f0;overflow:auto;padding:16px;display:none;text-align:center}
  #auc .box{max-width:900px;margin:auto}
  #auc button{font:800 14px inherit;font-family:inherit;padding:10px 18px;margin:4px;border-radius:999px;border:1px solid #fde047;background:#1e293b;color:#fde68a;cursor:pointer}
  #auc button:disabled{opacity:.35;cursor:default}
  #auc .row{display:grid;grid-template-columns:1fr 240px 1fr;gap:12px;align-items:start}
  #auc .side{border:1px solid #ef4444;border-radius:12px;padding:10px;font-size:13px}
  #auc .side+div+.side{border-color:#38bdf8}
  #auc .pic{height:320px;border-radius:12px;overflow:hidden;position:relative}
  #auc .pic>*{width:100%;height:100%;object-fit:cover}
  #auc .big{font-size:24px;font-weight:900;color:#fde047;margin:6px}
  #auc .cards{display:grid;grid-template-columns:1fr 1fr;gap:12px}
  @media(max-width:700px){#auc .row{grid-template-columns:1fr 1fr}#auc .row>div:nth-child(2){grid-column:1/-1;grid-row:1}#auc .pic{height:240px}}
  </style>`);
  document.body.insertAdjacentHTML('beforeend', '<div id="auc"></div>');
  function screen(html) { $('auc').style.display = 'block'; $('auc').innerHTML = `<div class="box">${html}</div>`; }
  function stop() { clearInterval(timer); clearTimeout(revealTimer); clearTimeout(watchdog); S = H = null; shown = ''; }
  function menu(note = '') {
    stop();
    const linked = OnlineState.conn && OnlineState.conn.open;
    screen(`<h2>🏛️ ประมูลยอดขุนพล</h2><p>จำนวนรอบ <select onchange="Auction.setRounds(+this.value)">${[10,15,20].map(n => `<option ${n === ROUNDS ? 'selected' : ''}>${n}</option>`).join('')}</select></p><p>${note || 'คนละ 100 ทอง ค่าพลังซ่อนไว้จนจบเกม'}</p>
      <button onclick="Auction.start(false)">🤖 เล่นกับบอท</button>
      <button onclick="${linked && OnlineState.role === 'HOST' ? 'Auction.start(true)' : "Auction.close();openOnlineHub('auction')"}">🌐 เล่นกับเพื่อน</button>
      <button onclick="Auction.close()">✕ ปิด</button>
      `);
  }

  /* ---------- ฝั่งเจ้าของเกม (Host หรือเล่นกับบอท) ---------- */
  function start(isOnline) {
    stop(); online = isOnline; me = 0;
    const decks = TIERS.map((_, i) => mix(CHARACTERS.filter(c => c.ons >= 0 && tierOf(c) === i).map(c => c.id)));
    H = { decks, slots: mix(QUOTA[ROUNDS].flatMap((n, i) => Array(n).fill(i))) };
    S = { n: ROUNDS, round: 0, gold: [100, 100], team: [[], []] };
    next(); timer = setInterval(tick, 1000);
  }
  function next() {
    if (S.round >= ROUNDS) { S.done = true; clearInterval(timer); return push(); }
    S.round++; H.retry = 0; draw();
  }
  function draw() {
    Object.assign(S, { id: H.decks[H.slots[S.round - 1]].pop(), price: 0, leader: null, passed: [false, false], wait: 4, left: 10, msg: S.msg || '' });
    const c = char(S.id);
    // บอทไม่รู้ระดับจริง ใช้การคาดเดาที่คลาดได้ 1 ระดับ เหมือนคนที่พอรู้จักตัวละคร
    const guess = Math.max(0, Math.min(5, tierOf(c) + (Math.random() * 3 | 0) - 1));
    // บอทตั้งเพดานจากราคาเปิดและชื่อเสียงเท่านั้น ไม่อ่าน ONS
    const allowance = Math.ceil(S.round / ROUNDS * 4) * 25 - (100 - S.gold[1]);
    H.botMax = Math.min(CAP, S.gold[1], allowance, Math.round([1, 3, 6, 11, 17, 24][guess] * (20 / ROUNDS) * (0.9 + Math.random() * 0.8) * (STARS.test(c.name) ? 1.4 : 1)));
    push();
  }
  const nextBid = extra => S.leader === null ? 1 + (extra || 0) : S.price + (extra || 1);
  function bid(p, amt) {
    if (S.done || S.wait > 0 || S.passed[p] || S.leader === p) return;
    if (amt < nextBid() || amt > Math.min(CAP, S.gold[p])) return;
    S.price = amt; S.leader = p; S.msg = '';
    S.left = 10; // เสนอราคาใหม่ เริ่มนับใหม่ทุกครั้ง
    if (S.passed[1 - p]) return sell();
    push();
  }
  function pass(p) {
    if (S.done || S.wait > 0 || S.leader === p) return;
    S.passed[p] = true;
    if (S.leader !== null) return sell();
    if (S.passed[1 - p]) return sell();
    push();
  }
  function sell() {
    const p = S.leader;
    if (p === null) {
      // ไม่มีคนเอา: เปลี่ยนตัวในระดับเดิม ได้ไม่เกิน 2 ครั้งต่อรอบ กันวนไม่จบ
      S.msg = 'ไม่มีผู้ประมูล ตัวละครหลุด';
      const tier = H.slots[S.round - 1];
      if (H.retry++ < 2 && H.decks[tier].length > H.slots.slice(S.round).filter(x => x === tier).length) return draw();
      return next();
    }
    S.gold[p] -= S.price; S.team[p].push(S.id);
    S.msg = `🔨 ${char(S.id).name} ขายให้ {${p}} ราคา ${S.price} ทอง`;
    next();
  }
  function tick() {
    if (online && !(OnlineState.conn && OnlineState.conn.open)) return menu('การเชื่อมต่อหลุด');
    if (S.wait > 0) { S.wait--; return push(); }
    if (!online && !S.passed[1] && S.leader !== 1) {
      const n = nextBid();
      if (n > H.botMax) { pass(1); }
      else if (Math.random() < 0.4 || S.left <= 2) bid(1, n);
    }
    if (S.done || S.wait > 0) return;
    if (--S.left <= 0) return sell();
    push();
  }
  function push() { send({ type: 'AUC_STATE', S }); render(); }

  /* ---------- หน้าจอ ---------- */
  const who = p => p === me ? 'คุณ' : online ? 'คู่แข่ง' : 'บอท';
  function render() {
    if (S.done) return reveal();
    const c = char(S.id), o = 1 - me;
    if (!$('aucPic')) {
      screen(`<button onclick="Auction.quit()">✕ ออก</button><div class="big" id="aucHead"></div><div id="aucMsg"></div>
        <div class="row"><div class="side" id="aucA"></div><div><div class="pic" id="aucPic"></div><div id="aucName"></div></div><div class="side" id="aucB"></div></div>
        <div class="big" id="aucPrice"></div><div id="aucBtns"></div>${online ? renderEmojiBarHTML() : ''}`);
      shown = '';
    }
    if (shown !== S.id) {
      shown = S.id; $('aucPic').innerHTML = renderPortraitHTML({ ...c, ons: 0 }); // สีกรอบไม่บอกระดับ
      $('aucName').innerHTML = `<b>${c.name}</b><br><small>${c.series} • ${c.media}</small><br>??? / 1,000,000`;
      playCharacterVoice(c.name); AnimeSFX.play('scouterBeep');
    }
    const gavel = S.leader !== null && S.left <= 3 ? [' • 🔨 ขาย!', ' • 🔨 ครั้งที่สอง…', ' • 🔨 ครั้งที่หนึ่ง…'][S.left - 1] : '';
    $('aucHead').textContent = `รอบ ${S.round}/${S.n} • ${S.wait > 0 ? 'เตรียมตัว' : '⏳ ' + S.left + gavel}`;
    $('aucHead').classList.toggle('hot', S.wait === 0 && S.left <= 3);
    $('aucMsg').classList.toggle('sold', S.wait > 0 && !!S.msg);
    $('aucMsg').textContent = S.msg.replace(/\{(\d)\}/, (_, p) => who(+p));
    const side = p => `<b>${who(p)}</b><div class="big">💰 ${S.gold[p]} ทอง</div><div class="bar"><i style="width:${S.gold[p]}%"></i></div>${S.passed[p] ? '🛑 ผ่าน' : ''}${Array.from({ length: Math.max(4, S.team[p].length) }, (_, i) => `<div class="slot">${S.team[p][i] !== undefined ? char(S.team[p][i]).name : ''}</div>`).join('')}`;
    $('aucA').innerHTML = side(me); $('aucB').innerHTML = side(o);
    $('aucPrice').textContent = S.leader === null ? 'ยังไม่มีผู้เสนอราคา' : `${S.price} ทอง • ${who(S.leader)} นำอยู่`;
    const off = S.wait > 0 || S.passed[me] || S.leader === me;
    const b = (label, amt) => `<button ${off || amt > Math.min(CAP, S.gold[me]) ? 'disabled' : ''} onclick="Auction.bid(${amt})">${label} (${amt})</button>`;
    const html = b('ขั้นต่ำ', nextBid()) + b('+3', nextBid(3)) + b('+5', nextBid(5)) + `<button ${off ? 'disabled' : ''} onclick="Auction.pass()">🛑 ผ่าน</button>`;
    if ($('aucBtns').dataset.h !== html) { $('aucBtns').innerHTML = html; $('aucBtns').dataset.h = html; }
  }

  function reveal() {
    const o = 1 - me, sum = [0, 0];
    screen(`<h2>🎬 Grand Reveal</h2><div class="cards">${[me, o].map(p => `<div><b>${who(p)}</b><div class="big" id="sum${p}">0</div><div id="list${p}"></div></div>`).join('')}</div><div id="aucEnd"></div>`);
    const queue = [];
    let fast = false;
    $('aucEnd').innerHTML = '<button id="aucSkip">ข้าม ⏭</button>';
    $('aucSkip').onclick = () => { fast = true; clearTimeout(revealTimer); step(); };
    for (let i = 0; i < S.n; i++) [me, o].forEach(p => S.team[p][i] !== undefined && queue.push([p, char(S.team[p][i])]));
    const add = (p, n, text, color) => { sum[p] += n; $('sum' + p).textContent = sum[p].toLocaleString(); $('list' + p).insertAdjacentHTML('beforeend', `<div style="color:${color};animation:fadeInUp .3s">${text} +${n.toLocaleString()}</div>`); };
    const step = () => {
      const item = queue.shift();
      if (item) {
        const [p, c] = item; add(p, c.ons, c.name, getScaleTier(c.ons).color); AnimeSFX.play('scouterBeep');
        revealTimer = setTimeout(step, fast ? 0 : queue.length === 2 ? 2000 : 500); return;
      }
      [me, o].forEach(p => add(p, S.gold[p] * BONUS, `💰 ทองเหลือ ${S.gold[p]}`, '#fde047'));
      const draw = sum[me] === sum[o], w = sum[me] >= sum[o] ? me : o;
      const best = S.team[w].map(char).sort((a, b) => b.ons - a.ons)[0];
      $('aucEnd').innerHTML = `<div class="big">${draw ? '🤝 เสมอ' : w === me ? '🏆 คุณชนะ!' : '💀 คุณแพ้'} (ต่างกัน ${Math.abs(sum[me] - sum[o]).toLocaleString()})</div>
        ${best ? `<div class="pic" style="width:176px;height:236px;margin:auto">${renderPortraitHTML(best)}</div>` : ''}
        <button onclick="Auction.menu()">เล่นอีกครั้ง</button><button onclick="Auction.close()">✕ ปิด</button>`;
      $('aucEnd').scrollIntoView({ behavior: 'smooth' });
      if (!draw && soundEnabled) {
        const fallback = () => AnimeSFX.play(w === me ? 'victory' : 'draftRoundLose');
        new Audio(`./voices/${w === me ? 'gojo' : 'goku'}.mp3?v=2`).play().catch(fallback);
      }
    };
    step();
  }

  /* ---------- ออนไลน์: ต่อยอดตัวรับข้อมูลเดิม ---------- */
  const original = window.handleOnlinePacket;
  window.handleOnlinePacket = data => {
    if (data.type === 'AUC_STATE' && OnlineState.role === 'GUEST') {
      if (!online || !S || (S.done && !data.S.done)) { stop(); online = true; me = 1; $('auc').innerHTML = ''; }
      const wasDone = S && S.done;
      S = data.S; if (!wasDone) render();
      // Host ส่งสถานะทุกวินาที ถ้าเงียบนานแปลว่าหลุด แม้เบราว์เซอร์ยังไม่แจ้ง
      clearTimeout(watchdog);
      if (!S.done) watchdog = setTimeout(() => menu('การเชื่อมต่อหลุด'), 10000);
    } else if (data.type === 'AUC_ACT' && OnlineState.role === 'HOST') {
      if (H && online && data.round === S.round && data.id === S.id) {
        if (data.amt === 0) pass(1);
        else if (Number.isInteger(data.amt)) bid(1, data.amt);
      }
    } else if (data.type === 'AUC_QUIT') menu('อีกฝ่ายออกจากโหมดประมูล');
    else original(data);
  };

  const act = amt => me === 0 ? (amt ? bid(0, amt) : pass(0)) : send({ type: 'AUC_ACT', amt, round: S.round, id: S.id });
  const close = () => { stop(); $('auc').style.display = 'none'; $('auc').innerHTML = ''; };
  window.Auction = { lost: () => { if (online && S && !S.done) menu('การเชื่อมต่อหลุด'); }, rounds: () => ROUNDS, setRounds: n => { ROUNDS = n; }, start, menu, close, bid: act, pass: () => act(0), quit: () => { send({ type: 'AUC_QUIT' }); close(); } };
})();
