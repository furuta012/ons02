/* ปุ่มโฮม แถบสถานะออนไลน์ จับเวลาดราฟต์ ป้าย Augment/แบน และรายละเอียดรายคู่ */
(() => {
  const $ = id => document.getElementById(id);
  const PICK_SEC = 15;
  const linked = () => !!(OnlineState.conn && OnlineState.conn.open);
  const seen = id => $(id)?.classList.contains('active');
  // กำลังแข่งจริง: ประมูลออนไลน์ที่ยังไม่จบ หรือ 1v1/ดราฟต์ที่ยังไม่ถึงหน้าผลสุดท้าย
  const auctionLive = () => !!window.Auction?.live?.();
  const over = () => (OnlineState.mode === '1v1' && Online1v1.phase === 'MATCH_END') || (OnlineState.mode === 'draft' && OnlineDraft.phase === 'FINISHED');
  const inMatch = () => linked() && (auctionLive() || (OnlineState.stage === 'PLAYING' && !over()));
  const modeNow = () => auctionLive() ? 'auction' : OnlineState.mode;
  const byId = id => CHARACTERS.find(c => c.id === id);
  const rand = a => a[Math.floor(Math.random() * a.length)];

  document.head.insertAdjacentHTML('beforeend', `<style>
  #ftHome{position:fixed;top:calc(8px + env(safe-area-inset-top,0px));right:8px;z-index:1450;width:40px;height:40px;border-radius:50%;border:1px solid #fde047;background:#111827;font-size:18px;cursor:pointer}
  #ftBottom{position:fixed;left:0;right:0;bottom:0;z-index:1250;pointer-events:none;display:flex;flex-direction:column;align-items:center;gap:4px}
  #ftBottom>div>*,#ftBar{pointer-events:auto}
  #ftDock{display:flex;flex-wrap:wrap;justify-content:center;gap:6px;padding:0 6px}
  .ft-chip{border:1px solid #fde047;background:#111827;color:#fde68a;border-radius:999px;padding:6px 12px;font:700 12px var(--font);cursor:pointer;display:flex;align-items:center;gap:6px}
  .ft-chip img,.ft-chip .ft-mini{width:22px;height:28px;overflow:hidden;filter:grayscale(1)}
  .ft-mini{display:block;position:relative;flex:none;border-radius:4px}.ft-mini>*{width:100%;height:100%}
  .ft-chip{max-width:94vw;text-align:left}
  #ftTip{max-width:340px;background:#1e293b;color:#e2e8f0;border:1px solid #fde047;border-radius:12px;padding:10px;font-size:13px;pointer-events:auto}
  #ftBar{width:100%;box-sizing:border-box;display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:6px;background:#0b1224;border-top:2px solid #22c55e;color:#e2e8f0;font-size:12px;padding:6px 8px calc(6px + env(safe-area-inset-bottom,0px))}
  #ftBar button{border-radius:999px;border:1px solid #64748b;background:#1e293b;color:#fff;padding:5px 12px;font:700 12px var(--font);cursor:pointer}
  #ftBar[hidden],#ftTip[hidden]{display:none}
  body.ft-linked{padding-bottom:150px}body.ft-linked #auc{padding-bottom:90px}
  body.ft-away #clashOverlay,body.ft-away #onlineWinnerModal{display:none!important}
  #ftLayer{position:fixed;inset:0;z-index:1400;background:rgba(4,7,18,.94);overflow:auto;padding:16px;display:none;color:#e2e8f0}
  #ftLayer>div{max-width:900px;margin:auto}
  .ft-ban{display:flex;justify-content:center;gap:24px;margin-top:18vh;text-align:center}
  .ft-ban figure{margin:0;width:min(40vw,200px);position:relative}
  .ft-ban .pic{height:260px;overflow:hidden;border-radius:14px;filter:grayscale(1) brightness(.6)}
  .ft-ban .pic>*{width:100%;height:100%;object-fit:cover}
  .ft-ban figure::after{content:'BANNED';position:absolute;top:110px;left:-6px;right:-6px;transform:rotate(-14deg);background:#dc2626;color:#fff;font:900 24px 'Chakra Petch',sans-serif;padding:4px}
  .draft-match-row{cursor:pointer}
  .draft-match-row::after{content:'🔍 ดูรายละเอียด';position:absolute;right:8px;bottom:4px;font-size:10px;color:#93c5fd}
  .draft-match-row{position:relative;padding-bottom:20px!important}
  #draftPickModal.active{align-items:flex-start;overflow:auto;padding-top:56px;padding-bottom:140px;box-sizing:border-box}
  #draftPickModal .gs-shop-box{max-height:none}
  #ftLayer>div{padding-top:40px}
  #draftPickModal .gs-champ-card{min-height:0!important;min-width:0;width:100%}
  /* กล่องผู้ชนะต้องอยู่เหนือแถบสถานะ */
  body.ft-linked #onlineWinnerModal,body.ft-linked #winnerPopupModal{box-sizing:border-box;padding-bottom:var(--ftb,80px)}
  body.ft-linked #onlineWinnerModal>*:last-child,body.ft-linked #winnerPopupModal>*:last-child{max-height:calc(100dvh - var(--ftb,80px) - 16px);overflow:auto;box-sizing:border-box}
  body.ft-linked .win-pop-portrait,body.ft-linked .ow-avatar-frame{height:min(280px,26vh)!important;width:auto!important;aspect-ratio:3/4;flex:none;margin-left:auto!important;margin-right:auto!important}
  body.ft-linked .ow-card{padding-top:12px!important;padding-bottom:12px!important}
  body.ft-linked .ow-card>*{margin-bottom:6px!important}
  #onlineView{max-width:100%;overflow-x:clip}
  .draft-scoreboard{color:#e2e8f0;max-width:100%;box-sizing:border-box}
  .draft-scoreboard>*{min-width:0;overflow-wrap:anywhere}
  @media(max-width:500px){.draft-scoreboard{gap:8px!important;padding:8px!important}}
  @media(max-width:800px){.topbar{padding-right:52px!important}}
  </style>`);
  document.body.insertAdjacentHTML('beforeend', `<button id="ftHome" title="หน้าหลัก" aria-label="หน้าหลัก">🏠</button>
    <div id="ftBottom"><div id="ftTip" hidden></div><div id="ftDock"></div><div id="ftBar" hidden></div></div><div id="ftLayer"></div>`);

  /* ---------- ปุ่มโฮม: ไม่ตัดการเชื่อมต่อ ---------- */
  $('ftHome').onclick = () => {
    const auc = $('auc').style.display === 'block';
    const offlineGame = !['IDLE', 'FINISHED'].includes(draftPhase) && seen('draftView') || (auc && !inMatch());
    if (offlineGame && !confirm('ออกจากเกมที่กำลังเล่นอยู่? ความคืบหน้าจะหายไป')) return;
    $('ftLayer').style.display = 'none';
    if (auc) { if (auctionLive()) $('auc').style.display = 'none'; else Auction.close(); }
    resetAppHome();
  };

  /* ---------- แถบสถานะ ยอมแพ้ ตัดการเชื่อมต่อ ---------- */
  function endMatch(message) {
    clearTimeout(OnlineDraft.battleTimer);
    OnlineDraft.phase = 'IDLE'; Online1v1.phase = 'IDLE'; OnlineState.stage = 'LOBBY'; OnlineState.statusText = message;
    ['draftPickModal', 'clashOverlay', 'onlineWinnerModal'].forEach(id => $(id)?.classList.remove('active'));
    if (auctionLive() || OnlineState.mode === 'auction') Auction.close();
    renderOnlineView(); alert(message);
  }
  const original = window.handleOnlinePacket;
  window.handleOnlinePacket = data => {
    if (data.type === 'SURRENDER') { if (inMatch()) endMatch('🏆 คู่แข่งยอมแพ้ คุณชนะ!'); return; }
    if (data.type === 'DRAFT_ORDER_PEEK') { // ลำดับสดของคู่แข่ง สำหรับ Wings of Freedom
      const team = OnlineDraft.oppTeam.map(c => c.id);
      if (OnlineDraft.phase === 'ORDERING' && Array.isArray(data.ids) && data.ids.length === team.length && data.ids.every(id => team.includes(id))) {
        OnlineDraft.oppLiveIds = data.ids; renderOnlineView();
      }
      return;
    }
    if (data.type === 'FORCE_PICK') {
      if (OnlineState.role === 'GUEST') (data.sd ? pickOnlineSuddenDeath : pickOnlineDraftChar)(data.charId);
      return;
    }
    original(data);
  };
  $('ftBar').onclick = e => {
    const act = e.target.dataset.act;
    if (act === 'back') {
      backToRoom();
    } else if (act === 'quit' && confirm('ยอมแพ้แมตช์นี้? (ยังอยู่ในห้อง)')) {
      sendOnlinePacket({ type: 'SURRENDER' }); endMatch('🏳️ คุณยอมแพ้');
    } else if (act === 'leave' && confirm('ตัดการเชื่อมต่อและออกจากห้อง?')) {
      if ($('auc').style.display === 'block') Auction.close();
      leaveOnlineRoom();
    }
  };

  /* ---------- ล็อกโหมดระหว่างแมตช์ออนไลน์ ---------- */
  const hub = window.openOnlineHub;
  function backToRoom() {
    if (auctionLive()) $('auc').style.display = 'block';
    else hub(OnlineState.mode);
  }
  // คืน true ถ้าไปต่อได้: ไม่ได้แข่งอยู่ หรือยอมแพ้แล้ว
  function leaveMatchFirst() {
    if (!inMatch()) return true;
    document.querySelectorAll('.mode-dropdown.open').forEach(e => e.classList.remove('open'));
    if (!confirm('กำลังแข่งออนไลน์อยู่\n\nกด “ตกลง” = ยอมแพ้แล้วไปต่อ\nกด “ยกเลิก” = กลับเข้าห้องแข่ง')) { backToRoom(); return false; }
    sendOnlinePacket({ type: 'SURRENDER' }); endMatch('🏳️ คุณยอมแพ้');
    return true;
  }
  const guard = (obj, name, same) => {
    const fn = obj[name];
    if (fn) obj[name] = (...args) => {
      if (inMatch() && same?.(...args)) { document.querySelectorAll('.mode-dropdown.open').forEach(e => e.classList.remove('open')); return backToRoom(); }
      if (leaveMatchFirst()) return fn(...args);
    };
  };
  const select = window.selectMode;
  window.selectMode = mode => { if (mode === 'rules' || mode === 'online' || leaveMatchFirst()) select(mode); };
  guard(window, 'selectOnline', kind => !kind || kind === modeNow());
  const openHub = window.openOnlineHub;
  window.openOnlineHub = mode => {
    if (inMatch() && mode && mode !== modeNow()) { if (!leaveMatchFirst()) return; }
    openHub(mode);
  };
  ['startBattle', 'randomizeMatchup'].forEach(n => guard(window, n));
  guard(window.Auction, 'menu');
  guard(window.Auction, 'start');
  // ปุ่มย้อนกลับ/ไปหน้า ◀ ▶ ต้องไม่เปิดเกมใหม่ทับแมตช์
  const nav = window.applyNavView;
  window.applyNavView = v => nav(inMatch() && (v === 'draft' || v === 'auction') ? 'online' : v);

  /* ---------- จับเวลาเลือกตัว ---------- */
  let turn = null, deadline = 0, hostKey = null, hostDeadline = 0;
  function currentTurn() {
    if (inMatch() && OnlineState.mode === 'draft') {
      const D = OnlineDraft;
      if (D.phase === 'DRAFTING' && !D.myPickedThisRound && D.myPoolIds.length) return { key: 'n' + D.round, pick: () => pickOnlineDraftChar(rand(D.myPoolIds)) };
      if (D.phase === 'SUDDEN_DEATH' && !D.mySdPickId && D.sdPoolIds?.length) return { key: 'nsd', pick: () => pickOnlineSuddenDeath(rand(D.sdPoolIds)) };
    }
    if (seen('draftView') && $('fx').style.display !== 'grid') {
      const cards = [...document.querySelectorAll('[onclick^="pickDraftCharacter"],[onclick^="pickSuddenDeath"]')].filter(e => e.offsetParent);
      if (cards.length) return { key: 'o' + draftPhase + draftRound, pick: () => rand(cards).click() };
    }
    return null;
  }
  // Host หยิบแทน ถ้า Guest ไม่ตอบหลังหมดเวลา 5 วินาที
  function hostWatch() {
    const D = OnlineDraft;
    if (!inMatch() || OnlineState.role !== 'HOST' || OnlineState.mode !== 'draft') return void (hostKey = null);
    const sd = D.phase === 'SUDDEN_DEATH';
    const waiting = D.phase === 'DRAFTING' ? !D.oppPickedThisRound : sd && !D.oppSdPickId;
    const pool = sd ? D.oppSdPoolIds : D.oppPoolIds, key = D.phase + D.round;
    if (!waiting || !pool?.length) return void (hostKey = null);
    if (hostKey !== key) { hostKey = key; hostDeadline = Date.now() + (PICK_SEC + 5) * 1000; }
    if (Date.now() < hostDeadline) return;
    const charId = rand(pool); hostKey = null;
    sendOnlinePacket({ type: 'FORCE_PICK', charId, sd });
    original({ type: sd ? 'DRAFT_SD_PICK' : 'DRAFT_PICK', charId });
  }

  /* ---------- ป้าย Augment และตัวที่ถูกแบน ---------- */
  let tipText = '', banShown = '';
  const augments = () => (typeof DRAFT_AUGMENTS !== 'undefined' ? DRAFT_AUGMENTS : []);
  function chips() {
    const out = [];
    const add = (who, id) => { const a = augments().find(x => x.id === id); if (a) out.push(`<button class="ft-chip" data-tip="${who}: ${a.name} — ${a.desc.replace(/"/g, '”')}">✨ ${who}: ${a.name}</button>`); };
    if (seen('draftView') && draftPhase !== 'IDLE' && activeDraftAugment) add('คุณ', activeDraftAugment.id);
    if (seen('onlineView') && inMatch() && OnlineState.mode === 'draft' && OnlineDraft.myAugId) {
      add('คุณ', OnlineDraft.myAugId);
      if (OnlineDraft.oppAugId) add('คู่แข่ง', OnlineDraft.oppAugId);
    }
    if (seen('onlineView') && inMatch() && OnlineState.mode === '1v1') {
      [['คุณแบน', Online1v1.myBanId], ['คู่แข่งแบน', Online1v1.oppBanId]].forEach(([who, id]) => {
        const c = Online1v1.myBanId && Online1v1.oppBanId && byId(id);
        if (c) out.push(`<span class="ft-chip">🚫 ${who}<span class="ft-mini">${renderPortraitHTML(c)}</span>${c.name}</span>`);
      });
    }
    // กฎคำนวณของโลก ต้องเห็นตลอดช่วงเลือกตัว
    if (seen('onlineView') && inMatch() && OnlineState.mode === '1v1' && (Online1v1.phase === 'BAN' || Online1v1.phase === 'PICK')) {
      const w = ONLINE_1V1_WORLDS.find(x => x.id === Online1v1.currentWorldId);
      const board = document.querySelector('#onlineView .draft-scoreboard');
      if (w && !(board && board.getBoundingClientRect().bottom > 0)) out.push(`<span class="ft-chip" style="border-color:#38bdf8;color:#e0f2fe">🌐 ${w.name} — ${w.desc}</span>`);
    }
    return out.join('');
  }
  function banReveal() {
    const { myBanId, oppBanId, round } = Online1v1;
    if (!inMatch() || OnlineState.mode !== '1v1' || !myBanId || !oppBanId) return void (banShown = '');
    const key = [round, myBanId, oppBanId].join('-');
    if (banShown === key || !seen('onlineView')) return;
    banShown = key; AnimeSFX.play('clashImpact');
    $('ftLayer').innerHTML = `<div class="ft-ban">${[['คุณแบน', myBanId], ['คู่แข่งแบน', oppBanId]].map(([w, id]) => `<figure><div class="pic">${renderPortraitHTML(byId(id))}</div><b>${w}<br>${byId(id).name}</b></figure>`).join('')}</div>`;
    $('ftLayer').style.display = 'block';
    setTimeout(() => { $('ftLayer').style.display = 'none'; }, 2200);
  }
  $('ftDock').addEventListener('click', e => {
    const t = e.target.closest('[data-tip]')?.dataset.tip || '';
    tipText = tipText === t ? '' : t; $('ftTip').textContent = tipText; $('ftTip').hidden = !tipText;
  });
  $('ftDock').addEventListener('mouseover', e => { const t = e.target.closest('[data-tip]')?.dataset.tip; if (t) { $('ftTip').textContent = t; $('ftTip').hidden = false; } });
  $('ftDock').addEventListener('mouseout', () => { $('ftTip').textContent = tipText; $('ftTip').hidden = !tipText; });

  // ถ้าคู่แข่งถือ Wings of Freedom ส่งลำดับของเราให้ทุกครั้งที่เปลี่ยน
  let peekSent = '';
  function sendPeek() {
    const D = OnlineDraft;
    if (D.phase !== 'ORDERING') { D.oppLiveIds = null; peekSent = ''; return; }
    if (!inMatch() || D.oppAugId !== 'wings' || D.myOrderLocked) return;
    const ids = D.myTeam.map(c => c.id), key = ids.join();
    if (key !== peekSent) { peekSent = key; sendOnlinePacket({ type: 'DRAFT_ORDER_PEEK', ids }); }
  }

  /* ---------- วนอัปเดตหน้าจอ ---------- */
  const put = (el, html) => { if (el.dataset.h !== html) { el.dataset.h = html; el.innerHTML = html; } };
  let wasAway = false;
  setInterval(() => {
    const on = linked(), away = on && !seen('onlineView');
    document.body.classList.toggle('ft-linked', on);
    document.body.classList.toggle('ft-away', away);
    if (away && !seen('draftView')) $('draftPickModal').classList.remove('active'); // ไม่ให้หน้าต่างออนไลน์เด้งทับหน้าอื่น
    if (wasAway && !away && on) renderOnlineView();
    wasAway = away;

    const t = currentTurn();
    if (!t) turn = null;
    else if (turn !== t.key) { turn = t.key; deadline = Date.now() + PICK_SEC * 1000; }
    const left = t ? Math.max(0, Math.ceil((deadline - Date.now()) / 1000)) : null;
    if (t && left === 0) { turn = null; t.pick(); }
    hostWatch(); banReveal();
    document.documentElement.style.setProperty('--ftb', $('ftBottom').offsetHeight + 'px');
    window.draftTimer = turn ? { left: (deadline - Date.now()) / 1000, total: PICK_SEC } : null;
    sendPeek();
    put($('ftDock'), chips());

    $('ftBar').hidden = !on;
    if (!on) { $('ftTip').hidden = !tipText; return; }
    const m = modeNow(), name = OnlineState.oppProfile?.name || 'คู่แข่ง';
    const score = !inMatch() ? 'ในล็อบบี้' : m === '1v1' ? `ยก ${Online1v1.round} • ${Online1v1.myScore}–${Online1v1.oppScore}` : m === 'draft' ? `แต้ม ${OnlineDraft.myScore}–${OnlineDraft.oppScore}` : 'กำลังประมูล';
    const hiddenAuc = auctionLive() && $('auc').style.display !== 'block';
    put($('ftBar'), `<span>🟢 <b>${String(name).replace(/[<>&]/g, '')}</b> • ${OnlineState.role === 'HOST' ? 'Host' : 'Guest'} • ${m === '1v1' ? '1v1' : m === 'draft' ? 'ดราฟต์' : 'ประมูล'} • ห้อง ${OnlineState.roomCode || '-'} • ${score}</span>
      ${away && t ? '<b style="color:#fde047">⚠ ถึงตาคุณ!</b>' : ''}${away || hiddenAuc ? '<button data-act="back">↩ กลับเข้าห้อง</button>' : ''}${inMatch() ? '<button data-act="quit">🏳️ ยอมแพ้</button>' : ''}<button data-act="leave">🔌 ตัดการเชื่อมต่อ</button>`);
  }, 250);

  /* ---------- รายละเอียดผลรายคู่ในดราฟต์ ---------- */
  document.addEventListener('click', e => {
    const row = e.target.closest('.draft-match-row');
    if (!row) return;
    const online = !!row.closest('#onlineView');
    const i = [...row.parentElement.querySelectorAll(':scope > .draft-match-row')].indexOf(row);
    const m = (online ? OnlineDraft.matchResults : draftMatchResults)[i];
    if (!m) return;
    const a = online ? m.myChar : m.pChar, b = online ? m.oppChar : m.bChar;
    const win = online ? { WIN: 1, LOSE: 2, DRAW: 0 }[m.outcome] : m.winner;
    const sd = String(m.round).includes('SD');
    let why = '';
    const spot = sd ? null : (online ? OnlineDraft.specialSlots : draftSpecialSlots)[i];
    if (spot) {
      const w = typeof spot === 'string' ? getSpecialArenaById(spot) : spot;
      why = w ? `สนามพิเศษ ${w.shortName || w.name}: ${Math.round(w.scoreFn(a) * 10) / 10} ต่อ ${Math.round(w.scoreFn(b) * 10) / 10}` : 'สนามพิเศษ';
    } else if (online) {
      const r = evaluateOnlineDraftPair(a, b, null, OnlineState.settings.draftCanon);
      why = (r.noteTag && OnlineState.settings.draftCanon && findCanonMatchup(a, b)?.reason) || r.noteTag || `ตัดสินด้วย ONS ${a.ons.toLocaleString()} ต่อ ${b.ons.toLocaleString()}`;
    } else why = evaluateWinner(a, b).reason;
    const esc = s => String(s).replace(/[<>&]/g, '');
    $('ftLayer').innerHTML = `<div><button class="ft-chip" id="ftClose">✕ ปิด</button>
      <h2>${esc(m.round)}: ${win === 0 ? '🤝 เสมอ' : '🏆 ' + (win === 1 ? a : b).name}</h2>
      <p>${esc(why)}<br>แต้ม: คุณ +${online ? m.myPts : m.pPts} • คู่แข่ง +${online ? m.oppPts : m.bPts}${m.note ? ' • ' + esc(m.note) : ''}</p>
      <h3>กราฟ 6 เหลี่ยม</h3>${createDualOverlayRadarSVG(a, b)}<h3>กราฟแท่ง</h3>${createButterflyChartHTML(a, b)}
      <h3>ตัวละครและความสามารถ</h3><div class="result-card" id="ftCard1"></div><br><div class="result-card" id="ftCard2"></div></div>`;
    $('ftLayer').style.display = 'block'; $('ftLayer').scrollTop = 0;
    renderResultCard('ftCard1', a, 'P1', win === 1); renderResultCard('ftCard2', b, 'P2', win === 2);
    $('ftClose').onclick = () => { $('ftLayer').style.display = 'none'; };
  });
})();
