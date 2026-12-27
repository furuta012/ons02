// ===== ONS 2.1 P2P ONLINE ENGINE (MULTIPLAYER & MOBA BAN & BO SERIES) =====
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

function createOnlineRoom() {
  initPeer(() => {
    const code = generateRoomCode();
    OnlineState.roomCode = code;
    OnlineState.role = 'HOST';
    OnlineState.scores = { me: 0, opp: 0 };
    OnlineState.round = 1;

    const seriesSelect = $('onlineSeriesSelect');
    if (seriesSelect) OnlineState.series = seriesSelect.value || 'BO3';

    const nickInput = $('onlineNickname');
    OnlineState.myNick = (nickInput?.value.trim()) || 'Host Player';

    const display = $('roomCodeDisplay');
    const text = $('roomCodeText');
    if (display) display.style.display = 'block';
    if (text) text.textContent = code;

    // Host ฟังการเชื่อมต่อจาก Guest ด้วย ID รหัสห้อง
    const hostPeerId = `ONS21_${code}`;
    const hostPeer = new Peer(hostPeerId);
    
    hostPeer.on('open', () => {
      showToast('👑 สร้างห้องแล้ว! แชร์รหัสห้อง 6 ตัวนี้ให้เพื่อน');
    });

    hostPeer.on('connection', conn => {
      OnlineState.conn = conn;
      setupConnectionHandlers();
    });

    hostPeer.on('error', e => {
      if (e.type === 'unavailable-id') {
        createOnlineRoom(); // สุ่มรหัสใหม่หากซ้ำ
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

    // แลกเปลี่ยนข้อมูลผู้เล่นเริ่มต้น
    sendOnlinePacket({
      type: 'HELLO',
      nick: OnlineState.myNick,
      avatar: OnlineState.myAvatar,
      series: OnlineState.series,
      mode: OnlineState.mode
    });

    $('onlineRoomPanel')?.style.setProperty('display', 'block');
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
      }
      // จัดการกรณีชื่อซ้ำกัน (D9)
      if (OnlineState.myNick === OnlineState.oppNick) {
        if (OnlineState.role === 'GUEST') {
          OnlineState.myNick += ' (2)';
        } else {
          OnlineState.oppNick += ' (2)';
        }
      }
      updateOnlineStatusBar(true);
      showToast(`🎮 คู่แข่งของคุณ: ${OnlineState.oppNick} พร้อมแล้ว!`);
      break;

    case 'BAN_PICK_UPDATE':
      // ได้รับข้อมูลการแบนจากคู่แข่ง -> แสดงภาพการ์ดแบนสไตล์ MOBA
      if (msg.charId) {
        OnlineState.bannedIds.add(msg.charId);
        showMobaBanDisplay(msg.charId, msg.byNick || OnlineState.oppNick);
      }
      break;

    case 'SURRENDER':
      // คู่แข่งกดยอมแพ้
      handleSurrenderReceived(msg.byNick);
      break;

    case 'MATCH_SCORE_UPDATE':
      // อัปเดตคะแนนซีรีส์ Bo
      OnlineState.scores = msg.scores;
      OnlineState.round = msg.round;
      updateOnlineStatusBar(true);
      if (msg.seriesWinner) {
        showMegaOnlineWinnerModal(msg.seriesWinner);
      }
      break;

    case 'SELECT_FIGHTER':
      // ได้รับตัวละครที่คู่แข่งเลือก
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
        }
      }
      break;

    case 'START_ONLINE_CLASH':
      startBattle(false);
      break;
  }
}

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

  // ปิดหน้าจอแบนอัตโนมัติหลังผ่านไป 3.2 วินาที
  setTimeout(() => {
    if (typeof closeModal === 'function') closeModal(modal);
    else modal.classList.remove('active');
  }, 3200);
}

// สั่งแบนตัวละคร (ผู้เล่นสั่งเอง)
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

// ===== ระบบนับแต้มซีรีส์ BO (BO1, BO3, BO5, BO7, BO9, BO11) =====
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

  if (OnlineState.scores.me >= target) {
    winnerNick = OnlineState.myNick;
  } else if (OnlineState.scores.opp >= target) {
    winnerNick = OnlineState.oppNick;
  }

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

// ===== หน้าต่างผู้ชนะการแข่งขันออนไลน์ (MEGA WINNER) =====
function showMegaOnlineWinnerModal(winnerNick) {
  const m = $('onlineWinnerModal');
  const nickEl = $('owNickname');
  if (!m || !nickEl) return;

  nickEl.textContent = winnerNick;
  
  // เพิ่มปุ่มดูรายละเอียดเชิงลึกและปุ่มกลับห้อง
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

  showToast('🚪 ออกจากห้องออนไลน์เรียบร้อยแล้ว');
}

// เปิดหน้า Hub ออนไลน์
function openOnlineHub(mode = '1v1') {
  OnlineState.mode = mode;
  $('onlineView')?.classList.add('active');
}

// ส่งออกตัวแปรให้โปรเจกต์เรียกใช้งานได้
window.OnlineState = OnlineState;
window.createOnlineRoom = createOnlineRoom;
window.joinOnlineRoom = joinOnlineRoom;
window.leaveOnlineRoom = leaveOnlineRoom;
window.surrenderOnlineMatch = surrenderOnlineMatch;
window.banCharacterOnline = banCharacterOnline;
window.openOnlineHub = openOnlineHub;
window.closeOnlineWinnerModal = closeOnlineWinnerModal;
