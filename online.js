// =========================================================================
// ONS 2.1 ARENA — ONLINE PVP MODULE (PeerJS WebRTC — 100% Free P2P)
// PART 1: Dropdowns, Profile (8 Popular Series), 5 Quick Emojis, Lobby & Mega Winner Pop-Up
// =========================================================================

// ===== 1. MODE DROPDOWN & VIEW SWITCHING =====
function toggleModeDropdown(id, ev) {
  if (ev) ev.stopPropagation();
  const target = document.getElementById(id);
  const wasOpen = target && target.classList.contains('open');
  closeModeDropdowns();
  if (target && !wasOpen) target.classList.add('open');
}

function closeModeDropdowns() {
  document.querySelectorAll('.mode-dropdown.open').forEach(el => el.classList.remove('open'));
}
document.addEventListener('click', e => { if (!e.target.closest('.mode-dropdown')) closeModeDropdowns(); });

// Hook into existing applyNavView so switching back to offline tabs hides #onlineView
const _origApplyNavView = window.applyNavView;
window.applyNavView = function(v) {
  const ov = document.getElementById('onlineView');
  if (ov) ov.classList.remove('active');
  if (typeof _origApplyNavView === 'function') _origApplyNavView(v);
};

// ===== 2. ONLINE STATE & 8 POPULAR SERIES =====
const ONLINE_POPULAR_SERIES = [
  { key: 'dragon ball', label: 'Dragon Ball' },
  { key: 'one piece', label: 'One Piece' },
  { key: 'naruto', label: 'Naruto' },
  { key: 'bleach', label: 'Bleach' },
  { key: 'jujutsu kaisen', label: 'Jujutsu Kaisen' },
  { key: 'demon slayer', label: 'Demon Slayer' },
  { key: 'hunter x hunter', label: 'Hunter x Hunter' },
  { key: 'one punch man', label: 'One Punch Man' }
];

const ONLINE_EMOJI_PRESETS = [
  { id: 'fire', icon: '🔥', label: 'ท้าทาย!' },
  { id: 'cool', icon: '😎', label: 'มั่นใจจัด' },
  { id: 'shock', icon: '😱', label: 'ตกใจ!' },
  { id: 'laugh', icon: '😂', label: 'ฮ่า ๆ ๆ' },
  { id: 'gg', icon: '👍', label: 'สุดยอด!' }
];

const OnlineState = {
  mode: 'draft',          // '1v1' | 'draft'
  stage: 'SETUP',         // 'SETUP' | 'LOBBY' | 'PLAYING'
  role: null,             // 'HOST' | 'GUEST'
  peer: null,
  conn: null,
  roomCode: '',
  statusText: '',
  emojiCooldown: false,
  selectedSeriesKey: 'dragon ball',
  myProfile: {
    name: localStorage.getItem('ons_on_name') || '',
    avatarCharId: Number(localStorage.getItem('ons_on_avatar')) || 1,
    seriesKey: localStorage.getItem('ons_on_series') || 'dragon ball'
  },
  oppProfile: null,
  // Lobby Settings (Synced from Host -> Guest)
  settings: {
    draftVisibility: 'NORMAL',   // 'NORMAL' (Mind Game) | 'BLIND' (Blind Draft)
    pvp1v1Tier: 'RANDOM',        // 'RANDOM' | 'x1' | 'x10' | 'x100' | 'x1,000' | 'x10,000'
    pvp1v1PickMode: 'BLIND',     // 'BLIND' | 'BAN_PICK' | 'EQUAL_POOL'
    pvp1v1World: 'RANDOM',       // 'NEUTRAL' | 'RANDOM'
    showPower: false,            // แสดงค่าพลังตอนเลือกตัว
    pvp1v1Canon: true,           // true | false
    draftCanon: true,
    pvp1v1Format: 3              // 1 | 3 (Bo3) | 5 (Bo5)
  }
};

function getSeriesCharacters(seriesKey) {
  const list = CHARACTERS.filter(c => (c.series || '').toLowerCase().includes(seriesKey));
  return list.length ? list : CHARACTERS.slice(0, 12);
}

function escapeOnlineHTML(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function openOnlineHub(mode) {
  AnimeSFX.play('selectChar');
  // เมื่อเชื่อมต่อแล้ว Guest ใช้โหมดตาม Host เท่านั้น
  if (mode && !(OnlineState.conn && OnlineState.role === 'GUEST')) OnlineState.mode = mode;
  mode = OnlineState.mode;
  document.getElementById('selectionView').style.display = 'none';
  document.getElementById('rulesView').style.display = 'none';
  document.getElementById('resultsView').className = 'results-view';
  document.getElementById('draftView').classList.remove('active');
  document.getElementById('rulesView').classList.remove('active');
  document.getElementById('floatingBattleDock').classList.remove('visible');
  document.getElementById('dropMode1v1').classList.toggle('active', mode === '1v1');
  document.getElementById('dropModeDraft').classList.toggle('active', mode === 'draft');
  const rulesBtn = document.getElementById('btnModeRules'); if (rulesBtn) rulesBtn.classList.remove('active');

  if (!OnlineState.conn) OnlineState.stage = 'SETUP';
  else if (OnlineState.role === 'HOST') sendOnlinePacket({ type: 'SYNC_SETTINGS', mode, settings: OnlineState.settings });
  document.getElementById('onlineView').classList.add('active');
  renderOnlineView();
}

// ===== 3. PROFILE & 5 QUICK EMOJI SYSTEM =====
function setOnlineSeries(seriesKey) {
  AnimeSFX.play('scouterBeep');
  OnlineState.selectedSeriesKey = seriesKey;
  OnlineState.myProfile.seriesKey = seriesKey;
  const chars = getSeriesCharacters(seriesKey);
  if (chars.length) OnlineState.myProfile.avatarCharId = chars[0].id;
  saveOnlineProfile();
  renderOnlineView();
}

function pickOnlineAvatar(charId) {
  AnimeSFX.play('selectChar');
  OnlineState.myProfile.avatarCharId = charId;
  saveOnlineProfile();
  renderOnlineView();
}

function saveOnlineProfile() {
  const inp = document.getElementById('onNicknameInput');
  if (inp) OnlineState.myProfile.name = inp.value.trim();
  try {
    localStorage.setItem('ons_on_name', OnlineState.myProfile.name);
    localStorage.setItem('ons_on_avatar', String(OnlineState.myProfile.avatarCharId));
    localStorage.setItem('ons_on_series', OnlineState.myProfile.seriesKey);
  } catch (e) {}
}

function renderEmojiBarHTML() {
  const chars = getSeriesCharacters(OnlineState.myProfile.seriesKey || 'dragon ball');
  return `
    <div class="on-emoji-bar">
      <span style="font-size:11.5px;font-weight:800;color:#7dd3fc;">💬 ส่งอีโมจิ:</span>
      ${ONLINE_EMOJI_PRESETS.map((em, idx) => {
        const c = chars[idx % chars.length] || CHARACTERS[0];
        return `
          <button class="on-emoji-btn" ${OnlineState.emojiCooldown ? 'disabled' : ''} onclick="sendOnlineEmoji('${em.id}', ${c.id})">
            <span class="on-emoji-mini">${renderPortraitHTML(c)}</span>
            <span>${em.icon} ${em.label}</span>
          </button>
        `;
      }).join('')}
    </div>
  `;
}

function sendOnlineEmoji(emojiId, charId) {
  if (OnlineState.emojiCooldown || !OnlineState.conn) return;
  const em = ONLINE_EMOJI_PRESETS.find(e => e.id === emojiId) || ONLINE_EMOJI_PRESETS[0];
  OnlineState.emojiCooldown = true;
  sendOnlinePacket({
    type: 'EMOJI',
    emoji: em,
    charId,
    senderName: OnlineState.myProfile.name || 'ผู้เล่น'
  });
  showEmojiToast(OnlineState.myProfile.name || 'คุณ', em, charId);
  renderOnlineView();
  setTimeout(() => { OnlineState.emojiCooldown = false; renderOnlineView(); }, 2000);
}

function showEmojiToast(senderName, em, charId) {
  AnimeSFX.play('scouterBeep');
  const wrap = document.getElementById('emojiToastWrap');
  if (!wrap) return;
  const c = CHARACTERS.find(x => x.id === charId) || CHARACTERS[0];
  const el = document.createElement('div');
  el.className = 'emoji-toast';
  el.innerHTML = `
    <div class="emoji-toast-av">${renderPortraitHTML(c)}</div>
    <div>
      <div style="font-size:11px;font-weight:800;color:#7dd3fc;">${escapeOnlineHTML(senderName)}</div>
      <div style="font-size:18px;font-weight:900;color:#fde047;">${em.icon} ${escapeOnlineHTML(em.label)}</div>
    </div>
  `;
  wrap.appendChild(el);
  setTimeout(() => el.remove(), 2600);
}

// ===== 4. PEERJS P2P CONNECTION MANAGER =====
function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

function cleanupOnlinePeer() {
  try { if (OnlineState.conn) OnlineState.conn.close(); } catch (e) {}
  try { if (OnlineState.peer) OnlineState.peer.destroy(); } catch (e) {}
  OnlineState.conn = null;
  OnlineState.peer = null;
  OnlineState.oppProfile = null;
  OnlineState.role = null;
  OnlineState.roomCode = '';
  OnlineState.statusText = '';
}

function leaveOnlineRoom() {
  AnimeSFX.play('selectChar');
  cleanupOnlinePeer();
  OnlineState.stage = 'SETUP';
  renderOnlineView();
}

function sendOnlinePacket(payload) {
  if (OnlineState.conn && OnlineState.conn.open) {
    OnlineState.conn.send(payload);
  }
}

function hostOnlineRoom() {
  saveOnlineProfile();
  if (!OnlineState.myProfile.name) {
    alert('กรุณาตั้งชื่อเล่นก่อนสร้างห้องครับ!');
    return;
  }
  // ตรวจสอบกรณีโหลด PeerJS ไม่สำเร็จ (D10)
  if (typeof Peer === 'undefined') {
    alert('เชื่อมต่อโหมดออนไลน์ไม่ได้เนื่องจากระบบ PeerJS ไม่ถูกโหลด ลองรีเฟรชหรือเปลี่ยนเครือข่ายครับ');
    return;
  }
  cleanupOnlinePeer();
  AnimeSFX.play('powerUp');
  const code = generateRoomCode();
  OnlineState.role = 'HOST';
  OnlineState.roomCode = code;
  OnlineState.stage = 'LOBBY';
  OnlineState.statusText = 'กำลังสร้างห้องออนไลน์...';
  renderOnlineView();

  const peer = new Peer('ONS21-' + code);
  OnlineState.peer = peer;

  peer.on('open', () => {
    OnlineState.statusText = 'สร้างห้องสำเร็จ! ส่งรหัสห้องให้เพื่อนกดเข้าได้เลย';
    renderOnlineView();
  });

  peer.on('connection', conn => {
    if (OnlineState.conn && OnlineState.conn.open) { conn.close(); return; }
    OnlineState.conn = conn;
    setupPeerConnectionEvents(conn);
  });

  peer.on('error', err => {
    OnlineState.statusText = 'เกิดข้อผิดพลาดในการเชื่อมต่อ: ' + (err.type || err.message);
    renderOnlineView();
  });
}

function joinOnlineRoom() {
  saveOnlineProfile();
  if (!OnlineState.myProfile.name) {
    alert('กรุณาตั้งชื่อเล่นก่อนเข้าห้องครับ!');
    return;
  }
  const codeInp = document.getElementById('onJoinCodeInput');
  const code = (codeInp ? codeInp.value : '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (code.length !== 6) {
    alert('กรุณากรอกรหัสห้อง 6 หลักที่ได้รับจากเพื่อนครับ');
    return;
  }
  // ตรวจสอบกรณีโหลด PeerJS ไม่สำเร็จ (D10)
  if (typeof Peer === 'undefined') {
    alert('เชื่อมต่อโหมดออนไลน์ไม่ได้เนื่องจากระบบ PeerJS ไม่ถูกโหลด ลองรีเฟรชหรือเปลี่ยนเครือข่ายครับ');
    return;
  }
  cleanupOnlinePeer();
  AnimeSFX.play('selectChar');
  OnlineState.role = 'GUEST';
  OnlineState.roomCode = code;
  OnlineState.stage = 'LOBBY';
  OnlineState.statusText = `กำลังเชื่อมต่อเข้าห้อง ${code}...`;
  renderOnlineView();

  const peer = new Peer();
  OnlineState.peer = peer;

  peer.on('open', () => {
    const conn = peer.connect('ONS21-' + code, { reliable: true });
    OnlineState.conn = conn;
    setupPeerConnectionEvents(conn);
  });

  peer.on('error', err => {
    OnlineState.statusText = 'หาห้องไม่พบหรือเชื่อมต่อไม่สำเร็จ: ' + (err.type || err.message);
    renderOnlineView();
  });
}

// ข้อมูลจากอีกฝ่ายเชื่อถือไม่ได้: แทนอักขระที่ใช้แทรก HTML ได้ ก่อนนำไปใช้
function cleanOnlinePacket(v, depth = 0) {
  if (depth > 6) return null;
  if (typeof v === 'string') return v.replace(/[<>"'`]/g, ch => ({ '<': '‹', '>': '›', '"': '”', "'": '’', '`': '’' })[ch]);
  if (Array.isArray(v)) return v.slice(0, 50).map(x => cleanOnlinePacket(x, depth + 1));
  if (v && typeof v === 'object') {
    return Object.fromEntries(Object.entries(v).slice(0, 30).map(([k, x]) => [k, cleanOnlinePacket(x, depth + 1)]));
  }
  return v;
}

function setupPeerConnectionEvents(conn) {
  conn.on('open', () => {
    AnimeSFX.play('victory');
    OnlineState.statusText = 'เชื่อมต่อกับเพื่อนสำเร็จแล้ว! พร้อมเริ่มเกม';
    sendOnlinePacket({
      type: 'HELLO',
      profile: OnlineState.myProfile,
      mode: OnlineState.mode,
      settings: OnlineState.role === 'HOST' ? OnlineState.settings : null
    });
    renderOnlineView();
  });

  conn.on('data', data => handleOnlinePacket(cleanOnlinePacket(data)));

  conn.on('close', () => {
    OnlineState.oppProfile = null;
    window.Auction?.lost();
    OnlineState.statusText = 'อีกฝ่ายออกจากห้องหรือการเชื่อมต่อหลุด';
    if (OnlineState.stage === 'PLAYING') OnlineState.stage = 'LOBBY';
    renderOnlineView();
  });
}

function copyOnlineRoomCode() {
  if (!OnlineState.roomCode) return;
  navigator.clipboard?.writeText(OnlineState.roomCode).catch(() => {});
  AnimeSFX.play('scouterBeep');
  alert('คัดลอกรหัสห้อง ' + OnlineState.roomCode + ' แล้ว! ส่งให้เพื่อนได้เลย');
}

function updateOnlineSetting(key, val) {
  if (OnlineState.role !== 'HOST') return;
  AnimeSFX.play('scouterBeep');
  OnlineState.settings[key] = val;
  sendOnlinePacket({ type: 'SYNC_SETTINGS', mode: OnlineState.mode, settings: OnlineState.settings });
  renderOnlineView();
}

// Host ตรวจทุกการเดินของ Guest ว่าถูกจังหวะและอยู่ในตัวเลือกที่มีจริง
function isValidGuestMove(d) {
  const D = OnlineDraft, V = Online1v1;
  if (OnlineState.settings.pvp1v1PickMode === 'SPLIT_POOL' && d.type.startsWith('P1V1_')) {
    if (d.type === 'P1V1_SPLIT_BAN') return V.phase === 'BAN' && Array.isArray(d.ids) && d.ids.length === 2 && d.ids[0] !== d.ids[1] && d.ids.every(id => V.myPool.includes(id));
    if (d.type === 'P1V1_PICK') return V.phase === 'PICK' && !V.oppPickId && V.oppPool.includes(d.charId) && !V.myBans.includes(d.charId) && !V.oppUsedIds.includes(d.charId);
    return false;
  }
  if (d.type === 'P1V1_BAN' || d.type === 'P1V1_PICK') {
    const pool = V.poolIds.length ? V.poolIds : get1v1TierRoster(V.currentTier).map(c => c.id);
    if (!pool.includes(d.charId)) return false;
    if (d.type === 'P1V1_BAN') return V.phase === 'BAN' && !V.oppBanId;
    return V.phase === 'PICK' && !V.oppPickId && ![V.myBanId, V.oppBanId, ...V.oppUsedIds].includes(d.charId);
  }
  if (d.type === 'DRAFT_AUG_PICK') return D.phase === 'AUGMENT' && !D.oppAugId && (D.oppAugChoices || []).includes(d.augId);
  if (d.type === 'DRAFT_PICK') return D.phase === 'DRAFTING' && !D.oppPickedThisRound && (D.oppPoolIds || []).includes(d.charId);
  if (d.type === 'DRAFT_REROLL_REQ') {
    if (D.phase !== 'DRAFTING' || D.oppPickedThisRound || D.oppRerollsUsed >= (D.oppAugId === 'merry' ? 4 : 2)) return false;
    D.oppRerollsUsed++;
    return true;
  }
  if (d.type === 'DRAFT_LOCK_ORDER') {
    const team = D.oppTeam.map(c => c.id), ids = d.orderIds;
    return D.phase === 'ORDERING' && !D.oppOrderLocked && Array.isArray(ids) && ids.length === team.length
      && [...ids].sort().join() === [...team].sort().join()
      && Number.isInteger(d.captainIdx) && d.captainIdx >= 0 && d.captainIdx < team.length
      && (!d.arrowCharId || (D.oppAugId === 'arrow' && team.includes(d.arrowCharId)));
  }
  if (d.type === 'DRAFT_SD_PICK') return D.phase === 'SUDDEN_DEATH' && !D.oppSdPickId && (D.oppSdPoolIds || []).includes(d.charId);
  return true;
}

function handleOnlinePacket(data) {
  if (!data || typeof data.type !== 'string') return;
  const ALLOWED_ONLINE_MODES = ['1v1', 'draft', 'auction'];

  if (data.type === 'HELLO') {
    let incomingProfile = data.profile;
    // ตรวจสอบกรณีชื่อซ้ำกันระหว่าง Host และ Guest (D9)
    if (incomingProfile && OnlineState.myProfile && incomingProfile.name === OnlineState.myProfile.name) {
      if (OnlineState.role === 'HOST') {
        incomingProfile = { ...incomingProfile, name: incomingProfile.name + ' (2)' };
      }
    }
    OnlineState.oppProfile = incomingProfile;

    if (OnlineState.role === 'GUEST') {
      if (ALLOWED_ONLINE_MODES.includes(data.mode)) OnlineState.mode = data.mode;
      if (data.settings && typeof data.settings === 'object') {
        OnlineState.settings = { ...OnlineState.settings, ...data.settings };
        if (data.settings.auctionRounds && window.Auction) Auction.setRounds(Number(data.settings.auctionRounds) || 20);
      }
    } else {
      sendOnlinePacket({ type: 'SYNC_SETTINGS', mode: OnlineState.mode, settings: OnlineState.settings });
    }
    renderOnlineView();
    return;
  }
  if (data.type === 'SYNC_SETTINGS') {
    if (OnlineState.role !== 'GUEST') return; // กัน Guest ส่งคำสั่งแก้ห้อง Host
    if (ALLOWED_ONLINE_MODES.includes(data.mode) && data.mode !== OnlineState.mode) {
      OnlineState.stage = 'LOBBY';
      Online1v1.phase = 'IDLE'; OnlineDraft.phase = 'IDLE';
      document.getElementById('onlineWinnerModal')?.classList.remove('active');
      if (document.getElementById('auc')?.style.display === 'block') window.Auction.close();
    }
    if (ALLOWED_ONLINE_MODES.includes(data.mode)) OnlineState.mode = data.mode;
    if (data.settings && typeof data.settings === 'object') {
      OnlineState.settings = { ...OnlineState.settings, ...data.settings };
      if (data.settings.auctionRounds && window.Auction) Auction.setRounds(Number(data.settings.auctionRounds) || 20);
    }
    renderOnlineView();
    return;
  }
  if (data.type === 'EMOJI') {
    const em = ONLINE_EMOJI_PRESETS.find(e => e.id === data.emoji?.id);
    if (em) showEmojiToast(String(data.senderName || '').slice(0, 20), em, Number(data.charId) || 1);
    return;
  }
  // Forward gameplay packets to Part 2 (1v1 Online) & Part 3 (5v5 Draft Online)
  const HOST_ONLY = ['DRAFT_INIT', 'DRAFT_ROUND_DEAL', 'DRAFT_REROLL_RES', 'DRAFT_START_ORDERING', 'DRAFT_PLAY_BATTLE', 'DRAFT_SD_DEAL', 'DRAFT_SD_PLAY', 'P1V1_ROUND_START', 'P1V1_RESOLVE', 'P1V1_POOL_DEAL', 'P1V1_BAN_REVEAL', 'P1V1_SPLIT_END'];
  if (OnlineState.role === 'HOST' && (HOST_ONLY.includes(data.type) || !isValidGuestMove(data))) return;
  if (data.type.startsWith('P1V1_') && typeof window.handleOnline1v1Packet === 'function') {
    window.handleOnline1v1Packet(data);
    return;
  }
  if (data.type.startsWith('DRAFT_') && typeof window.handleOnlineDraftPacket === 'function') {
    window.handleOnlineDraftPacket(data);
    return;
  }
}

// ปุ่มเลือกโหมดของห้อง: Host เป็นคนเปลี่ยน
function roomModeHTML(isHost) {
  return `<div style="display:flex;gap:6px;justify-content:center;flex-wrap:wrap;margin-bottom:12px;">${[['1v1', '⚔️ 1v1'], ['draft', '🛡️ ดราฟต์ 5v5'], ['auction', '🏛️ ประมูล']].map(([id, label]) =>
    `<button class="${OnlineState.mode === id ? 'btn-battle' : 'btn-secondary'}" style="padding:8px 14px;font-size:13px;" ${isHost ? `onclick="setOnlineRoomMode('${id}')"` : 'disabled'}>${label}</button>`).join('')}</div>` +
    (OnlineState.mode === 'auction' ? `<div style="text-align:center;margin-bottom:12px;"><label><input type="checkbox" ${OnlineState.settings.aucCap !== false ? 'checked' : ''} ${isHost ? '' : 'disabled'} onchange="updateOnlineSetting('aucCap', this.checked)"> จำกัดราคาประมูลสูงสุด 40 ทอง</label></div>` : '');
}

function setOnlineRoomMode(mode) {
  if (OnlineState.role !== 'HOST' || OnlineState.mode === mode || window.Auction?.live?.()) return;
  AnimeSFX.play('selectChar');
  OnlineState.mode = mode;
  sendOnlinePacket({ type: 'SYNC_SETTINGS', mode, settings: OnlineState.settings });
  renderOnlineView();
}

function launchOnlineMatch() {
  if (OnlineState.role !== 'HOST' || !OnlineState.oppProfile) return;
  if (OnlineState.mode === 'auction') {
    Auction.start(true);
  } else if (OnlineState.mode === '1v1') {
    if (typeof window.startOnline1v1Game === 'function') window.startOnline1v1Game();
    else alert('รอติดตั้งโค้ดรอบที่ 2 (1v1 ออนไลน์) ก่อนเริ่มแข่งครับ!');
  } else {
    if (typeof window.startOnlineDraftGame === 'function') window.startOnlineDraftGame();
    else alert('รอติดตั้งโค้ดรอบที่ 3 (ดราฟต์ 5v5 ออนไลน์) ก่อนเริ่มแข่งครับ!');
  }
}

// ===== 5. MEGA ONLINE WINNER POP-UP (SHARED BY BOTH MODES) =====
function closeOnlineWinnerPopup() {
  const modal = document.getElementById('onlineWinnerModal');
  if (!modal) return;
  modal.classList.remove('active');
  modal.innerHTML = '';
}

function showOnlineWinnerPopup({ winnerProfile, modeLabel, scoreText, reason = '', rematchFn = '' }) {
  const modal = document.getElementById('onlineWinnerModal');
  if (!modal) return;
  AnimeSFX.play('victory');
  const isDraw = !winnerProfile;
  const avatarChar = winnerProfile
    ? (CHARACTERS.find(c => c.id === winnerProfile.avatarCharId) || CHARACTERS[0])
    : null;
  modal.innerHTML = `
    <div class="ow-sunburst"></div>
    <div class="ow-card" onclick="event.stopPropagation()">
      <div style="font-size:clamp(38px,6vw,56px);line-height:1;margin-bottom:6px;">${isDraw ? '🤝' : '👑'}</div>
      <div style="font-size:14px;font-weight:900;letter-spacing:4px;color:#fde047;margin-bottom:16px;">${isDraw ? 'ONLINE MATCH DRAW' : 'ONLINE CHAMPION'}</div>
      ${avatarChar ? `<div class="ow-avatar-frame">${renderPortraitHTML(avatarChar)}</div>` : ''}
      <div class="ow-nickname">${isDraw ? 'เสมอกัน!' : escapeOnlineHTML(winnerProfile.name || 'ผู้ชนะ')}</div>
      <div style="display:inline-flex;gap:10px;padding:7px 18px;border-radius:999px;background:rgba(245,158,11,0.16);border:1px solid rgba(253,224,71,0.45);color:#fef08a;font-size:14px;font-weight:800;margin-bottom:12px;">
        <span>${escapeOnlineHTML(modeLabel)}</span><span>•</span><span>${escapeOnlineHTML(scoreText)}</span>
      </div>
      ${reason ? `<div style="font-size:14px;color:#cbd5e1;margin-bottom:20px;">${escapeOnlineHTML(reason)}</div>` : ''}
      <div style="display:flex;justify-content:center;gap:12px;flex-wrap:wrap;">
        ${rematchFn && OnlineState.role === 'HOST' ? `<button class="btn-battle" onclick="closeOnlineWinnerPopup(); ${rematchFn}()">🔄 รีแมตช์</button>` : ''}
        <button class="btn-secondary" onclick="closeOnlineWinnerPopup()">📊 ปิดหน้าต่าง</button>
      </div>
    </div>
  `;
  modal.classList.add('active');
}

// ===== 6. RENDER ONLINE SETUP & LOBBY UI =====
function renderOnlineView() {
  const inp = document.getElementById('on1v1Search');
  const caret = inp && document.activeElement === inp ? inp.selectionStart : null;
  drawOnlineView();
  const next = document.getElementById('on1v1Search');
  if (caret !== null && next) { next.focus(); next.setSelectionRange(caret, caret); }
}

function drawOnlineView() {
  const root = document.getElementById('onlineView');
  if (!root || !root.classList.contains('active')) return;

  if (OnlineState.stage === 'PLAYING') {
    if (OnlineState.mode === '1v1' && typeof window.renderOnline1v1UI === 'function') {
      window.renderOnline1v1UI(root);
      return;
    }
    if (OnlineState.mode === 'draft' && typeof window.renderOnlineDraftUI === 'function') {
      window.renderOnlineDraftUI(root);
      return;
    }
  }

  // ย่อหัวข้อให้กระชับตามรีวิว D9
  const modeTitle = OnlineState.mode === 'auction' ? 'ห้องประมูลออนไลน์' : OnlineState.mode === '1v1'
    ? 'ห้องประลอง 1v1 ออนไลน์'
    : 'ห้องดราฟต์ 5v5 ออนไลน์';

  if (OnlineState.stage === 'SETUP') {
    const seriesChars = getSeriesCharacters(OnlineState.myProfile.seriesKey || 'dragon ball').slice(0, 18);
    const myChar = CHARACTERS.find(c => c.id === OnlineState.myProfile.avatarCharId) || seriesChars[0];
    root.innerHTML = `
      <div class="on-card">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:14px;">
          <div>
            <div style="font-size:21px;font-weight:900;color:#7dd3fc;">${modeTitle}</div>
            <div style="font-size:13px;color:var(--muted);">ตั้งชื่อเล่นและเลือกรูปโปรไฟล์จาก 8 เรื่องดัง (ใช้เป็นชุดอีโมจิ 5 ปุ่มในเกมด้วย)</div>
          </div>
          <button class="btn-secondary" onclick="${OnlineState.mode === 'auction' ? 'openModePicker()' : `switchAppMode('${OnlineState.mode}')`}">◀ ${OnlineState.mode === 'auction' ? 'เลือกโหมด' : 'กลับโหมดออฟไลน์'}</button>
        </div>

        <div class="on-grid-2">
          <div>
            <label style="font-size:13px;font-weight:800;color:#fde68a;display:block;margin-bottom:6px;">1. ตั้งชื่อเล่นของคุณ</label>
            <input id="onNicknameInput" class="on-input" maxlength="20" placeholder="เช่น GojoKing99..." value="${escapeOnlineHTML(OnlineState.myProfile.name)}" oninput="saveOnlineProfile()">

            <div style="display:flex;align-items:center;gap:14px;margin-top:16px;padding:12px;border-radius:14px;background:rgba(9,14,28,0.75);border:1px solid var(--border);">
              <div class="portrait-box" style="width:76px;height:100px;margin-top:0;">${renderPortraitHTML(myChar)}</div>
              <div>
                <div style="font-size:12px;color:#7dd3fc;font-weight:800;">โปรไฟล์ของคุณ</div>
                <div style="font-size:18px;font-weight:900;color:#fff;">${escapeOnlineHTML(OnlineState.myProfile.name || 'ยังไม่ได้ตั้งชื่อ')}</div>
                <div style="font-size:12px;color:var(--muted);">ตัวแทน: ${myChar.name}</div>
              </div>
            </div>

            <div style="margin-top:18px;display:flex;flex-direction:column;gap:10px;">
              <button class="btn-battle" onclick="hostOnlineRoom()">👑 สร้างห้องออนไลน์ (เป็น Host)</button>
              <div style="display:flex;gap:8px;">
                <input id="onJoinCodeInput" class="on-input" maxlength="6" placeholder="กรอกรหัสห้อง 6 หลัก..." style="text-transform:uppercase;letter-spacing:3px;">
                <button class="btn-secondary" style="white-space:nowrap;border-color:#38bdf8;color:#7dd3fc;" onclick="joinOnlineRoom()">🚀 เข้าห้อง</button>
              </div>
            </div>
          </div>

          <div>
            <label style="font-size:13px;font-weight:800;color:#fde68a;display:block;">2. เลือก 1 ใน 8 เรื่องดังเพื่อเลือกรูปโปรไฟล์ &amp; อีโมจิ</label>
            <div class="on-series-pills">
              ${ONLINE_POPULAR_SERIES.map(s => `
                <button class="filter-btn ${OnlineState.myProfile.seriesKey === s.key ? 'active' : ''}" onclick="setOnlineSeries('${s.key}')">${s.label}</button>
              `).join('')}
            </div>
            <div class="on-avatar-grid">
              ${seriesChars.map(c => `
                <div class="on-avatar-opt ${OnlineState.myProfile.avatarCharId === c.id ? 'picked' : ''}" title="${c.name}" onclick="pickOnlineAvatar(${c.id})">
                  ${renderPortraitHTML(c)}
                </div>
              `).join('')}
            </div>
          </div>
        </div>
      </div>
    `;
    return;
  }

  // LOBBY STAGE
  const myChar = CHARACTERS.find(c => c.id === OnlineState.myProfile.avatarCharId) || CHARACTERS[0];
  const oppChar = OnlineState.oppProfile ? (CHARACTERS.find(c => c.id === OnlineState.oppProfile.avatarCharId) || CHARACTERS[0]) : null;
  const isHost = OnlineState.role === 'HOST';
  const s = OnlineState.settings;

  const settingsHTML = OnlineState.mode === 'auction'
    ? `<p style="margin-top:12px">คนละ 100 ทอง • จำนวนรอบ <select class="on-select" onchange="Auction.setRounds(+this.value)">${[20,15,10].map(n => `<option ${n === Auction.rounds() ? 'selected' : ''}>${n}</option>`).join('')}</select> (เจ้าของห้องเลือก)</p>`
    : OnlineState.mode === 'draft'
    ? `
      <div style="margin-top:12px;">
        <label style="font-size:12.5px;font-weight:800;color:#fde68a;display:block;margin-bottom:6px;">รูปแบบการดราฟต์ทีม 5v5</label>
        <select class="on-select" ${!isHost ? 'disabled' : ''} onchange="updateOnlineSetting('draftVisibility', this.value)">
          <option value="NORMAL" ${s.draftVisibility === 'NORMAL' ? 'selected' : ''}>👁️ เห็นตัวคู่แข่งระหว่างดราฟ (ดราฟครบแล้วซ่อน)</option>
          <option value="BLIND" ${s.draftVisibility === 'BLIND' ? 'selected' : ''}>🕶️ ซ่อนตัวคู่แข่งตลอดการดราฟ</option>
        </select>
      </div>
      <div style="margin-top:10px;">
        <label style="font-size:12px;font-weight:800;color:#fde68a;">ประวัติต้นฉบับ</label>
        <select class="on-select" ${!isHost ? 'disabled' : ''} onchange="updateOnlineSetting('draftCanon', this.value === 'true')">
          <option value="true" ${s.draftCanon ? 'selected' : ''}>📜 Canon: เปิด</option>
          <option value="false" ${!s.draftCanon ? 'selected' : ''}>⚖️ Canon: ปิด</option>
        </select>
      </div>
    `
    : `
      <div class="on-grid-2" style="margin-top:12px;">
        <div>
          <label style="font-size:12px;font-weight:800;color:#fde68a;">จำกัดสเกลพลัง (แบน ∞)</label>
          <select class="on-select" ${!isHost ? 'disabled' : ''} onchange="updateOnlineSetting('pvp1v1Tier', this.value)">
            <option value="RANDOM" ${s.pvp1v1Tier === 'RANDOM' ? 'selected' : ''}>🎲 สุ่มสเกลเท่ากันทุกรอบ</option>
            <option value="x1" ${s.pvp1v1Tier === 'x1' ? 'selected' : ''}>x1 Silver</option>
            <option value="x10" ${s.pvp1v1Tier === 'x10' ? 'selected' : ''}>x10 Emerald</option>
            <option value="x100" ${s.pvp1v1Tier === 'x100' ? 'selected' : ''}>x100 Azure</option>
            <option value="x1,000" ${s.pvp1v1Tier === 'x1,000' ? 'selected' : ''}>x1,000 Violet</option>
            <option value="x10,000" ${s.pvp1v1Tier === 'x10,000' ? 'selected' : ''}>x10,000 Gold</option>
          </select>
        </div>
        <div>
          <label style="font-size:12px;font-weight:800;color:#fde68a;">ค่าพลังตอนเลือกตัว</label>
          <select class="on-select" ${!isHost ? 'disabled' : ''} onchange="updateOnlineSetting('showPower', this.value === 'true')">
            <option value="false" ${!s.showPower ? 'selected' : ''}>🙈 ซ่อนค่าพลัง</option>
            <option value="true" ${s.showPower ? 'selected' : ''}>👁️ แสดงค่าพลัง</option>
          </select>
        </div>
        <div>
          <label style="font-size:12px;font-weight:800;color:#fde68a;">โหมดเลือกตัวละคร</label>
          <select class="on-select" ${!isHost ? 'disabled' : ''} onchange="updateOnlineSetting('pvp1v1PickMode', this.value)">
            <option value="BLIND" ${s.pvp1v1PickMode === 'BLIND' ? 'selected' : ''}>🕶️ Blind Pick (เลือกพร้อมกัน)</option>
            <option value="BAN_PICK" ${s.pvp1v1PickMode === 'BAN_PICK' ? 'selected' : ''}>🚫 Ban &amp; Pick (แบนคนละ 1 ตัว)</option>
            <option value="EQUAL_POOL" ${s.pvp1v1PickMode === 'EQUAL_POOL' ? 'selected' : ''}>🎲 Equal Pool (สุ่ม 10 ตัวเลือกกัน)</option>
            <option value="SPLIT_POOL" ${s.pvp1v1PickMode === 'SPLIT_POOL' ? 'selected' : ''}>⚖️ Split Pool (สุ่มพูลใหม่ทุกยก + แบน 2)</option>
          </select>
        </div>
        <div>
          <label style="font-size:12px;font-weight:800;color:#fde68a;">สนามโลกประลอง</label>
         <select class="on-select" ${!isHost ? 'disabled' : ''} onchange="updateOnlineSetting('pvp1v1World', this.value)">
            <option value="RANDOM" ${s.pvp1v1World === 'RANDOM' ? 'selected' : ''}>🎲 สุ่มโลกเฉพาะทางทุกรอบ (ครบ 14 โลก)</option>
            <option value="NEUTRAL" ${s.pvp1v1World === 'NEUTRAL' ? 'selected' : ''}>⚔️ สนามกลางปกติ (ONS 2.1)</option>
            ${ONLINE_1V1_WORLDS.map(w => `<option value="${w.id}" ${s.pvp1v1World === w.id ? 'selected' : ''}>🌐 ${w.name}</option>`).join('')}
          </select>
        </div>
        <div>
          <label style="font-size:12px;font-weight:800;color:#fde68a;">จำนวนยก &amp; ประวัติต้นฉบับ</label>
          <div style="display:flex;gap:6px;">
            <select class="on-select" ${!isHost ? 'disabled' : ''} onchange="updateOnlineSetting('pvp1v1Format', Number(this.value))">
              <option value="1" ${s.pvp1v1Format === 1 ? 'selected' : ''}>1 ยกตัดสิน</option>
              <option value="3" ${s.pvp1v1Format === 3 ? 'selected' : ''}>Bo3 (ชนะ 2 ยก)</option>
              <option value="5" ${s.pvp1v1Format === 5 ? 'selected' : ''}>Bo5 (ชนะ 3 ยก)</option>
              <option value="7" ${s.pvp1v1Format === 7 ? 'selected' : ''}>Bo7 (ชนะ 4 ยก)</option>
              <option value="9" ${s.pvp1v1Format === 9 ? 'selected' : ''}>Bo9 (ชนะ 5 ยก)</option>
              <option value="11" ${s.pvp1v1Format === 11 ? 'selected' : ''}>Bo11 (ชนะ 6 ยก)</option>
            </select>
            <select class="on-select" ${!isHost ? 'disabled' : ''} onchange="updateOnlineSetting('pvp1v1Canon', this.value === 'true')">
              <option value="true" ${s.pvp1v1Canon ? 'selected' : ''}>📜 Canon: เปิด</option>
              <option value="false" ${!s.pvp1v1Canon ? 'selected' : ''}>⚖️ Canon: ปิด</option>
            </select>
          </div>
        </div>
      </div>
    `;

  root.innerHTML = `
    ${OnlineState.oppProfile ? renderEmojiBarHTML() : ''}
    <div class="on-card" style="text-align:center;">
      <div style="font-size:20px;font-weight:900;color:#7dd3fc;">${modeTitle} — ห้องล็อบบี้</div>
      <div style="font-size:13px;color:#fde68a;margin-top:4px;">${escapeOnlineHTML(OnlineState.statusText)}</div>
      <div class="on-room-code">${OnlineState.roomCode}</div>
      <div style="margin-bottom:14px;">
        <button class="btn-secondary" onclick="copyOnlineRoomCode()">📋 คัดลอกรหัสห้อง</button>
        <button class="btn-secondary" style="margin-left:8px;border-color:#fb7185;color:#fda4af;" onclick="leaveOnlineRoom()">🚪 ออกจากห้อง</button>
      </div>

      <div class="on-grid-2" style="text-align:left;margin:16px 0;">
        <div style="display:flex;align-items:center;gap:12px;padding:14px;border-radius:14px;background:rgba(56,189,248,0.12);border:2px solid var(--p1);">
          <div class="portrait-box" style="width:74px;height:96px;margin-top:0;">${renderPortraitHTML(myChar)}</div>
          <div>
            <div style="font-size:11px;font-weight:800;color:var(--p1);">${isHost ? '👑 HOST (คุณ)' : '🎮 GUEST (คุณ)'}</div>
            <div style="font-size:19px;font-weight:900;color:#fff;">${escapeOnlineHTML(OnlineState.myProfile.name)} <span style="font-size:12px;color:#fde047;">(คุณ)</span></div>
            <div style="font-size:12px;color:#6ee7b7;">● พร้อมแล้ว</div>
          </div>
        </div>
        <div style="display:flex;align-items:center;gap:12px;padding:14px;border-radius:14px;background:rgba(251,113,133,0.12);border:2px solid ${oppChar ? 'var(--p2)' : 'var(--border)'};">
          <div class="portrait-box" style="width:74px;height:96px;margin-top:0;">${oppChar ? renderPortraitHTML(oppChar) : '<span style="color:var(--muted)">รอเพื่อน...</span>'}</div>
          <div>
            <div style="font-size:11px;font-weight:800;color:var(--p2);">${isHost ? '🎮 GUEST (คู่แข่ง)' : '👑 HOST (คู่แข่ง)'}</div>
            <div style="font-size:19px;font-weight:900;color:#fff;">${OnlineState.oppProfile ? escapeOnlineHTML(OnlineState.oppProfile.name) : 'กำลังรอเพื่อนเข้าห้อง...'}</div>
            <div style="font-size:12px;color:${oppChar ? '#6ee7b7' : '#94a3b8'};">${oppChar ? '● พร้อมแล้ว (เชื่อมต่อแล้ว)' : '○ รอการเชื่อมต่อ'}</div>
          </div>
        </div>
      </div>

      ${roomModeHTML(isHost)}${mediaBarHTML(isHost, true)}
      <div class="on-settings" style="text-align:left;padding:14px;border-radius:14px;background:rgba(9,14,28,0.72);border:1px solid var(--border);margin-bottom:16px;">
        <div style="font-size:13px;font-weight:800;color:#7dd3fc;">⚙️ ตั้งค่ากติกาห้อง ${isHost ? '(คุณเป็น Host ปรับได้)' : '(รอ Host ตั้งค่าและกดเริ่ม)'}</div>
        ${settingsHTML}
      </div>

      ${isHost
        ? `<button class="btn-battle" ${!OnlineState.oppProfile ? 'disabled style="opacity:0.45;cursor:not-allowed;"' : ''} onclick="launchOnlineMatch()">⚔️ เริ่มการประลองออนไลน์!</button>`
        : `<div style="font-size:14px;font-weight:800;color:#fde047;">⏳ รอ Host กดเริ่มเกม... (ลองกดส่งอีโมจิทักทายด้านบนได้เลย!)</div>`
      }
    </div>
  `;
}
const ONLINE_1V1_WORLDS = [
  { id: 'ngnl', name: 'โลก No Game No Life', desc: 'ตัดสินด้วยเกมและสติปัญญาล้วน (INT 100%)', scoreFn: x => GRADE_VAL[x.int] || 50 },
  { id: 'cote', name: 'โลก Classroom of the Elite', desc: 'สอบพิเศษและวางแผน (INT 75% + ทักษะ 25%)', scoreFn: x => (GRADE_VAL[x.int] || 50) * 0.75 + ((x.spd + x.tec) / 2) * 0.25 },
  { id: 'deathnote', name: 'โลก Death Note', desc: 'สงครามสืบสวนและสมุดมรณะ (INT 75% + CON 25%)', scoreFn: x => (GRADE_VAL[x.int] || 50) * 0.75 + (GRADE_VAL[x.con] || 20) * 0.25 },
  { id: 'yugioh', name: 'โลก Yu-Gi-Oh!', desc: 'Shadow Game ตัดสินผ่านดูเอลและโชคชะตา (INT 60% + CON 40%)', scoreFn: x => (GRADE_VAL[x.int] || 50) * 0.60 + (GRADE_VAL[x.con] || 20) * 0.40 },
  { id: 'orv', name: 'โลก ORV (Star Stream)', desc: 'ซีนาริโอบีบลดพลังดิบ เน้นแก้เกม (INT 45% + CON 35% + TEC 20%)', scoreFn: x => (GRADE_VAL[x.int] || 50) * 0.45 + (GRADE_VAL[x.con] || 20) * 0.35 + x.tec * 0.20 },
  { id: 'sao', name: 'โลก Sword Art Online', desc: 'ระบบเกม VRMMO วัดสปีด ทักษะ และไหวพริบ (SPD 35% + TEC 35% + INT 30%)', scoreFn: x => x.spd * 0.35 + x.tec * 0.35 + (GRADE_VAL[x.int] || 50) * 0.30 },
  { id: 'frieren', name: 'โลก Frieren (ดวลเวทมนตร์)', desc: 'อ่านมานาและวางแผนเวท (INT 45% + CON 35% + TEC 20%)', scoreFn: x => (GRADE_VAL[x.int] || 50) * 0.45 + (GRADE_VAL[x.con] || 20) * 0.35 + x.tec * 0.20 },
  { id: 'fma', name: 'โลก Fullmetal Alchemist', desc: 'กฎแลกเปลี่ยนเท่าเทียม (INT 45% + TEC 30% + CON 25%)', scoreFn: x => (GRADE_VAL[x.int] || 50) * 0.45 + x.tec * 0.30 + (GRADE_VAL[x.con] || 20) * 0.25 },
  { id: 'hxh', name: 'โลก Hunter x Hunter (ศึกเน็น)', desc: 'ศึกเน็นเชิงกลยุทธ์ (INT 40% + TEC 35% + CON 25%)', scoreFn: x => (GRADE_VAL[x.int] || 50) * 0.40 + x.tec * 0.35 + (GRADE_VAL[x.con] || 20) * 0.25 },
  { id: 'sports', name: 'โลกกีฬา (Blue Lock / Haikyuu!!)', desc: 'วัดสปีด วิชั่น และทักษะ (SPD 45% + INT 35% + TEC 20%)', scoreFn: x => x.spd * 0.45 + (GRADE_VAL[x.int] || 50) * 0.35 + x.tec * 0.20 },
  { id: 'jojo', name: 'โลก JoJo (ศึกสแตนด์)', desc: 'ไขปริศนาสแตนด์และชิงจังหวะ (CON 45% + INT 35% + SPD 20%)', scoreFn: x => (GRADE_VAL[x.con] || 20) * 0.45 + (GRADE_VAL[x.int] || 50) * 0.35 + x.spd * 0.20 },
  { id: 'jjk', name: 'โลก Jujutsu Kaisen (อาณาเขต)', desc: 'ปะทะไสยเวทและอาณาเขต (CON 40% + INT 30% + TEC 30%)', scoreFn: x => (GRADE_VAL[x.con] || 20) * 0.40 + (GRADE_VAL[x.int] || 50) * 0.30 + x.tec * 0.30 },
  { id: 'fate', name: 'โลก Fate (สงครามจอกศักดิ์สิทธิ์)', desc: 'สืบหานามแท้และโฮกุ (CON 40% + INT 35% + TEC 25%)', scoreFn: x => (GRADE_VAL[x.con] || 20) * 0.40 + (GRADE_VAL[x.int] || 50) * 0.35 + x.tec * 0.25 },
  { id: 'baki', name: 'โลก Baki (สังเวียนใต้ดินโตเกียวโดม)', desc: 'มือเปล่าไร้พลังพิเศษ (ไม่ใช้ INT/CON: STR 35% + TEC 30% + DUR 20% + ATK 15%)', scoreFn: x => x.str * 0.35 + x.tec * 0.30 + x.dur * 0.20 + x.atk * 0.15 }
];

const Online1v1 = {
  phase: 'IDLE',          // 'BAN' | 'PICK' | 'CLASH' | 'ROUND_RESULT' | 'MATCH_END'
  round: 1,
  format: 3,              // 1, 3, 5
  winTarget: 2,
  myScore: 0,
  oppScore: 0,
  currentTier: 'x100',
  currentWorldId: 'NEUTRAL',
  poolIds: [],            // Used in EQUAL_POOL mode (10 chars)
  myUsedIds: [],
  oppUsedIds: [],
  myBanId: null,
  oppBanId: null,
  myPickId: null,
  oppPickId: null,
  searchQuery: '',
  history: []             // Array of round outcomes
};

function get1v1TierRoster(mult) {
  return tierList(mult, null, 12);
}

function pickRandom1v1Tier() {
  const tiers = ['x1', 'x10', 'x100', 'x1,000', 'x10,000'];
  return tiers[Math.floor(Math.random() * tiers.length)];
}

function evaluateOnline1v1Round(hostChar, guestChar, worldId, allowCanon) {
  if (worldId && worldId !== 'NEUTRAL') {
    const wObj = ONLINE_1V1_WORLDS.find(w => w.id === worldId);
    if (wObj) {
      const sH = Math.round(wObj.scoreFn(hostChar) * 10) / 10;
      const sG = Math.round(wObj.scoreFn(guestChar) * 10) / 10;
      const w = Math.abs(sH - sG) < 1.5 ? 0 : (sH > sG ? 1 : 2);
      return {
        winnerRole: w === 1 ? 'HOST' : (w === 2 ? 'GUEST' : 'DRAW'),
        isCanon: false,
        reason: `กติกา${wObj.name}: ${hostChar.name} (${sH}) vs ${guestChar.name} (${sG})`
      };
    }
  }
  if (allowCanon) {
    const canon = findCanonMatchup(hostChar, guestChar);
    if (canon) {
      return {
        winnerRole: canon.winner === 1 ? 'HOST' : 'GUEST',
        isCanon: true,
        reason: canon.reason
      };
    }
  }
  // Standard ONS 2.1 without Canon override
  if ((hostChar.con !== 'F') !== (guestChar.con !== 'F')) {
    const conU = hostChar.con !== 'F' ? hostChar : guestChar;
    const noU = hostChar.con !== 'F' ? guestChar : hostChar;
    if (noU.ons <= 500 && conU.ons <= 500) {
      return {
        winnerRole: hostChar.con !== 'F' ? 'HOST' : 'GUEST',
        isCanon: false,
        reason: `CON Advantage: พลังพื้นฐานสูสีกันในขอบเขตมนุษย์ แต่ ${conU.name} มีพลังพิเศษ CON ${conU.con}`
      };
    }
  }
  if (hostChar.ons === guestChar.ons) {
    return { winnerRole: 'DRAW', isCanon: false, reason: `คะแนน ONS 2.1 เท่ากันที่ ${hostChar.ons.toLocaleString()}` };
  }
  const hostWins = hostChar.ons > guestChar.ons;
  return {
    winnerRole: hostWins ? 'HOST' : 'GUEST',
    isCanon: false,
    reason: `คะแนน ONS 2.1: ${hostChar.name} (${hostChar.ons.toLocaleString()}) vs ${guestChar.name} (${guestChar.ons.toLocaleString()})`
  };
}

// Host starts a brand new 1v1 Online match
window.startOnline1v1Game = function() {
  if (OnlineState.role !== 'HOST') return;
  const s = OnlineState.settings;
  Online1v1.round = 1;
  Online1v1.format = s.pvp1v1Format || 3;
  Online1v1.winTarget = Math.ceil(Online1v1.format / 2);
  Online1v1.myScore = 0;
  Online1v1.oppScore = 0;
  Online1v1.myUsedIds = [];
  Online1v1.oppUsedIds = [];
  Online1v1.history = [];
  OnlineState.stage = 'PLAYING';
  hostPrepareNext1v1Round();
};

function hostPrepareNext1v1Round() {
  const s = OnlineState.settings;
  const tier = s.pvp1v1Tier === 'RANDOM' ? pickRandom1v1Tier() : s.pvp1v1Tier;
  const worldId = s.pvp1v1World === 'RANDOM'
    ? ONLINE_1V1_WORLDS[Math.floor(Math.random() * ONLINE_1V1_WORLDS.length)].id
    : (ONLINE_1V1_WORLDS.some(w => w.id === s.pvp1v1World) ? s.pvp1v1World : 'NEUTRAL');
  let poolIds = [];
  if (s.pvp1v1PickMode === 'EQUAL_POOL') {
    const usedAll = new Set([...Online1v1.myUsedIds, ...Online1v1.oppUsedIds]);
    const cands = get1v1TierRoster(tier).filter(c => !usedAll.has(c.id));
    const all = get1v1TierRoster(tier);
    // ของที่ยังไม่มีใครใช้มาก่อน ถ้าไม่พอ เติมตัวที่อย่างน้อยฝ่ายหนึ่งยังเลือกได้ สลับกันสองฝ่าย
    const mine = shuffleArr(all.filter(c => !Online1v1.myUsedIds.includes(c.id)));
    const theirs = shuffleArr(all.filter(c => !Online1v1.oppUsedIds.includes(c.id)));
    const picked = new Set(shuffleArr(cands).slice(0, 10).map(c => c.id));
    for (let i = 0; picked.size < 10 && i < all.length; i++) [mine[i], theirs[i]].forEach(c => c && picked.size < 10 && picked.add(c.id));
    poolIds = [...picked];
  }
  const startPhase = s.pvp1v1PickMode === 'BAN_PICK' ? 'BAN' : 'PICK';

  const roundPayload = {
    type: 'P1V1_ROUND_START',
    round: Online1v1.round,
    format: Online1v1.format,
    winTarget: Online1v1.winTarget,
    tier,
    worldId,
    poolIds,
    phase: startPhase
  };
  apply1v1RoundStart(roundPayload);
  sendOnlinePacket(roundPayload);
}

function apply1v1RoundStart(data) {
  OnlineState.stage = 'PLAYING';
  Online1v1.round = data.round;
  Online1v1.format = data.format;
  Online1v1.winTarget = data.winTarget;
  Online1v1.currentTier = data.tier;
  Online1v1.currentWorldId = data.worldId;
  Online1v1.poolIds = data.poolIds || [];
  Online1v1.phase = data.phase;
  Online1v1.myBanId = null;
  Online1v1.oppBanId = null;
  Online1v1.myPickId = null;
  Online1v1.oppPickId = null;
  Online1v1.searchQuery = '';
  AnimeSFX.play('randomRoll');
  renderOnlineView();
}

function submitOnline1v1Ban(charId) {
  if (Online1v1.phase !== 'BAN' || Online1v1.myBanId) return;
  AnimeSFX.play('selectChar');
  Online1v1.myBanId = charId;
  sendOnlinePacket({ type: 'P1V1_BAN', charId });
  check1v1BanReady();
  renderOnlineView();
}

function check1v1BanReady() {
  if (Online1v1.myBanId && Online1v1.oppBanId && Online1v1.phase === 'BAN') {
    Online1v1.phase = 'PICK';
    AnimeSFX.play('scouterBeep');
    renderOnlineView();
  }
}

function submitOnline1v1Pick(charId) {
  if (Online1v1.phase !== 'PICK' || Online1v1.myPickId) return;
  if (!playCharacterVoice(CHARACTERS.find(c => c.id === charId)?.name)) AnimeSFX.play('selectChar');
  Online1v1.myPickId = charId;
  sendOnlinePacket({ type: 'P1V1_PICK', charId });
  if (OnlineState.role === 'HOST') checkHostResolve1v1Round();
  renderOnlineView();
}

function checkHostResolve1v1Round() {
  if (OnlineState.role !== 'HOST' || Online1v1.phase !== 'PICK') return;
  if (!Online1v1.myPickId || !Online1v1.oppPickId) return;
  const hostChar = CHARACTERS.find(c => c.id === Online1v1.myPickId);
  const guestChar = CHARACTERS.find(c => c.id === Online1v1.oppPickId);
  if (!hostChar || !guestChar) return;

  const evalRes = evaluateOnline1v1Round(hostChar, guestChar, Online1v1.currentWorldId, OnlineState.settings.pvp1v1Canon);
  const resolvePacket = {
    type: 'P1V1_RESOLVE',
    round: Online1v1.round,
    hostCharId: hostChar.id,
    guestCharId: guestChar.id,
    worldId: Online1v1.currentWorldId,
    winnerRole: evalRes.winnerRole,
    isCanon: evalRes.isCanon,
    reason: evalRes.reason
  };
  sendOnlinePacket(resolvePacket);
  playOnline1v1ClashAndResolve(resolvePacket);
}

function playOnline1v1ClashAndResolve(data) {
  Online1v1.phase = 'CLASH';
  const myCharId = OnlineState.role === 'HOST' ? data.hostCharId : data.guestCharId;
  const oppCharId = OnlineState.role === 'HOST' ? data.guestCharId : data.hostCharId;
  const myChar = CHARACTERS.find(c => c.id === myCharId) || CHARACTERS[0];
  const oppChar = CHARACTERS.find(c => c.id === oppCharId) || CHARACTERS[0];

  if (!Online1v1.myUsedIds.includes(myChar.id)) Online1v1.myUsedIds.push(myChar.id);
  if (!Online1v1.oppUsedIds.includes(oppChar.id)) Online1v1.oppUsedIds.push(oppChar.id);

  // Play 2-second Clash Overlay synced on both devices
  document.getElementById('clashLeft').innerHTML = renderPortraitHTML(myChar);
  document.getElementById('clashRight').innerHTML = renderPortraitHTML(oppChar);
  const ov = document.getElementById('clashOverlay');
  ov.querySelector('.clash-sub').textContent = `ยกที่ ${data.round}: ${myChar.name} VS ${oppChar.name}`;
  ov.classList.add('active');
  AnimeSFX.play('powerUp');
  setTimeout(() => AnimeSFX.play('flashStep'), 320);
  setTimeout(() => AnimeSFX.play('clashImpact'), 620);

  setTimeout(() => {
    ov.classList.remove('active');
    const iWon = data.winnerRole === OnlineState.role;
    const oppWon = data.winnerRole !== 'DRAW' && !iWon;
    if (iWon) { Online1v1.myScore++; AnimeSFX.play('draftRoundWin'); }
    else if (oppWon) { Online1v1.oppScore++; AnimeSFX.play('draftRoundLose'); }
    else { AnimeSFX.play('scouterBeep'); }

    Online1v1.history.push({
      round: data.round,
      myChar,
      oppChar,
      worldId: data.worldId,
      outcome: iWon ? 'WIN' : (oppWon ? 'LOSE' : 'DRAW'),
      isCanon: data.isCanon,
      reason: data.reason
    });

    const matchFinished = Online1v1.myScore >= Online1v1.winTarget || Online1v1.oppScore >= Online1v1.winTarget || (Online1v1.format === 1);
    Online1v1.phase = matchFinished ? 'MATCH_END' : 'ROUND_RESULT';
    renderOnlineView();

    if (matchFinished) {
      let winnerProfile = null;
      if (Online1v1.myScore > Online1v1.oppScore) winnerProfile = OnlineState.myProfile;
      else if (Online1v1.oppScore > Online1v1.myScore) winnerProfile = OnlineState.oppProfile;
      showOnlineWinnerPopup({
        winnerProfile,
        modeLabel: `1v1 ออนไลน์ (Bo${Online1v1.format})`,
        scoreText: `${Online1v1.myScore} – ${Online1v1.oppScore}`,
        reason: data.reason,
        rematchFn: 'startOnline1v1Game'
      });
    }
  }, 3600);
}

function hostTriggerNext1v1Round() {
  if (OnlineState.role !== 'HOST' || Online1v1.phase !== 'ROUND_RESULT') return;
  Online1v1.round++;
  hostPrepareNext1v1Round();
}

// Packet Router for 1v1 Online
window.handleOnline1v1Packet = function(data) {
  if (data.type === 'P1V1_ROUND_START') {
    if (data.round === 1) {
      Online1v1.myScore = 0; Online1v1.oppScore = 0;
      Online1v1.myUsedIds = []; Online1v1.oppUsedIds = [];
      Online1v1.history = [];
    }
    apply1v1RoundStart(data);
  } else if (data.type === 'P1V1_BAN') {
    Online1v1.oppBanId = data.charId;
    check1v1BanReady();
    renderOnlineView();
  } else if (data.type === 'P1V1_PICK') {
    Online1v1.oppPickId = data.charId;
    if (OnlineState.role === 'HOST') checkHostResolve1v1Round();
    renderOnlineView();
  } else if (data.type === 'P1V1_RESOLVE') {
    playOnline1v1ClashAndResolve(data);
  }
};

// Render 1v1 Online Gameplay UI
function online1v1CardsHTML(roster, isBan, bannedSet, usedSet) {
  return roster.slice(0, 72).map(c => {
    const blocked = (!isBan && (bannedSet.has(c.id) || usedSet.has(c.id)));
    return `
      <div class="char-card" style="${blocked ? 'opacity:0.35;pointer-events:none;' : ''}" onclick="${isBan ? `submitOnline1v1Ban(${c.id})` : `submitOnline1v1Pick(${c.id})`}">
        <div class="mini-avatar">${renderPortraitHTML(OnlineState.settings.showPower ? c : { ...c, ons: 0 })}</div>
        <div class="char-card-text">
          <div class="char-card-name">${c.name}</div>
          <div class="char-card-series">${c.series}${OnlineState.settings.showPower ? ` • ONS ${c.ons.toLocaleString()} • CON ${c.con}` : ''}${blocked ? ' • ใช้ไม่ได้' : ''}</div>
        </div>
      </div>
    `;
  }).join('');
}

// กรองเฉพาะรายการ ไม่สร้างช่องค้นหาใหม่ โฟกัสจึงไม่หลุด
window.filterOnline1v1Roster = function(val) {
  Online1v1.searchQuery = val;
  const grid = document.getElementById('on1v1RosterGrid');
  if (!grid) return;
  const q = val.trim().toLowerCase();
  let roster = Online1v1.poolIds.length
    ? Online1v1.poolIds.map(id => CHARACTERS.find(c => c.id === id)).filter(Boolean)
    : get1v1TierRoster(Online1v1.currentTier);
  if (q) roster = roster.filter(c => c.name.toLowerCase().includes(q) || c.series.toLowerCase().includes(q));
  const banned = new Set([Online1v1.myBanId, Online1v1.oppBanId].filter(Boolean));
  grid.innerHTML = online1v1CardsHTML(roster, Online1v1.phase === 'BAN', banned, new Set(Online1v1.myUsedIds));
};

// กระดานสกอร์ 1v1 ใช้หน้าตาเดียวตลอดแมตช์
function scoreboard1v1HTML() {
  const worldObj = ONLINE_1V1_WORLDS.find(w => w.id === Online1v1.currentWorldId);
  const worldLabel = worldObj ? `🌐 ${worldObj.name}` : '⚔️ สนามกลางปกติ (ONS 2.1)';
  const worldDesc = worldObj ? worldObj.desc : (OnlineState.settings.pvp1v1Canon ? 'วัดผลด้วย ONS 2.1 + ประวัติต้นฉบับ (Canon เปิด)' : 'วัดผลด้วยค่าพลัง ONS 2.1 ล้วน (Canon ปิด)');
  const isHost = OnlineState.role === 'HOST';
  const myAv = CHARACTERS.find(c => c.id === OnlineState.myProfile.avatarCharId) || CHARACTERS[0];
  const oppAv = OnlineState.oppProfile ? (CHARACTERS.find(c => c.id === OnlineState.oppProfile.avatarCharId) || CHARACTERS[0]) : CHARACTERS[0];
  return `
    <div class="draft-scoreboard">
      <div style="display:flex;align-items:center;gap:10px;">
        <div class="mini-avatar" style="width:52px;height:52px;border:2px solid var(--p1);">${renderPortraitHTML(myAv)}</div>
        <div style="text-align:left;">
          <div style="font-size:12px;color:var(--p1);font-weight:800;">${escapeOnlineHTML(OnlineState.myProfile.name)}</div>
          <div class="draft-score-num" style="color:var(--p1)">${Online1v1.myScore}</div>
        </div>
      </div>
      <div style="flex:1;min-width:220px;">
        <div style="font-size:12px;font-weight:800;color:#7dd3fc;">1v1 ONLINE (Bo${Online1v1.format} • ชนะ ${Online1v1.winTarget} ยก) — ยกที่ ${Online1v1.round}</div>
        <div style="font-size:16px;font-weight:900;color:#fde047;margin:3px 0;">${worldLabel}</div>
        <div style="font-size:12px;color:#cbd5e1;">${worldDesc}</div>
        <div class="sb-timer"></div>
      </div>
      <div style="display:flex;align-items:center;gap:10px;flex-direction:row-reverse;">
        <div class="mini-avatar" style="width:52px;height:52px;border:2px solid var(--p2);">${renderPortraitHTML(oppAv)}</div>
        <div style="text-align:right;">
          <div style="font-size:12px;color:var(--p2);font-weight:800;">${escapeOnlineHTML(OnlineState.oppProfile?.name || 'คู่แข่ง')}</div>
          <div class="draft-score-num" style="color:var(--p2)">${Online1v1.oppScore}</div>
        </div>
      </div>
    </div>`;
}

window.renderOnline1v1UI = function(root) {
  const worldObj = ONLINE_1V1_WORLDS.find(w => w.id === Online1v1.currentWorldId);
  const worldLabel = worldObj ? `🌐 ${worldObj.name}` : '⚔️ สนามกลางปกติ (ONS 2.1)';
  const worldDesc = worldObj ? worldObj.desc : (OnlineState.settings.pvp1v1Canon ? 'วัดผลด้วย ONS 2.1 + ประวัติต้นฉบับ (Canon เปิด)' : 'วัดผลด้วยค่าพลัง ONS 2.1 ล้วน (Canon ปิด)');
  const isHost = OnlineState.role === 'HOST';
  const myAv = CHARACTERS.find(c => c.id === OnlineState.myProfile.avatarCharId) || CHARACTERS[0];
  const oppAv = OnlineState.oppProfile ? (CHARACTERS.find(c => c.id === OnlineState.oppProfile.avatarCharId) || CHARACTERS[0]) : CHARACTERS[0];

  let bodyHTML = '';

  if (Online1v1.phase === 'BAN' || Online1v1.phase === 'PICK') {
    const isBan = Online1v1.phase === 'BAN';
    const myDone = isBan ? Boolean(Online1v1.myBanId) : Boolean(Online1v1.myPickId);
    const oppDone = isBan ? Boolean(Online1v1.oppBanId) : Boolean(Online1v1.oppPickId);
    const bannedSet = new Set([Online1v1.myBanId, Online1v1.oppBanId].filter(Boolean));
    const usedSet = new Set(Online1v1.myUsedIds);

    let roster = OnlineState.settings.pvp1v1PickMode === 'EQUAL_POOL'
      ? Online1v1.poolIds.map(id => CHARACTERS.find(c => c.id === id)).filter(Boolean)
      : get1v1TierRoster(Online1v1.currentTier);

    const q = Online1v1.searchQuery.trim().toLowerCase();
    if (q) roster = roster.filter(c => c.name.toLowerCase().includes(q) || c.series.toLowerCase().includes(q));

    const banInfo = (!isBan && bannedSet.size > 0)
      ? `<div style="margin-bottom:10px;font-size:12.5px;color:#fda4af;">🚫 ตัวละครที่ถูกแบนในยกนี้: ${[...bannedSet].map(id => (CHARACTERS.find(x => x.id === id) || {}).name || '').join(' , ')}</div>`
      : '';

    bodyHTML = `
      <div class="on-card">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:12px;">
          <div>
            <div style="font-size:18px;font-weight:900;color:${isBan ? '#fda4af' : '#fde047'};">
              ${isBan ? '🚫 ขั้นตอนแบน (Ban Phase): เลือกแบน 1 ตัวละคร' : '⚔️ ขั้นตอนเลือกตัว (Pick Phase): เลือกนักสู้ของคุณ'}
            </div>
            <div style="font-size:12.5px;color:#cbd5e1;">
              สเกลประจำยก: <strong style="color:#fde047">${Online1v1.currentTier}</strong> •
              สถานะคุณ: <strong style="color:${myDone ? '#6ee7b7' : '#fde047'}">${myDone ? 'ล็อกแล้ว ✔' : 'กำลังเลือก...'}</strong> •
              คู่แข่ง: <strong style="color:${oppDone ? '#6ee7b7' : '#94a3b8'}">${oppDone ? 'ล็อกแล้ว ✔' : 'กำลังคิด...'}</strong>
            </div>
          </div>
          ${OnlineState.settings.pvp1v1PickMode !== 'EQUAL_POOL'
            ? `<input class="on-input" style="max-width:250px;" placeholder="🔍 ค้นหาตัวละครในสเกล ${Online1v1.currentTier}..." value="${escapeOnlineHTML(Online1v1.searchQuery)}" id="on1v1Search" oninput="filterOnline1v1Roster(this.value)">`
            : `<span class="pill" style="border-color:#38bdf8;color:#7dd3fc;">🎲 Equal Pool 10 ตัว</span>`}
        </div>
        ${banInfo}
        ${myDone
          ? `<div style="text-align:center;padding:28px;font-size:16px;font-weight:800;color:#fde047;">⏳ คุณล็อกตัวเลือกแล้ว กำลังรอ ${escapeOnlineHTML(OnlineState.oppProfile?.name || 'คู่แข่ง')} เลือก...</div>`
          : `<div class="roster-grid" id="on1v1RosterGrid">
              ${online1v1CardsHTML(roster, isBan, bannedSet, usedSet)}
            </div>`
        }
      </div>
    `;
  } else {
    const last = Online1v1.history[Online1v1.history.length - 1];
    bodyHTML = `
      <div class="on-card" style="text-align:center;">
        ${last ? `
          <div style="font-size:13px;font-weight:800;color:#7dd3fc;">ผลยกที่ ${last.round}</div>
          <div style="font-size:26px;font-weight:900;color:${last.outcome === 'WIN' ? '#6ee7b7' : (last.outcome === 'LOSE' ? '#fda4af' : '#fde047')};margin:6px 0;">
            ${last.outcome === 'WIN' ? '⚡ คุณชนะยกนี้!' : (last.outcome === 'LOSE' ? '💀 คู่แข่งชนะยกนี้!' : '🤝 เสมอกัน!')}
          </div>
          <div style="font-size:13.5px;color:#e2e8f0;margin-bottom:14px;">${escapeOnlineHTML(last.reason)}</div>
          <div style="display:flex;justify-content:center;align-items:center;gap:20px;flex-wrap:wrap;margin-bottom:18px;">
            <div style="text-align:center;">
              <div class="portrait-box" style="width:110px;height:146px;margin:0 auto 6px;border-color:var(--p1);">${renderPortraitHTML(last.myChar)}</div>
              <div style="font-size:14px;font-weight:800;">${last.myChar.name}</div>
              <div style="font-size:11.5px;color:#94a3b8;">ONS ${last.myChar.ons.toLocaleString()} • CON ${last.myChar.con}</div>
            </div>
            <div style="font-size:28px;font-weight:900;color:#fde047;">VS</div>
            <div style="text-align:center;">
              <div class="portrait-box" style="width:110px;height:146px;margin:0 auto 6px;border-color:var(--p2);">${renderPortraitHTML(last.oppChar)}</div>
              <div style="font-size:14px;font-weight:800;">${last.oppChar.name}</div>
              <div style="font-size:11.5px;color:#94a3b8;">ONS ${last.oppChar.ons.toLocaleString()} • CON ${last.oppChar.con}</div>
            </div>
          </div>
        ` : ''}
        <div style="display:flex;justify-content:center;gap:12px;flex-wrap:wrap;">
          ${Online1v1.phase === 'ROUND_RESULT'
            ? (isHost
                ? `<button class="btn-battle" onclick="hostTriggerNext1v1Round()">⚔️ เริ่มยกที่ ${Online1v1.round + 1}</button>`
                : `<div style="font-size:14px;font-weight:800;color:#fde047;">⏳ รอ Host กดเริ่มยกถัดไป...</div>`)
            : (isHost
                ? `<button class="btn-battle" onclick="startOnline1v1Game()">🔄 รีแมตช์ 1v1 ใหม่</button>`
                : `<div style="font-size:14px;font-weight:800;color:#fde047;">🏁 จบการแข่งขันแล้ว (รอ Host กดรีแมตช์)</div>`)
          }
          <button class="btn-secondary" onclick="OnlineState.stage='LOBBY'; renderOnlineView()">⚙️ กลับล็อบบี้</button>
        </div>
      </div>
    `;
  }

  root.innerHTML = `
    ${renderEmojiBarHTML()}
    ${scoreboard1v1HTML()}
    ${bodyHTML}
  `;
};

const OnlineDraft = {
  phase: 'IDLE',           // 'AUGMENT' | 'DRAFTING' | 'ORDERING' | 'BATTLING' | 'SUDDEN_DEATH' | 'FINISHED'
  quotas: [],              // 5 scale tiers for rounds 1-5
  specialSlots: {},        // { slotIdx: arenaId }
  myAugChoices: [],
  myAugId: null,
  oppAugId: null,
  myRerolls: 2,
  round: 0,                // 0..4
  myPoolIds: [],
  myTeam: [],              // Array of character objects
  oppTeam: [],             // Array of character objects (revealed per mode)
  myPickedThisRound: false,
  oppPickedThisRound: false,
  myCaptainIdx: 0,
  myArrowUsed: false,
  myOrderLocked: false,
  oppOrderLocked: false,
  oppLockedOrderIds: [],
  oppLockedCaptainIdx: 0,
  oppArrowCharId: null,
  revealedOppSlots: [],
  matchResults: [],        // Array of played round summaries
  myScore: 0,
  oppScore: 0,
  sdPoolIds: [],
  mySdPickId: null,
  oppSdPickId: null,
  battleTimer: null
};

function getOnlineDraftTierPool(mult, excludeSet) {
  const ORDER = ['x1', 'x10', 'x100', 'x1,000', 'x10,000', 'x100,000'];
  const ti = ORDER.indexOf(mult);
  let list = tierList(mult, excludeSet, 6);
  return list;
}

function getSpecialArenaById(id) {
  return SPECIAL_DRAFT_ARENAS.find(a => a.id === id) || null;
}

function evaluateOnlineDraftPair(hostChar, guestChar, specialArenaId, allowCanon) {
  if (specialArenaId) {
    const sp = getSpecialArenaById(specialArenaId);
    if (sp) {
      const sH = sp.scoreFn(hostChar), sG = sp.scoreFn(guestChar);
      const w = Math.abs(sH - sG) < 1.5 ? 'DRAW' : (sH > sG ? 'HOST' : 'GUEST');
      return { winnerRole: w, noteTag: `🌐 ${sp.shortName || sp.name}` };
    }
  }
  if (allowCanon) {
    const canon = findCanonMatchup(hostChar, guestChar);
    if (canon) return { winnerRole: canon.winner === 1 ? 'HOST' : 'GUEST', noteTag: '📜 Canon' };
  }
  if ((hostChar.con !== 'F') !== (guestChar.con !== 'F')) {
    const conU = hostChar.con !== 'F' ? hostChar : guestChar;
    const noU = hostChar.con !== 'F' ? guestChar : hostChar;
    if (noU.ons <= 500 && conU.ons <= 500) {
      return { winnerRole: hostChar.con !== 'F' ? 'HOST' : 'GUEST', noteTag: '⚡ CON Adv' };
    }
  }
  if (hostChar.ons === guestChar.ons) return { winnerRole: 'DRAW', noteTag: '' };
  return { winnerRole: hostChar.ons > guestChar.ons ? 'HOST' : 'GUEST', noteTag: '' };
}

function resetOnlineDraftState() {
  clearTimeout(OnlineDraft.battleTimer);
  OnlineDraft.phase = 'IDLE';
  OnlineDraft.quotas = [];
  OnlineDraft.specialSlots = {};
  OnlineDraft.myAugChoices = [];
  OnlineDraft.myAugId = null;
  OnlineDraft.oppAugId = null;
  OnlineDraft.myRerolls = 2;
  OnlineDraft.round = 0;
  OnlineDraft.myPoolIds = [];
  OnlineDraft.myTeam = [];
  OnlineDraft.oppTeam = [];
  OnlineDraft.myPickedThisRound = false;
  OnlineDraft.oppPickedThisRound = false;
  OnlineDraft.myCaptainIdx = 0;
  OnlineDraft.myArrowUsed = false;
  OnlineDraft.myOrderLocked = false;
  OnlineDraft.oppOrderLocked = false;
  OnlineDraft.oppLockedOrderIds = [];
  OnlineDraft.oppLockedCaptainIdx = 0;
  OnlineDraft.oppArrowCharId = null;
  OnlineDraft.revealedOppSlots = [];
  OnlineDraft.matchResults = [];
  OnlineDraft.myScore = 0;
  OnlineDraft.oppScore = 0;
  OnlineDraft.sdPoolIds = [];
  OnlineDraft.mySdPickId = null;
  OnlineDraft.oppSdPickId = null;
}

// Host starts a new 5v5 Draft Online game
window.startOnlineDraftGame = function() {
  if (OnlineState.role !== 'HOST') return;
  resetOnlineDraftState();
  OnlineState.stage = 'PLAYING';

  const TIERS = ['x1', 'x10', 'x100', 'x1,000', 'x10,000'];
  const quotas = Array.from({ length: 5 }, () => TIERS[Math.floor(Math.random() * TIERS.length)]);
  const spSlot = Math.floor(Math.random() * 5);
  const spArena = SPECIAL_DRAFT_ARENAS[Math.floor(Math.random() * SPECIAL_DRAFT_ARENAS.length)].id;
  const specialSlots = { [spSlot]: spArena };

  const hostAugs = shuffleArr(DRAFT_AUGMENTS).slice(0, 3).map(a => a.id);
  const guestAugs = shuffleArr(DRAFT_AUGMENTS).slice(0, 3).map(a => a.id);

  OnlineDraft.quotas = quotas;
  OnlineDraft.specialSlots = specialSlots;
  OnlineDraft.myAugChoices = hostAugs;
  OnlineDraft.oppAugChoices = guestAugs;
  OnlineDraft.oppRerollsUsed = 0;
  OnlineDraft.phase = 'AUGMENT';

  sendOnlinePacket({
    type: 'DRAFT_INIT',
    quotas,
    specialSlots,
    augChoices: guestAugs
  });
  AnimeSFX.play('randomRoll');
  renderOnlineView();
};

function pickOnlineDraftAugment(augId) {
  if (OnlineDraft.phase !== 'AUGMENT' || OnlineDraft.myAugId) return;
  AnimeSFX.play('powerUp');
  OnlineDraft.myAugId = augId;
  if (augId === 'merry') OnlineDraft.myRerolls = 4;
  sendOnlinePacket({ type: 'DRAFT_AUG_PICK', augId });
  if (OnlineState.role === 'HOST') hostCheckAugmentsReady();
  renderOnlineView();
}

function hostCheckAugmentsReady() {
  if (OnlineState.role !== 'HOST' || OnlineDraft.phase !== 'AUGMENT') return;
  if (!OnlineDraft.myAugId || !OnlineDraft.oppAugId) return;

  // Apply Blank's King Piece (+1 special arena slot if either player picked it)
  const extraKingCount = (OnlineDraft.myAugId === 'king' ? 1 : 0) + (OnlineDraft.oppAugId === 'king' ? 1 : 0);
  for (let k = 0; k < extraKingCount; k++) {
    const free = [0, 1, 2, 3, 4].filter(i => !OnlineDraft.specialSlots[i]);
    if (free.length > 0) {
      const slot = free[Math.floor(Math.random() * free.length)];
      OnlineDraft.specialSlots[slot] = SPECIAL_DRAFT_ARENAS[Math.floor(Math.random() * SPECIAL_DRAFT_ARENAS.length)].id;
    }
  }
  OnlineDraft.round = 0;
  hostDealDraftRound();
}

function hostDealDraftRound() {
  const used = new Set([
    ...OnlineDraft.myTeam.map(c => c.id),
    ...OnlineDraft.oppTeam.map(c => c.id)
  ]);
  const tier = OnlineDraft.quotas[OnlineDraft.round];
  const cands = shuffleArr(getOnlineDraftTierPool(tier, used));
  const hostPool = cands.slice(0, 5).map(c => c.id);
  const guestPool = cands.slice(5, 10).map(c => c.id);

  OnlineDraft.phase = 'DRAFTING';
  OnlineDraft.myPoolIds = hostPool;
  OnlineDraft.oppPoolIds = guestPool;
  OnlineDraft.myPickedThisRound = false;
  OnlineDraft.oppPickedThisRound = false;

  sendOnlinePacket({
    type: 'DRAFT_ROUND_DEAL',
    round: OnlineDraft.round,
    specialSlots: OnlineDraft.specialSlots,
    poolIds: guestPool
  });
  AnimeSFX.play('randomRoll');
  renderOnlineView();
}

function requestOnlineDraftReroll() {
  if (OnlineDraft.phase !== 'DRAFTING' || OnlineDraft.myPickedThisRound || OnlineDraft.myRerolls <= 0) return;
  OnlineDraft.myRerolls--;
  AnimeSFX.play('randomRoll');

  if (OnlineState.role === 'HOST') {
    const used = new Set([...OnlineDraft.myTeam.map(c => c.id), ...OnlineDraft.oppTeam.map(c => c.id), ...OnlineDraft.myPoolIds]);
    const next = shuffleArr(getOnlineDraftTierPool(OnlineDraft.quotas[OnlineDraft.round], used)).slice(0, 5).map(c => c.id);
    if (next.length) OnlineDraft.myPoolIds = next;
    renderOnlineView();
  } else {
    sendOnlinePacket({ type: 'DRAFT_REROLL_REQ', currentPoolIds: OnlineDraft.myPoolIds });
    renderOnlineView();
  }
}

function pickOnlineDraftChar(charId) {
  if (OnlineDraft.phase !== 'DRAFTING' || OnlineDraft.myPickedThisRound) return;
  const ch = CHARACTERS.find(c => c.id === charId);
  if (!ch) return;
  if (!playCharacterVoice(ch.name)) AnimeSFX.play('selectChar');
  OnlineDraft.myTeam.push({ ...ch });
  OnlineDraft.myPickedThisRound = true;
  sendOnlinePacket({ type: 'DRAFT_PICK', round: OnlineDraft.round, charId });
  if (OnlineState.role === 'HOST') hostCheckDraftRoundDone();
  renderOnlineView();
}

function hostCheckDraftRoundDone() {
  if (OnlineState.role !== 'HOST' || OnlineDraft.phase !== 'DRAFTING') return;
  if (!OnlineDraft.myPickedThisRound || !OnlineDraft.oppPickedThisRound) return;

  if (OnlineDraft.round < 4) {
    OnlineDraft.round++;
    hostDealDraftRound();
  } else {
    // Enter ORDERING phase
    OnlineDraft.phase = 'ORDERING';
    OnlineDraft.myOrderLocked = false;
    OnlineDraft.oppOrderLocked = false;
    OnlineDraft.revealedOppSlots = OnlineDraft.myAugId === 'wings' ? shuffleArr([0, 1, 2, 3, 4]).slice(0, 2) : [];

    const guestRevealed = OnlineDraft.oppAugId === 'wings' ? shuffleArr([0, 1, 2, 3, 4]).slice(0, 2) : [];
    const sendOppIds = []; // หลังดราฟครบ ไม่ส่งรายชื่อทีมให้อีกฝ่ายแสดง

    sendOnlinePacket({
      type: 'DRAFT_START_ORDERING',
      oppTeamIds: sendOppIds,
      revealedSlots: guestRevealed
    });
    AnimeSFX.play('scouterBeep');
    renderOnlineView();
  }
}

function moveOnlineDraftOrder(idx, dir) {
  if (OnlineDraft.phase !== 'ORDERING' || OnlineDraft.myOrderLocked) return;
  const t = idx + dir;
  if (t < 0 || t >= OnlineDraft.myTeam.length) return;
  AnimeSFX.play('scouterBeep');
  [OnlineDraft.myTeam[idx], OnlineDraft.myTeam[t]] = [OnlineDraft.myTeam[t], OnlineDraft.myTeam[idx]];
  if (OnlineDraft.myCaptainIdx === idx) OnlineDraft.myCaptainIdx = t;
  else if (OnlineDraft.myCaptainIdx === t) OnlineDraft.myCaptainIdx = idx;
  renderOnlineView();
}

function setOnlineDraftCaptain(idx) {
  if (OnlineDraft.phase !== 'ORDERING' || OnlineDraft.myOrderLocked) return;
  AnimeSFX.play('scouterBeep');
  OnlineDraft.myCaptainIdx = idx;
  renderOnlineView();
}

function useOnlineStandArrow(idx) {
  if (OnlineDraft.phase !== 'ORDERING' || OnlineDraft.myOrderLocked || OnlineDraft.myArrowUsed) return;
  AnimeSFX.play('powerUp');
  OnlineDraft.myTeam[idx].con = upgradeConGrade(OnlineDraft.myTeam[idx].con);
  OnlineDraft.myTeam[idx]._arrowUpgraded = true;
  OnlineDraft.myArrowUsed = true;
  renderOnlineView();
}

function lockOnlineDraftOrder() {
  if (OnlineDraft.phase !== 'ORDERING' || OnlineDraft.myOrderLocked) return;
  AnimeSFX.play('powerUp');
  OnlineDraft.myOrderLocked = true;
  const arrowChar = OnlineDraft.myTeam.find(c => c._arrowUpgraded);
  sendOnlinePacket({
    type: 'DRAFT_LOCK_ORDER',
    orderIds: OnlineDraft.myTeam.map(c => c.id),
    captainIdx: OnlineDraft.myCaptainIdx,
    arrowCharId: arrowChar ? arrowChar.id : null
  });
  if (OnlineState.role === 'HOST') hostCheckBothOrdersLocked();
  renderOnlineView();
}

function hostCheckBothOrdersLocked() {
  if (OnlineState.role !== 'HOST' || OnlineDraft.phase !== 'ORDERING') return;
  if (!OnlineDraft.myOrderLocked || !OnlineDraft.oppOrderLocked) return;

  // Build deterministic 5-pair battle script so both devices stay 100% synced
  const hostTeam = OnlineDraft.myTeam;
  const guestTeam = OnlineDraft.oppLockedOrderIds.map(id => {
    const base = CHARACTERS.find(c => c.id === id) || CHARACTERS[0];
    const copy = { ...base };
    if (OnlineDraft.oppArrowCharId && copy.id === OnlineDraft.oppArrowCharId) {
      copy.con = upgradeConGrade(copy.con);
      copy._arrowUpgraded = true;
    }
    return copy;
  });

  const script = [];
  for (let i = 0; i < 5; i++) {
    const hC = hostTeam[i], gC = guestTeam[i];
    const spId = OnlineDraft.specialSlots[i] || null;
    const res = evaluateOnlineDraftPair(hC, gC, spId, OnlineState.settings.draftCanon);
    let hPts = 0, gPts = 0, note = res.noteTag || '';

    if (res.winnerRole === 'HOST') {
      hPts = i === OnlineDraft.myCaptainIdx ? 2 : 1;
      if (hPts === 2) note = (note ? note + ' • ' : '') + '⭐ กัปตัน +2';
      if (OnlineDraft.myAugId === 'drill' && MULT_RANK[getScaleTier(hC.ons).mult] < MULT_RANK[getScaleTier(gC.ons).mult]) {
        hPts = 2; note = '🌀 Core Drill +2';
      }
    } else if (res.winnerRole === 'GUEST') {
      gPts = i === OnlineDraft.oppLockedCaptainIdx ? 2 : 1;
      if (gPts === 2) note = (note ? note + ' • ' : '') + '⭐ กัปตัน +2';
      if (OnlineDraft.oppAugId === 'drill' && MULT_RANK[getScaleTier(gC.ons).mult] < MULT_RANK[getScaleTier(hC.ons).mult]) {
        gPts = 2; note = '🌀 Core Drill +2';
      }
    }

    script.push({
      roundLabel: `คู่ที่ ${i + 1}`,
      hostCharId: hC.id,
      guestCharId: gC.id,
      winnerRole: res.winnerRole,
      hostPts: hPts,
      guestPts: gPts,
      note
    });
  }

  const packet = { type: 'DRAFT_PLAY_BATTLE', script };
  sendOnlinePacket(packet);
  runOnlineDraftSequence(script);
}

function playOnlineDraftSlash(roundLabel, myOutcome, winChar, ptsText, onDone) {
  const pop = document.getElementById('draftRoundPopup');
  const cls = myOutcome === 'WIN' ? 'win' : (myOutcome === 'LOSE' ? 'lose' : 'draw');
  const title = myOutcome === 'WIN' ? `⚡ ฝั่งเราชนะ! (${ptsText})` : (myOutcome === 'LOSE' ? `💀 คู่แข่งชนะ! (${ptsText})` : '🤝 เสมอกัน! (0 แต้ม)');
  if (myOutcome === 'WIN') AnimeSFX.play('draftRoundWin');
  else if (myOutcome === 'LOSE') AnimeSFX.play('draftRoundLose');
  else AnimeSFX.play('scouterBeep');

  const portraitHTML = winChar ? `<div class="draft-slash-portrait">${renderPortraitHTML(winChar)}</div>` : '';
  pop.innerHTML = `<div class="draft-slash-bar ${cls}">${portraitHTML}<div style="text-align:left;"><div class="draft-slash-kicker">${roundLabel} RESULT</div><div class="draft-slash-title">${title}</div><div class="draft-slash-sub">${winChar ? winChar.name : 'เสมอกัน'}</div></div></div>`;
  pop.classList.add('active');

  // 1.35s motion graphic (<= 1.5s) -> 0.5s pause -> auto-advance!
  OnlineDraft.battleTimer = setTimeout(() => {
    pop.classList.remove('active');
    pop.innerHTML = '';
    OnlineDraft.battleTimer = setTimeout(onDone, 500);
  }, 1350);
}

function runOnlineDraftSequence(script) {
  OnlineDraft.phase = 'BATTLING';
  OnlineDraft.matchResults = [];
  OnlineDraft.myScore = 0;
  OnlineDraft.oppScore = 0;
  renderOnlineView();

  let idx = 0;
  function step() {
    if (idx >= script.length) {
      if (OnlineDraft.myScore === OnlineDraft.oppScore) {
        if (OnlineState.role === 'HOST') hostStartOnlineSuddenDeath();
      } else {
        finishOnlineDraftMatch();
      }
      return;
    }
    const item = script[idx];
    const isHost = OnlineState.role === 'HOST';
    const myC = CHARACTERS.find(c => c.id === (isHost ? item.hostCharId : item.guestCharId)) || CHARACTERS[0];
    const oppC = CHARACTERS.find(c => c.id === (isHost ? item.guestCharId : item.hostCharId)) || CHARACTERS[0];

    document.getElementById('clashLeft').innerHTML = renderPortraitHTML(myC);
    document.getElementById('clashRight').innerHTML = renderPortraitHTML(oppC);
    const ov = document.getElementById('clashOverlay');
    ov.querySelector('.clash-sub').textContent = `${item.roundLabel}/5: ${myC.name} VS ${oppC.name}`;
    ov.classList.add('active');
    AnimeSFX.play('powerUp');
    setTimeout(() => AnimeSFX.play('flashStep'), 320);
    setTimeout(() => AnimeSFX.play('clashImpact'), 620);

    OnlineDraft.battleTimer = setTimeout(() => {
      ov.classList.remove('active');
      const myPts = isHost ? item.hostPts : item.guestPts;
      const oppPts = isHost ? item.guestPts : item.hostPts;
      const myOutcome = item.winnerRole === 'DRAW' ? 'DRAW' : (item.winnerRole === OnlineState.role ? 'WIN' : 'LOSE');
      OnlineDraft.myScore += myPts;
      OnlineDraft.oppScore += oppPts;
      OnlineDraft.matchResults.push({
        round: item.roundLabel, myChar: myC, oppChar: oppC,
        outcome: myOutcome, myPts, oppPts, note: item.note
      });
      renderOnlineView();

      const winChar = myOutcome === 'WIN' ? myC : (myOutcome === 'LOSE' ? oppC : null);
      const ptsText = myOutcome === 'WIN' ? `+${myPts} แต้ม` : (myOutcome === 'LOSE' ? `+${oppPts} แต้ม` : '0 แต้ม');
      const label = `ROUND ${idx + 1} / 5`;
      idx++;
      playOnlineDraftSlash(label, myOutcome, winChar, ptsText, step);
    }, 3600);
  }
  step();
}

function hostStartOnlineSuddenDeath() {
  const used = new Set([...OnlineDraft.myTeam.map(c => c.id), ...OnlineDraft.oppLockedOrderIds]);
  const tier = ['x10', 'x100', 'x1,000', 'x10,000'][Math.floor(Math.random() * 4)];
  const cands = shuffleArr(getOnlineDraftTierPool(tier, used));
  const hostPool = cands.slice(0, 3).map(c => c.id);
  const guestPool = cands.slice(3, 6).map(c => c.id);

  OnlineDraft.phase = 'SUDDEN_DEATH';
  OnlineDraft.sdPoolIds = hostPool;
  OnlineDraft.oppSdPoolIds = guestPool;
  OnlineDraft.mySdPickId = null;
  OnlineDraft.oppSdPickId = null;
  sendOnlinePacket({ type: 'DRAFT_SD_DEAL', poolIds: guestPool });
  AnimeSFX.play('randomRoll');
  renderOnlineView();
}

function pickOnlineSuddenDeath(charId) {
  if (OnlineDraft.phase !== 'SUDDEN_DEATH' || OnlineDraft.mySdPickId) return;
  if (!playCharacterVoice(CHARACTERS.find(c => c.id === charId)?.name)) AnimeSFX.play('selectChar');
  OnlineDraft.mySdPickId = charId;
  sendOnlinePacket({ type: 'DRAFT_SD_PICK', charId });
  if (OnlineState.role === 'HOST') hostCheckSdReady();
  renderOnlineView();
}

function hostCheckSdReady() {
  if (OnlineState.role !== 'HOST' || OnlineDraft.phase !== 'SUDDEN_DEATH') return;
  if (!OnlineDraft.mySdPickId || !OnlineDraft.oppSdPickId) return;
  const hC = CHARACTERS.find(c => c.id === OnlineDraft.mySdPickId) || CHARACTERS[0];
  const gC = CHARACTERS.find(c => c.id === OnlineDraft.oppSdPickId) || CHARACTERS[0];
  const res = evaluateOnlineDraftPair(hC, gC, null, OnlineState.settings.draftCanon);
  const sdPacket = {
    type: 'DRAFT_SD_PLAY',
    hostCharId: hC.id,
    guestCharId: gC.id,
    winnerRole: res.winnerRole
  };
  sendOnlinePacket(sdPacket);
  playOnlineSuddenDeath(sdPacket);
}

function playOnlineSuddenDeath(data) {
  const isHost = OnlineState.role === 'HOST';
  const myC = CHARACTERS.find(c => c.id === (isHost ? data.hostCharId : data.guestCharId)) || CHARACTERS[0];
  const oppC = CHARACTERS.find(c => c.id === (isHost ? data.guestCharId : data.hostCharId)) || CHARACTERS[0];

  document.getElementById('clashLeft').innerHTML = renderPortraitHTML(myC);
  document.getElementById('clashRight').innerHTML = renderPortraitHTML(oppC);
  const ov = document.getElementById('clashOverlay');
  ov.querySelector('.clash-sub').textContent = `⚡ SUDDEN DEATH: ${myC.name} VS ${oppC.name}`;
  ov.classList.add('active');
  AnimeSFX.play('powerUp');
  setTimeout(() => AnimeSFX.play('flashStep'), 320);
  setTimeout(() => AnimeSFX.play('clashImpact'), 620);

  OnlineDraft.battleTimer = setTimeout(() => {
    ov.classList.remove('active');
    const myOutcome = data.winnerRole === 'DRAW' ? 'DRAW' : (data.winnerRole === OnlineState.role ? 'WIN' : 'LOSE');
    const myPts = myOutcome === 'WIN' ? 1 : 0;
    const oppPts = myOutcome === 'LOSE' ? 1 : 0;
    OnlineDraft.myScore += myPts;
    OnlineDraft.oppScore += oppPts;
    OnlineDraft.matchResults.push({
      round: '⚡ SD', myChar: myC, oppChar: oppC,
      outcome: myOutcome, myPts, oppPts, note: 'ตัดสินแชมป์'
    });
    renderOnlineView();

    const winChar = myOutcome === 'WIN' ? myC : (myOutcome === 'LOSE' ? oppC : null);
    playOnlineDraftSlash('SUDDEN DEATH', myOutcome, winChar, myOutcome === 'DRAW' ? '0 แต้ม' : '+1 แต้ม', finishOnlineDraftMatch);
  }, 3600);
}

function finishOnlineDraftMatch() {
  OnlineDraft.phase = 'FINISHED';
  renderOnlineView();
  let winnerProfile = null;
  if (OnlineDraft.myScore > OnlineDraft.oppScore) winnerProfile = OnlineState.myProfile;
  else if (OnlineDraft.oppScore > OnlineDraft.myScore) winnerProfile = OnlineState.oppProfile;

  showOnlineWinnerPopup({
    winnerProfile,
    modeLabel: `5v5 ดราฟต์ทีมออนไลน์ (GSE • ${OnlineState.settings.draftVisibility === 'BLIND' ? 'Blind Draft' : 'Mind Game'})`,
    scoreText: `${OnlineDraft.myScore} – ${OnlineDraft.oppScore}`,
    reason: winnerProfile
      ? `${winnerProfile.name} คว้าชัยชนะในการดวลวางแผน 5v5 ออนไลน์ไปครอง!`
      : 'ทั้งสองทีมทำคะแนนเสมอกันอย่างดุเดือด!',
    rematchFn: 'startOnlineDraftGame'
  });
}

// Packet Router for 5v5 Draft Online
window.handleOnlineDraftPacket = function(data) {
  if (data.type === 'DRAFT_INIT') {
    resetOnlineDraftState();
    OnlineState.stage = 'PLAYING';
    OnlineDraft.quotas = data.quotas;
    OnlineDraft.specialSlots = data.specialSlots;
    OnlineDraft.myAugChoices = data.augChoices;
    OnlineDraft.phase = 'AUGMENT';
    AnimeSFX.play('randomRoll');
    renderOnlineView();
  } else if (data.type === 'DRAFT_AUG_PICK') {
    OnlineDraft.oppAugId = data.augId;
    if (OnlineState.role === 'HOST') hostCheckAugmentsReady();
    renderOnlineView();
  } else if (data.type === 'DRAFT_ROUND_DEAL') {
    OnlineDraft.phase = 'DRAFTING';
    OnlineDraft.round = data.round;
    OnlineDraft.specialSlots = data.specialSlots;
    OnlineDraft.myPoolIds = data.poolIds;
    OnlineDraft.myPickedThisRound = false;
    OnlineDraft.oppPickedThisRound = false;
    AnimeSFX.play('randomRoll');
    renderOnlineView();
  } else if (data.type === 'DRAFT_REROLL_REQ' && OnlineState.role === 'HOST') {
    const used = new Set([...OnlineDraft.myTeam.map(c => c.id), ...OnlineDraft.oppTeam.map(c => c.id), ...OnlineDraft.myPoolIds, ...(OnlineDraft.oppPoolIds || [])]);
    const next = shuffleArr(getOnlineDraftTierPool(OnlineDraft.quotas[OnlineDraft.round], used)).slice(0, 5).map(c => c.id);
    if (next.length) OnlineDraft.oppPoolIds = next;
    sendOnlinePacket({ type: 'DRAFT_REROLL_RES', poolIds: next });
  } else if (data.type === 'DRAFT_REROLL_RES') {
    if (data.poolIds && data.poolIds.length) OnlineDraft.myPoolIds = data.poolIds;
    renderOnlineView();
  } else if (data.type === 'DRAFT_PICK') {
    const ch = CHARACTERS.find(c => c.id === data.charId);
    if (ch) OnlineDraft.oppTeam.push({ ...ch });
    OnlineDraft.oppPickedThisRound = true;
    if (OnlineState.role === 'HOST') hostCheckDraftRoundDone();
    renderOnlineView();
  } else if (data.type === 'DRAFT_START_ORDERING') {
    OnlineDraft.phase = 'ORDERING';
    OnlineDraft.myOrderLocked = false;
    OnlineDraft.oppOrderLocked = false;
    OnlineDraft.revealedOppSlots = data.revealedSlots || [];
    if (data.oppTeamIds && data.oppTeamIds.length) {
      OnlineDraft.oppTeam = data.oppTeamIds.map(id => ({ ...(CHARACTERS.find(c => c.id === id) || CHARACTERS[0]) }));
    }
    AnimeSFX.play('scouterBeep');
    renderOnlineView();
  } else if (data.type === 'DRAFT_LOCK_ORDER') {
    OnlineDraft.oppOrderLocked = true;
    OnlineDraft.oppLockedOrderIds = data.orderIds || [];
    OnlineDraft.oppLockedCaptainIdx = data.captainIdx || 0;
    OnlineDraft.oppArrowCharId = data.arrowCharId || null;
    if (OnlineState.role === 'HOST') hostCheckBothOrdersLocked();
    renderOnlineView();
  } else if (data.type === 'DRAFT_PLAY_BATTLE') {
    runOnlineDraftSequence(data.script);
  } else if (data.type === 'DRAFT_SD_DEAL') {
    OnlineDraft.phase = 'SUDDEN_DEATH';
    OnlineDraft.sdPoolIds = data.poolIds || [];
    OnlineDraft.mySdPickId = null;
    OnlineDraft.oppSdPickId = null;
    AnimeSFX.play('randomRoll');
    renderOnlineView();
  } else if (data.type === 'DRAFT_SD_PICK') {
    OnlineDraft.oppSdPickId = data.charId;
    if (OnlineState.role === 'HOST') hostCheckSdReady();
    renderOnlineView();
  } else if (data.type === 'DRAFT_SD_PLAY') {
    playOnlineSuddenDeath(data);
  }
};

// Render 5v5 Draft Online Gameplay UI
window.renderOnlineDraftUI = function(root) {
  const isHost = OnlineState.role === 'HOST';
  const myAv = CHARACTERS.find(c => c.id === OnlineState.myProfile.avatarCharId) || CHARACTERS[0];
  const oppAv = OnlineState.oppProfile ? (CHARACTERS.find(c => c.id === OnlineState.oppProfile.avatarCharId) || CHARACTERS[0]) : CHARACTERS[0];
  const myAugObj = DRAFT_AUGMENTS.find(a => a.id === OnlineDraft.myAugId);

  let stageHTML = '';

  if (OnlineDraft.phase === 'AUGMENT') {
    const choices = OnlineDraft.myAugChoices.map(id => DRAFT_AUGMENTS.find(a => a.id === id)).filter(Boolean);
    stageHTML = `
      <div class="on-card">
        <div style="font-size:18px;font-weight:900;color:#fde047;margin-bottom:12px;">✨ เลือกการ์ด Augment ประจำเกม GSE (1 จาก 3)</div>
        ${OnlineDraft.myAugId
          ? `<div style="text-align:center;padding:24px;font-size:16px;font-weight:800;color:#fde047;">⏳ คุณเลือก ${myAugObj ? myAugObj.name : ''} แล้ว กำลังรอคู่แข่งเลือก...</div>`
          : `<div class="gs-aug-grid">${choices.map((a, i) => `
              <div class="gs-aug-card" style="animation-delay:${i * 70}ms" onclick="pickOnlineDraftAugment('${a.id}')">
                <div class="gs-aug-svg">${a.svg}</div>
                <div style="font-size:11px;font-weight:700;color:#7dd3fc;">${a.series}</div>
                <div style="font-size:16px;font-weight:900;color:#fde047;">${a.name}</div>
                <div style="font-size:12.5px;color:#e2e8f0;">${a.desc}</div>
              </div>`).join('')}
            </div>`
        }
      </div>
    `;
  } else if (OnlineDraft.phase === 'DRAFTING') {
    const pool = OnlineDraft.myPoolIds.map(id => CHARACTERS.find(c => c.id === id)).filter(Boolean);
    stageHTML = `
      <div class="on-card">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:14px;">
          <div>
            <div style="font-size:18px;font-weight:900;color:#fde047;">✨ DRAFT SHOP (GSE Online) — รอบที่ ${OnlineDraft.round + 1} / 5</div>
            <div style="font-size:12.5px;color:#cbd5e1;">
              สถานะคุณ: <strong style="color:${OnlineDraft.myPickedThisRound ? '#6ee7b7' : '#fde047'}">${OnlineDraft.myPickedThisRound ? 'เลือกแล้ว ✔' : 'กำลังเลือก...'}</strong> •
              คู่แข่ง: <strong style="color:${OnlineDraft.oppPickedThisRound ? '#6ee7b7' : '#94a3b8'}">${OnlineDraft.oppPickedThisRound ? 'เลือกแล้ว ✔' : 'กำลังเลือก...'}</strong>
            </div>
          </div>
          <button class="btn-reroll" onclick="requestOnlineDraftReroll()" ${(OnlineDraft.myRerolls <= 0 || OnlineDraft.myPickedThisRound) ? 'disabled' : ''}>🔄 Reroll (เหลือ ${OnlineDraft.myRerolls})</button>
        </div>
        ${OnlineDraft.myPickedThisRound
          ? `<div style="text-align:center;padding:24px;font-size:16px;font-weight:800;color:#fde047;">⏳ คุณเลือกตัวรอบที่ ${OnlineDraft.round + 1} แล้ว กำลังรอคู่แข่ง...</div>`
          : `<div class="gs-shop-grid">${pool.map((c, i) => `
              <div class="gs-champ-card" style="animation-delay:${i * 55}ms" onclick="pickOnlineDraftChar(${c.id})">
                <div class="portrait-layer">${renderPortraitHTML(c)}</div>
                <div class="gs-champ-overlay">
                  <div style="font-size:10px;color:#fde68a;font-weight:800;">${c.media}</div>
                  <div style="font-size:14px;font-weight:900;color:#fff;">${c.name}</div>
                  <div style="font-size:11px;color:#94a3b8;">${c.series}</div>
                </div>
              </div>`).join('')}
            </div>`
        }
      </div>
    `;
  } else if (OnlineDraft.phase === 'ORDERING') {
    stageHTML = `
      <div class="on-card" style="text-align:center;">
        <div style="font-size:17px;font-weight:900;color:#fde047;margin-bottom:6px;">📋 จัดลำดับ 1–5 &amp; ตั้งกัปตัน (⭐ +2 แต้ม)</div>
        <div style="font-size:12.5px;color:#cbd5e1;margin-bottom:12px;">
          สถานะคุณ: <strong style="color:${OnlineDraft.myOrderLocked ? '#6ee7b7' : '#fde047'}">${OnlineDraft.myOrderLocked ? 'ล็อกแล้ว ✔' : 'กำลังจัดทีม'}</strong> •
          คู่แข่ง: <strong style="color:${OnlineDraft.oppOrderLocked ? '#6ee7b7' : '#94a3b8'}">${OnlineDraft.oppOrderLocked ? 'ล็อกแล้ว ✔' : 'กำลังจัดทีม'}</strong>
        </div>
        ${OnlineDraft.myOrderLocked
          ? `<div style="font-size:15px;font-weight:800;color:#7dd3fc;">⏳ รอคู่แข่งกดล็อกลำดับเพื่อเริ่มปะทะอัตโนมัติ...</div>`
          : `<button class="btn-battle" onclick="lockOnlineDraftOrder()">✅ ล็อกลำดับพร้อมรบ!</button>`
        }
      </div>
    `;
  } else if (OnlineDraft.phase === 'SUDDEN_DEATH') {
    const pool = OnlineDraft.sdPoolIds.map(id => CHARACTERS.find(c => c.id === id)).filter(Boolean);
    stageHTML = `
      <div class="on-card" style="border-color:#ef4444;">
        <div style="font-size:19px;font-weight:900;color:#fda4af;margin-bottom:12px;text-align:center;">⚡ SUDDEN DEATH! แต้มเท่ากัน — เลือก 1 จาก 3 ตัวตัดสินแชมป์</div>
        ${OnlineDraft.mySdPickId
          ? `<div style="text-align:center;padding:20px;font-size:16px;font-weight:800;color:#fde047;">⏳ คุณเลือกตัวตัดสินแล้ว กำลังรอคู่แข่ง...</div>`
          : `<div class="gs-shop-grid cols-3">${pool.map((c, i) => `
              <div class="gs-champ-card" style="animation-delay:${i * 70}ms" onclick="pickOnlineSuddenDeath(${c.id})">
                <div class="portrait-layer">${renderPortraitHTML(c)}</div>
                <div class="gs-champ-overlay">
                  <div style="font-size:14px;font-weight:900;color:#fff;">${c.name}</div>
                  <div style="font-size:11px;color:#94a3b8;">${c.series}</div>
                </div>
              </div>`).join('')}
            </div>`
        }
      </div>
    `;
  } else {
    stageHTML = `
      <div class="on-card">
        <div style="text-align:center;margin-bottom:12px;">
          ${OnlineDraft.phase === 'FINISHED'
            ? `<div style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap;">
                 ${isHost ? `<button class="btn-battle" onclick="startOnlineDraftGame()">🔄 รีแมตช์ 5v5 ใหม่</button>` : `<span style="color:#fde047;font-weight:800;">🏁 จบเกมแล้ว (รอ Host กดรีแมตช์)</span>`}
                 <button class="btn-secondary" onclick="OnlineState.stage='LOBBY'; renderOnlineView()">⚙️ กลับล็อบบี้</button>
               </div>`
            : `<div style="font-size:15px;font-weight:800;color:#fde047;">⚔️ กำลังประลองอัตโนมัติทีละคู่...</div>`
          }
        </div>
        <div class="draft-battle-list">
          ${OnlineDraft.matchResults.map(m => `
            <div class="draft-match-row ${m.outcome === 'WIN' ? 'win-p' : (m.outcome === 'LOSE' ? 'win-b' : '')}">
              <div class="draft-match-fighter">
                <div class="mini-avatar">${renderPortraitHTML(m.myChar)}</div>
                <div>
                  <div style="font-size:13.5px;font-weight:800;">${m.round}: ${m.myChar.name}</div>
                  <div style="font-size:11px;color:#94a3b8;">ONS ${m.myChar.ons.toLocaleString()} • CON ${m.myChar.con}</div>
                </div>
              </div>
              <div class="draft-match-mid">
                <div>${m.outcome === 'WIN' ? `เรา +${m.myPts}` : (m.outcome === 'LOSE' ? `คู่แข่ง +${m.oppPts}` : 'เสมอ')}</div>
                ${m.note ? `<div style="font-size:10px;color:#fde047;">${m.note}</div>` : ''}
              </div>
              <div class="draft-match-fighter bot">
                <div class="mini-avatar">${renderPortraitHTML(m.oppChar)}</div>
                <div>
                  <div style="font-size:13.5px;font-weight:800;">${m.oppChar.name}</div>
                  <div style="font-size:11px;color:#94a3b8;">ONS ${m.oppChar.ons.toLocaleString()} • CON ${m.oppChar.con}</div>
                </div>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }

  const renderMySlots = () => {
    let html = '';
    for (let i = 0; i < 5; i++) {
      const c = OnlineDraft.myTeam[i];
      const spObj = OnlineDraft.specialSlots[i] ? getSpecialArenaById(OnlineDraft.specialSlots[i]) : null;
      const spB = spObj ? `<div class="special-slot-badge">🌐 ${spObj.name}</div>` : '';
      if (!c) {
        html += `<div class="draft-slot-row" style="opacity:0.55;"><div class="draft-slot-num">${i + 1}</div><div><div style="font-size:12.5px;color:var(--muted);">รอดราฟต์รอบที่ ${i + 1}</div>${spB}</div></div>`;
      } else {
        const canEdit = OnlineDraft.phase === 'ORDERING' && !OnlineDraft.myOrderLocked;
        const isCap = i === OnlineDraft.myCaptainIdx;
        const showArrow = canEdit && OnlineDraft.myAugId === 'arrow' && !OnlineDraft.myArrowUsed;
        html += `
          <div class="draft-slot-row">
            <div class="draft-slot-num">${i + 1}</div>
            <div class="mini-avatar">${renderPortraitHTML(c)}</div>
            <div style="min-width:0;flex:1;">
              <div style="font-size:13px;font-weight:800;">${c.name} ${c._arrowUpgraded ? '<span style="color:#c084fc;font-size:11px;">(CON+1)</span>' : ''}</div>
              <div style="font-size:11px;color:var(--muted);">${c.series}</div>
              ${spB}
            </div>
            ${canEdit ? `
              <div class="draft-order-btns">
                <button class="btn-cap ${isCap ? 'active' : ''}" onclick="setOnlineDraftCaptain(${i})">${isCap ? '⭐ กัปตัน (+2)' : 'ตั้งกัปตัน'}</button>
                ${showArrow ? `<button class="btn-con-up" onclick="useOnlineStandArrow(${i})">🏹 CON+1</button>` : ''}
                <button class="draft-order-btn" onclick="moveOnlineDraftOrder(${i},-1)" ${i === 0 ? 'disabled' : ''}>↑</button>
                <button class="draft-order-btn" onclick="moveOnlineDraftOrder(${i},1)" ${i === 4 ? 'disabled' : ''}>↓</button>
              </div>` : ''}
          </div>
        `;
      }
    }
    return html;
  };

  const renderOppSlots = () => {
    let html = '';
    const isNormal = OnlineState.settings.draftVisibility === 'NORMAL';
    for (let i = 0; i < 5; i++) {
      const spObj = OnlineDraft.specialSlots[i] ? getSpecialArenaById(OnlineDraft.specialSlots[i]) : null;
      const spB = spObj ? `<div class="special-slot-badge">🌐 ${spObj.name}</div>` : '';
      const hideOrder = OnlineDraft.phase === 'DRAFTING' || OnlineDraft.phase === 'ORDERING';
      const peek = OnlineDraft.phase === 'ORDERING' && OnlineDraft.revealedOppSlots.includes(i);
      const liveId = peek ? (OnlineDraft.oppOrderLocked ? OnlineDraft.oppLockedOrderIds[i] : OnlineDraft.oppLiveIds?.[i]) : null;
      const c = (liveId && CHARACTERS.find(x => x.id === liveId)) || OnlineDraft.oppTeam[i];
      const canSee = (OnlineDraft.phase === 'BATTLING' || OnlineDraft.phase === 'FINISHED')
        || (isNormal && OnlineDraft.phase === 'DRAFTING' && c)
        || (peek && c);

      if (!c) {
        html += `<div class="draft-slot-row" style="opacity:0.55;"><div class="draft-slot-num">${hideOrder ? '?' : i + 1}</div><div><div style="font-size:12.5px;color:var(--muted);">รอคู่แข่งดราฟต์รอบที่ ${i + 1}</div>${spB}</div></div>`;
      } else if (!canSee) {
        html += `<div class="draft-slot-row"><div class="draft-slot-num">${hideOrder ? '?' : i + 1}</div><div><div style="font-size:13px;font-weight:700;color:#fda4af;">🕶️ ซ่อนตัวละครคู่แข่ง (ซ่อนไว้)</div>${spB}</div></div>`;
      } else {
        html += `
          <div class="draft-slot-row ${peek ? 'wings-live' : ''}">
            <div class="draft-slot-num">${hideOrder ? '?' : i + 1}</div>
            <div class="mini-avatar">${renderPortraitHTML(c)}</div>
            <div style="min-width:0;flex:1;">
              <div style="font-size:13px;font-weight:800;">${c.name}</div>
              <div style="font-size:11px;color:var(--muted);">${c.series}${peek ? (OnlineDraft.oppOrderLocked ? ' • 👁️ ลำดับจริง' : ' • 👁️ สด ยังไม่ล็อก ตำแหน่งอาจเปลี่ยน') : ''}</div>
              ${spB}
            </div>
          </div>
        `;
      }
    }
    return html;
  };

  root.innerHTML = `
    ${renderEmojiBarHTML()}
    <div class="draft-scoreboard">
      <div style="display:flex;align-items:center;gap:10px;">
        <div class="mini-avatar" style="width:52px;height:52px;border:2px solid var(--p1);">${renderPortraitHTML(myAv)}</div>
        <div style="text-align:left;">
          <div style="font-size:12px;color:var(--p1);font-weight:800;">${escapeOnlineHTML(OnlineState.myProfile.name)}</div>
          <div class="draft-score-num" style="color:var(--p1)">${OnlineDraft.myScore}</div>
        </div>
      </div>
      <div style="flex:1;min-width:200px;">
        <div style="font-size:12px;font-weight:800;color:#7dd3fc;">🃏 5v5 DRAFT ONLINE (GSE) • ${OnlineState.settings.draftVisibility === 'BLIND' ? '🕶️ Blind Draft' : '🧠 Mind Game'}</div>
        ${myAugObj ? `<div class="active-aug-pill" style="margin-top:6px;"><span style="width:18px;height:18px;display:inline-block;">${myAugObj.svg}</span> Augment คุณ: ${myAugObj.name}</div>` : ''}
      </div>
      <div style="display:flex;align-items:center;gap:10px;flex-direction:row-reverse;">
        <div class="mini-avatar" style="width:52px;height:52px;border:2px solid var(--p2);">${renderPortraitHTML(oppAv)}</div>
        <div style="text-align:right;">
          <div style="font-size:12px;color:var(--p2);font-weight:800;">${escapeOnlineHTML(OnlineState.oppProfile?.name || 'คู่แข่ง')}</div>
          <div class="draft-score-num" style="color:var(--p2)">${OnlineDraft.oppScore}</div>
        </div>
      </div>
    </div>
    ${stageHTML}
    <div class="draft-teams-grid">
      <div class="draft-team-box player">
        <div style="color:var(--p1);font-weight:800;">👤 ทีมของคุณ (${OnlineDraft.myTeam.length}/5)</div>
        <div class="draft-slot-list">${renderMySlots()}</div>
      </div>
      <div class="draft-team-box bot">
        <div style="color:var(--p2);font-weight:800;">⚔️ ทีมคู่แข่ง (${OnlineDraft.oppTeam.length}/5)</div>
        <div class="draft-slot-list">${renderOppSlots()}</div>
      </div>
    </div>
  `;
};

// Compatibility aliases for the current HTML controls.
function createOnlineRoom() { return hostOnlineRoom(); }
function closeOnlineWinnerModal() { return closeOnlineWinnerPopup(); }
