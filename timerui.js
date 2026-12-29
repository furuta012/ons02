/* แถบจับเวลาด้านบน และตัวเลขเวลาบนกระดานสกอร์ 1v1 */
(() => {
  document.head.insertAdjacentHTML('beforeend', `<style>
  #tmTop{position:fixed;top:0;left:0;right:0;z-index:1350;background:#070b18f2;padding:calc(4px + env(safe-area-inset-top,0px)) 56px 4px 10px;pointer-events:none;display:none}
  .tm{display:flex;align-items:center;gap:10px;justify-content:center}
  .tm b{font:900 30px 'Chakra Petch',var(--font);min-width:56px;color:var(--tm)}
  .tm i{display:block;flex:1;max-width:520px;height:14px;border-radius:9px;background:#1e293b;overflow:hidden}
  .tm i>u{display:block;height:100%;width:100%;background:var(--tm);transition:width .3s linear}
  .tm.last b{animation:tmBlink .5s infinite alternate}
  @keyframes tmBlink{to{opacity:.35;transform:scale(1.15)}}
  #auc .pic{position:relative}
  #auc .pic>.auc-curtain{position:absolute;left:0;top:0;width:100%;height:0;animation:none!important;pointer-events:none;background:rgba(15,23,42,.45);backdrop-filter:grayscale(1) brightness(.6);-webkit-backdrop-filter:grayscale(1) brightness(.6);border-bottom:3px solid #fff}
  #auc .pic.last{animation:aucLast .4s infinite alternate}
  @keyframes aucLast{to{filter:drop-shadow(0 0 16px #ef4444)}}
  @media(max-width:600px){
    #onlineView .draft-scoreboard:has(.sb-timer){display:flex!important;flex-direction:row!important;flex-wrap:nowrap!important;align-items:center;gap:6px!important;padding:8px 6px!important}
    #onlineView .draft-scoreboard:has(.sb-timer)>div{min-width:0!important}
    #onlineView .draft-scoreboard:has(.sb-timer)>div:first-child,#onlineView .draft-scoreboard:has(.sb-timer)>div:last-child{flex:0 0 66px;flex-direction:column!important;gap:2px!important;text-align:center!important;overflow-wrap:anywhere}
    #onlineView .draft-scoreboard:has(.sb-timer)>div:first-child>div,#onlineView .draft-scoreboard:has(.sb-timer)>div:last-child>div{text-align:center!important}
    #onlineView .draft-scoreboard:has(.sb-timer)>div:nth-child(2){flex:1 1 0;text-align:center}
    .sb-timer .tm{gap:6px}.sb-timer .tm b{font-size:24px;min-width:34px}
  }
  .wings-live .mini-avatar{outline:3px solid #fde047;animation:tmWing .7s infinite alternate}
  @keyframes tmWing{to{outline-color:#38bdf8}}
  </style>`);
  document.body.insertAdjacentHTML('beforeend', '<div id="tmTop"></div>');
  const top = document.getElementById('tmTop');
  const paint = (el, t) => {
    if (!t) { el.innerHTML = ''; return; }
    if (!el.firstElementChild) el.innerHTML = '<div class="tm"><b></b><i><u></u></i></div>';
    const left = Math.max(0, t.left), rate = Math.min(1, left / t.total), box = el.firstElementChild;
    box.style.setProperty('--tm', rate > .5 ? '#4ade80' : rate > .25 ? '#facc15' : '#f87171');
    box.classList.toggle('last', left <= 5);
    box.querySelector('b').textContent = Math.ceil(left);
    box.querySelector('u').style.width = rate * 100 + '%';
  };
  setInterval(() => {
    const t = window.Auction?.timer?.() || window.spTimer || window.draftTimer;
    const board = [...document.querySelectorAll('.sb-timer')].find(e => e.offsetParent);
    if (board) paint(board, t);
    // กระดานยังอยู่บนจอ ไม่ต้องมีแถบลอยซ้ำ
    const inView = board && board.getBoundingClientRect().bottom > 0;
    const show = t && !inView;
    top.style.display = show ? 'block' : 'none';
    if (show) paint(top, t);
    document.getElementById('auc').style.paddingTop = show ? '52px' : '';
  }, 200);
})();
