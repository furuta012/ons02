/* โหมดประมูล 20 รอบ (ใช้ร่วมกับ index.html, style.css, media.js และ online.js) */
(() => {
  // เพดาน ONS ของแต่ละระดับ และโควตาตามจำนวนรอบ
  const TIERS = [500, 10000, 35000, 350000, 650000, Infinity];
  const QUOTA = {
    10: [2, 2, 2, 2, 1, 1],
    15: [3, 3, 3, 3, 2, 1],
    20: [4, 4, 4, 5, 2, 1]
  };
  const BOT_BASE = [1, 3, 6, 11, 17, 24];
  const LIMIT = 40, BONUS = 500;
  let capOn = (() => { try { return localStorage.getItem('ons_auc_cap') !== '0'; } catch (e) { return true; } })();
  const isLinkedHost = () => !!OnlineState.conn?.open && OnlineState.role === 'HOST';
  const STARS = /Gokuu|Saitama|Rimuru|Gojou|Luffy/;
  let ROUNDS = 20;
  let S = null, me = 0, online = false, timer = null, H = null, shown = '', revealTimer = null, watchdog = null;

  const $ = id => document.getElementById(id);
  const char = id => CHARACTERS.find(c => c.id === id);
  const tierOf = c => {
    const idx = TIERS.findIndex(t => c.ons <= t);
    return idx === -1 ? 5 : idx;
  };
  const mix = a => {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.random() * (i + 1) | 0;
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const send = p => online && typeof sendOnlinePacket === 'function' && sendOnlinePacket(p);

  // ดึงรายชื่อตัวละครตามหมวดที่ติ๊กเลือกใน media.js (มีระบบสำรองอัตโนมัติหากกรองจนว่างเปล่า)
  const getPlayableChars = () => {
    const raw = typeof playable === 'function' ? playable() : CHARACTERS;
    const valid = raw.filter(c => c && typeof c.ons === 'number' && Number.isFinite(c.ons) && c.ons >= 0);
    return valid.length > 0
      ? valid
      : CHARACTERS.filter(c => c && typeof c.ons === 'number' && Number.isFinite(c.ons) && c.ons >= 0);
  };

  // เกลี่ยสำรับกรณีเลือกหมวดที่มีตัวละครน้อย (รอบแรกใช้ fillDecks ของ media.js รอบสองดึงตัวเกินโควตาปกติมาช่วยเติม)
  const buildBalancedDecks = (rawDecks, need) => {
    const decks = typeof fillDecks === 'function' ? fillDecks(rawDecks, need) : rawDecks;
    decks.forEach((deck, i) => {
      for (let d = 1; d < decks.length && deck.length < need[i]; d++) {
        [i - d, i + d].forEach(j => {
          while (decks[j] && decks[j].length > need[j] && deck.length < need[i]) {
            deck.unshift(decks[j].shift());
          }
        });
      }
    });
    return decks;
  };

  // สำรองฟังก์ชัน openModePicker อัตโนมัติหากยังไม่ได้ประกาศใน app.js (ป้องกัน ReferenceError ใน online.js)
  if (typeof window.openModePicker !== 'function') {
    window.openModePicker = function() {
      const mp = $('modePicker');
      if (!mp) return;
      if (typeof openModal === 'function') openModal(mp);
      else mp.classList.add('active');
    };
  }

  // ซิงค์ค่าเริ่มต้นรอบประมูลเข้า OnlineState.settings
  if (typeof OnlineState === 'object' && OnlineState.settings && !OnlineState.settings.auctionRounds) {
    OnlineState.settings.auctionRounds = ROUNDS;
  }

  // E12: ตรวจสอบ Element #auc และตั้งค่าการเข้าถึง (Accessibility)
  let aucEl = $('auc');
  if (!aucEl) {
    document.body.insertAdjacentHTML('beforeend', '<div id="auc" style="display: none;" role="dialog" aria-modal="true" aria-label="โหมดประมูล"></div>');
    aucEl = $('auc');
  } else {
    aucEl.setAttribute('role', 'dialog');
    aucEl.setAttribute('aria-modal', 'true');
    aucEl.setAttribute('aria-label', 'โหมดประมูล');
  }

  function screen(html) {
    aucEl.style.display = 'block';
    aucEl.innerHTML = `<div class="box">${html}</div>`;
  }

  function stop() {
    clearInterval(timer);
    clearTimeout(revealTimer);
    clearTimeout(watchdog);
    S = H = null;
    shown = '';
  }

  // เรียกผ่าน window.Auction.menu เสมอเพื่อให้แถบเลือกหมวด .media-bar จาก media.js แสดงครบทุกครั้ง
  function showMenu(note = '') {
    if (window.Auction && typeof window.Auction.menu === 'function') window.Auction.menu(note);
    else menu(note);
  }

  function setRoundsSafe(n) {
    const v = Number(n);
    if (!QUOTA[v]) return;
    const prev = ROUNDS;
    ROUNDS = v;
    if (typeof OnlineState === 'object' && OnlineState.settings) {
      const prevSetting = OnlineState.settings.auctionRounds;
      OnlineState.settings.auctionRounds = v;
      if (
        (prev !== v || prevSetting !== v) &&
        OnlineState.role === 'HOST' &&
        OnlineState.conn &&
        OnlineState.conn.open &&
        typeof sendOnlinePacket === 'function'
      ) {
        sendOnlinePacket({ type: 'SYNC_SETTINGS', mode: OnlineState.mode, settings: OnlineState.settings });
      }
    }
  }

  function openOnlineAuctionHub() {
    if (typeof selectOnline === 'function') {
      selectOnline('auction');
    } else {
      close();
      if (typeof openOnlineHub === 'function') openOnlineHub('auction');
    }
  }

  function menu(note = '') {
    stop();
    const linked = typeof OnlineState === 'object' && OnlineState.conn && OnlineState.conn.open;
    const isHost = linked && OnlineState.role === 'HOST';
    screen(`
      <h2>🏛️ ประมูลยอดขุนพล</h2>
      <div class="auc-menu-config">
        <span>จำนวนรอบประมูล:</span>
        <select onchange="Auction.setRounds(+this.value)" ${linked && !isHost ? 'disabled' : ''}>
          ${[10, 15, 20].map(n => `<option value="${n}" ${n === ROUNDS ? 'selected' : ''}>${n} รอบ</option>`).join('')}
        </select>
      </div>
      <p id="aucMenuNote">${note || 'งบเริ่มต้นคนละ 100 ทอง • ซ่อนค่าพลังจริงไว้ลุ้นตอนจบเกม'}</p>
      <div class="auc-menu-btns">
        <p><label><input type="checkbox" ${(isLinkedHost() ? OnlineState.settings.aucCap !== false : capOn) ? 'checked' : ''} onchange="Auction.setCap(this.checked)"> จำกัดราคาสูงสุด ${LIMIT} ทอง</label></p>
        <button class="auc-btn-primary" onclick="Auction.start(false)">🤖 เล่นกับบอท</button>
        <button class="auc-btn-online" onclick="${isHost ? 'Auction.start(true)' : 'Auction.onlineHub()'}">🌐 เล่นกับเพื่อน</button>
        <button class="auc-btn-close" onclick="Auction.close()">✕ ปิด</button>
      </div>
    `);
  }

  /* ---------- ฝั่งเจ้าของเกม (Host หรือเล่นกับบอท) ---------- */
  function start(isOnline) {
    stop();
    online = !!isOnline;
    me = 0;
    const validChars = getPlayableChars();
    const rawDecks = TIERS.map((_, i) => mix(validChars.filter(c => tierOf(c) === i).map(c => c.id)));
    const decks = buildBalancedDecks(rawDecks, QUOTA[ROUNDS]);
    H = { decks, slots: mix(QUOTA[ROUNDS].flatMap((n, i) => Array(n).fill(i))) };
    S = { cap: (isOnline ? OnlineState.settings.aucCap !== false : capOn) ? LIMIT : 100, n: ROUNDS, round: 0, gold: [100, 100], team: [[], []] };
    next();
    timer = setInterval(tick, 1000);
  }

  function next() {
    if (S.round >= ROUNDS) {
      balanceTeams();
      S.done = true;
      clearInterval(timer);
      return push();
    }
    S.round++;
    H.retry = 0;
    draw();
  }

  // E14: ปรับสมดุลจำนวนตัวละครเมื่อจบเกม หากมีตัวหลุดประมูลจนสมาชิกสองฝั่งไม่เท่ากัน (ป้องกันตัวซ้ำ)
  function balanceTeams() {
    if (!S || !Array.isArray(S.team)) return;
    const diff = S.team[0].length - S.team[1].length;
    if (diff === 0) return;

    const used = new Set([...S.team[0], ...S.team[1]]);
    const pickReserve = () => {
      if (H && Array.isArray(H.decks)) {
        for (let t = 0; t < H.decks.length; t++) {
          while (H.decks[t] && H.decks[t].length > 0) {
            const candidate = H.decks[t].pop();
            if (candidate !== undefined && !used.has(candidate)) {
              used.add(candidate);
              return candidate;
            }
          }
        }
      }
      const pool = mix(getPlayableChars().filter(x => !used.has(x.id)).map(x => x.id));
      if (pool.length > 0) {
        used.add(pool[0]);
        return pool[0];
      }
      const fallback = getPlayableChars()[0];
      return fallback ? fallback.id : null;
    };

    const deficient = diff > 0 ? 1 : 0;
    const count = Math.abs(diff);
    for (let k = 0; k < count; k++) {
      const fillId = pickReserve();
      if (fillId !== null) S.team[deficient].push(fillId);
    }
  }

  function draw() {
    const slotTier = H.slots[S.round - 1];
    const used = new Set([...S.team[0], ...S.team[1]]);
    let pickedId = undefined;

    if (H.decks[slotTier]) {
      while (H.decks[slotTier].length > 0) {
        const cand = H.decks[slotTier].pop();
        if (!used.has(cand)) { pickedId = cand; break; }
      }
    }
    if (pickedId === undefined) {
      for (let t = 0; t < H.decks.length && pickedId === undefined; t++) {
        while (H.decks[t] && H.decks[t].length > 0) {
          const cand = H.decks[t].pop();
          if (!used.has(cand)) { pickedId = cand; break; }
        }
      }
    }
    if (pickedId === undefined) {
      const pool = getPlayableChars().filter(x => !used.has(x.id));
      const fallbackChar = pool.length > 0
        ? pool[Math.floor(Math.random() * pool.length)]
        : (getPlayableChars()[0] || CHARACTERS[0]);
      pickedId = fallbackChar.id;
    }

    Object.assign(S, {
      id: pickedId,
      price: 0,
      leader: null,
      passed: [false, false],
      wait: 4,
      left: 10,
      msg: S.msg || ''
    });

    const c = char(S.id) || CHARACTERS[0];
    // บอทไม่รู้ระดับจริง ใช้การคาดเดาที่คลาดได้ 1 ระดับ เหมือนคนที่พอรู้จักตัวละคร
    const guess = Math.max(0, Math.min(5, tierOf(c) + (Math.random() * 3 | 0) - 1));
    // บอทตั้งเพดานจากราคาเปิดและชื่อเสียงเท่านั้น ไม่อ่าน ONS
    const allowance = Math.ceil(S.round / ROUNDS * 4) * 25 - (100 - S.gold[1]);
    const est = Math.round(BOT_BASE[guess] * (20 / ROUNDS) * (0.9 + Math.random() * 0.8) * (STARS.test(c.name) ? 1.4 : 1));
    H.botMax = Math.min(S.cap, S.gold[1], allowance, est);
    push();
  }

  const nextBid = extra => S.leader === null ? 1 + (extra || 0) : S.price + (extra || 1);

  function bid(p, amt) {
    if (!S || S.done || S.wait > 0 || S.passed[p] || S.leader === p) return;
    if (amt < nextBid() || amt > Math.min(S.cap, S.gold[p])) return;
    S.price = amt;
    S.leader = p;
    S.msg = '';
    S.left = 10; // เสนอราคาใหม่ เริ่มนับใหม่ทุกครั้ง
    if (S.passed[1 - p]) return sell();
    push();
  }

  function pass(p) {
    if (!S || S.done || S.wait > 0 || S.leader === p) return;
    S.passed[p] = true;
    if (S.leader !== null || S.passed[1 - p]) return sell();
    push();
  }

  function sell() {
    const p = S.leader;
    if (p === null) {
      // ไม่มีคนเอา: เปลี่ยนตัวในระดับเดิม ได้ไม่เกิน 2 ครั้งต่อรอบ กันวนไม่จบ
      S.msg = 'ไม่มีผู้ประมูล ตัวละครหลุด';
      const tier = H.slots[S.round - 1];
      if (H.retry++ < 2 && H.decks[tier] && H.decks[tier].length > H.slots.slice(S.round).filter(x => x === tier).length) {
        return draw();
      }
      return next();
    }
    S.gold[p] -= S.price;
    S.team[p].push(S.id);
    const soldChar = char(S.id);
    S.msg = `🔨 ${soldChar ? soldChar.name : 'ตัวละคร'} ขายให้ {${p}} ราคา ${S.price} ทอง`;
    next();
  }

  function tick() {
    if (!S) return;
    if (online && !(typeof OnlineState === 'object' && OnlineState.conn && OnlineState.conn.open)) {
      return showMenu('การเชื่อมต่อหลุด');
    }
    if (S.wait > 0) {
      S.wait--;
      return push();
    }
    if (!online && !S.passed[1] && S.leader !== 1) {
      const n = nextBid();
      if (n > H.botMax) pass(1);
      else if (Math.random() < 0.4 || S.left <= 2) bid(1, n);
    }
    if (!S || S.done || S.wait > 0) return;
    if (--S.left <= 0) return sell();

    // E13: แจ้งเตือนตัวอ่านหน้าจอเฉพาะตอนเหลือ 3 วินาทีผ่าน aucMsg เพื่อไม่ให้อ่านซ้ำทุกวินาที
    if (S.left === 3 && S.leader !== null) {
      S.msg = `นับถอยหลัง 3 วินาทีสุดท้าย! ${who(S.leader)} กำลังจะชนะประมูล`;
    }
    push();
  }

  function push() {
    send({ type: 'AUC_STATE', S });
    render();
  }

  /* ---------- หน้าจอกระดานประมูล 3 คอลัมน์ ---------- */
  const who = p => p === me ? 'คุณ' : online ? 'คู่แข่ง' : 'บอท';

  function render() {
    if (!S) return;
    if (S.done) return reveal();
    const c = char(S.id), o = 1 - me;
    if (!c) return;

    if (!$('aucPic')) {
      const emojiHTML = (online && typeof renderEmojiBarHTML === 'function') ? renderEmojiBarHTML() : '';
      screen(`
        <div class="auc-top-bar">
          <div class="big" id="aucHead"></div>
          <button class="auc-quit-btn" onclick="Auction.quit()">✕ ออก</button>
        </div>
        <div id="aucMsg" aria-live="polite"></div>
        <div class="row">
          <div class="side" id="aucA"></div>
          <div class="auc-stage-card">
            <div class="pic" id="aucPic"></div>
            <div id="aucName"></div>
          </div>
          <div class="side" id="aucB"></div>
        </div>
        <div class="big" id="aucPrice" aria-live="polite"></div>
        <div id="aucBtns"></div>
        ${emojiHTML}
      `);
      shown = '';
    }

    if (online && typeof OnlineState === 'object') {
      aucEl.querySelectorAll('.on-emoji-btn').forEach(btn => {
        btn.disabled = !!OnlineState.emojiCooldown;
      });
    }

    if (shown !== S.id) {
      shown = S.id;
      $('aucPic').innerHTML = renderPortraitHTML({ ...c, ons: 0 });
      $('aucName').innerHTML = `<b>${c.name}</b><br><small>${c.series} • ${c.media}</small><br><span class="auc-mystery-score">⚡ พลัง ONS: ??? / 1,000,000</span>`;
      if (typeof playCharacterVoice === 'function') playCharacterVoice(c.name);
      if (typeof AnimeSFX === 'object') AnimeSFX.play('scouterBeep');
    }

    const gavel = S.leader !== null && S.left <= 3
      ? [' • 🔨 ขาย!', ' • 🔨 ครั้งที่สอง…', ' • 🔨 ครั้งที่หนึ่ง…'][S.left - 1]
      : '';
    $('aucHead').textContent = `🏛️ รอบ ${S.round}/${S.n} • ${S.wait > 0 ? 'เตรียมตัวพบขุนพลคนถัดไป...' : '⏳ ' + S.left + ' วิ' + gavel}`;
    $('aucHead').classList.toggle('hot', S.wait === 0 && S.left <= 3);
    $('aucHead').textContent += S.cap < 100 ? ` • เพดาน ${S.cap}` : ' • ไม่จำกัดราคา';
    curtain();
    $('aucMsg').classList.toggle('sold', S.wait > 0 && !!S.msg);
    $('aucMsg').textContent = (S.msg || '').replace(/\{(\d)\}/, (_, p) => who(+p));

    const side = p => {
      const slotsHTML = Array.from({ length: Math.max(4, S.team[p].length) }, (_, i) => {
        const cid = S.team[p][i];
        if (cid === undefined) return '<div class="slot"></div>';
        const ch = char(cid);
        if (!ch) return '<div class="slot"></div>';
        return `<div class="slot filled"><div class="auc-mini-ava">${renderPortraitHTML({ ...ch, ons: 0 })}</div><div class="auc-slot-info"><div class="auc-slot-name">${ch.name}</div><div class="auc-slot-sub">${ch.series}</div></div></div>`;
      }).join('');
      return `<div class="auc-side-head"><b>${p === me ? '👤 ' : '⚔️ '}${who(p)} (${S.team[p].length})</b>${S.passed[p] ? '<span class="auc-pass-badge">🛑 ผ่าน</span>' : ''}</div><div class="big">💰 ${S.gold[p]} ทอง</div><div class="bar"><i style="width:${S.gold[p]}%"></i></div><div class="auc-slot-list">${slotsHTML}</div>`;
    };

    const htmlA = side(me), htmlB = side(o);
    if ($('aucA').dataset.h !== htmlA) { $('aucA').innerHTML = htmlA; $('aucA').dataset.h = htmlA; }
    if ($('aucB').dataset.h !== htmlB) { $('aucB').innerHTML = htmlB; $('aucB').dataset.h = htmlB; }

    $('aucPrice').textContent = S.leader === null
      ? '💰 ราคาเปิดเริ่มต้น 1 ทอง (ยังไม่มีผู้เสนอราคา)'
      : `🔥 ${S.price} ทอง • ${who(S.leader)} นำอยู่`;
    const off = S.wait > 0 || S.passed[me] || S.leader === me;
    const b = (label, amt) => `<button ${off || amt > Math.min(S.cap, S.gold[me]) ? 'disabled' : ''} onclick="Auction.bid(${amt})">🔨 ${label} (${amt})</button>`;
    const html = b('ขั้นต่ำ', nextBid()) + b('+3', nextBid(3)) + b('+5', nextBid(5)) + `<button class="auc-pass-btn" ${off ? 'disabled' : ''} onclick="Auction.pass()">🛑 ผ่าน</button>`;
    if ($('aucBtns').dataset.h !== html) { $('aucBtns').innerHTML = html; $('aucBtns').dataset.h = html; }
  }

  /* ---------- หน้าสรุปผล Grand Reveal ---------- */
  // ม่านเทาไหลจากบนลงล่างตามเวลาที่หมดไป
  function curtain() {
    let el = $('aucPic').querySelector('.auc-curtain');
    if (!el) { el = document.createElement('div'); el.className = 'auc-curtain'; $('aucPic').appendChild(el); }
    const gone = S.wait > 0 ? 0 : Math.min(1, (10 - S.left) / 9);
    el.style.transition = gone < (parseFloat(el.style.height) || 0) / 100 ? 'height .15s' : 'height 1s linear';
    el.style.height = gone * 100 + '%';
    const color = S.wait > 0 || S.left > 6 ? '#4ade80' : S.left > 3 ? '#facc15' : '#f87171';
    $('aucPic').style.boxShadow = `0 0 0 4px ${color}, 0 0 24px ${color}`;
    $('aucPic').classList.toggle('last', S.wait === 0 && S.left <= 3);
  }

  function reveal() {
    const o = 1 - me, sum = [0, 0];
    screen(`
      <h2>🎬 Grand Reveal — เปิดไพ่ตัดสินพลังรวม</h2>
      <div class="cards">
        ${[me, o].map(p => `<div class="auc-reveal-col ${p === me ? 'p1' : 'p2'}"><b>${p === me ? '👤 ' : '⚔️ '}${who(p)}</b><div class="big" id="sum${p}">0</div><div id="list${p}"></div></div>`).join('')}
      </div>
      <div id="aucEnd"></div>
    `);
    const queue = [];
    let fast = false;
    $('aucEnd').innerHTML = '<button id="aucSkip">ข้ามแอนิเมชัน ⏭</button>';
    $('aucSkip').onclick = () => { fast = true; clearTimeout(revealTimer); step(); };
    for (let i = 0; i < S.n; i++) {
      [me, o].forEach(p => {
        const ch = S.team[p][i] !== undefined ? char(S.team[p][i]) : null;
        if (ch) queue.push([p, ch]);
      });
    }

    const add = (p, n, text, color, ch = null) => {
      const safePts = Number.isFinite(n) ? n : 0;
      sum[p] += safePts;
      const sumEl = $('sum' + p), listEl = $('list' + p);
      if (!sumEl || !listEl) return;
      sumEl.textContent = sum[p].toLocaleString();
      const tierInfo = ch ? getScaleTier(ch.ons) : null;
      const rowHTML = ch
        ? `<div class="auc-reveal-row" style="border-left-color:${color}"><div class="auc-mini-ava">${renderPortraitHTML(ch)}</div><div class="auc-slot-info"><div class="auc-slot-name">${ch.name}</div><div class="auc-slot-sub" style="color:${color}">${tierInfo.mult} ${tierInfo.name}</div></div><div class="auc-reveal-pts" style="color:${color}">+${safePts.toLocaleString()}</div></div>`
        : `<div class="auc-reveal-row bonus"><div class="auc-slot-info"><div class="auc-slot-name" style="color:${color}">${text}</div></div><div class="auc-reveal-pts" style="color:${color}">+${safePts.toLocaleString()}</div></div>`;
      listEl.insertAdjacentHTML('beforeend', rowHTML);
    };

    const step = () => {
      if (!S || !$('aucEnd')) return;
      if (fast) {
        while (queue.length > 0) {
          const [p, c] = queue.shift();
          add(p, c.ons, c.name, getScaleTier(c.ons).color, c);
        }
      } else {
        const item = queue.shift();
        if (item) {
          const [p, c] = item;
          add(p, c.ons, c.name, getScaleTier(c.ons).color, c);
          if (typeof AnimeSFX === 'object') AnimeSFX.play('scouterBeep');
          revealTimer = setTimeout(step, queue.length === 2 ? 2000 : 500);
          return;
        }
      }

      [me, o].forEach(p => add(p, S.gold[p] * BONUS, `💰 โบนัสทองเหลือ (${S.gold[p]} x ${BONUS})`, '#fde047'));
      const isDraw = sum[me] === sum[o], w = sum[me] >= sum[o] ? me : o;
      const best = S.team[w].map(char).filter(Boolean).sort((a, b) => b.ons - a.ons)[0];
      const isOnlineHost = online && typeof OnlineState === 'object' && OnlineState.role === 'HOST';
      const endActionHTML = online
        ? (isOnlineHost
            ? `<button class="auc-btn-primary" onclick="Auction.start(true)">🔄 รีแมตช์ออนไลน์</button><button class="auc-btn-close" onclick="Auction.quit()">✕ ปิดหน้าประมูล</button>`
            : `<span class="auc-wait-host">⏳ รอ Host กดรีแมตช์รอบใหม่...</span><button class="auc-btn-close" onclick="Auction.quit()">✕ ออกจากโหมดประมูล</button>`)
        : `<button class="auc-btn-primary" onclick="Auction.menu()">🔄 เล่นอีกครั้ง</button><button class="auc-btn-close" onclick="Auction.close()">✕ ปิดหน้าต่าง</button>`;

      $('aucEnd').innerHTML = `
        <div class="big">${isDraw ? '🤝 เสมอกัน!' : w === me ? '🏆 คุณชนะการประมูล!' : '💀 พ่ายแพ้การประมูล'} (ส่วนต่าง ${Math.abs(sum[me] - sum[o]).toLocaleString()} คะแนน)</div>
        ${best ? `<div class="auc-mvp-wrap"><div class="auc-mvp-badge">👑 MVP ประจำแมตช์: ${best.name}</div><div class="pic" style="width:176px;height:236px;margin:auto">${renderPortraitHTML(best)}</div></div>` : ''}
        <div class="auc-end-btns">${endActionHTML}</div>
      `;
      $('aucEnd').scrollIntoView({ behavior: 'smooth' });
      if (!isDraw && typeof soundEnabled !== 'undefined' && soundEnabled) {
        const fallback = () => { if (typeof AnimeSFX === 'object') AnimeSFX.play(w === me ? 'victory' : 'draftRoundLose'); };
        new Audio(`./voices/${w === me ? 'gojo' : 'goku'}.mp3?v=2`).play().catch(fallback);
      }
    };
    step();
  }

  /* ---------- ออนไลน์: ต่อยอดตัวรับข้อมูลเดิม ---------- */
  const original = window.handleOnlinePacket;
  window.handleOnlinePacket = data => {
    if (data && data.type === 'AUC_STATE' && typeof OnlineState === 'object' && OnlineState.role === 'GUEST') {
      // E14: Guest ไม่รับ state ที่เก่ากว่ารอบปัจจุบัน (ยกเว้นกรณี Host กดเริ่มรีแมตช์ใหม่หลังจากจบเกม)
      if (S && data.S && data.S.round < S.round && !(S.done && !data.S.done)) return;

      if (!online || !S || (S.done && !data.S.done)) {
        stop();
        online = true;
        me = 1;
        $('auc').innerHTML = '';
      }
      const wasDone = S && S.done;
      S = data.S;
      if (!wasDone) render();

      // E14: Watchdog 10 วินาที พร้อมแจ้งเตือนตั้งแต่วินาทีที่ 5
      clearTimeout(watchdog);
      if (!S.done) {
        watchdog = setTimeout(() => {
          if ($('aucMsg')) $('aucMsg').textContent = '⚠️ กำลังเชื่อมต่อใหม่...';
          watchdog = setTimeout(() => showMenu('การเชื่อมต่อหลุด'), 5000);
        }, 5000);
      }
    } else if (data && data.type === 'AUC_ACT' && typeof OnlineState === 'object' && OnlineState.role === 'HOST') {
      if (H && online && S && data.round === S.round && data.id === S.id) {
        if (data.amt === 0) pass(1);
        else if (Number.isInteger(data.amt)) bid(1, data.amt);
      }
    } else if (data && data.type === 'AUC_QUIT') {
      showMenu('อีกฝ่ายออกจากโหมดประมูล');
    } else if (typeof original === 'function') {
      original(data);
    }
  };

  const act = amt => {
    if (!S || S.done) return;
    if (me === 0) {
      if (amt) bid(0, amt);
      else pass(0);
    } else {
      send({ type: 'AUC_ACT', amt, round: S.round, id: S.id });
    }
  };
  const close = () => { stop(); $('auc').style.display = 'none'; $('auc').innerHTML = ''; };
  const open = () => { if (!S) showMenu(); else render(); };

  window.Auction = {
    setCap: on => {
      capOn = on;
      try { localStorage.setItem('ons_auc_cap', on ? '1' : '0'); } catch (e) {}
      if (isLinkedHost()) updateOnlineSetting('aucCap', on);
    },
    timer: () => S && !S.done && S.wait === 0 && $('auc').style.display === 'block' ? { left: S.left, total: 10 } : null,
        live: () => online && !!S && !S.done,
    lost: () => { if (online && S && !S.done) showMenu('การเชื่อมต่อหลุด'); },
    rounds: () => ROUNDS,
    setRounds: setRoundsSafe,
    onlineHub: openOnlineAuctionHub,
    start,
    menu,
    open,
    close,
    bid: act,
    pass: () => act(0),
    quit: () => {
      if (online) send({ type: 'AUC_QUIT' });
      close();
    }
  };
})();
