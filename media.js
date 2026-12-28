/* เลือกหมวดตัวละครที่จะเล่น และแสดงกฎโลกในดราฟต์ */
const MEDIA_TYPES = [['Anime', 'อนิเมะ'], ['Manga', 'มังงะ'], ['Light Novel', 'ไลท์โนเวล'], ['Manhwa', 'มังฮวา']];
const validMedia = list => {
  const ok = Array.isArray(list) ? MEDIA_TYPES.map(m => m[0]).filter(m => list.includes(m)) : [];
  return ok.length ? ok : MEDIA_TYPES.map(m => m[0]);
};
let localMedia = validMedia((() => { try { return JSON.parse(localStorage.getItem('ons_media')); } catch (e) { return null; } })());

// ในห้องออนไลน์ใช้ค่าของ Host นอกนั้นใช้ค่าในเครื่อง
function activeMedia() {
  const online = typeof OnlineState !== 'undefined' && OnlineState.conn?.open &&
    (OnlineState.stage === 'PLAYING' || document.getElementById('onlineView').classList.contains('active'));
  return online ? validMedia(OnlineState.settings.media) : localMedia;
}
function playable() {
  const on = activeMedia();
  return CHARACTERS.filter(c => on.includes(c.media));
}
// ตัวในสเกลที่ต้องการ ถ้าไม่พอ ดึงจากสเกลใกล้เคียงภายในหมวดที่เลือก
function tierList(mult, exclude, min) {
  const order = ['x1', 'x10', 'x100', 'x1,000', 'x10,000', 'x100,000'], at = order.indexOf(mult);
  const pool = playable().filter(c => c.ons > 0 && !exclude?.has(c.id));
  let out = [];
  for (let d = 0; d < order.length && out.length < min; d++)
    out = out.concat(pool.filter(c => Math.abs(order.indexOf(getScaleTier(c.ons).mult) - at) === d));
  return out;
}
// ประมูล: เติมกองที่ตัวไม่พอจากกองใกล้เคียง
function fillDecks(decks, need) {
  [1, 0].forEach(reserve => {
    decks.forEach((deck, i) => {
      const target = need[i] + reserve;
      for (let d = 1; d < decks.length && deck.length < target; d++)
        [i - d, i + d].forEach(j => { while (decks[j] && decks[j].length > need[j] + reserve && deck.length < target) deck.unshift(decks[j].shift()); });
    });
  });
  return decks;
}
function mediaBarHTML(editable, room) {
  const on = room ? validMedia(OnlineState.settings.media) : localMedia;
  return `<div class="media-bar" data-room="${room ? 1 : ''}"><b>หมวดที่เล่น:</b>${MEDIA_TYPES.map(([id, label]) =>
    `<label class="${on.includes(id) ? 'on' : ''}"><input type="checkbox" value="${id}" ${on.includes(id) ? 'checked' : ''} ${editable ? '' : 'disabled'}> ${label}</label>`).join('')}</div>`;
}

document.addEventListener('DOMContentLoaded', () => {
  const $ = id => document.getElementById(id);
  document.head.insertAdjacentHTML('beforeend', `<style>
  .media-bar{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:6px;margin:0 0 10px;font-size:13px;color:#e2e8f0}
  .media-bar label{border:1px solid #475569;border-radius:999px;padding:6px 12px;background:#111827;cursor:pointer}
  .media-bar label.on{border-color:#fde047;color:#fde68a}
  .world-strip{border:1px solid #38bdf8;border-radius:12px;background:#0b1a33;color:#e0f2fe;padding:8px 12px;margin-bottom:8px;font-size:14px;font-weight:700;line-height:1.5}
  body #draftView .draft-slot-list .draft-slot-row .special-slot-badge,body #onlineView .draft-slot-list .draft-slot-row .special-slot-badge{display:block!important;font-size:0!important;line-height:1.4!important;border-radius:8px!important;max-height:none!important;padding:3px 6px!important;cursor:pointer;background:#0369a1!important;border:1px solid #7dd3fc!important}
  body #draftView .draft-slot-list .special-slot-badge::before,body #onlineView .draft-slot-list .special-slot-badge::before{content:'🌐 โลก';font-size:12px!important;color:#fff}
  </style>`);
  const slot = document.createElement('div');
  $('selectionView').prepend(slot);
  const draftBar = document.createElement('div');
  $('draftView').before(draftBar);
  const paint = () => {
    slot.innerHTML = mediaBarHTML(true);
    draftBar.innerHTML = $('draftView').classList.contains('active') ? mediaBarHTML(true) : '';
  };
  paint();
  new MutationObserver(paint).observe($('draftView'), { attributes: true, attributeFilter: ['class'] });
  const menu = Auction.menu;
  Auction.menu = (...args) => { menu(...args); $('auc').querySelector('h2')?.insertAdjacentHTML('afterend', mediaBarHTML(true)); };

  document.addEventListener('change', e => {
    const bar = e.target.closest('.media-bar');
    if (!bar) return;
    const list = [...bar.querySelectorAll('input:checked')].map(i => i.value);
    if (!list.length) { e.target.checked = true; return; } // ต้องมีอย่างน้อยหนึ่งหมวด
    if (bar.dataset.room) updateOnlineSetting('media', list);
    else {
      localMedia = list;
      try { localStorage.setItem('ons_media', JSON.stringify(list)); } catch (err) {}
      bar.querySelectorAll('label').forEach(l => l.classList.toggle('on', l.firstElementChild.checked));
      paint();
    }
    if ($('rosterGrid').offsetParent) renderRoster();
  });

  // แตะป้ายโลกเพื่ออ่านกฎเต็ม (ไม่ให้กลายเป็นการลากสลับตัว)
  document.addEventListener('click', e => {
    const badge = e.target.closest('.special-slot-badge');
    if (badge) { e.stopPropagation(); alert(badge.textContent); }
  }, true);

  // แถบสรุปกฎโลกเหนือทีม
  setInterval(() => {
    [['draftView', () => draftSpecialSlots], ['onlineView', () => OnlineDraft.specialSlots]].forEach(([id, get]) => {
      const view = $(id), grid = view.querySelector('.draft-teams-grid');
      let strip = view.querySelector('.world-strip');
      const lines = grid ? Object.entries(get() || {}).map(([i, v]) => {
        const w = typeof v === 'string' ? getSpecialArenaById(v) : v;
        return w ? `คู่ที่ ${Number(i) + 1}: 🌐 ${w.name}` : '';
      }).filter(Boolean) : [];
      if (!lines.length) return strip?.remove();
      if (!strip) { strip = document.createElement('div'); strip.className = 'world-strip'; grid.before(strip); }
      const text = lines.join('<br>');
      if (strip.dataset.h !== text) { strip.dataset.h = text; strip.innerHTML = text; }
    });
  }, 400);
});
