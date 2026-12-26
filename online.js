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
document.addEventListener('click', () => closeModeDropdowns());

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
    pvp1v1Canon: true,           // true | false
    pvp1v1Format: 3              // 1 | 3 (Bo3) | 5 (Bo5)
  }
};

function getSeriesCharacters(seriesKey) {
  const list = CHARACTERS.filter(c => (c.series || '').toLowerCase().includes(seriesKey));
  return list.length ? list : CHARACTERS.slice(0, 12);
}

function escapeOnlineHTML(str) {
  return String(str || '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function openOnlineHub(mode) {
  AnimeSFX.play('selectChar');
  OnlineState.mode = mode;
  document.getElementById('selectionView').style.display = 'none';
  document.getElementById('resultsView').className = 'results-view';
  document.getElementById('draftView').classList.remove('active');
  document.getElementById('rulesView').classList.remove('active');
  document.getElementById('floatingBattleDock').classList.remove('visible');
  document.getElementById('btnMode1v1').classList.toggle('active', mode === '1v1');
  document.getElementById('btnModeDraft').classList.toggle('active', mode === 'draft');
  document.getElementById('btnModeRules').classList.remove('active');

  if (!OnlineState.conn) OnlineState.stage = 'SETUP';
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
  if (typeof Peer === 'undefined') {
    alert('กำลังโหลดระบบ PeerJS กรุณารอสักครู่แล้วกดอีกครั้งครับ');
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
  if (code.length < 4) {
    alert('กรุณากรอกรหัสห้อง 6 หลักที่ได้รับจากเพื่อนครับ');
    return;
  }
  if (typeof Peer === 'undefined') {
    alert('กำลังโหลดระบบ PeerJS กรุณารอสักครู่แล้วกดอีกครั้งครับ');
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

  conn.on('data', data => handleOnlinePacket(data));

  conn.on('close', () => {
    OnlineState.oppProfile = null;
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

function handleOnlinePacket(data) {
  if (!data || !data.type) return;
  if (data.type === 'HELLO') {
    OnlineState.oppProfile = data.profile;
    if (OnlineState.role === 'GUEST') {
      if (data.mode) OnlineState.mode = data.mode;
      if (data.settings) OnlineState.settings = { ...OnlineState.settings, ...data.settings };
    } else {
      sendOnlinePacket({ type: 'SYNC_SETTINGS', mode: OnlineState.mode, settings: OnlineState.settings });
    }
    renderOnlineView();
    return;
  }
  if (data.type === 'SYNC_SETTINGS') {
    if (data.mode) OnlineState.mode = data.mode;
    if (data.settings) OnlineState.settings = { ...OnlineState.settings, ...data.settings };
    renderOnlineView();
    return;
  }
  if (data.type === 'EMOJI') {
    showEmojiToast(data.senderName, data.emoji, data.charId);
    return;
  }
  // Forward gameplay packets to Part 2 (1v1 Online) & Part 3 (5v5 Draft Online)
  if (data.type.startsWith('P1V1_') && typeof window.handleOnline1v1Packet === 'function') {
    window.handleOnline1v1Packet(data);
    return;
  }
  if (data.type.startsWith('DRAFT_') && typeof window.handleOnlineDraftPacket === 'function') {
    window.handleOnlineDraftPacket(data);
    return;
  }
}

function launchOnlineMatch() {
  if (OnlineState.role !== 'HOST' || !OnlineState.oppProfile) return;
  if (OnlineState.mode === '1v1') {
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

  const modeTitle = OnlineState.mode === '1v1'
    ? '🌐 ประลองปกติ 1v1 ออนไลน์ (Balanced PvP)'
    : '🌐 ดราฟต์ทีม 5v5 ออนไลน์ (GSE PvP)';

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
          <button class="btn-secondary" onclick="switchAppMode('${OnlineState.mode}')">◀ กลับโหมดออฟไลน์</button>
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

  const settingsHTML = OnlineState.mode === 'draft'
    ? `
      <div style="margin-top:12px;">
        <label style="font-size:12.5px;font-weight:800;color:#fde68a;display:block;margin-bottom:6px;">รูปแบบการดราฟต์ทีม 5v5</label>
        <select class="on-select" ${!isHost ? 'disabled' : ''} onchange="updateOnlineSetting('draftVisibility', this.value)">
          <option value="NORMAL" ${s.draftVisibility === 'NORMAL' ? 'selected' : ''}>🧠 โหมดปกติ (Mind Game — เห็น 5 ตัวแต่ซ่อนลำดับ)</option>
          <option value="BLIND" ${s.draftVisibility === 'BLIND' ? 'selected' : ''}>🕶️ Blind Draft (ซ่อนตัวละครที่อีกฝ่ายเลือกทั้งหมด)</option>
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
          <label style="font-size:12px;font-weight:800;color:#fde68a;">โหมดเลือกตัวละคร</label>
          <select class="on-select" ${!isHost ? 'disabled' : ''} onchange="updateOnlineSetting('pvp1v1PickMode', this.value)">
            <option value="BLIND" ${s.pvp1v1PickMode === 'BLIND' ? 'selected' : ''}>🕶️ Blind Pick (เลือกพร้อมกัน)</option>
            <option value="BAN_PICK" ${s.pvp1v1PickMode === 'BAN_PICK' ? 'selected' : ''}>🚫 Ban &amp; Pick (แบนคนละ 1 ตัว)</option>
            <option value="EQUAL_POOL" ${s.pvp1v1PickMode === 'EQUAL_POOL' ? 'selected' : ''}>🎲 Equal Pool (สุ่ม 10 ตัวเลือกกัน)</option>
          </select>
        </div>
        <div>
          <label style="font-size:12px;font-weight:800;color:#fde68a;">สนามโลกประลอง</label>
          <select class="on-select" ${!isHost ? 'disabled' : ''} onchange="updateOnlineSetting('pvp1v1World', this.value)">
            <option value="RANDOM" ${s.pvp1v1World === 'RANDOM' ? 'selected' : ''}>🌐 สุ่มโลกเฉพาะทางทุกรอบ</option>
            <option value="NEUTRAL" ${s.pvp1v1World === 'NEUTRAL' ? 'selected' : ''}>⚔️ สนามกลางปกติ (ONS 2.1)</option>
          </select>
        </div>
        <div>
          <label style="font-size:12px;font-weight:800;color:#fde68a;">จำนวนยก &amp; ประวัติต้นฉบับ</label>
          <div style="display:flex;gap:6px;">
            <select class="on-select" ${!isHost ? 'disabled' : ''} onchange="updateOnlineSetting('pvp1v1Format', Number(this.value))">
              <option value="1" ${s.pvp1v1Format === 1 ? 'selected' : ''}>1 ยกตัดสิน</option>
              <option value="3" ${s.pvp1v1Format === 3 ? 'selected' : ''}>Bo3 (ชนะ 2 ยก)</option>
              <option value="5" ${s.pvp1v1Format === 5 ? 'selected' : ''}>Bo5 (ชนะ 3 ยก)</option>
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
            <div style="font-size:19px;font-weight:900;color:#fff;">${escapeOnlineHTML(OnlineState.myProfile.name)}</div>
            <div style="font-size:12px;color:#6ee7b7;">● พร้อมแล้ว</div>
          </div>
        </div>
        <div style="display:flex;align-items:center;gap:12px;padding:14px;border-radius:14px;background:rgba(251,113,133,0.12);border:2px solid ${oppChar ? 'var(--p2)' : 'var(--border)'};">
          <div class="portrait-box" style="width:74px;height:96px;margin-top:0;">${oppChar ? renderPortraitHTML(oppChar) : '<span style="color:var(--muted)">รอเพื่อน...</span>'}</div>
          <div>
            <div style="font-size:11px;font-weight:800;color:var(--p2);">${isHost ? '🎮 GUEST (คู่แข่ง)' : '👑 HOST (คู่แข่ง)'}</div>
            <div style="font-size:19px;font-weight:900;color:#fff;">${OnlineState.oppProfile ? escapeOnlineHTML(OnlineState.oppProfile.name) : 'กำลังรอเพื่อนเข้าห้อง...'}</div>
            <div style="font-size:12px;color:${oppChar ? '#6ee7b7' : '#94a3b8'};">${oppChar ? '● เชื่อมต่อแล้ว' : '○ รอการเชื่อมต่อ'}</div>
          </div>
        </div>
      </div>

      <div style="text-align:left;padding:14px;border-radius:14px;background:rgba(9,14,28,0.72);border:1px solid var(--border);margin-bottom:16px;">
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
  const list = CHARACTERS.filter(c => c.ons > 0 && getScaleTier(c.ons).mult === mult);
  return list.length >= 6 ? list : CHARACTERS.filter(c => c.ons > 0);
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
    : 'NEUTRAL';
  let poolIds = [];
  if (s.pvp1v1PickMode === 'EQUAL_POOL') {
    const usedAll = new Set([...Online1v1.myUsedIds, ...Online1v1.oppUsedIds]);
    const cands = get1v1TierRoster(tier).filter(c => !usedAll.has(c.id));
    poolIds = shuffleArr(cands.length >= 10 ? cands : get1v1TierRoster(tier)).slice(0, 10).map(c => c.id);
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
  AnimeSFX.play('selectChar');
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
  }, 2000);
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
            ? `<input class="on-input" style="max-width:250px;" placeholder="🔍 ค้นหาตัวละครในสเกล ${Online1v1.currentTier}..." value="${escapeOnlineHTML(Online1v1.searchQuery)}" oninput="Online1v1.searchQuery=this.value; renderOnlineView()">`
            : `<span class="pill" style="border-color:#38bdf8;color:#7dd3fc;">🎲 Equal Pool 10 ตัว</span>`}
        </div>
        ${banInfo}
        ${myDone
          ? `<div style="text-align:center;padding:28px;font-size:16px;font-weight:800;color:#fde047;">⏳ คุณล็อกตัวเลือกแล้ว กำลังรอ ${escapeOnlineHTML(OnlineState.oppProfile?.name || 'คู่แข่ง')} เลือก...</div>`
          : `<div class="roster-grid">
              ${roster.slice(0, 72).map(c => {
                const blocked = (!isBan && (bannedSet.has(c.id) || usedSet.has(c.id)));
                return `
                  <div class="char-card" style="${blocked ? 'opacity:0.35;pointer-events:none;' : ''}" onclick="${isBan ? `submitOnline1v1Ban(${c.id})` : `submitOnline1v1Pick(${c.id})`}">
                    <div class="mini-avatar">${renderPortraitHTML(c)}</div>
                    <div class="char-card-text">
                      <div class="char-card-name">${c.name}</div>
                      <div class="char-card-series">${c.series}${blocked ? ' • ใช้ไม่ได้' : ''}</div>
                    </div>
                  </div>
                `;
              }).join('')}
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
      </div>
      <div style="display:flex;align-items:center;gap:10px;flex-direction:row-reverse;">
        <div class="mini-avatar" style="width:52px;height:52px;border:2px solid var(--p2);">${renderPortraitHTML(oppAv)}</div>
        <div style="text-align:right;">
          <div style="font-size:12px;color:var(--p2);font-weight:800;">${escapeOnlineHTML(OnlineState.oppProfile?.name || 'คู่แข่ง')}</div>
          <div class="draft-score-num" style="color:var(--p2)">${Online1v1.oppScore}</div>
        </div>
      </div>
    </div>
    ${bodyHTML}
  `;
};
