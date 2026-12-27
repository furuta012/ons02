/* ONS 2.1 — ฟอนต์และเอฟเฟกต์แอนิเมชัน (ปรับปรุงตามรีวิว C5 และ F) */
(() => {
  document.head.insertAdjacentHTML('beforeend', `<style>
  body,button,input,select{font-family:var(--font)}
  h1,h2,h3,.brand-title,.tk-bar-primary,.tk-vs-text,.tk-player-tag,#auc .big,#auc button,.btn-battle,#fx b{font-family:'Chakra Petch',var(--font)!important}
  #fx{position:fixed;inset:0;z-index:200;background:#070b18;display:none;grid-template-columns:1fr auto 1fr;align-items:center;text-align:center;overflow:hidden}
  #fx b{display:block;font-size:clamp(18px,3.5vw,40px);color:#fff}
  #fx .p{width:min(100%,320px);height:50vh;margin:auto;overflow:hidden;border-radius:16px}
  #fx .p>*{width:100%;height:100%;object-fit:cover}
  #fx .l{animation:fxL .8s .5s both}#fx .r{animation:fxR .8s 1.3s both}
  #fx .v{font-size:clamp(48px,10vw,120px);color:#fde047;animation:fxV .6s 2.1s both}
  #fx button{position:absolute;right:16px;bottom:16px;padding:10px 18px;border-radius:999px;border:1px solid #94a3b8;background:#111827;color:#fff}
  @keyframes fxL{from{opacity:0;transform:translateX(-120%)}}
  @keyframes fxR{from{opacity:0;transform:translateX(120%)}}
  @keyframes fxV{from{opacity:0;transform:scale(3)}}
  @keyframes fxFlip{from{opacity:0;transform:rotateY(90deg)}}
  @keyframes fxShow{0%,40%{filter:brightness(0)}}
  @keyframes fxText{from{opacity:0}}
  #draftPickModal.active [onclick^="pickDraftCharacter"]{animation:fxFlip .5s both}
  #draftPickModal.active :nth-child(2)[onclick^="pickDraftCharacter"]{animation-delay:.6s}
  #draftPickModal.active :nth-child(3)[onclick^="pickDraftCharacter"]{animation-delay:1.2s}
  #aucPic>*{animation:fxShow 2.5s both}
  #aucName{animation:none}#aucName>*{animation:fxText .5s 1.2s both}
  @media(prefers-reduced-motion:reduce){#fx *,#aucPic>*,#aucName>*,#draftPickModal [onclick]{animation:none!important}}
  /* เลย์เอาต์ตามภาพคอนเซ็ปต์ */
  .tk-panel.p1{background:#3b1220}.tk-panel.p2{background:#0c2a44}
  .tk-vs-text{background:none;-webkit-text-fill-color:#fde047;filter:drop-shadow(0 6px 12px #000)}
  .draft-teams-grid{grid-template-columns:1fr!important}
  .draft-slot-list{display:grid!important;grid-template-columns:repeat(5,minmax(0,1fr));gap:10px}
  .draft-slot-list .draft-slot-row{flex-direction:column;justify-content:flex-start;text-align:center;min-height:150px;min-width:0;overflow-wrap:anywhere}
  #draftPickModal [onclick^="pickDraftCharacter"]{min-height:260px;border-radius:18px}
  #auc .box{max-width:1180px}
  #auc .row{grid-template-columns:1fr 380px 1fr;gap:20px}
  #auc .side{background:#111827;border:0;border-top:6px solid #f87171;border-radius:20px;text-align:left;padding:18px}
  #auc .side+div+.side{border-top-color:#38bdf8}
  #auc .pic{height:440px;border-radius:24px;background:#141b2e}
  #auc .bar{height:10px;background:#334155;border-radius:9px;overflow:hidden;margin-bottom:14px}
  #auc .bar i{display:block;height:100%;background:#f87171;transition:width .5s}
  #auc .side+div+.side .bar i{background:#38bdf8}
  #auc .slot{background:#1e293b;border-radius:12px;padding:8px 12px;margin-top:8px;min-height:38px}
  #auc #aucBtns button{min-width:120px;font-size:18px;padding:14px 22px}
  #auc #aucBtns button:first-child{background:#fde047;color:#111827}
  @media(max-width:800px){.draft-slot-list{grid-template-columns:repeat(2,minmax(0,1fr))}
    #auc .row{grid-template-columns:1fr 1fr;gap:10px}#auc .pic{height:260px}#auc .side{padding:10px}
    #auc #aucBtns button{min-width:0;font-size:15px;padding:10px 14px}}
  /* ดราฟต์: ใบหน้าตัวละครเป็นจุดเด่น */
  .gs-shop-box{max-width:1320px!important;width:100%;max-height:94vh;overflow:auto}
  .gs-shop-grid{grid-template-columns:repeat(5,minmax(0,1fr))!important}.gs-shop-grid.cols-3{grid-template-columns:repeat(3,minmax(0,1fr))!important}
  .gs-champ-card{height:auto!important;aspect-ratio:2/3}
  .gs-champ-card img{width:100%;height:100%;object-fit:cover;object-position:top}
  .draft-slot-list .mini-avatar{width:100%!important;height:auto!important;aspect-ratio:2/3;border-radius:12px}
  .draft-slot-list .mini-avatar img{object-fit:cover;object-position:top}
  .draft-match-fighter .mini-avatar{width:96px!important;height:128px!important}
  @media(max-width:800px){.gs-shop-grid,.gs-shop-grid.cols-3{grid-template-columns:repeat(2,minmax(0,1fr))!important}}
  #fxVis{display:none;margin-bottom:10px;text-align:right}#fxVis:has(+ #draftView.active){display:block}
  /* ลุ้นระทึก */
  #clashRight{animation:fxShow 1.6s both}
  #clashLeft{animation:fxShake .25s 8 alternate}
  #auc #aucHead.hot{color:#f87171;animation:fxBeat .5s infinite alternate}
  #auc #aucMsg.sold{font-size:28px;font-weight:700;color:#fde047;animation:fxV .5s both}
  @keyframes fxShake{to{transform:translateX(6px)}}
  @keyframes fxBeat{to{transform:scale(1.25)}}
  @media(prefers-reduced-motion:reduce){#clashLeft,#clashRight,#aucHead,#aucMsg{animation:none!important}}
  /* ดราฟต์: สองทีมอยู่ในจอเดียว */
  #draftView .draft-top-banner,#draftView .draft-stage-panel,#onlineView .draft-top-banner,#onlineView .draft-stage-panel{padding:8px 12px!important;margin-bottom:8px!important}
  .draft-teams-grid{gap:8px!important;margin-bottom:8px}
  .draft-team-box{padding:8px!important}
  .draft-slot-list{grid-template-columns:repeat(5,minmax(0,1fr))!important;gap:6px!important}
  .draft-slot-list .draft-slot-row{min-height:0!important;padding:4px!important;gap:3px!important;margin:0!important}
  .draft-slot-list .draft-slot-row>span{display:none}
  .draft-slot-list .draft-slot-num{width:20px;height:20px;font-size:11px}
  .draft-slot-list .mini-avatar{aspect-ratio:auto!important;height:clamp(80px,15vh,170px)!important}
  .draft-slot-list .special-slot-badge{font-size:9px!important;max-height:28px;overflow:hidden}
  .draft-slot-list .draft-order-btns{flex-wrap:wrap;justify-content:center;gap:2px}
  .draft-slot-list .draft-order-btns button{font-size:10px!important;padding:3px 6px!important;min-width:0}
  @media(max-width:800px){
    .draft-slot-list{gap:3px!important}
    .draft-slot-list .draft-slot-row{padding:2px!important}
    .draft-slot-list .mini-avatar{height:clamp(68px,11vh,96px)!important}
    .draft-slot-list .draft-slot-row>div:not([class])>div{font-size:9.5px!important;line-height:1.25;max-height:2.5em;overflow:hidden;overflow-wrap:anywhere}
    .draft-slot-list .draft-slot-row>div:not([class])>div:nth-child(n+2):not(.special-slot-badge),.draft-slot-list .special-slot-badge{display:none}
    #draftView .draft-top-banner *{font-size:12px!important}
  }
  /* บีบส่วนบนตอนดราฟต์ ให้สองทีมพอดีจอ */
  body:has(#onlineView.active .draft-teams-grid,#draftView.active .draft-teams-grid) .topbar{padding:4px 10px!important;gap:4px}
  body:has(#onlineView.active .draft-teams-grid,#draftView.active .draft-teams-grid) .brand,body:has(#onlineView.active .draft-teams-grid,#draftView.active .draft-teams-grid) .topbar>:not(.brand):not(.mode-nav):not(#btnSoundToggle):not(:has(.mode-nav)){display:none!important}
  body:has(#onlineView.active .draft-teams-grid,#draftView.active .draft-teams-grid) .mode-nav button,body:has(#onlineView.active .draft-teams-grid,#draftView.active .draft-teams-grid) #btnSoundToggle{padding:4px 9px!important;font-size:11px!important}
  .on-emoji-bar:has(~ .draft-teams-grid){flex-wrap:nowrap!important;overflow-x:auto;justify-content:flex-start!important;padding:4px 8px!important;margin:0 0 6px!important;border-radius:12px!important}
  .on-emoji-bar:has(~ .draft-teams-grid)>*{flex:none;padding-top:2px;padding-bottom:2px}
  .draft-scoreboard:has(~ .draft-teams-grid){display:flex!important;flex-direction:row!important;justify-content:space-between;align-items:center;padding:4px 8px!important;margin-bottom:6px!important;gap:6px}
  .draft-scoreboard:has(~ .draft-teams-grid) .mini-avatar{width:32px!important;height:32px!important}
  .draft-scoreboard:has(~ .draft-teams-grid) .draft-score-num{font-size:22px!important}
  .on-card:has(+ .draft-teams-grid),.draft-stage-panel:has(~ .draft-teams-grid){padding:6px 8px!important;margin-bottom:6px!important;font-size:12px}
  .on-card:has(+ .draft-teams-grid) .btn-battle,.draft-stage-panel:has(~ .draft-teams-grid) .btn-battle{padding:6px 18px!important;font-size:14px!important;margin-top:4px}
  @media(min-width:1100px){.draft-teams-grid{grid-template-columns:1fr 1fr!important}}
  @media(max-width:800px){
    body:has(#onlineView.active .draft-teams-grid,#draftView.active .draft-teams-grid) .topbar>:not(.mode-nav):not(:has(.mode-nav)),body:has(#onlineView.active .draft-teams-grid,#draftView.active .draft-teams-grid) .mode-nav ~ *,body:has(#onlineView.active .draft-teams-grid,#draftView.active .draft-teams-grid) #btnNavBack,body:has(#onlineView.active .draft-teams-grid,#draftView.active .draft-teams-grid) #btnNavFwd,body:has(#onlineView.active .draft-teams-grid,#draftView.active .draft-teams-grid) #btnSoundToggle,body:has(#onlineView.active .draft-teams-grid,#draftView.active .draft-teams-grid) #btnSoundToggle ~ *{display:none!important}
    .draft-scoreboard:has(~ .draft-teams-grid){flex-wrap:nowrap!important}
    .draft-scoreboard:has(~ .draft-teams-grid) *{font-size:10px!important}
    .draft-scoreboard:has(~ .draft-teams-grid) .draft-score-num{font-size:18px!important}
    .on-card:has(+ .draft-teams-grid)>div:first-child{font-size:12px!important}
    .draft-team-box>div:first-child{font-size:12px!important;margin-bottom:4px!important}
  }
  @media(max-width:800px){
    #draftView .draft-top-banner{flex-direction:row!important;flex-wrap:wrap;gap:4px!important}
    #draftView .draft-top-banner button{padding:3px 10px!important}
    #fxVis{margin-bottom:4px!important;font-size:12px}
    #draftView .draft-stage-panel .btn-battle{margin-top:2px!important}
    #draftView .draft-stage-panel>div:first-child{font-size:12px!important;margin-bottom:2px!important}
  }
  </style>`);
  document.body.insertAdjacentHTML('beforeend', '<div id="fx"></div>');
  const fx = document.getElementById('fx');

  // 1v1: ฉากเปิดตัวก่อนปะทะ
  const battle = window.startBattle;
  let timer = null;
  window.clearFxTimers = () => {
    if (timer) { clearTimeout(timer); timer = null; }
    thinking = false;
    fx.style.display = 'none';
  };

  window.startBattle = () => {
    if (!selectedP1 || !selectedP2 || timer) return;
    const side = (c, k) => `<div class="${k}"><div class="p">${renderPortraitHTML(c)}</div><b>${c.name}</b><b class="fx-ons" data-ons="${c.ons}" style="color:${getScaleTier(c.ons).color}">0</b></div>`;
    fx.innerHTML = side(selectedP1, 'l') + '<b class="v">VS</b>' + side(selectedP2, 'r') + '<button>ข้าม ⏭</button>';
    fx.style.display = 'grid';
    const done = () => {
      clearTimeout(timer);
      timer = null;
      fx.style.display = 'none';
      AnimeSFX.play('clashImpact');
      battle(true);
      impact();
    };
    fx.querySelector('button').onclick = done;
    
    // รองรับการกด Spacebar เพื่อข้ามแอนิเมชันตามรีวิว C5
    const handleKeySkip = e => {
      if (e.code === 'Space' && timer) {
        window.removeEventListener('keydown', handleKeySkip);
        done();
      }
    };
    window.addEventListener('keydown', handleKeySkip, { once: true });

    timer = setTimeout(done, 3600);
    rollNumbers();
  };

  // โหมดบอท: เลือกว่าจะเห็นตัวของคู่แข่งก่อนจัดลำดับหรือไม่
  document.getElementById('draftView').insertAdjacentHTML('beforebegin', '<div id="fxVis">ตัวของบอทระหว่างดราฟ: <select><option value="1">👁️ เห็น</option><option value="0">🕶️ ซ่อน</option></select></div>');
  document.querySelector('#fxVis select').onchange = e => { window.draftSee = e.target.value === '1'; if (draftPlayerTeam.length || draftPhase === 'DRAFTING') renderDraftView(); };

  // ดราฟต์: หลังหยิบตัว ให้บอทใช้เวลาคิด 1.2 วิ
  const pick = window.pickDraftCharacter;
  let thinking = false, pickTimer = null;
  window.cancelFx = () => { clearTimeout(timer); clearTimeout(pickTimer); timer = null; thinking = false; fx.style.display = 'none'; };
  window.pickDraftCharacter = id => {
    const p = draftPool.find(x => x.id === id);
    if (thinking || !p) return;
    thinking = true;
    fx.innerHTML = `<div></div><div><b>${p.name}</b><b style="color:#38bdf8">บอทกำลังคิด…</b></div>`;
    fx.style.display = 'grid';
    pickTimer = setTimeout(() => { thinking = false; fx.style.display = 'none'; pick(id); }, 1200);
  };

  // ===== Game Feel: ตัวเลขสเกาเตอร์ แรงปะทะ และกรอบเรืองแสงตามระดับ =====
  document.head.insertAdjacentHTML('beforeend', `<style>
  #fx .fx-ons{font-size:clamp(18px,3vw,34px);font-variant-numeric:tabular-nums;font-family:'Chakra Petch',sans-serif}
  #fx .p{height:44vh}
  #fxFlash{position:fixed;inset:0;z-index:1200;background:#fff;pointer-events:none;animation:fxFlash .28s ease-out forwards}
  @keyframes fxFlash{from{opacity:.75}to{opacity:0}}
  .fx-host{position:relative}
  .fx-frame{position:absolute;inset:0;border-radius:inherit;pointer-events:none;z-index:6;box-shadow:inset 0 0 0 2px var(--c),inset 0 0 14px var(--c)}
  .fx-frame.lv2{box-shadow:inset 0 0 0 3px var(--c),inset 0 0 30px var(--c);animation:fxPulse 1.6s ease-in-out infinite alternate}
  .fx-frame.lv3,.fx-frame.lv4{box-shadow:inset 0 0 0 3px var(--c),inset 0 0 36px var(--c);overflow:hidden}
  .fx-frame.lv3::before{content:'';position:absolute;inset:0;background:linear-gradient(115deg,transparent 35%,rgba(255,80,160,.22) 43%,rgba(255,240,120,.26) 50%,rgba(90,220,255,.22) 57%,transparent 65%);background-size:260% 100%;animation:fxSheen 2.8s linear infinite}
  .fx-frame.lv4{animation:fxHue 4s linear infinite;box-shadow:inset 0 0 0 3px #c084fc,inset 0 0 40px #22d3ee}
  .fx-frame.lv4::before{content:'';position:absolute;inset:0;background-image:radial-gradient(1.5px 1.5px at 20% 30%,#fff 99%,transparent),radial-gradient(1px 1px at 70% 65%,#fff 99%,transparent),radial-gradient(1.5px 1.5px at 45% 80%,#fff 99%,transparent);background-size:90px 90px;opacity:.55;animation:fxStars 9s linear infinite}
  @keyframes fxPulse{from{opacity:.55}to{opacity:1}}
  @keyframes fxSheen{from{background-position:130% 0}to{background-position:-130% 0}}
  @keyframes fxHue{to{filter:hue-rotate(360deg)}}
  @keyframes fxStars{to{background-position:90px 180px}}
  @media(prefers-reduced-motion:reduce){.fx-frame,.fx-frame::before{animation:none!important}}
  </style>`);

  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  function rollNumbers() {
    fx.querySelectorAll('.fx-ons').forEach((el, i) => {
      const ons = Number(el.dataset.ons);
      const final = ons < 0 ? '⚠ UNMEASURABLE' : getScaleTier(ons).mult === '∞' ? `⚠ OVERFLOW ${ons.toLocaleString()}` : ons.toLocaleString();
      if (calm()) { el.textContent = final; return; }
      const start = performance.now() + (i ? 1300 : 500);
      let beep = 0;
      const step = now => {
        if (!el.isConnected || fx.style.display === 'none') return;
        const t = Math.min(1, Math.max(0, (now - start) / 1300));
        if (t === 1) { el.textContent = final; return; }
        el.textContent = Math.round(Math.abs(ons < 0 ? 999999 : ons) * t * t).toLocaleString();
        if (t > 0 && now - beep > 160) { beep = now; AnimeSFX.play('scouterBeep'); }
        requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }

  function impact() {
    if (calm()) return;
    document.body.insertAdjacentHTML('beforeend', '<div id="fxFlash"></div>');
    setTimeout(() => document.getElementById('fxFlash')?.remove(), 320);
    ['winnerPopupModal', 'resultsView'].forEach(id => {
      const el = document.getElementById(id);
      if (!el) return;
      el.animate([{ transform: 'translate(0,0)' }, { transform: 'translate(-8px,6px)' }, { transform: 'translate(8px,-6px)' }, { transform: 'translate(0,0)' }],
        { duration: 400, iterations: 2, composite: 'add' });
    });
  }

  const LEVEL = { 'x1': 1, 'x10': 1, 'x100': 2, 'x1,000': 2, 'x10,000': 3, 'x100,000': 3, '∞': 4 };
  function frame(host, c) {
    if (!host) return;
    const old = host.querySelector(':scope > .fx-frame');
    const key = c ? String(c.id) : '';
    if (old && old.dataset.id === key) return;
    old?.remove();
    if (!c) return;
    const t = getScaleTier(c.ons);
    if (getComputedStyle(host).position === 'static') host.classList.add('fx-host');
    host.insertAdjacentHTML('beforeend', `<div class="fx-frame lv${LEVEL[t.mult] || 1}" data-id="${key}" style="--c:${t.color}"></div>`);
  }
  const watch = (id, update) => {
    const el = document.getElementById(id);
    if (!el) return;
    new MutationObserver(update).observe(el, { childList: true });
    update();
  };
  [1, 2].forEach(n => {
    const picked = () => n === 1 ? selectedP1 : selectedP2;
    watch(`p${n}Portrait`, () => frame(document.getElementById(`slotP${n}`), picked()));
    watch(`resCardP${n}`, () => { const el = document.getElementById(`resCardP${n}`); frame(el, el.querySelector('.result-head') ? picked() : null); });
  });
  watch('winnerPopupModal', () => {
    const box = document.querySelector('#winnerPopupModal .win-pop-portrait');
    const name = box?.querySelector('img')?.alt;
    const c = box && [selectedP1, selectedP2].find(x => x && (name ? x.name === name : box.parentElement.textContent.includes(x.name)));
    if (c) frame(box, c);
  });
})();
