// ===== ONS 2.1 P2P ONLINE ENGINE (FIXED & FULL FEATURED) =====
const OnlineState = {
  peer: null,
  conn: null,
  role: null,          // 'HOST' | 'GUEST'
  mode: '1v1',         // '1v1' | 'draft' | 'auction'
  series: 'BO3',       // 'BO1' | 'BO3' | 'BO5' | 'BO7' | 'BO9' | 'BO11'
  roomCode: null,
  myNick: 'Fighter',
  myAvatar: 1,
  oppNick: 'Opponent',
  oppAvatar: 2,
  scores: { me: 0, opp: 0 },
  bannedIds: new Set(),
  round: 1,
  pings: [],
  pingMs: 0,
  pingInterval: null
};

const $ = id => document.getElementById(id);

// รายการอิโมจิสำหรับการส่งทักทายแบบเรียลไทม์
const ONLINE_EMOJIS = ['⚔️', '🔥', '👑', '💀', '🎉', '😎', '😱', '💪', '🤝', '⚡'];

// แสดงกล่องแจ้งเตือนข้อความ (Toast)
function showToast(msg) {
  const t = document.createElement('div');
  t.className = 'emoji-toast';
  t.style.cssText = 'position:fixed;bottom:24px;left:50%;transform:translateX(-50%);z-index:200;background:#0f172a;border:2px solid #fde047;color:#fde047;padding:10px 20px;border-radius:999px;font-weight:800;font-size:14px;box-shadow:0 10px 25px rgba(0,0,0,0.8);';
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 3500);
}

// ===== แถบสถานะออนไลน์ตลอดเวลา (PERSISTENT STATUS BAR) =====
function updateOnlineStatusBar(visible = true) {
  const bar = $('onlineStatusBar');
  if (!bar) return;
  if (!visible || !OnlineState.conn || !OnlineState.conn.open) {
    bar.classList.remove('active');
    return;
  }
  bar.classList.add('active');

  const roleBadge = $('osbRole');
  if (roleBadge) {
    roleBadge.textContent = OnlineState.role === 'HOST' ? '👑 HOST' : '🚀 GUEST';
    roleBadge.className = `osb-pill ${OnlineState.role === 'HOST' ? 'host' : 'guest'}`;
  }

  const modeText = $('osbMode');
  if (modeText) {
    const mName = OnlineState.mode === 'draft' ? '5v5 ดราฟต์' : (OnlineState.mode === 'auction' ? 'ประมูล' : '1v1 ปะทะ');
    modeText.textContent = `โหมด: ${mName} (${OnlineState.series})`;
  }

  const scoreText = $('osbScore');
  if (scoreText) {
    if (OnlineState.mode === '1v1') {
      scoreText.style.display = 'inline-block';
      scoreText.textContent = `คะแนน: ${OnlineState.scores.me} - ${OnlineState.scores.opp}`;
    } else {
      scoreText.style.display = 'none';
    }
  }

  const pingText = $('osbPing');
  if (pingText) {
    pingText.textContent = `📶 ${OnlineState.pingMs || 15}ms`;
  }
}

// ระบบวัด Ping ไปยังอีกฝ่าย
function startPingHeartbeat() {
  clearInterval(OnlineState.pingInterval);
  OnlineState.pingInterval = setInterval(() => {
    if (OnlineState.conn && OnlineState.conn.open) {
      sendOnlinePacket({ type: 'PING', t: Date.now() });
    }
  }, 4000);
}

// ===== การเลือกรูปโปรไฟล์และแถบอิโมจิ =====
function renderAvatarGrid() {
  const grid = $('onlineAvatarGrid');
  if (!grid || typeof CHARACTERS === 'undefined') return;
  const list = CHARACTERS.slice(0, 12);
  grid.innerHTML = list.map(c => `
    <div class="on-avatar-opt ${OnlineState.myAvatar === c.id ? 'picked' : ''}" onclick="selectMyAvatar(${c.id})">
      ${typeof renderPortraitHTML === 'function' ? renderPortraitHTML(c) : ''}
    </div>
  `).join('');
}

function selectMyAvatar(id) {
  OnlineState.myAvatar = id;
  renderAvatarGrid();
  if (OnlineState.conn && OnlineState.conn.open) {
    sendOnlinePacket({ type: 'AVATAR_CHANGE', avatar: id, nick: OnlineState.myNick });
  }
}

function renderEmojiBarHTML() {
  return `
    <div class="on-emoji-bar">
      ${ONLINE_EMOJIS.map(em => `<button type="button" class="on-emoji-btn" onclick="sendOnlineEmoji('${em}')">${em}</button>`).join('')}
    </div>
  `;
}

function sendOnlineEmoji(emoji) {
  if (!OnlineState.conn || !OnlineState.conn.open) return;
  sendOnlinePacket({
    type: 'EMOJI',
    emoji: emoji,
    nick: OnlineState.myNick,
    avatar: OnlineState.myAvatar
  });
  displayEmojiToast(emoji, OnlineState.myNick, OnlineState.myAvatar);
}

function displayEmojiToast(emoji, nick, avatarId) {
  const wrap = $('emojiToastWrap');
  if (!wrap) return;
  const c = typeof CHARACTERS !== 'undefined' ? CHARACTERS.find(x => x.id === avatarId) : null;
  const portrait = c && typeof renderPortraitHTML === 'function' ? renderPortraitHTML(c) : '⚔️';

  const t = document.createElement('div');
  t.className = 'emoji-toast';
  t.innerHTML = `
    <div class="emoji-toast-av">${portrait}</div>
    <div>
      <div style="font-size:11px;color:#94a3b8;font-weight:700;">${nick}</div>
      <div style="font-size:24px;line-height:1.2;">${emoji}</div>
    </div>
  `;
  wrap.appendChild(t);
  if (typeof AnimeSFX !== 'undefined') AnimeSFX.play('scouterBeep');
  setTimeout(() => t.remove(), 2800);
}

// ===== การสร้างและเข้าร่วมห้อง P2P =====
function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let c = '';
  for (let i = 0; i < 6; i++) c += chars.charAt(Math.floor(Math.random() * chars.length));
  return c;
}

function initPeer(callback) {
  if (typeof Peer === 'undefined') {
    showToast('❌ ไม่สามารถโหลดระบบเชื่อมต่อได้ (PeerJS) โปรดรีเฟรชหรือเปลี่ยนเครือข่าย');
    return;
  }
  if (OnlineState.peer && !OnlineState.peer.destroyed) {
    if (callback) callback();
    return;
  }
  OnlineState.peer = new Peer({
    debug: 1,
    config: {
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:global.stun.twilio.com:3478' }
      ]
    }
  });

  OnlineState.peer.on('error', err => {
    console.error('Peer error:', err);
    showToast('⚠️ การเชื่อมต่อขัดข้อง: ' + (err.type || 'network error'));
  });

  OnlineState.peer.on('open', () => {
    if (callback) callback();
  });
}

function copyRoomCode() {
  if (!OnlineState.roomCode) return;
  navigator.clipboard.writeText(OnlineState.roomCode).then(() => {
    showToast('📋 คัดลอกรหัสห้องแล้ว: ' + OnlineState.roomCode);
  }).catch(() => {
    showToast('รหัสห้องของคุณ: ' + OnlineState.roomCode);
  });
}

function createOnlineRoom() {
  initPeer(() => {
    const code = generateRoomCode();
    OnlineState.roomCode = code;
    OnlineState.role = 'HOST';
    OnlineState.scores = { me: 0, opp: 0 };
    OnlineState.round = 1;

    const seriesSelect = $('onlineSeriesSelect');
    if (seriesSelect) {
      seriesSelect.disabled = false;
      OnlineState.series = seriesSelect.value || 'BO3';
    }

    const nickInput = $('onlineNickname');
    OnlineState.myNick = (nickInput?.value.trim()) || 'Host Player';

    const display = $('roomCodeDisplay');
    if (display) {
      display.style.display = 'block';
      display.innerHTML = `
        <div style="font-size: 12px; color: #cbd5e1;">รหัสห้องของคุณ (แตะเพื่อคัดลอก):</div>
        <div class="on-room-code" id="roomCodeText" onclick="copyRoomCode()" style="cursor:pointer;" title="คลิกเพื่อคัดลอก">${code}</div>
        <div style="margin-top:6px;">
          <button type="button" class="btn-secondary" onclick="copyRoomCode()" style="font-size:12px;padding:4px 12px;">📋 คัดลอกรหัสห้อง</button>
        </div>
      `;
    }

    const hostPeerId = `ONS21_${code}`;
    const hostPeer = new Peer(hostPeerId);

    hostPeer.on('open', () => {
      showToast('👑 สร้างห้องแล้ว! แชร์รหัสห้อง 6 หลักให้เพื่อน');
    });

    hostPeer.on('connection', conn => {
      OnlineState.conn = conn;
      setupConnectionHandlers();
    });

    hostPeer.on('error', e => {
      if (e.type === 'unavailable-id') {
        createOnlineRoom();
      }
    });
  });
}

function joinOnlineRoom() {
  const input = $('joinRoomCodeInput');
  const code = input?.value.trim().toUpperCase();
  if (!code || code.length < 6) {
    showToast('⚠️ กรุณากรอกรหัสห้อง 6 หลักให้ครบถ้วน');
    return;
  }

  initPeer(() => {
    OnlineState.role = 'GUEST';
    OnlineState.roomCode = code;
    OnlineState.scores = { me: 0, opp: 0 };
    OnlineState.round = 1;

    const seriesSelect = $('onlineSeriesSelect');
    if (seriesSelect) seriesSelect.disabled = true;

    const nickInput = $('onlineNickname');
    OnlineState.myNick = (nickInput?.value.trim()) || 'Guest Player';

    const targetId = `ONS21_${code}`;
    const conn = OnlineState.peer.connect(targetId, { reliable: true });
    OnlineState.conn = conn;
    setupConnectionHandlers();
  });
}

// ===== จัดการ Event ของ Connection =====
function setupConnectionHandlers() {
  const c = OnlineState.conn;
  if (!c) return;

  c.on('open', () => {
    showToast('🎉 เชื่อมต่อกับคู่แข่งสำเร็จแล้ว!');
    updateOnlineStatusBar(true);
    startPingHeartbeat();

    if (OnlineState.role === 'GUEST') {
      const ss = $('onlineSeriesSelect');
      if (ss) ss.disabled = true;
    }

    sendOnlinePacket({
      type: 'HELLO',
      nick: OnlineState.myNick,
      avatar: OnlineState.myAvatar,
      series: OnlineState.series,
      mode: OnlineState.mode
    });

    renderOnlineLobbyPanel();
  });

  c.on('data', data => {
    handleOnlinePacket(data);
  });

  c.on('close', () => {
    showToast('🚪 คู่แข่งตัดการเชื่อมต่อไปแล้ว');
    leaveOnlineRoom(false);
  });

  c.on('error', err => {
    console.error('Conn error:', err);
    showToast('⚠️ เกิดปัญหาขัดข้องในการส่งข้อมูล');
  });
}

function sendOnlinePacket(packet) {
  if (OnlineState.conn && OnlineState.conn.open) {
    try {
      OnlineState.conn.send(packet);
    } catch (e) {
      console.error('Packet send error:', e);
    }
  }
}

// แสดงแผง Lobby เมื่อเชื่อมต่อเสร็จสมบูรณ์
function renderOnlineLobbyPanel() {
  const panel = $('onlineRoomPanel');
  if (!panel) return;
  panel.style.display = 'block';

  const isHost = OnlineState.role === 'HOST';
  const emojiBarHTML = renderEmojiBarHTML();

  panel.innerHTML = `
    <div style="background:rgba(15,23,42,0.85);border:1px solid #38bdf8;border-radius:14px;padding:16px;margin-bottom:14px;text-align:center;">
      <div style="font-size:16px;font-weight:900;color:#fde047;margin-bottom:8px;">
        ห้องประลองออนไลน์: ${OnlineState.roomCode}
      </div>
      <div style="display:flex;justify-content:space-around;align-items:center;margin:12px 0;">
        <div>
          <div style="color:#38bdf8;font-weight:800;">👑 ${isHost ? OnlineState.myNick + ' (คุณ)' : OnlineState.oppNick}</div>
          <div style="font-size:12px;color:#10b981;">● พร้อมแล้ว</div>
        </div>
        <div style="font-size:22px;font-weight:900;color:#f59e0b;">VS</div>
        <div>
          <div style="color:#fb7185;font-weight:800;">🚀 ${!isHost ? OnlineState.myNick + ' (คุณ)' : OnlineState.oppNick}</div>
          <div style="font-size:12px;color:#10b981;">● พร้อมแล้ว</div>
        </div>
      </div>
      <div style="font-size:13px;color:#cbd5e1;margin-bottom:12px;">
        กติกาการแข่งขัน: <strong>${OnlineState.series}</strong> (กำหนดโดย Host)
      </div>
      ${isHost ? `
        <button type="button" class="btn-battle" style="width:100%;max-width:280px;font-size:16px;" onclick="startOnlineMatchByHost()">
          ⚔️ เริ่มการประลองทันที!
        </button>
      ` : `
        <div style="font-size:13px;color:#fde68a;font-weight:700;">⏳ กำลังรอ Host สั่งเริ่มการประลอง...</div>
      `}
    </div>
    <div id="onlineEmojiBarWrap">${emojiBarHTML}</div>
    <div style="text-align: center; margin-top: 14px;">
      <button class="btn-secondary" onclick="leaveOnlineRoom()" style="border-color: #f43f5e; color: #fda4af;">🚪 ออกจากห้องออนไลน์</button>
    </div>
  `;
}

function startOnlineMatchByHost() {
  if (OnlineState.role !== 'HOST') return;
  sendOnlinePacket({ type: 'START_MATCH' });
  launchActiveOnlineMode();
}

// เข้าสู่โหมดที่เลือก โดยซ่อนหน้า Hub ออนไลน์ออกอย่างสมบูรณ์
function launchActiveOnlineMode() {
  const onlView = $('onlineView');
  if (onlView) onlView.classList.remove('active');

  if (OnlineState.mode === 'draft') {
    switchAppMode('draft');
  } else if (OnlineState.mode === 'auction') {
    if (typeof Auction !== 'undefined' && typeof Auction.start === 'function') {
      Auction.start(true);
    }
  } else {
    switchAppMode('1v1');
    const sel = $('selectionView');
    if (sel) sel.style.display = 'block';
    showToast('⚔️ เข้าสู่สนามประลอง 1v1 ออนไลน์! โปรดเลือกตัวละคร');
  }
  updateOnlineStatusBar(true);
}

// ===== ตัวประมวลผลแพ็กเก็ต (PACKET HANDLER) =====
function handleOnlinePacket(msg) {
  if (!msg || !msg.type) return;

  switch (msg.type) {
    case 'PING':
      sendOnlinePacket({ type: 'PONG', t: msg.t });
      break;

    case 'PONG':
      OnlineState.pingMs = Math.max(5, Math.round(Date.now() - msg.t));
      updateOnlineStatusBar(true);
      break;

    case 'HELLO':
      OnlineState.oppNick = msg.nick || 'Opponent';
      OnlineState.oppAvatar = msg.avatar || 2;
      if (OnlineState.role === 'GUEST') {
        if (msg.series) OnlineState.series = msg.series;
        if (msg.mode) OnlineState.mode = msg.mode;
        const ss = $('onlineSeriesSelect');
        if (ss) {
          ss.value = OnlineState.series;
          ss.disabled = true;
        }
      }
      if (OnlineState.myNick === OnlineState.oppNick) {
        if (OnlineState.role === 'GUEST') OnlineState.myNick += ' (2)';
        else OnlineState.oppNick += ' (2)';
      }
      updateOnlineStatusBar(true);
      renderOnlineLobbyPanel();
      showToast(`🎮 คู่แข่งของคุณ: ${OnlineState.oppNick} เข้ามาแล้ว!`);
      break;

    case 'EMOJI':
      displayEmojiToast(msg.emoji, msg.nick || OnlineState.oppNick, msg.avatar);
      break;

    case 'AVATAR_CHANGE':
      OnlineState.oppAvatar = msg.avatar;
      showToast(`👤 ${OnlineState.oppNick} เปลี่ยนรูปโปรไฟล์`);
      break;

    case 'START_MATCH':
      showToast('⚔️ Host สั่งเริ่มการประลองแล้ว!');
      launchActiveOnlineMode();
      break;

    case 'BAN_PICK_UPDATE':
      if (msg.charId) {
        OnlineState.bannedIds.add(msg.charId);
        showMobaBanDisplay(msg.charId, msg.byNick || OnlineState.oppNick);
      }
      break;

    case 'SURRENDER':
      handleSurrenderReceived(msg.byNick);
      break;

    case 'MATCH_SCORE_UPDATE':
      OnlineState.scores = msg.scores;
      OnlineState.round = msg.round;
      updateOnlineStatusBar(true);
      if (msg.seriesWinner) {
        showMegaOnlineWinnerModal(msg.seriesWinner);
      }
      break;

    case 'SELECT_FIGHTER':
      if (typeof CHARACTERS !== 'undefined') {
        const oppFighter = CHARACTERS.find(x => x.id === msg.id);
        if (oppFighter) {
          if (OnlineState.role === 'HOST') {
            selectedP2 = oppFighter;
            renderSlot(2, oppFighter);
          } else {
            selectedP1 = oppFighter;
            renderSlot(1, oppFighter);
          }
          showToast(`⚡ ${OnlineState.oppNick} เลือก: ${oppFighter.name}`);
          checkOnlineBothReady();
        }
      }
      break;

    case 'START_ONLINE_CLASH':
      if (typeof startBattle === 'function') {
        startBattle(false);
      }
      break;
  }
}

// ตรวจสอบความพร้อมทั้งสองฝั่งใน 1v1 ออนไลน์
function checkOnlineBothReady() {
  if (selectedP1 && selectedP2 && OnlineState.role === 'HOST') {
    const btn = $('btnStartBattle');
    if (btn) btn.classList.remove('hidden');
  }
}

// เชื่อมต่อการเลือกตัวละครของฝั่งเราเข้ากับระบบออนไลน์
const originalSelectCharacter = window.selectCharacter;
window.selectCharacter = function(id) {
  if (typeof originalSelectCharacter === 'function') {
    originalSelectCharacter(id);
  }
  if (OnlineState.conn && OnlineState.conn.open) {
    sendOnlinePacket({
      type: 'SELECT_FIGHTER',
      id: id,
      slot: OnlineState.role === 'HOST' ? 1 : 2
    });
    checkOnlineBothReady();
  }
};

// เชื่อมต่อการเริ่มประลองให้ซิงค์กันทั้งสองฝั่ง
const originalStartBattle = window.startBattle;
window.startBattle = function(skipClash) {
  if (OnlineState.conn && OnlineState.conn.open && OnlineState.role === 'HOST') {
    sendOnlinePacket({ type: 'START_ONLINE_CLASH' });
  }
  if (typeof originalStartBattle === 'function') {
    originalStartBattle(skipClash);
  }
};

// ===== จอแบนตัวละครสไตล์ MOBA (BAN PICK MODAL) =====
function showMobaBanDisplay(charId, byNick) {
  const c = typeof CHARACTERS !== 'undefined' ? CHARACTERS.find(x => x.id === charId) : null;
  if (!c) return;

  const modal = $('onlineBanModal');
  const card = $('obmCard');
  if (!modal || !card) return;

  const portrait = typeof renderPortraitHTML === 'function' ? renderPortraitHTML(c) : '';
  card.innerHTML = `
    <div class="obm-portrait">${portrait}</div>
    <div class="obm-banner">BANNED</div>
    <div class="obm-name">${c.name}</div>
    <div class="obm-series">${c.series}</div>
    <div class="obm-reason">ถูกแบนในการประลองนี้โดย: <strong style="color:#fde047;">${byNick}</strong></div>
  `;

  if (typeof openModal === 'function') openModal(modal);
  else modal.classList.add('active');

  if (typeof AnimeSFX !== 'undefined') AnimeSFX.play('draftRoundLose');

  setTimeout(() => {
    if (typeof closeModal === 'function') closeModal(modal);
    else modal.classList.remove('active');
  }, 3200);
}

function banCharacterOnline(charId) {
  if (OnlineState.bannedIds.has(charId)) return;
  OnlineState.bannedIds.add(charId);
  sendOnlinePacket({
    type: 'BAN_PICK_UPDATE',
    charId: charId,
    byNick: OnlineState.myNick
  });
  showMobaBanDisplay(charId, OnlineState.myNick + ' (คุณ)');
}

// ===== ระบบนับแต้มซีรีส์ BO =====
function getBoTargetWins(series) {
  switch (series) {
    case 'BO1': return 1;
    case 'BO3': return 2;
    case 'BO5': return 3;
    case 'BO7': return 4;
    case 'BO9': return 5;
    case 'BO11': return 6;
    default: return 2;
  }
}

function recordOnlineRoundResult(iWon) {
  if (iWon) OnlineState.scores.me++;
  else OnlineState.scores.opp++;

  const target = getBoTargetWins(OnlineState.series);
  let winnerNick = null;

  if (OnlineState.scores.me >= target) winnerNick = OnlineState.myNick;
  else if (OnlineState.scores.opp >= target) winnerNick = OnlineState.oppNick;

  OnlineState.round++;
  updateOnlineStatusBar(true);

  sendOnlinePacket({
    type: 'MATCH_SCORE_UPDATE',
    scores: { me: OnlineState.scores.opp, opp: OnlineState.scores.me },
    round: OnlineState.round,
    seriesWinner: winnerNick ? (winnerNick === OnlineState.myNick ? OnlineState.myNick : OnlineState.oppNick) : null
  });

  if (winnerNick) {
    showMegaOnlineWinnerModal(winnerNick);
  }
}

// ตรวจสอบและบันทึกแต้มออนไลน์อัตโนมัติเมื่อรู้ผล
const originalShowResults = window.showResults;
window.showResults = function(p1, p2, triggerPopup) {
  if (typeof originalShowResults === 'function') {
    originalShowResults(p1, p2, triggerPopup);
  }
  if (OnlineState.conn && OnlineState.conn.open) {
    const isP1Win = document.getElementById('resCardP1')?.classList.contains('is-winner');
    const isHost = OnlineState.role === 'HOST';
    const iWon = (isHost && isP1Win) || (!isHost && !isP1Win);
    recordOnlineRoundResult(iWon);
  }
};

// ===== หน้าต่างผู้ชนะการแข่งขันออนไลน์ (MEGA WINNER) =====
function showMegaOnlineWinnerModal(winnerNick) {
  const m = $('onlineWinnerModal');
  const nickEl = $('owNickname');
  if (!m || !nickEl) return;

  nickEl.textContent = winnerNick;

  const card = m.querySelector('.ow-card');
  if (card) {
    let detailBtn = $('btnOnlineMatchDetail');
    if (!detailBtn) {
      detailBtn = document.createElement('button');
      detailBtn.id = 'btnOnlineMatchDetail';
      detailBtn.className = 'btn-secondary';
      detailBtn.style.cssText = 'margin-top:10px;display:inline-block;';
      detailBtn.textContent = '📊 ดูรายละเอียดผลแพ้-ชนะอย่างละเอียด';
      detailBtn.onclick = () => {
        if (typeof window.viewOnlineMatchDetails === 'function') {
          window.viewOnlineMatchDetails();
        }
      };
      card.appendChild(detailBtn);
    }
  }

  if (typeof openModal === 'function') openModal(m);
  else m.classList.add('active');

  if (typeof AnimeSFX !== 'undefined') AnimeSFX.play('victory');
}

function closeOnlineWinnerModal() {
  const m = $('onlineWinnerModal');
  if (m) {
    if (typeof closeModal === 'function') closeModal(m);
    else m.classList.remove('active');
  }
}

// ===== ระบบยอมแพ้ (SURRENDER) =====
function surrenderOnlineMatch() {
  if (!OnlineState.conn || !OnlineState.conn.open) return;
  const ok = confirm(`คุณต้องการกดยอมแพ้ในแมตช์ ${OnlineState.series} นี้หรือไม่?`);
  if (!ok) return;

  sendOnlinePacket({
    type: 'SURRENDER',
    byNick: OnlineState.myNick
  });

  showToast(`🏳️ คุณได้กดยอมแพ้ มอบชัยชนะให้ ${OnlineState.oppNick}`);
  showMegaOnlineWinnerModal(OnlineState.oppNick);
}

function handleSurrenderReceived(byNick) {
  showToast(`🎉 ${byNick} ได้กดยอมแพ้! คุณคว้าชัยชนะในศึกนี้!`);
  showMegaOnlineWinnerModal(OnlineState.myNick);
}

// ===== ตัดการเชื่อมต่อและออกจากห้อง =====
function leaveOnlineRoom(notify = true) {
  if (notify && OnlineState.conn && OnlineState.conn.open) {
    sendOnlinePacket({ type: 'QUIT' });
  }

  clearInterval(OnlineState.pingInterval);
  OnlineState.pingInterval = null;

  if (OnlineState.conn) {
    try { OnlineState.conn.close(); } catch (e) {}
    OnlineState.conn = null;
  }

  OnlineState.role = null;
  OnlineState.roomCode = null;
  OnlineState.bannedIds.clear();

  updateOnlineStatusBar(false);

  $('roomCodeDisplay')?.style.setProperty('display', 'none');
  $('onlineRoomPanel')?.style.setProperty('display', 'none');

  const ss = $('onlineSeriesSelect');
  if (ss) ss.disabled = false;

  showToast('🚪 ออกจากห้องออนไลน์เรียบร้อยแล้ว');
}

// เปิดหน้า Hub ออนไลน์
function openOnlineHub(mode = '1v1') {
  OnlineState.mode = mode;
  $('onlineView')?.classList.add('active');
  renderAvatarGrid();
}

document.addEventListener('DOMContentLoaded', () => {
  renderAvatarGrid();
});

// ส่งออกตัวแปรและฟังก์ชันทั้งหมด
window.OnlineState = OnlineState;
window.createOnlineRoom = createOnlineRoom;
window.joinOnlineRoom = joinOnlineRoom;
window.copyRoomCode = copyRoomCode;
window.leaveOnlineRoom = leaveOnlineRoom;
window.surrenderOnlineMatch = surrenderOnlineMatch;
window.banCharacterOnline = banCharacterOnline;
window.sendOnlineEmoji = sendOnlineEmoji;
window.selectMyAvatar = selectMyAvatar;
window.openOnlineHub = openOnlineHub;
window.startOnlineMatchByHost = startOnlineMatchByHost;
window.closeOnlineWinnerModal = closeOnlineWinnerModal;
