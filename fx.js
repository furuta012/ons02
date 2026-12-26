/* ฟอนต์ใหม่ + จังหวะหน่วง: ลบบรรทัด <script src="./fx.js"> เพื่อปิดทั้งหมด */
(() => {
  document.head.insertAdjacentHTML('beforeend', `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Anuphan:wght@400;600;700&family=Chakra+Petch:ital,wght@0,600;0,700;1,700&display=swap">
  <style>
  :root{--font:'Anuphan',system-ui,sans-serif}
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
  #clashRight{animation:fxShow 3.5s both}
  #clashLeft{animation:fxShake .25s 8 alternate}
  #auc #aucHead.hot{color:#f87171;animation:fxBeat .5s infinite alternate}
  #auc #aucMsg.sold{font-size:28px;font-weight:700;color:#fde047;animation:fxV .5s both}
  @keyframes fxShake{to{transform:translateX(6px)}}
  @keyframes fxBeat{to{transform:scale(1.25)}}
  @media(prefers-reduced-motion:reduce){#clashLeft,#clashRight,#aucHead,#aucMsg{animation:none!important}}
  </style>`);
  document.body.insertAdjacentHTML('beforeend', '<div id="fx"></div>');
  const fx = document.getElementById('fx');

  // 1v1: ฉากเปิดตัวก่อนปะทะ
  const battle = window.startBattle;
  let timer = null;
  window.startBattle = () => {
    if (!selectedP1 || !selectedP2 || timer) return;
    const side = (c, k) => `<div class="${k}"><div class="p">${renderPortraitHTML(c)}</div><b>${c.name}</b></div>`;
    fx.innerHTML = side(selectedP1, 'l') + '<b class="v">VS</b>' + side(selectedP2, 'r') + '<button>ข้าม ⏭</button>';
    fx.style.display = 'grid';
    const beats = [3, 2, 1].map((n, i) => setTimeout(() => { fx.querySelector('.v').textContent = n; AnimeSFX.play('scouterBeep'); }, 2900 + i * 800));
    const done = () => { beats.forEach(clearTimeout); clearTimeout(timer); timer = null; fx.style.display = 'none'; battle(); };
    fx.querySelector('button').onclick = done;
    timer = setTimeout(done, 5300);
  };

  // โหมดบอท: เลือกว่าจะเห็นตัวของคู่แข่งก่อนจัดลำดับหรือไม่
  document.getElementById('draftView').insertAdjacentHTML('beforebegin', '<div id="fxVis">ตัวของบอท: <select><option value="1">👁️ เห็นตัว แต่ไม่เห็นลำดับ</option><option value="0">🕶️ ซ่อนทั้งหมด</option></select></div>');
  document.querySelector('#fxVis select').onchange = e => { window.draftSee = e.target.value === '1'; if (draftPlayerTeam.length || draftPhase === 'DRAFTING') renderDraftView(); };

  // ดราฟต์: หลังหยิบตัว ให้บอทใช้เวลาคิด 1.2 วิ
  const pick = window.pickDraftCharacter;
  let thinking = false;
  window.pickDraftCharacter = id => {
    const p = draftPool.find(x => x.id === id);
    if (thinking || !p) return;
    thinking = true;
    fx.innerHTML = `<div></div><div><b>${p.name}</b><b style="color:#38bdf8">บอทกำลังคิด…</b></div>`;
    fx.style.display = 'grid';
    setTimeout(() => { thinking = false; fx.style.display = 'none'; pick(id); }, 1200);
  };
})();
