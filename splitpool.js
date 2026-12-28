/* โหมด 1v1 ออนไลน์ Split Pool: พูลแยกฝ่ายละ 10 ตัว แบนพูลคู่แข่ง 2 ตัว */
(() => {
  const V = Online1v1, BAN_SEC = 35, PICK_SEC = 25;
  const split = () => OnlineState.settings.pvp1v1PickMode === 'SPLIT_POOL';
  const isHost = () => OnlineState.role === 'HOST';
  const byId = id => CHARACTERS.find(c => c.id === id);
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  Object.assign(V, { myPool: [], oppPool: [], myBans: [], oppBans: [], gap: 0 });
  let chosen = [], banSent = false, guestBans = null, deadline = 0, stage = '';
  const left = (mine, banned, used) => mine.filter(id => !banned.includes(id) && !used.includes(id));

  /* ---------- สร้างพูลสมดุล (Host) ---------- */
  // คนเดียวกันต่างร่างนับเป็นกลุ่มเดียว รวม Dragon Ball ทุกภาค
  const groupKey = c => (c.name.replace(/\s*\([^)]*\)\s*$/, '') + '|' + c.series.replace(/^Dragon Ball.*/, 'Dragon Ball')).toLowerCase();
  function makePools(tier, worldId) {
    const seen = new Set();
    const source = shuffle(tierList(tier, null, 30)).filter(c => !seen.has(groupKey(c)) && seen.add(groupKey(c)));
    const world = ONLINE_1V1_WORLDS.find(w => w.id === worldId);
    const score = c => world ? world.scoreFn(c) : Math.log10(c.ons);
    const rel = (x, y) => Math.abs(x - y) / Math.max(x, y, 1e-9);
    const sum = l => l.reduce((t, v) => t + v, 0);
    const diff = (A, B) => {
      const [a, b] = [A, B].map(p => p.map(score).sort((x, y) => y - x));
      const con = p => p.filter(c => c.con !== 'F').length;
      return .35 * rel(sum(a), sum(b)) + .45 * rel(sum(a.slice(2)), sum(b.slice(2))) + .2 * rel(a[2], b[2]) + (Math.abs(con(A) - con(B)) > 1 ? .05 : 0);
    };
    // ส่วนต่างจากผลแพ้ชนะจริง ทุกคู่ข้ามพูล (100 คู่)
    const gapOf = (A, B) => {
      let g = 0;
      A.forEach(a => B.forEach(b => { const r = evaluateOnline1v1Round(a, b, worldId, OnlineState.settings.pvp1v1Canon).winnerRole; g += r === 'HOST' ? 1 : r === 'GUEST' ? -1 : 0; }));
      return Math.abs(g);
    };
    let best = null;
    for (let t = 0; t < 200; t++) {
      // สุ่ม 20 จากกลุ่มที่อยู่ต้นรายการ (สเกลที่เลือก) ก่อน
      const pick = (t < 100 ? shuffle(source.slice(0, 40)) : shuffle([...source])).slice(0, 20).sort((x, y) => score(y) - score(x));
      const A = [], B = [];
      for (let i = 0; i < pick.length; i += 2) { const f = Math.random() < .5; A.push(pick[i + (f ? 0 : 1)]); B.push(pick[i + (f ? 1 : 0)]); }
      for (let i = 0; i < A.length; i++) {
        const before = diff(A, B); [A[i], B[i]] = [B[i], A[i]];
        if (diff(A, B) >= before) [A[i], B[i]] = [B[i], A[i]];
      }
      const d = diff(A, B), gap = gapOf(A, B), cost = d + gap / 100;
      if (!best || cost < best.cost) best = { A, B, gap, cost };
      if (d <= .03 && gap <= 4) break;
    }
    if (Math.random() < .5) [best.A, best.B] = [best.B, best.A];
    return { host: best.A.map(c => c.id), guest: best.B.map(c => c.id), gap: best.gap };
  }

  /* ---------- ลำดับแมตช์ ---------- */
  function deal(data) {
    V.myPool = isHost() ? data.hostPool : data.guestPool;
    V.oppPool = isHost() ? data.guestPool : data.hostPool;
    V.myBans = []; V.oppBans = []; V.gap = data.gap;
    V.myScore = 0; V.oppScore = 0; V.myUsedIds = []; V.oppUsedIds = []; V.history = [];
    chosen = []; banSent = false; guestBans = null; stage = '';
    apply1v1RoundStart(data);
  }
  const prepare = window.hostPrepareNext1v1Round;
  window.hostPrepareNext1v1Round = () => {
    if (!split()) return prepare();
    if (V.round === 1) {
      V.format = Math.min(V.format, 5); V.winTarget = Math.ceil(V.format / 2);
      const s = OnlineState.settings;
      const tier = s.pvp1v1Tier === 'RANDOM' ? pickRandom1v1Tier() : s.pvp1v1Tier;
      const worldId = s.pvp1v1World === 'RANDOM' ? ONLINE_1V1_WORLDS[Math.random() * ONLINE_1V1_WORLDS.length | 0].id
        : ONLINE_1V1_WORLDS.some(w => w.id === s.pvp1v1World) ? s.pvp1v1World : 'NEUTRAL';
      const p = makePools(tier, worldId);
      const packet = { type: 'P1V1_POOL_DEAL', round: 1, format: V.format, winTarget: V.winTarget, tier, worldId, poolIds: [], phase: 'BAN', hostPool: p.host, guestPool: p.guest, gap: p.gap };
      sendOnlinePacket(packet); deal(packet);
      return;
    }
    // เสมอหลายยกจนตัวหมด: จบแมตช์ตามแต้ม
    if (!left(V.myPool, V.oppBans, V.myUsedIds).length || !left(V.oppPool, V.myBans, V.oppUsedIds).length) {
      sendOnlinePacket({ type: 'P1V1_SPLIT_END' }); return finish();
    }
    const packet = { type: 'P1V1_ROUND_START', round: V.round, format: V.format, winTarget: V.winTarget, tier: V.currentTier, worldId: V.currentWorldId, poolIds: [], phase: 'PICK' };
    sendOnlinePacket(packet); apply1v1RoundStart(packet);
  };
  function finish() {
    V.phase = 'MATCH_END'; renderOnlineView();
    showOnlineWinnerPopup({
      winnerProfile: V.myScore > V.oppScore ? OnlineState.myProfile : V.oppScore > V.myScore ? OnlineState.oppProfile : null,
      modeLabel: `1v1 Split Pool (Bo${V.format})`, scoreText: `${V.myScore} – ${V.oppScore}`, reason: 'ตัวละครในพูลหมด ตัดสินตามแต้ม', rematchFn: 'startOnline1v1Game'
    });
  }
  // Host เปิดเผยการแบนเมื่อครบทั้งสองฝ่ายเท่านั้น
  function reveal() {
    if (!isHost() || V.phase !== 'BAN' || !banSent || !guestBans) return;
    const packet = { type: 'P1V1_BAN_REVEAL', hostBans: chosen, guestBans };
    sendOnlinePacket(packet); applyReveal(packet);
  }
  function applyReveal(d) {
    V.myBans = isHost() ? d.hostBans : d.guestBans;
    V.oppBans = isHost() ? d.guestBans : d.hostBans;
    V.phase = 'PICK'; AnimeSFX.play('clashImpact'); renderOnlineView();
  }
  function sendBans() {
    if (V.phase !== 'BAN' || banSent || chosen.length !== 2) return;
    banSent = true; AnimeSFX.play('selectChar');
    if (isHost()) reveal(); else sendOnlinePacket({ type: 'P1V1_SPLIT_BAN', ids: chosen });
    renderOnlineView();
  }
  const submit = window.submitOnline1v1Pick;
  window.submitOnline1v1Pick = id => {
    if (!split()) return submit(id);
    if (V.phase !== 'PICK' || V.myPickId || !left(V.myPool, V.oppBans, V.myUsedIds).includes(id)) return;
    AnimeSFX.play('selectChar'); V.myPickId = id;
    // Host ไม่ส่งตัวที่เลือกให้ Guest ก่อนประกาศผล
    if (isHost()) checkHostResolve1v1Round(); else sendOnlinePacket({ type: 'P1V1_PICK', charId: id });
    renderOnlineView();
  };
  const route = window.handleOnline1v1Packet;
  window.handleOnline1v1Packet = d => {
    if (d.type === 'P1V1_POOL_DEAL') deal(d);
    else if (d.type === 'P1V1_SPLIT_BAN') { guestBans = d.ids; reveal(); }
    else if (d.type === 'P1V1_BAN_REVEAL') applyReveal(d);
    else if (d.type === 'P1V1_SPLIT_END') finish();
    else route(d);
  };

  /* ---------- หน้าจอ ---------- */
  document.head.insertAdjacentHTML('beforeend', `<style>
  .sp-pools{display:grid;grid-template-columns:1fr 1fr;gap:10px}
  .sp-pool{border:2px solid #38bdf8;border-radius:14px;padding:8px;min-width:0}.sp-pool.opp{border-color:#fb7185}
  .sp-cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:6px}
  .sp-card{position:relative;border:1px solid #475569;border-radius:10px;background:#111827;color:#e2e8f0;padding:4px;cursor:pointer;font:700 11px var(--font);overflow-wrap:anywhere}
  .sp-card .pic{height:110px;overflow:hidden;border-radius:8px}.sp-card .pic>*{width:100%;height:100%;object-fit:cover}
  .sp-card:disabled{cursor:default}.sp-card.off{opacity:.35}
  .sp-card[aria-pressed=true]{border:3px solid #ef4444}
  .sp-card .tag{position:absolute;top:40px;left:2px;right:2px;background:#dc2626;color:#fff;border-radius:6px;padding:2px}
  .sp-head{text-align:center;margin-bottom:8px;font-weight:800;color:#e2e8f0}
  @media(max-width:700px){.sp-pools{grid-template-columns:1fr}}
  </style>`);
  const ui = window.renderOnline1v1UI;
  window.renderOnline1v1UI = root => {
    if (!split() || (V.phase !== 'BAN' && V.phase !== 'PICK')) return ui(root);
    const ban = V.phase === 'BAN', world = ONLINE_1V1_WORLDS.find(w => w.id === V.currentWorldId);
    const card = (id, mine) => {
      const c = byId(id), banned = (mine ? V.oppBans : V.myBans).includes(id), used = (mine ? V.myUsedIds : V.oppUsedIds).includes(id);
      const pressed = ban && !mine && chosen.includes(id);
      const can = ban ? !mine && !banSent : mine && !V.myPickId && !banned && !used;
      const tag = banned ? 'ถูกแบน' : used ? 'ลงสนามแล้ว' : pressed ? '✕ แบน' : mine && V.myPickId === id ? '✔ เลือก' : '';
      return `<button class="sp-card ${banned || used ? 'off' : ''}" ${can ? '' : 'disabled'} aria-pressed="${pressed}" data-sp="${id}">
        <div class="pic">${renderPortraitHTML(c)}</div>${c.name}<br><small>ONS ${c.ons.toLocaleString()} • CON ${c.con}</small>${tag ? `<span class="tag">${tag}</span>` : ''}</button>`;
    };
    const pool = (ids, mine) => `<div class="sp-pool ${mine ? '' : 'opp'}"><div class="sp-head">${mine ? '🔵 พูลของคุณ' : '🔴 พูลคู่แข่ง'}</div><div class="sp-cards">${ids.map(id => card(id, mine)).join('')}</div></div>`;
    const title = ban ? (banSent ? '⏳ รอคู่แข่งแบน' : `เลือกแบนจากพูลคู่แข่ง ${chosen.length}/2`) : V.myPickId ? '⏳ รอคู่แข่งเลือก' : 'เลือก 1 ตัวจากพูลของคุณ';
    const panels = [pool(V.myPool, true), pool(V.oppPool, false)];
    root.innerHTML = `<div class="on-card">
      <div class="sp-head" aria-live="polite">ยก ${V.round} • Bo${V.format} • ${V.myScore}–${V.oppScore} • <span id="spTime"></span><br>
        ${world ? '🌐 ' + world.name : '⚔️ สนามกลาง'}<br>⚖️ จับคู่ข้ามพูล 100 คู่ ผลชนะต่างกัน ${V.gap} คู่<br>${title}
        ${ban && !banSent ? `<br><button class="btn-battle" data-sp="ok" ${chosen.length === 2 ? '' : 'disabled'}>ยืนยันการแบน</button>` : ''}</div>
      <div class="sp-pools">${(ban ? panels.reverse() : panels).join('')}</div></div>`;
  };
  document.addEventListener('click', e => {
    const v = e.target.closest('[data-sp]')?.dataset.sp;
    if (!v || !split()) return;
    if (v === 'ok') return sendBans();
    const id = Number(v);
    if (V.phase === 'PICK') return window.submitOnline1v1Pick(id);
    chosen = chosen.includes(id) ? chosen.filter(x => x !== id) : [...chosen, id].slice(-2);
    renderOnlineView();
  });

  /* ---------- จับเวลา: หมดเวลาแบน/เลือกให้ และ Host ทำแทนถ้า Guest ค้าง ---------- */
  setInterval(() => {
    if (!split() || !OnlineState.conn?.open || OnlineState.stage !== 'PLAYING' || (V.phase !== 'BAN' && V.phase !== 'PICK')) return;
    const key = V.phase + V.round, sec = V.phase === 'BAN' ? BAN_SEC : PICK_SEC;
    if (stage !== key) { stage = key; deadline = Date.now() + sec * 1000; }
    const rest = Math.ceil((deadline - Date.now()) / 1000);
    const el = document.getElementById('spTime');
    if (el) el.textContent = '⏱ ' + Math.max(0, rest);
    if (rest > 0) return;
    if (V.phase === 'BAN') {
      if (!banSent) { chosen = [...chosen, ...shuffle(V.oppPool.filter(id => !chosen.includes(id)))].slice(0, 2); sendBans(); }
      if (isHost() && rest < -5 && !guestBans) { guestBans = shuffle([...V.myPool]).slice(0, 2); reveal(); }
    } else {
      if (!V.myPickId) window.submitOnline1v1Pick(shuffle(left(V.myPool, V.oppBans, V.myUsedIds))[0]);
      if (isHost() && rest < -5 && !V.oppPickId) { V.oppPickId = shuffle(left(V.oppPool, V.myBans, V.oppUsedIds))[0]; checkHostResolve1v1Round(); }
    }
  }, 250);
})();
