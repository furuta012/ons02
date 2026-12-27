// ===== ANIME SFX ENGINE =====
    let soundEnabled = true, audioCtx = null;
    function toggleSound() {
      soundEnabled = !soundEnabled;
      const b = document.getElementById('btnSoundToggle');
      b.textContent = soundEnabled ? '🔊 เสียงอนิเมะ: เปิด' : '🔇 เสียงอนิเมะ: ปิด';
      b.classList.toggle('muted', !soundEnabled);
      if (!soundEnabled) currentVoiceAudio?.pause();
      try { localStorage.setItem('ons_sound', soundEnabled ? '1' : '0'); } catch (e) {}
    }
    const AnimeSFX = {
      play(type) {
        if (!soundEnabled) return;
        try {
          if (!audioCtx) { const AC = window.AudioContext || window.webkitAudioContext; if (AC) audioCtx = new AC(); }
          if (!audioCtx) return;
          if (audioCtx.state === 'suspended') audioCtx.resume();
          const now = audioCtx.currentTime;
          const tone = (f1, f2, dur, w='sine', v=0.14, d=0) => {
            const o = audioCtx.createOscillator(), g = audioCtx.createGain();
            o.type = w; o.frequency.setValueAtTime(f1, now+d);
            if (f2 !== f1) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), now+d+dur);
            g.gain.setValueAtTime(v, now+d); g.gain.exponentialRampToValueAtTime(0.001, now+d+dur);
            o.connect(g); g.connect(audioCtx.destination); o.start(now+d); o.stop(now+d+dur+0.02);
          };
          if (type === 'selectChar') { tone(520, 780, 0.09, 'triangle'); tone(880, 1040, 0.11, 'sine', 0.11, 0.06); }
          else if (type === 'randomRoll') [330,440,554,659,880].forEach((f,i)=>tone(f,f*1.05,0.07,'square',0.07,i*0.05));
          else if (type === 'powerUp') { tone(110, 480, 0.45, 'sawtooth', 0.09); tone(165, 720, 0.45, 'triangle', 0.08, 0.05); }
          else if (type === 'flashStep') tone(900, 180, 0.22, 'sine', 0.12);
          else if (type === 'clashImpact') { tone(160, 36, 0.45, 'sine', 0.28); tone(95, 28, 0.35, 'sawtooth', 0.16); }
          else if (type === 'victory') [523,659,784,1046].forEach((f,i)=>tone(f,f,i===3?0.36:0.13,'triangle',0.15,i*0.13));
          else if (type === 'draftRoundWin') { tone(587, 880, 0.12, 'triangle', 0.16, 0); tone(880, 1174, 0.22, 'sine', 0.16, 0.1); }
          else if (type === 'draftRoundLose') { tone(300, 190, 0.18, 'sawtooth', 0.14, 0); tone(190, 110, 0.28, 'sawtooth', 0.14, 0.16); }
          else if (type === 'scouterBeep') { tone(1480,1480,0.04,'square',0.06); tone(1960,1960,0.05,'square',0.06,0.05); }
        } catch(e){}
      }
    };

    // ===== CANON BATTLE HISTORY (APPROACH B) =====

    function findCanonMatchup(p1, p2) {
      const s1 = (p1.series||'').toLowerCase(), s2 = (p2.series||'').toLowerCase();
      const n1 = (p1.name||'').toLowerCase(), n2 = (p2.name||'').toLowerCase();
      for (const [wKey, lKey, serKey, reason] of CANON_MATCHUPS) {
          if (serKey === 'dragon ball' && wKey === 'gokuu' && lKey === 'freeza') {
  if (n1.includes('black') || n2.includes('black') || n1.includes('mui') || n2.includes('mui') || n1.includes('ego') || n2.includes('ego')) continue;
}
if (serKey === 'fate' && wKey === 'artoria' && lKey === 'gilgamesh') {
  if (n1.includes('ccc') || n2.includes('ccc') || n1.includes('mythic') || n2.includes('mythic')) continue;
}
        if (!s1.includes(serKey) || !s2.includes(serKey)) continue;
        if (n1.includes(wKey) && n2.includes(lKey)) return { winner: 1, reason };
        if (n2.includes(wKey) && n1.includes(lKey)) return { winner: 2, reason };
      }
      return null;
    }

    // ===== ONS 2.1 SCALE & GRADE SYSTEM =====
    const GRADE_LIST = ['F','E','D','C','B','B+','A','A+','S','S+','SS','SS+'];
    const GRADE_VAL = {}; GRADE_LIST.forEach((g,i)=> GRADE_VAL[g] = Math.round(((i+1)/12)*100));
    const MULT_RANK = { 'x1': 0, 'x10': 1, 'x100': 2, 'x1,000': 3, 'x10,000': 4, 'x100,000': 5, '∞': 6 };
    const MULT_ICON = { 'x1': '', 'x10': '● ', 'x100': '☆ ', 'x1,000': '★ ', 'x10,000': '👑 ', 'x100,000': '🔥 ', '∞': '✨ ' };

    function getScaleTier(ons) {
      if (ons < 0) return { mult: '∞', name: 'Prismatic', color: '#FFFFFF', text: '#0f172a' };
      if (ons <= 500) return { mult: 'x1', name: 'Silver', color: '#C0C0C0', text: '#0f172a' };
      if (ons <= 10000) return { mult: 'x10', name: 'Emerald', color: '#10B981', text: '#0f172a' };
      if (ons <= 35000) return { mult: 'x100', name: 'Azure', color: '#00BFFF', text: '#0f172a' };
      if (ons <= 350000) return { mult: 'x1,000', name: 'Violet', color: '#A855F7', text: '#ffffff' };
      if (ons <= 650000) return { mult: 'x10,000', name: 'Gold', color: '#F59E0B', text: '#0f172a' };
      return { mult: 'x100,000', name: 'Crimson', color: '#EF4444', text: '#ffffff' };
    }
    function getConGradeStyle(g) {
      const m = { 'F':'#64748b','E':'#94a3b8','D':'#34d399','C':'#10b981','B':'#2dd4bf','B+':'#38bdf8','A':'#00bfff','A+':'#60a5fa','S':'#a855f7','S+':'#f59e0b','SS':'#ef4444','SS+':'#ffffff' };
      return { color: m[g] || '#64748b', spin: g.includes('S') ? '5s' : '16s' };
    }
    function upgradeConGrade(g) { const idx = GRADE_LIST.indexOf(g); return idx >= 0 && idx < GRADE_LIST.length - 1 ? GRADE_LIST[idx + 1] : g; }

    // ===== WORLD-RULE ARENAS (ORIGINAL + 8 CONFIRMED NEW WORLDS INCLUDING BAKI) =====
    let activeWorldRuleMode = 'NEUTRAL';
    function getWorldRule(c) {
      if (!c || !c.series) return null;
      const s = c.series.toLowerCase();
      if (s.includes('no game no life')) return { id:'ngnl', shortName:'โลก No Game No Life', desc:'กฎ 10 ข้อห้ามใช้ความรุนแรง ตัดสินด้วยเกมล้วน ๆ (INT 100%)', scoreFn: x => GRADE_VAL[x.int]||50 };
      if (s.includes('classroom of the elite')) return { id:'cote', shortName:'โลก Classroom of the Elite', desc:'ระบบ S-System ตัดสินด้วยการสอบพิเศษและวางแผน (INT 75% + ทักษะแฝง 25%)', scoreFn: x => (GRADE_VAL[x.int]||50)*0.75 + ((x.spd+x.tec)/2)*0.25 };
      if (s.includes('death note')) return { id:'deathnote', shortName:'โลก Death Note', desc:'สงครามสืบสวนและกับดักสมุดมรณะ (INT 75% + CON 25%)', scoreFn: x => (GRADE_VAL[x.int]||50)*0.75 + (GRADE_VAL[x.con]||20)*0.25 };
      if (s.includes('yu-gi-oh')) return { id:'yugioh', shortName:'โลก Yu-Gi-Oh!', desc:'Shadow Game ตัดสินผ่านดูเอลและโชคชะตา (INT 60% + CON 40%)', scoreFn: x => (GRADE_VAL[x.int]||50)*0.60 + (GRADE_VAL[x.con]||20)*0.40 };
      if (s.includes('omniscient reader')) return { id:'orv', shortName:'โลก ORV (Star Stream)', desc:'ซีนาริโอบีบลดพลังดิบ เน้นแก้เกม (INT 45% + CON 35% + TEC 20%)', scoreFn: x => (GRADE_VAL[x.int]||50)*0.45 + (GRADE_VAL[x.con]||20)*0.35 + x.tec*0.20 };
      if (s.includes('sword art online')) return { id:'sao', shortName:'โลก Sword Art Online', desc:'ระบบเกม VRMMO (SPD 35% + TEC 35% + INT 30%)', scoreFn: x => x.spd*0.35 + x.tec*0.35 + (GRADE_VAL[x.int]||50)*0.30 };
      if (s.includes('frieren')) return { id:'frieren', shortName:'โลก Frieren (ดวลเวทมนตร์)', desc:'การดวลจอมเวทเน้นการอ่านมานา ลวงตา และวางแผนเวท (INT 45% + CON 35% + TEC 20%)', scoreFn: x => (GRADE_VAL[x.int]||50)*0.45 + (GRADE_VAL[x.con]||20)*0.35 + x.tec*0.20 };
      if (s.includes('fullmetal')) return { id:'fma', shortName:'โลก Fullmetal Alchemist', desc:'กฎการแลกเปลี่ยนที่เท่าเทียม เน้นความเข้าใจโครงสร้างสสาร (INT 45% + TEC 30% + CON 25%)', scoreFn: x => (GRADE_VAL[x.int]||50)*0.45 + x.tec*0.30 + (GRADE_VAL[x.con]||20)*0.25 };
      if (s.includes('hunter x hunter')) return { id:'hxh', shortName:'โลก Hunter x Hunter (ศึกเน็น)', desc:'ศึกเน็นเชิงกลยุทธ์ อ่านเงื่อนไขสัตย์สาบานและแก้ทาง (INT 40% + TEC 35% + CON 25%)', scoreFn: x => (GRADE_VAL[x.int]||50)*0.40 + x.tec*0.35 + (GRADE_VAL[x.con]||20)*0.25 };
      if (s.includes('blue lock') || s.includes('haikyuu')) return { id:'sports', shortName:'โลกกีฬา (Blue Lock / Haikyuu!!)', desc:'สนามแข่งขันกีฬา เน้นสปีด วิชั่นอ่านเกม และทักษะ (SPD 45% + INT 35% + TEC 20%)', scoreFn: x => x.spd*0.45 + (GRADE_VAL[x.int]||50)*0.35 + x.tec*0.20 };
      if (s.includes('jojo')) return { id:'jojo', shortName:'โลก JoJo (ศึกสแตนด์)', desc:'การดวลสแตนด์ที่ต้องไขปริศนาความสามารถและชิงจังหวะ (CON 45% + INT 35% + SPD 20%)', scoreFn: x => (GRADE_VAL[x.con]||20)*0.45 + (GRADE_VAL[x.int]||50)*0.35 + x.spd*0.20 };
      if (s.includes('jujutsu')) return { id:'jjk', shortName:'โลก Jujutsu Kaisen (อาณาเขต)', desc:'การปะทะไสยเวท การกางอาณาเขต และไหวพริบการเปิดเผยเงื่อนไข (CON 40% + INT 30% + TEC 30%)', scoreFn: x => (GRADE_VAL[x.con]||20)*0.40 + (GRADE_VAL[x.int]||50)*0.30 + x.tec*0.30 };
      if (s.includes('fate')) return { id:'fate', shortName:'โลก Fate (สงครามจอกศักดิ์สิทธิ์)', desc:'สงครามสืบหานามแท้ แก้ทางโฮกุ และเชิงยุทธ์วีรชน (CON 40% + INT 35% + TEC 25%)', scoreFn: x => (GRADE_VAL[x.con]||20)*0.40 + (GRADE_VAL[x.int]||50)*0.35 + x.tec*0.25 };
      if (s.includes('baki') || s.includes('kengan')) return { id:'baki', shortName:'โลก Baki (สังเวียนใต้ดินโตเกียวโดม)', desc:'สังเวียนมือเปล่าไร้พลังพิเศษ (ไม่ใช้ INT และ CON) วัดพละกำลังและเชิงมวยล้วน ๆ (STR 35% + TEC 30% + DUR 20% + ATK 15%)', scoreFn: x => x.str*0.35 + x.tec*0.30 + x.dur*0.20 + x.atk*0.15 };
      return null;
    }

    function renderWorldRuleBar(p1, p2) {
      const bar = document.getElementById('worldRuleBar'), r1 = getWorldRule(p1), r2 = getWorldRule(p2);
      if (!r1 && !r2) { bar.classList.remove('active'); bar.innerHTML = ''; return; }
      const same = r1 && r2 && r1.id === r2.id;
      const active = activeWorldRuleMode === 'P1' ? r1 : (activeWorldRuleMode === 'P2' ? r2 : null);
      let btns = `<button class="world-rule-btn ${activeWorldRuleMode==='NEUTRAL'?'active':''}" onclick="setWorldRuleMode('NEUTRAL')">⚔️ สนามกลางปกติ (ONS 2.1)</button>`;
      if (r1) btns += `<button class="world-rule-btn ${activeWorldRuleMode==='P1'?'active':''}" onclick="setWorldRuleMode('P1')">🌐 ${r1.shortName}</button>`;
      if (r2 && !same) btns += `<button class="world-rule-btn ${activeWorldRuleMode==='P2'?'active':''}" onclick="setWorldRuleMode('P2')">🌐 ${r2.shortName}</button>`;
      bar.innerHTML = `<div style="font-size:13px;font-weight:800;color:#7dd3fc;">🌐 เลือกโลกที่จะใช้ประลอง (World-Rule Arena):</div><div class="world-rule-btns">${btns}</div>${active?`<div class="world-rule-desc"><strong>กติกา${active.shortName}:</strong> ${active.desc}</div>`:''}`;
      bar.classList.add('active');
    }
    function setWorldRuleMode(m) { AnimeSFX.play('selectChar'); activeWorldRuleMode = m; if (selectedP1 && selectedP2) showResults(selectedP1, selectedP2, false); }

    // ===== 5 ANIME EMBLEM AUGMENTS (OPTION A: INLINE SVG) =====
    const DRAFT_AUGMENTS = [
      { id: 'wings', name: 'Wings of Freedom', series: 'Attack on Titan', desc: 'ตราปีกแห่งอิสรภาพ: แอบเปิดดูตำแหน่งตัวละครของบอทได้ 2 ช่อง ในช่วงจัดเรียงลำดับ', svg: `<svg viewBox="0 0 64 64"><path d="M32 6 L52 14 L48 42 L32 58 L16 42 L12 14 Z" fill="#1e293b" stroke="#94a3b8" stroke-width="2.5"/><path d="M30 14 C18 16 14 28 20 42 C24 36 27 32 30 30 Z" fill="#f8fafc"/><path d="M34 14 C46 16 50 28 44 42 C40 36 37 32 34 30 Z" fill="#38bdf8"/></svg>` },
      { id: 'merry', name: "Going Merry's Voyage", series: 'One Piece', desc: 'สัญลักษณ์เรือแมรี่ / หมวกฟาง: เพิ่มโควตา Reroll เป็น 4 ครั้ง ในเกมนี้', svg: `<svg viewBox="0 0 64 64"><ellipse cx="32" cy="36" rx="26" ry="9" fill="#f59e0b" stroke="#fde047" stroke-width="2"/><path d="M16 34 C16 18 48 18 48 34 Z" fill="#fbbf24" stroke="#fde047" stroke-width="2"/><rect x="16" y="29" width="32" height="5" fill="#dc2626"/></svg>` },
      { id: 'arrow', name: 'Stand Arrow', series: "JoJo's Bizarre Adventure", desc: 'ศรธนูปลุกพลังสแตนด์: อัปเกรด CON ของตัวละครในทีม 1 ตัวขึ้น +1 ขั้นในช่วงจัดลำดับ', svg: `<svg viewBox="0 0 64 64"><line x1="12" y1="52" x2="46" y2="18" stroke="#f59e0b" stroke-width="5" stroke-linecap="round"/><polygon points="54,10 34,14 50,30" fill="#fde047" stroke="#b45309" stroke-width="2"/><circle cx="38" cy="26" r="4" fill="#a855f7"/></svg>` },
      { id: 'drill', name: 'Core Drill', series: 'Gurren Lagann', desc: 'สว่านแกนกลางกูเร็นดัน: หากตัวละครฝั่งเราที่สเกลต่ำกว่าชนะบอทได้ รับ +2 แต้ม ทันที!', svg: `<svg viewBox="0 0 64 64"><polygon points="32,58 18,16 46,16" fill="#22c55e" stroke="#fde047" stroke-width="2.2"/><line x1="20" y1="24" x2="44" y2="28" stroke="#fef08a" stroke-width="2.5"/><rect x="24" y="8" width="16" height="8" rx="3" fill="#f59e0b"/></svg>` },
      { id: 'king', name: "Blank's King Piece", series: 'No Game No Life', desc: 'หมากรุกตัวราชา: เพิ่มสนามประลองกฎโลกปัญญาอีก 1 คู่ (รวมเป็น 2 คู่ในเกมนี้)', svg: `<svg viewBox="0 0 64 64"><line x1="32" y1="6" x2="32" y2="18" stroke="#f472b6" stroke-width="4"/><line x1="26" y1="12" x2="38" y2="12" stroke="#f472b6" stroke-width="4"/><path d="M22 20 L42 20 L38 44 L26 44 Z" fill="#ec4899" stroke="#fde047" stroke-width="2"/><rect x="16" y="46" width="32" height="10" rx="4" fill="#db2777" stroke="#fde047" stroke-width="2"/></svg>` }
    ];

    const SPECIAL_DRAFT_ARENAS = [
      { id: 'ngnl', name: 'โลก No Game No Life (วัด INT 100%)', scoreFn: x => GRADE_VAL[x.int] || 50 },
      { id: 'cote', name: 'โลก Classroom of the Elite (วัด INT 75% + ทักษะ 25%)', scoreFn: x => (GRADE_VAL[x.int]||50)*0.75 + ((x.spd+x.tec)/2)*0.25 },
      { id: 'deathnote', name: 'โลก Death Note (วัด INT 75% + CON 25%)', scoreFn: x => (GRADE_VAL[x.int]||50)*0.75 + (GRADE_VAL[x.con]||20)*0.25 },
      { id: 'baki', name: 'โลก Baki (สังเวียนใต้ดิน ไม่ใช้ INT/CON)', scoreFn: x => x.str*0.35 + x.tec*0.30 + x.dur*0.20 + x.atk*0.15 }
    ];

    // ===== FULL ~740-CHARACTER DATABASE =====
    const FEAT_STAT_OVERRIDES = {
      "Arisu Sakayanagi": { ons: 12, atk: 8, dur: 10, spd: 8, str: 8, tec: 15 },
      "Sora & Shiro": { ons: 14, atk: 12, dur: 14, spd: 18, str: 10, tec: 25 },
      "Senkuu Ishigami": { ons: 18, atk: 14, dur: 22, spd: 24, str: 14, tec: 28 },
      "King": { ons: 15, atk: 12, dur: 18, spd: 20, str: 14, tec: 12 },
      "Light Yagami": { ons: 24, atk: 20, dur: 24, spd: 28, str: 20, tec: 34 },
      "L Lawliet": { ons: 32, atk: 32, dur: 30, spd: 40, str: 28, tec: 52 },
      "Lelouch Lamperouge": { ons: 24, atk: 16, dur: 18, spd: 22, str: 16, tec: 32 },
      "Johan Liebert": { ons: 28, atk: 26, dur: 30, spd: 34, str: 26, tec: 48 },
      "Baku Madarame": { ons: 26, atk: 22, dur: 24, spd: 30, str: 20, tec: 42 },
      "Subaru Natsuki": { ons: 34, atk: 24, dur: 32, spd: 36, str: 28, tec: 40 },
      "Conan Edogawa": { ons: 38, atk: 26, dur: 30, spd: 42, str: 20, tec: 58 },
      "Crayon Shin-chan": { ons: 10, atk: 10, dur: 16, spd: 22, str: 10, tec: 18 },
      "Mumen Rider": { ons: 32, atk: 26, dur: 46, spd: 34, str: 28, tec: 42 },
      "Historia Reiss": { ons: 28, atk: 22, dur: 26, spd: 34, str: 22, tec: 38 },
      "Kikyo Kushida": { ons: 24, atk: 22, dur: 26, spd: 30, str: 22, tec: 28 },
      "Kei Karuizawa": { ons: 18, atk: 16, dur: 22, spd: 24, str: 16, tec: 20 },
      "Honami Ichinose": { ons: 22, atk: 20, dur: 24, spd: 28, str: 20, tec: 26 },
      "Hiyori Shiina": { ons: 15, atk: 14, dur: 18, spd: 20, str: 14, tec: 18 },
      "Rachel": { ons: 25, atk: 18, dur: 22, spd: 24, str: 18, tec: 30 }
    };





    function hashNum(s) { let h = 2166136261; for (let i=0;i<s.length;i++) { h^=s.charCodeAt(i); h=Math.imul(h,16777619); } return Math.abs(h); }
    const CHARACTERS = []; let idC = 1;
    CORE_CHARACTERS.forEach(r => {
      const ov = FEAT_STAT_OVERRIDES[r[0]] || {};
      const ons = ov.ons !== undefined ? ov.ons : r[3];
      const atk = ov.atk !== undefined ? ov.atk : r[7], dur = ov.dur !== undefined ? ov.dur : r[8], spd = ov.spd !== undefined ? ov.spd : r[9], str = ov.str !== undefined ? ov.str : r[10];
      const tec = ov.tec !== undefined ? ov.tec : (ons < 0 ? 100 : Math.max(12, Math.min(99, Math.round(atk*0.35 + spd*0.35 + (GRADE_VAL[r[4]]||50)*0.3))));
      CHARACTERS.push({ id: idC++, name: r[0], series: r[1], media: r[2], ons, int: r[4], con: r[5], tag: r[6], atk, dur, spd, str, tec });
    });
    EXTRA_ROSTER.forEach(g => {
      const [series, media, baseOns, intG, conG, tag, names] = g;
      names.forEach(name => {
        const ov = FEAT_STAT_OVERRIDES[name] || {};
        const h = hashNum(name+series);
        const ons = ov.ons !== undefined ? ov.ons : Math.max(12, Math.min(980000, Math.round(baseOns * (0.55 + (h%90)/100))));
        const atk = ov.atk !== undefined ? ov.atk : (baseOns<=250?38:56)+(h%36);
        const dur = ov.dur !== undefined ? ov.dur : (baseOns<=250?38:56)+((h>>3)%36);
        const spd = ov.spd !== undefined ? ov.spd : (baseOns<=250?38:56)+((h>>6)%36);
        const str = ov.str !== undefined ? ov.str : (baseOns<=250?38:56)+((h>>9)%36);
        const tec = ov.tec !== undefined ? ov.tec : Math.max(12, Math.min(99, Math.round(atk*0.35 + spd*0.35 + (GRADE_VAL[intG]||50)*0.3)));
        CHARACTERS.push({ id: idC++, name, series, media, ons, int: intG, con: conG, tag, atk, dur, spd, str, tec });
      });
    });

    // ===== PORTRAIT & IMAGE CACHE =====
    const IMG_CACHE_KEY = 'ons2_char_img_cache_v2';
    let IMAGE_CACHE = {};
    try { const s = localStorage.getItem(IMG_CACHE_KEY); if (s) IMAGE_CACHE = JSON.parse(s); } catch(e){}
    function saveImageCache() { try { localStorage.setItem(IMG_CACHE_KEY, JSON.stringify(IMAGE_CACHE)); } catch(e){} }
    function getInitials(n) { const p = n.replace(/\(.*?\)/g,'').trim().split(/\s+/); return p.length===1 ? p[0].slice(0,2).toUpperCase() : (p[0][0]+p[p.length-1][0]).toUpperCase(); }
    function createPortraitSVG(c) {
      const t = getScaleTier(c.ons), h = hashNum(c.name);
      return `<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg"><rect width="120" height="120" fill="hsl(${h%360},48%,18%)"/><circle cx="60" cy="44" r="18" fill="#0f172a" stroke="${t.color}" stroke-width="2.2"/><path d="M26 112 C28 80 42 70 60 70 C78 70 92 80 94 112 Z" fill="#0f172a" stroke="${t.color}" stroke-width="2.2"/><text x="60" y="50" text-anchor="middle" fill="#f8fafc" font-size="14" font-weight="900" font-family="sans-serif">${getInitials(c.name)}</text></svg>`;
    }
    function renderPortraitHTML(c, eager = false) {
      const u = IMAGE_CACHE[c.id], svg = createPortraitSVG(c);
      const loadMode = eager ? 'eager' : 'lazy';
      if (u && u !== 'NONE') return `<div class="portrait-layer">${svg}<img class="img-fade" src="${u}" alt="${c.name.replace(/"/g,'&quot;')}" loading="${loadMode}" decoding="async" referrerpolicy="no-referrer" onload="this.classList.add('loaded')" onerror="console.warn('รูปโหลดไม่ขึ้น:', this.alt, this.src); this.remove();"></div>`;
      return `<div class="portrait-layer">${svg}</div>`;
    }

    // ===== MASSIVELY EXPANDED PLAIN-LANGUAGE SIGNATURE ABILITIES (UP TO 4 PER CHARACTER + SMART SERIES ENGINE) =====




    function getSignatureAbilities(c) {
      if (CUSTOM_ABILITIES[c.name]) return CUSTOM_ABILITIES[c.name];
      const list = (c.tag || '').split(/[\/&]/).map(s=>s.trim()).filter(Boolean).slice(0,2);
      list.push(`ทักษะต่อสู้ TEC ${c.tec}/100`);
      if (c.con !== 'F') list.push(`พลังพิเศษ CON ระดับ ${c.con}`);
      return list.slice(0, 4);
    }
    function getAbilityExplanation(ab, c) {
      if (ABILITY_EXPLANATIONS[ab]) return ABILITY_EXPLANATIONS[ab];
      if (ab.includes('(') && ab.includes(')')) {
        const namePart = ab.slice(0, ab.indexOf('(')).trim();
        const inner = ab.slice(ab.indexOf('(')+1, ab.lastIndexOf(')')).trim();
        return `${namePart}: ${inner} — ช่วยให้ ${c.name} พลิกเกมและควบคุมจังหวะในการต่อสู้ได้`;
      }
      if (ab.startsWith('ทักษะต่อสู้ TEC')) return c.tec >= 75 ? `ชำนาญเชิงยุทธ์ อ่านจังหวะหลบหลีกและสวนกลับศัตรูได้อย่างแม่นยำ (TEC ${c.tec}/100)` : `มีทักษะการต่อสู้ระดับ ${c.tec}/100 มักอาศัยไหวพริบหรือพลังพิเศษอื่นช่วยเสริม`;
      if (ab.startsWith('พลังพิเศษ CON')) return `ครอบครองพลังพิเศษหรือกฎเฉพาะตัวระดับ ${c.con} ที่ช่วยสร้างความได้เปรียบเหนือคู่ต่อสู้ในสถานการณ์คับขัน`;
      const low = (ab + ' ' + c.series).toLowerCase();
      if (low.includes('haki') || low.includes('grand line')) return `ใช้พลังฮาคิเสริมความแข็งแกร่งให้การโจมตีและป้องกัน พร้อมอ่านการเคลื่อนไหวของคู่ต่อสู้ในศึกแกรนด์ไลน์`;
      if (low.includes('god ki') || low.includes('z-fighter') || low.includes('dragon ball')) return `ปลดปล่อยพลังคิระดับสูง เพิ่มความเร็ว แรงปะทะ และยิงลำแสงพลังงานทำลายล้างได้ในพริบตา`;
      if (low.includes('shinobi') || low.includes('chakra') || low.includes('naruto')) return `ผสานคาถานินจาและจักระในการลวงตา โจมตีระยะไกล และชิงจังหวะปิดฉากศัตรู`;
      if (low.includes('soul reaper') || low.includes('reiatsu') || low.includes('bleach')) return `ใช้แรงดันวิญญาณ (เรอัตสึ) และเพลงดาบฟันวิญญาณในการกดดันและฟันโจมตีเป้าหมายอย่างรุนแรง`;
      if (low.includes('cursed') || low.includes('jujutsu')) return `ควบคุมพลังไสยเวทและอาคมเฉพาะตัวเพื่อโจมตี ป้องกัน หรือชิงความได้เปรียบในระยะประชิด`;
      if (low.includes('breathing') || low.includes('demon slayer')) return `ใช้เทคนิคปราณควบคุมลมหายใจเพื่อเร่งความเร็วและแรงฟันดาบให้เหนือขีดจำกัดมนุษย์`;
      if (low.includes('titan') || low.includes('odm')) return `ใช้พลังไททันหรืออุปกรณ์เคลื่อนย้าย 3 มิติพุ่งโจมตีด้วยความเร็วและแรงปะทะมหาศาล`;
      if (low.includes('quirk') || low.includes('hero')) return `ประยุกต์ใช้อัตลักษณ์เฉพาะตัวในการโจมตี ป้องกัน และควบคุมพื้นที่สนามรบ`;
      if (low.includes('nen') || low.includes('hunter')) return `ใช้พลังเน็นพลิกแพลงตามเงื่อนไขและกลยุทธ์เพื่อดักทางและเอาชนะคู่ต่อสู้`;
      if (low.includes('stand') || low.includes('jojo')) return `เรียกร่างสแตนด์ที่มีความสามารถเฉพาะตัวออกมาโจมตี ป้องกัน และสร้างเงื่อนไขพลิกเกม`;
      if (low.includes('magic') || low.includes('grimoire') || low.includes('mage')) return `ร่ายเวทมนตร์เฉพาะสายเพื่อโจมตีเป็นวงกว้าง สร้างบาเรียป้องกัน หรือสนับสนุนการต่อสู้`;
      if (low.includes('shinsu') || low.includes('ranker')) return `ควบคุมพลังน้ำศักดิ์สิทธิ์ (ชินซู) ในการยิงโจมตี เสริมพลังกาย และกดดันศัตรูทั่วสนาม`;
      if (low.includes('murim') || low.includes('martial') || low.includes('lookism')) return `ใช้เพลงหมัดหรือเพลงดาบขั้นสูงผสานกำลังภายในและปฏิกิริยาตอบสนองที่เฉียบขาด`;
      if (low.includes('shadow') || low.includes('solo leveling')) return `ใช้พลังฮันเตอร์แรงก์สูงในการเคลื่อนที่ความเร็วสูงและโจมตีปิดฉากศัตรูอย่างเฉียบขาด`;
      if (low.includes('heroic spirit') || low.includes('fate')) return `ใช้ทักษะวีรชนและศาสตราวุธโฮกุที่มีคุณสมบัติพิเศษเหนืออาวุธทั่วไปในการตัดสินผลแพ้ชนะ`;
      return `${c.name} ใช้ความสามารถ "${ab}" เป็นอาวุธหลักในการโจมตี ป้องกัน และชิงจังหวะเอาชนะคู่ต่อสู้`;
    }

    // ===== 1v1 STATE, EVALUATION & CHARTS =====
    let activeSlot = 1, selectedP1 = null, selectedP2 = null, currentMedia = 'ALL', searchQuery = '', guessMode = false, userGuess = null;
    document.getElementById('dbCountBadge').textContent = `ฐานข้อมูล: ${CHARACTERS.length} ตัวละคร`;

    function setActiveSlot(s) { activeSlot = s; document.getElementById('slotP1').classList.toggle('active-pick', s===1); document.getElementById('slotP2').classList.toggle('active-pick', s===2); }
    function resetGuessMode() { guessMode = false; userGuess = null; document.getElementById('guessPanel').classList.remove('active'); ['btnGuessP1','btnGuessDraw','btnGuessP2'].forEach(id=>{const e=document.getElementById(id); if(e) e.classList.remove('picked');}); }
    function randomGuessMatchup() {
      AnimeSFX.play('randomRoll');
      const list = CHARACTERS.filter(c => c.ons > 0);
      const c1 = list[Math.floor(Math.random()*list.length)], r1 = MULT_RANK[getScaleTier(c1.ons).mult] || 0;
      let cand = list.filter(c => c.id!==c1.id && c.ons!==c1.ons && (MULT_RANK[getScaleTier(c.ons).mult]||0)===r1);
      if (!cand.length) cand = list.filter(c => c.id!==c1.id && c.ons!==c1.ons && Math.abs((MULT_RANK[getScaleTier(c.ons).mult]||0)-r1)<=1);
      const c2 = cand[Math.floor(Math.random()*cand.length)];
      selectedP1 = c1; selectedP2 = c2; renderSlot(1, c1); renderSlot(2, c2);
      guessMode = true; userGuess = null;
      document.getElementById('btnGuessP1').textContent = `ทายฝั่งซ้าย (P1): ${c1.name}`;
      document.getElementById('btnGuessP2').textContent = `ทายฝั่งขวา (P2): ${c2.name}`;
      ['btnGuessP1','btnGuessDraw','btnGuessP2'].forEach(id=>document.getElementById(id).classList.remove('picked'));
      document.getElementById('guessPanel').classList.add('active');
      document.getElementById('btnStartBattle').classList.add('hidden');
      updateFloatingDock(); renderRoster();
    }
    function pickGuess(side) { AnimeSFX.play('selectChar'); userGuess = side; ['btnGuessP1','btnGuessDraw','btnGuessP2'].forEach((id,i)=>document.getElementById(id).classList.toggle('picked', (i===0&&side===1)||(i===1&&side===0)||(i===2&&side===2))); document.getElementById('btnStartBattle').classList.remove('hidden'); updateFloatingDock(); }
    function updateFloatingDock() {
      const d = document.getElementById('floatingBattleDock');
      const ready = selectedP1 && selectedP2 && (!guessMode || userGuess !== null) && document.getElementById('selectionView').style.display !== 'none';
      if (ready) { document.getElementById('floatingDockNames').textContent = `${selectedP1.name} VS ${selectedP2.name}`; d.classList.add('visible'); }
      else d.classList.remove('visible');
    }
    function openRosterModal(slot) {
      slot = (slot === 'P1' || slot === 1 || slot === '1') ? 1 : 2;
      AnimeSFX.play('scouterBeep');
      setActiveSlot(slot);
      rosterLimit = 80;
document.getElementById('rosterModalTitle').textContent = slot === 1 ? '🔴 เลือกนักสู้ฝั่งซ้าย (PLAYER 1)' : '🔵 เลือกนักสู้ฝั่งขวา (PLAYER 2)';
      document.getElementById('rosterModal').classList.add('active');
      renderRoster();
      setTimeout(() => document.getElementById('searchInput').focus(), 60);
    }
    function closeRosterModal() { document.getElementById('rosterModal').classList.remove('active'); }
    document.addEventListener('keydown', e => { if (e.key === 'Escape') closeRosterModal(); });
    const CHARACTER_VOICES = {
  "Rimuru Tempest (EOS / Ultimate Slime)": "./voices/rimuru.mp3",
  "Rimuru Tempest (Awakened Demon Lord)": "./voices/rimuru.mp3",
  "Satoru Gojou": "./voices/gojo.mp3",
  "Saitama": "./voices/saitama.mp3",
  "Gokuu Son (MUI)": "./voices/goku.mp3",
  "Monkey D. Luffy (Gear 5)": "./voices/luffy.mp3",
  "Kiyotaka Ayanokouji": "./voices/ayanokouji.mp3"
};

// ตัวแปรควบคุมการเล่นเสียงเพื่อไม่ให้เสียงทับซ้อนกัน
let currentVoiceAudio = null;

function playCharacterVoice(charName) {
  if (!soundEnabled) return; // ถ้าปิดเสียงระบบอยู่จะไม่เล่น
  
  const voiceUrl = CHARACTER_VOICES[charName];
  if (!voiceUrl) return false; // ถ้าตัวนี้ไม่มีเสียงเฉพาะ ให้คืนค่า false

  try {
    // หยุดเสียงเดิมที่กำลังพูดอยู่ก่อนหน้า
    if (currentVoiceAudio) {
      currentVoiceAudio.pause();
      currentVoiceAudio.currentTime = 0;
    }

    currentVoiceAudio = new Audio(voiceUrl + '?v=2');
    currentVoiceAudio.volume = 0.85; // ปรับระดับเสียง (0.0 - 1.0)
    currentVoiceAudio.play().catch(e => {
      console.log('เสียงเล่นไม่ได้:', e);
      if (e.name !== 'AbortError') AnimeSFX.play('selectChar'); // ไฟล์เสียงหาย ให้ใช้เสียงเดิม
    });
    return true;
  } catch (e) {
    return false;
  }
}
    function selectCharacter(id) {
  const c = CHARACTERS.find(x => x.id === id); 
  if (!c) return;

  // ลองเล่นเสียงพากย์เฉพาะตัวละครก่อน
  const hasVoice = playCharacterVoice(c.name);
  
  // ถ้าไม่มีเสียงพากย์เฉพาะตัว ให้เล่นเสียงบี๊บเอฟเฟกต์เดิม
  if (!hasVoice) {
    AnimeSFX.play('selectChar');
  }

  resetGuessMode();

  if (activeSlot === 1) { 
    selectedP1 = c; 
    renderSlot(1, c); 
    if (!selectedP2) setActiveSlot(2); 
  } else { 
    selectedP2 = c; 
    renderSlot(2, c); 
    if (!selectedP1) setActiveSlot(1); 
  }

  document.getElementById('btnStartBattle').classList.toggle('hidden', !(selectedP1 && selectedP2));
  closeRosterModal();
  updateFloatingDock(); 
  renderRoster();
}
    function renderSlot(slot, c) {
      document.getElementById(`p${slot}Portrait`).innerHTML = renderPortraitHTML(c, true);
      document.getElementById(`p${slot}MediaTag`).textContent = c.media;
      document.getElementById(`p${slot}Info`).innerHTML = `<div class="tk-bar-primary">${c.name}</div><div class="tk-bar-secondary">${c.series} • คลิกเพื่อเปลี่ยนตัว</div>`;
    }
    function renderRoster() {
      const q = searchQuery.trim().toLowerCase();
      const list = CHARACTERS.filter(c => (currentMedia==='ALL'||c.media===currentMedia) && (!q || c.name.toLowerCase().includes(q) || c.series.toLowerCase().includes(q)));
      document.getElementById('rosterGrid').innerHTML = list.slice(0, rosterLimit).map(c => `<div class="char-card ${selectedP1&&selectedP1.id===c.id?'selected-p1':''} ${selectedP2&&selectedP2.id===c.id?'selected-p2':''}" onclick="selectCharacter(${c.id})"><div class="mini-avatar">${renderPortraitHTML(c)}</div><div class="char-card-text"><div class="char-card-name">${c.name}</div><div class="char-card-series">${c.series} • ${c.media}</div></div></div>`).join('');
      if (list.length > rosterLimit) document.getElementById('rosterGrid').insertAdjacentHTML('beforeend', `<button class="btn-secondary" style="grid-column:1/-1" onclick="rosterLimit+=80;renderRoster()">แสดงเพิ่ม (เหลือ ${list.length - rosterLimit} ตัว)</button>`);
    }
    let rosterLimit = 80;
    document.getElementById('searchInput').addEventListener('input', e => { searchQuery = e.target.value; rosterLimit = 80; renderRoster(); });
    document.getElementById('mediaFilters').addEventListener('click', e => {
      const b = e.target.closest('.filter-btn'); if (!b) return;
      document.querySelectorAll('.filter-btn').forEach(x=>x.classList.remove('active')); b.classList.add('active');
      currentMedia = b.dataset.media; rosterLimit = 80; renderRoster();
    });

    function evaluateWinner(p1, p2) {
      const canon = findCanonMatchup(p1, p2);
      if (canon) { const winC = canon.winner===1?p1:p2; return { winner: canon.winner, isCanon: true, title: `📜 ผู้ชนะตามต้นฉบับ: ${winC.name}`, reason: canon.reason }; }
      if (p1.ons < 0 && p2.ons < 0) return { winner: 0, title: "เสมอ — ไม่สามารถประเมินได้ทั้งคู่", reason: "ระดับ Creator-Adjacent ทั้งคู่" };
      if (p1.ons < 0) return { winner: 1, title: `🏆 ผู้ชนะ: ${p1.name}`, reason: "ระดับ ∞ Prismatic" };
      if (p2.ons < 0) return { winner: 2, title: `🏆 ผู้ชนะ: ${p2.name}`, reason: "ระดับ ∞ Prismatic" };
      if ((p1.con !== 'F') !== (p2.con !== 'F')) {
        const conU = p1.con !== 'F' ? p1 : p2, noU = p1.con !== 'F' ? p2 : p1, side = p1.con !== 'F' ? 1 : 2;
        if (noU.ons <= 500 && conU.ons <= 500) return { winner: side, title: `🏆 ผู้ชนะ (CON Advantage): ${conU.name}`, reason: `ค่าพลังพื้นฐานทั้งคู่สูสีกันในขอบเขตมนุษย์ (${conU.ons} vs ${noU.ons}) แต่ ${conU.name} มีพลังพิเศษ CON ${conU.con} จึงได้เปรียบและชนะไป` };
      }
      if (p1.ons === p2.ons) return { winner: 0, title: "🤝 เสมอกัน!", reason: `คะแนน ONS 2.1 เท่ากันที่ ${p1.ons.toLocaleString()}` };
      const w = p1.ons > p2.ons ? 1 : 2, winC = w===1?p1:p2, loseC = w===1?p2:p1;
      return { winner: w, title: `🏆 ผู้ชนะ: ${winC.name}`, reason: `เหนือกว่าด้วยคะแนน ONS 2.1 ที่ ${winC.ons.toLocaleString()} ต่อ ${loseC.ons.toLocaleString()}` };
    }

    function getPhysicalAxisTier(c, val) { return c.ons < 0 ? getScaleTier(-1) : getScaleTier(Math.max(1, Math.min(1000000, Math.round(c.ons * Math.pow(Math.max(10, val) / 72, 2.2))))); }
    function getCharAxes(c) {
      const intTier = getScaleTier(c.int==='SS+'?-1:(c.int==='SS'?700000:(c.int==='S+'?400000:(c.int==='S'?50000:(c.int.startsWith('A')?15000:1000)))));
      return [
        { key:'ATK', val:c.atk, tier:getPhysicalAxisTier(c, c.atk) },
        { key:'DUR', val:c.dur, tier:getPhysicalAxisTier(c, c.dur) },
        { key:'SPD', val:c.spd, tier:getPhysicalAxisTier(c, c.spd) },
        { key:'STR', val:c.str, tier:getPhysicalAxisTier(c, c.str) },
        { key:'TEC', val:c.tec, tier:getPhysicalAxisTier(c, c.tec) },
        { key:'INT', val:GRADE_VAL[c.int]||50, tier:intTier }
      ];
    }

    function createHexagonRadarSVG(c) {
      const overallTier = getScaleTier(c.ons), stats = getCharAxes(c), maxRank = Math.max(...stats.map(s=>MULT_RANK[s.tier.mult]||0));
      const cx=150, cy=150, R=96, pt=(i,r)=>{const a=(-90+i*60)*Math.PI/180; return [cx+R*r*Math.cos(a), cy+R*r*Math.sin(a)];};
      const grid = [0.25,0.5,0.75,1].map((r,idx)=>`<polygon points="${stats.map((_,i)=>pt(i,r).join(',')).join(' ')}" fill="${idx===3?'rgba(15,23,42,0.82)':'none'}" stroke="rgba(148,163,184,${idx===3?0.45:0.2})" stroke-dasharray="${idx===3?'':'3 3'}"/>`).join('');
      const pts = stats.map((s,i)=>pt(i, Math.max(0.12, s.val/100)));
      let sectors = '', axes = '', dots = '';
      stats.forEach((s, i) => {
        const rank = MULT_RANK[s.tier.mult]||0, isHigh = rank>0, isTop = rank===maxRank && maxRank>0;
        const prev = pts[(i+5)%6], curr = pts[i], next = pts[(i+1)%6];
        const m1 = [(prev[0]+curr[0])/2,(prev[1]+curr[1])/2], m2 = [(curr[0]+next[0])/2,(curr[1]+next[1])/2];
        sectors += `<polygon points="${cx},${cy} ${m1[0]},${m1[1]} ${curr[0]},${curr[1]} ${m2[0]},${m2[1]}" fill="${s.tier.color}" fill-opacity="${isTop?0.55:(isHigh?0.36:0.20)}" stroke="${s.tier.color}" stroke-width="${isTop?2.5:1.4}"/>`;
        const [x2,y2]=pt(i,1), [lx,ly]=pt(i,1.27);
        axes += `<line x1="${cx}" y1="${cy}" x2="${x2}" y2="${y2}" stroke="${s.tier.color}" stroke-opacity="${isTop?0.85:0.38}" stroke-width="${isTop?2:1.1}"/>`;
        const badgeText = `${MULT_ICON[s.tier.mult]||''}${s.tier.mult}`;
        if (isHigh) {
          const bw = Math.max(42, badgeText.length*6.5+10);
          axes += `<text x="${lx}" y="${ly-6}" text-anchor="middle" fill="#f8fafc" font-size="10.5" font-weight="900">${s.key} ${s.val}</text><rect x="${lx-bw/2}" y="${ly+1}" width="${bw}" height="15" rx="7.5" fill="${s.tier.color}" fill-opacity="${isTop?0.95:0.78}" stroke="#fff" stroke-opacity="${isTop?0.85:0.3}"/><text x="${lx}" y="${ly+11.5}" text-anchor="middle" fill="${s.tier.text}" font-size="9" font-weight="900">${badgeText}</text>`;
        } else {
          axes += `<text x="${lx}" y="${ly-5}" text-anchor="middle" fill="#e2e8f0" font-size="10.5" font-weight="800">${s.key} ${s.val}</text><text x="${lx}" y="${ly+10}" text-anchor="middle" fill="#94a3b8" font-size="9.5" font-weight="700">${s.tier.mult}</text>`;
        }
        const halo = isTop ? `<circle cx="${curr[0]}" cy="${curr[1]}" r="8.5" fill="${s.tier.color}" fill-opacity="0.28" stroke="${s.tier.color}" stroke-width="1.2"/>` : '';
        dots += `${halo}<circle cx="${curr[0]}" cy="${curr[1]}" r="${isTop?5:3.8}" fill="${isTop?s.tier.color:'#0f172a'}" stroke="${isTop?'#fff':s.tier.color}" stroke-width="2"/>`;
      });
      return `<svg viewBox="0 0 300 300">${grid}${axes}${sectors}<polygon points="${pts.map(p=>p.join(',')).join(' ')}" fill="none" stroke="${overallTier.color}" stroke-width="1.4" stroke-dasharray="4 3"/>${dots}</svg>`;
    }

    let h2hChartMode = 'AUTO', lastH2HP1 = null, lastH2HP2 = null;
    function setH2HChartMode(m) { AnimeSFX.play('scouterBeep'); h2hChartMode = m; if (lastH2HP1 && lastH2HP2) renderH2HChart(lastH2HP1, lastH2HP2); }
    function createDualOverlayRadarSVG(p1, p2) {
      const s1 = getCharAxes(p1), s2 = getCharAxes(p2), cx=165, cy=160, R=106;
      const pt = (i, r) => { const a = (-90 + i*60)*Math.PI/180; return [cx + R*r*Math.cos(a), cy + R*r*Math.sin(a)]; };
      let grid = '', axes = '';
      [0.25,0.5,0.75,1].forEach((r,idx)=>{ grid += `<polygon points="${s1.map((_,i)=>pt(i,r).join(',')).join(' ')}" fill="${idx===3?'rgba(15,23,42,0.85)':'none'}" stroke="rgba(148,163,184,0.3)"/>`; });
      const pts1 = s1.map((s,i)=>pt(i, Math.max(0.12, s.val/100))), pts2 = s2.map((s,i)=>pt(i, Math.max(0.12, s.val/100)));
      for (let i=0;i<6;i++) {
        const [x2,y2]=pt(i,1), [lx,ly]=pt(i,1.24);
        axes += `<line x1="${cx}" y1="${cy}" x2="${x2}" y2="${y2}" stroke="rgba(148,163,184,0.28)"/><text x="${lx}" y="${ly-4}" text-anchor="middle" fill="#f8fafc" font-size="11" font-weight="900">${s1[i].key}</text><text x="${lx}" y="${ly+10}" text-anchor="middle" font-size="9.5" font-weight="800"><tspan fill="#38bdf8">${s1[i].val}</tspan><tspan fill="#64748b"> vs </tspan><tspan fill="#fb7185">${s2[i].val}</tspan></text>`;
      }
      return `<div class="h2h-overlay-wrap"><svg viewBox="0 0 330 320">${grid}${axes}<polygon points="${pts1.map(p=>p.join(',')).join(' ')}" fill="#38bdf8" fill-opacity="0.28" stroke="#38bdf8" stroke-width="2.4"/><polygon points="${pts2.map(p=>p.join(',')).join(' ')}" fill="#fb7185" fill-opacity="0.26" stroke="#fb7185" stroke-width="2.4"/></svg></div>`;
    }
    function createButterflyChartHTML(p1, p2) {
      const s1 = getCharAxes(p1), s2 = getCharAxes(p2);
      const rows = s1.map((a1, i) => {
        const a2 = s2[i], r1 = MULT_RANK[a1.tier.mult]||0, r2 = MULT_RANK[a2.tier.mult]||0;
        const p1W = r1>r2 || (r1===r2 && a1.val>a2.val), p2W = r2>r1 || (r1===r2 && a2.val>a1.val), topR = Math.max(r1, r2);
        const w1 = Math.round(Math.min(100, topR===r1 ? Math.max(25, a1.val) : Math.max(10, a1.val*Math.pow(0.55, topR-r1))));
        const w2 = Math.round(Math.min(100, topR===r2 ? Math.max(25, a2.val) : Math.max(10, a2.val*Math.pow(0.55, topR-r2))));
        return `<div class="butterfly-row"><div class="bf-side p1"><div class="bf-track"><div class="bf-fill" style="width:${w1}%;background:var(--p1)"></div></div><div class="bf-val" style="color:${p1W?'#fde047':'#7dd3fc'}">${p1W?'👑 ':''}${a1.val} <small style="color:${a1.tier.color}">(${a1.tier.mult})</small></div></div><div class="bf-center">${a1.key}</div><div class="bf-side p2"><div class="bf-track"><div class="bf-fill" style="width:${w2}%;background:var(--p2)"></div></div><div class="bf-val" style="color:${p2W?'#fde047':'#fda4af'}">${a2.val} <small style="color:${a2.tier.color}">(${a2.tier.mult})</small>${p2W?' 👑':''}</div></div></div>`;
      });
      return `<div class="butterfly-list">${rows.join('')}</div>`;
    }
    function renderH2HChart(p1, p2) {
      lastH2HP1 = p1; lastH2HP2 = p2;
      const panel = document.getElementById('h2hChartPanel'); if (!panel) return;
      const gap = Math.abs((MULT_RANK[getScaleTier(p1.ons).mult]||0) - (MULT_RANK[getScaleTier(p2.ons).mult]||0));
      const active = h2hChartMode === 'AUTO' ? (gap <= 1 ? 'RADAR' : 'BUTTERFLY') : h2hChartMode;
      panel.innerHTML = `<div class="h2h-chart-head"><div style="font-size:15px;font-weight:800;color:#fde68a;">⚔️ กราฟเปรียบเทียบพลัง Head-to-Head</div><div class="h2h-mode-btns"><button class="h2h-mode-btn ${active==='RADAR'?'active':''}" onclick="setH2HChartMode('RADAR')">🕸️ กราฟ 6 เหลี่ยมซ้อนทับ</button><button class="h2h-mode-btn ${active==='BUTTERFLY'?'active':''}" onclick="setH2HChartMode('BUTTERFLY')">📊 กราฟแท่งประชันสองฝั่ง</button></div></div><div class="h2h-legend"><span style="color:var(--p1)">● P1: ${p1.name}</span><span style="color:var(--p2)">● P2: ${p2.name}</span></div>${active==='RADAR'?createDualOverlayRadarSVG(p1,p2):createButterflyChartHTML(p1,p2)}`;
    }

    function renderResultCard(elId, c, side, isWin) {
      const t = getScaleTier(c.ons), cs = getConGradeStyle(c.con), abs = getSignatureAbilities(c), axes = getCharAxes(c);
      document.getElementById(elId).className = 'result-card' + (isWin ? ' is-winner' : '');
      document.getElementById(elId).innerHTML = `
        <div class="result-head">
          <div class="result-portrait">${renderPortraitHTML(c)}</div>
          <div style="flex:1;">
            <div style="font-size:11px;font-weight:800;color:${side==='P1'?'var(--p1)':'var(--p2)'}">${side} ${isWin?'• WINNER 🏆':''}</div>
            <div style="font-size:20px;font-weight:900;">${c.name}</div>
            <div style="font-size:13px;color:var(--muted);margin-bottom:8px;">${c.series} • ${c.media}</div>
            <div style="font-size:22px;font-weight:900;color:${t.color}">${c.ons<0?'ไม่สามารถประเมินได้':c.ons.toLocaleString()} (${t.mult} ${t.name})</div>
          </div>
        </div>
        <div class="power-desc-box" style="border-left-color:${t.color}">
          <div style="font-size:11px;font-weight:800;color:#fde68a;margin-bottom:3px;">ข้อมูลพลังทั่วไปและความสามารถ</div>
          <div>ตัวละครสาย ${c.tag} จากเรื่อง ${c.series} (${c.media}) • INT ${GRADE_VAL[c.int]}/100 • TEC ${c.tec}/100 • CON ${c.con}</div>
        </div>
        <div class="abilities-box">
          <div style="font-size:11px;font-weight:800;color:#38bdf8;">⚡ ความสามารถเด่น (ชี้เมาส์หรือแตะเพื่อดูคำอธิบาย)</div>
          <div class="abilities-list">${abs.map(ab=>`<span class="ability-chip" onclick="this.classList.toggle('open');AnimeSFX.play('scouterBeep')">${ab}<span class="ability-tooltip">${getAbilityExplanation(ab,c).replace(/"/g,'&quot;')}</span></span>`).join('')}</div>
        </div>
        <div class="radar-con-layout">
          <div class="radar-wrap">${createHexagonRadarSVG(c)}</div>
          <div class="con-seal-panel" style="--con-color:${cs.color};--con-spin:${cs.spin};">
            <div style="font-size:10px;color:var(--muted);font-weight:800;">CONCEPT / HAX</div>
            <div class="con-orb"><div class="con-ring-outer"></div><div class="con-ring-inner"></div><div class="con-grade-letter">${c.con}</div></div>
          </div>
        </div>
        <div class="stats-table">${axes.map(s=>`<div class="stat-item"><div class="stat-top"><span>${s.key}</span><span style="color:${s.tier.color}">${s.val} (${s.tier.mult})</span></div><div class="stat-bar-bg"><div class="stat-bar-fill" style="width:${s.val}%;background:${s.tier.color}"></div></div></div>`).join('')}</div>
      `;
    }

    function renderMatchupSummary(p1, p2) {
      const cmp = (v1, v2) => v1 === v2 ? 'เสมอกัน' : (v1 > v2 ? `${p1.name} (+${v1-v2})` : `${p2.name} (+${v2-v1})`);
      document.getElementById('matchupSummary').innerHTML = `<div style="font-size:14px;font-weight:800;color:#fde68a;">📊 สรุปจุดได้เปรียบ-เสียเปรียบ</div><div class="matchup-grid"><div class="matchup-item"><div style="font-size:11px;color:var(--muted);">ATK / DUR</div><div style="font-size:13px;font-weight:800;">${cmp(p1.atk+p1.dur, p2.atk+p2.dur)}</div></div><div class="matchup-item"><div style="font-size:11px;color:var(--muted);">TEC (ทักษะ)</div><div style="font-size:13px;font-weight:800;">${cmp(p1.tec, p2.tec)}</div></div><div class="matchup-item"><div style="font-size:11px;color:var(--muted);">INT (ปัญญา)</div><div style="font-size:13px;font-weight:800;">${cmp(GRADE_VAL[p1.int], GRADE_VAL[p2.int])}</div></div><div class="matchup-item"><div style="font-size:11px;color:var(--muted);">CON</div><div style="font-size:13px;font-weight:800;">${p1.con} vs ${p2.con}</div></div></div>`;
    }

    function closeWinnerPopup() { const m = document.getElementById('winnerPopupModal'); m.classList.remove('active'); m.innerHTML = ''; }
    function showWinnerPopup(winChar, out) {
      const m = document.getElementById('winnerPopupModal'); AnimeSFX.play('victory');
      m.innerHTML = `<div class="win-sunburst"></div><div class="win-pop-box" onclick="event.stopPropagation()"><div style="font-size:13px;font-weight:900;letter-spacing:3px;color:#fde047;margin-bottom:10px;">${out.isCanon?'📜 CANON WINNER 📜':(winChar?'🏆 WINNER 🏆':'🤝 DRAW 🤝')}</div>${winChar?`<div class="win-pop-portrait">${renderPortraitHTML(winChar, true)}</div>`:''}<div style="font-size:26px;font-weight:900;color:#fff;">${winChar?winChar.name:'เสมอกัน!'}</div><div style="font-size:13px;color:#cbd5e1;margin:8px 0 16px;">${out.reason}</div><button class="btn-battle" onclick="closeWinnerPopup()">📊 ดูสรุปผลละเอียด</button></div>`;
      m.classList.add('active');
    }

    function startBattle(skipClash) {
      if (!selectedP1 || !selectedP2) return;
      activeWorldRuleMode = 'NEUTRAL';
      closeDraftPickModal(); closeWinnerPopup();
      document.getElementById('floatingBattleDock').classList.remove('visible');
      document.getElementById('clashLeft').innerHTML = renderPortraitHTML(selectedP1, true);
      document.getElementById('clashRight').innerHTML = renderPortraitHTML(selectedP2, true);
      if (skipClash === true) return showResults(selectedP1, selectedP2, true);
      const ov = document.getElementById('clashOverlay');
      ov.querySelector('.clash-sub').textContent = `กำลังประลอง 1v1: ${selectedP1.name} VS ${selectedP2.name}`;
      ov.classList.add('active');
      AnimeSFX.play('powerUp'); setTimeout(()=>AnimeSFX.play('flashStep'),320); setTimeout(()=>AnimeSFX.play('clashImpact'),620);
      setTimeout(()=>{ ov.classList.remove('active'); showResults(selectedP1, selectedP2, true); }, 2000);
    }

    function showResults(p1, p2, triggerPopup = true) {
      const r1 = getWorldRule(p1), r2 = getWorldRule(p2);
      const activeRule = activeWorldRuleMode === 'P1' ? r1 : (activeWorldRuleMode === 'P2' ? r2 : null);
      let out;
      if (activeRule) {
        const s1 = Math.round(activeRule.scoreFn(p1)*10)/10, s2 = Math.round(activeRule.scoreFn(p2)*10)/10;
        const w = Math.abs(s1-s2)<1.5 ? 0 : (s1>s2?1:2), wc = w===1?p1:p2;
        out = { winner: w, title: w===0?`🤝 เสมอกันใน${activeRule.shortName}`:`🏆 ผู้ชนะ (${activeRule.shortName}): ${wc.name}`, reason: `คะแนนกฎ${activeRule.shortName}: ${Math.max(s1,s2)} ต่อ ${Math.min(s1,s2)}` };
      } else out = evaluateWinner(p1, p2);

      document.getElementById('winnerTitle').textContent = out.title;
      document.getElementById('winnerReason').textContent = out.reason;
      document.getElementById('canonBadgeWrap').innerHTML = out.isCanon ? `<span class="canon-badge">📜 ยึดผลแพ้ชนะตามประวัติต้นฉบับ (Approach B)</span>` : '';
      renderWorldRuleBar(p1, p2);

      const gEl = document.getElementById('guessOutcome');
      if (activeWorldRuleMode==='NEUTRAL' && guessMode && userGuess !== null) {
        const ok = out.winner === userGuess;
        gEl.innerHTML = `<span class="guess-result-badge ${ok?'correct':'wrong'}">${ok?'🎉 คุณทายถูก!':'❌ คุณทายผิด!'}</span>`;
      } else gEl.innerHTML = '';

      h2hChartMode = 'AUTO';
      renderH2HChart(p1, p2);
      renderResultCard('resCardP1', p1, 'P1', out.winner===1);
      renderResultCard('resCardP2', p2, 'P2', out.winner===2);
      renderMatchupSummary(p1, p2);
      document.getElementById('selectionView').style.display = 'none';
      document.getElementById('resultsView').classList.add('active');
      pushNavView('results');
      if (triggerPopup) showWinnerPopup(out.winner===1?p1:(out.winner===2?p2:null), out);
    }

    function backToSelection() {
      document.getElementById('resultsView').className = 'results-view';
      document.getElementById('selectionView').style.display = 'block';
      updateFloatingDock(); pushNavView('1v1');
    }

    // ===== BACK / FORWARD / HOME / RULES TAB NAVIGATION =====
    let navHistory = ['1v1'], navIndex = 0;
    function updateNavButtons() { const b = document.getElementById('btnNavBack'), f = document.getElementById('btnNavFwd'); if (b) b.disabled = navIndex <= 0; if (f) f.disabled = navIndex >= navHistory.length - 1; }
    function pushNavView(v) { if (navHistory[navIndex]===v) { updateNavButtons(); return; } navHistory = navHistory.slice(0, navIndex+1); navHistory.push(v); navIndex = navHistory.length - 1; updateNavButtons(); }
    function applyNavView(v) {
      window.cancelFx?.();
      closeDraftPickModal(); closeWinnerPopup(); clearTimeout(draftBattleTimer);
      document.getElementById('clashOverlay')?.classList.remove('active');
      document.getElementById('draftRoundPopup')?.classList.remove('active');
      const sel = document.getElementById('selectionView');
      const res = document.getElementById('resultsView');
      const drf = document.getElementById('draftView');
      const rul = document.getElementById('rulesView');
      const onl = document.getElementById('onlineView');
      const auc = document.getElementById('auc');
      if (sel) sel.style.display = v==='1v1' ? 'block' : 'none';
      if (res) res.className = v==='results' ? 'results-view active' : 'results-view';
      if (drf) drf.classList.toggle('active', v==='draft');
      if (rul) { rul.classList.toggle('active', v==='rules'); rul.style.display = v==='rules' ? 'block' : 'none'; }
      if (onl) onl.classList.toggle('active', v==='online');
      if (auc) auc.style.display = v==='auction' ? 'block' : 'none';
      const activeModeBtn = document.getElementById('btnActiveMode');
      if (activeModeBtn) {
        const labels = {
          '1v1': '⚔️ 1v1 ปะทะ ▾',
          'results': '⚔️ 1v1 ปะทะ ▾',
          'draft': '🛡️ 5v5 Draft (GSE) ▾',
          'auction': '🔨 โหมดประมูล ▾',
          'online': '🌐 ออนไลน์ 1v1 / 5v5 ▾',
          'rules': '⚔️ 1v1 ปะทะ ▾'
        };
        activeModeBtn.textContent = labels[v] || labels['1v1'];
        activeModeBtn.classList.toggle('active', v!=='rules');
      }
      document.getElementById('btnMode1v1')?.classList.toggle('active', v==='1v1' || v==='results');
      document.getElementById('btnModeDraft')?.classList.toggle('active', v==='draft');
      document.getElementById('btnModeRules')?.classList.toggle('active', v==='rules');
      document.getElementById('btnGuide')?.classList.toggle('active', v==='rules');
      if (v==='1v1') updateFloatingDock(); else document.getElementById('floatingBattleDock')?.classList.remove('visible');
      if (v==='draft') { if (draftPhase==='IDLE') startNewDraftGame(); else renderDraftView(); }
      if (v==='online') openOnlineHub(OnlineState.mode);
      if (v==='auction' && typeof Auction === 'object') {
        if (typeof Auction.open === 'function') Auction.open();
        else if (typeof Auction.init === 'function') Auction.init();
      }
      updateNavButtons();
    }
    function navStep(d) { const n = navIndex+d; if (n<0||n>=navHistory.length) return; AnimeSFX.play('selectChar'); navIndex=n; applyNavView(navHistory[n]); }
    function switchAppMode(m) { AnimeSFX.play('selectChar'); applyNavView(m); pushNavView(m); }
    function resetAppHome() {
      window.cancelFx?.();
      AnimeSFX.play('selectChar'); clearTimeout(draftBattleTimer); closeDraftPickModal(); closeWinnerPopup();
        if (typeof window.clearFxTimers === 'function') window.clearFxTimers();
        if (typeof leaveOnlineRoom === 'function') leaveOnlineRoom();
        if (typeof Auction === 'object' && typeof Auction.close === 'function') Auction.close();
      selectedP1=null; selectedP2=null; activeSlot=1; resetGuessMode(); searchQuery=''; currentMedia='ALL';
      document.getElementById('searchInput').value='';
      closeRosterModal();
      document.getElementById('p1Portrait').innerHTML='<div class="tk-empty-prompt"><div class="tk-empty-plus">+</div><div class="tk-empty-label">คลิกเพื่อเลือกนักสู้ฝั่งซ้าย (P1)</div></div>';
      document.getElementById('p1MediaTag').textContent='รอเลือก';
      document.getElementById('p1Info').innerHTML='<div class="tk-bar-primary">เลือกตัวละครฝั่งซ้าย</div><div class="tk-bar-secondary">คลิกที่กรอบนี้เพื่อเปิดรายชื่อตัวละคร</div>';
      document.getElementById('p2Portrait').innerHTML='<div class="tk-empty-prompt"><div class="tk-empty-plus">+</div><div class="tk-empty-label">คลิกเพื่อเลือกนักสู้ฝั่งขวา (P2)</div></div>';
      document.getElementById('p2MediaTag').textContent='รอเลือก';
      document.getElementById('p2Info').innerHTML='<div class="tk-bar-primary">เลือกตัวละครฝั่งขวา</div><div class="tk-bar-secondary">คลิกที่กรอบนี้เพื่อเปิดรายชื่อตัวละคร</div>';
      document.getElementById('btnStartBattle').classList.add('hidden');
      draftPhase='IDLE'; draftPlayerTeam=[]; draftBotTeam=[]; draftMatchResults=[];
      navHistory=['1v1']; navIndex=0; applyNavView('1v1'); renderRoster();
    }

    // ===== 5v5 DRAFT MODE (GSE) =====
    let draftPhase = 'IDLE', draftAugmentChoices = [], activeDraftAugment = null, draftRerollsLeft = 2;
    let draftQuotas = [], draftRound = 0, draftPool = [], draftPlayerTeam = [], draftBotTeam = [];
    let draftPlayerCaptainIdx = 0, draftBotCaptainIdx = 0, draftSpecialSlots = {}, draftRevealedBotSlots = new Set();
    let standArrowUsed = false, draftMatchResults = [], draftBattleTimer = null, dragSrcIdx = null, suddenDeathPool = [];

    function shuffleArr(a) { const r=a.slice(); for(let i=r.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[r[i],r[j]]=[r[j],r[i]];} return r; }
    function closeDraftPickModal() { const m = document.getElementById('draftPickModal'); m.classList.remove('active'); m.innerHTML = ''; }
    function getDraftTierCandidates(mult, excludeIds) {
      const ORDER = ['x1','x10','x100','x1,000','x10,000','x100,000'], ti = ORDER.indexOf(mult);
      let list = CHARACTERS.filter(c => c.ons > 0 && !excludeIds.has(c.id) && getScaleTier(c.ons).mult === mult);
      if (list.length < 6) list = CHARACTERS.filter(c => c.ons > 0 && !excludeIds.has(c.id) && Math.abs(ORDER.indexOf(getScaleTier(c.ons).mult)-ti)<=1);
      return list;
    }

    function startNewDraftGame() {
      clearTimeout(draftBattleTimer); closeDraftPickModal();
      document.getElementById('clashOverlay').classList.remove('active');
      document.getElementById('draftRoundPopup').classList.remove('active');
      AnimeSFX.play('randomRoll');
      const TIERS = ['x1','x10','x100','x1,000','x10,000'];
      draftQuotas = Array.from({length:5}, () => TIERS[Math.floor(Math.random()*TIERS.length)]);
      draftRound = 0; draftPool = []; draftPlayerTeam = []; draftBotTeam = []; draftMatchResults = [];
      draftPlayerCaptainIdx = 0; draftBotCaptainIdx = Math.floor(Math.random()*5);
      draftRerollsLeft = 2; activeDraftAugment = null; standArrowUsed = false; draftRevealedBotSlots = new Set();
      draftSpecialSlots = {}; const sp = Math.floor(Math.random()*5);
      draftSpecialSlots[sp] = SPECIAL_DRAFT_ARENAS[Math.floor(Math.random()*SPECIAL_DRAFT_ARENAS.length)];
      draftAugmentChoices = shuffleArr(DRAFT_AUGMENTS).slice(0, 3);
      draftPhase = 'AUGMENT'; renderDraftView(); openAugmentModal();
    }

    function openAugmentModal() {
      const m = document.getElementById('draftPickModal');
      m.innerHTML = `<div class="gs-shop-box"><div class="gs-shop-head"><div><div style="font-size:20px;font-weight:900;color:#fde047;">✨ เลือกการ์ด Augment ประจำเกม GSE (1 จาก 3)</div></div></div><div class="gs-aug-grid">${draftAugmentChoices.map((a,i)=>`<div class="gs-aug-card" style="animation-delay:${i*70}ms" onclick="pickDraftAugment('${a.id}')"><div class="gs-aug-svg">${a.svg}</div><div style="font-size:11px;font-weight:700;color:#7dd3fc;">${a.series}</div><div style="font-size:16px;font-weight:900;color:#fde047;">${a.name}</div><div style="font-size:12.5px;color:#e2e8f0;">${a.desc}</div></div>`).join('')}</div></div>`;
      m.classList.add('active');
    }

    function pickDraftAugment(id) {
      const aug = DRAFT_AUGMENTS.find(x=>x.id===id); if (!aug) return;
      AnimeSFX.play('powerUp'); activeDraftAugment = aug;
      if (aug.id === 'merry') draftRerollsLeft = 4;
      if (aug.id === 'king') { const free = [0,1,2,3,4].filter(i=>!draftSpecialSlots[i]); draftSpecialSlots[free[Math.floor(Math.random()*free.length)]] = SPECIAL_DRAFT_ARENAS[Math.floor(Math.random()*SPECIAL_DRAFT_ARENAS.length)]; }
      if (aug.id === 'wings') draftRevealedBotSlots = new Set(shuffleArr([0,1,2,3,4]).slice(0,2));
      closeDraftPickModal(); draftPhase = 'DRAFTING'; renderDraftView();
    }

    function openDraftPickModal() {
      const m = document.getElementById('draftPickModal');
      m.innerHTML = `<div class="gs-shop-box"><div class="gs-shop-head"><div style="font-size:20px;font-weight:900;color:#fde047;">✨ DRAFT SHOP (GSE) — รอบที่ ${draftRound+1} / 5</div><button class="btn-reroll" onclick="rerollDraftPool()" ${draftRerollsLeft<=0?'disabled':''}>🔄 Reroll (เหลือ ${draftRerollsLeft})</button></div><div class="gs-shop-grid">${draftPool.map((c,i)=>`<div class="gs-champ-card" style="animation-delay:${i*60}ms" onclick="pickDraftCharacter(${c.id})"><div class="portrait-layer">${renderPortraitHTML(c)}</div><div class="gs-champ-overlay"><div style="font-size:10px;color:#fde68a;font-weight:800;">${c.media}</div><div style="font-size:14px;font-weight:900;color:#fff;">${c.name}</div><div style="font-size:11px;color:#94a3b8;">${c.series}</div></div></div>`).join('')}</div></div>`;
      m.classList.add('active');
    }

    function rollDraftRound() { if (draftPhase!=='DRAFTING'||draftRound>=5) return; AnimeSFX.play('randomRoll'); const used = new Set([...draftPlayerTeam.map(x=>x.id),...draftBotTeam.map(x=>x.id)]); draftPool = shuffleArr(getDraftTierCandidates(draftQuotas[draftRound], used)).slice(0,5); openDraftPickModal(); }
    function rerollDraftPool() { if (draftRerollsLeft<=0) return; draftRerollsLeft--; AnimeSFX.play('randomRoll'); const used = new Set([...draftPlayerTeam.map(x=>x.id),...draftBotTeam.map(x=>x.id),...draftPool.map(x=>x.id)]); const n = shuffleArr(getDraftTierCandidates(draftQuotas[draftRound], used)).slice(0,5); if (n.length) draftPool=n; openDraftPickModal(); }
    // บอทจัดทีม: ช่องโลกพิเศษใช้ตัวที่คะแนนดีที่สุด ช่องที่เหลือสุ่ม
    function arrangeBotTeam(team) {
      const rest = shuffleArr(team), out = [];
      Object.keys(draftSpecialSlots).forEach(k => {
        const sp = draftSpecialSlots[k]; if (!sp) return;
        const best = rest.reduce((b, x) => sp.scoreFn(x) > sp.scoreFn(b) ? x : b);
        out[k] = rest.splice(rest.indexOf(best), 1)[0];
      });
      return [0,1,2,3,4].map(i => out[i] || rest.shift()).filter(Boolean);
    }
    function pickDraftCharacter(id) {
      const p = draftPool.find(x=>x.id===id); if (!p) return;
      if (!playCharacterVoice(p.name)) AnimeSFX.play('selectChar'); closeDraftPickModal(); draftPlayerTeam.push({...p});
      const used = new Set([...draftPlayerTeam.map(x=>x.id),...draftBotTeam.map(x=>x.id)]);
      const bc = shuffleArr(getDraftTierCandidates(draftQuotas[draftRound], used));
      if (bc.length) draftBotTeam.push({...bc[0]});
      draftPool=[]; draftRound++; if (draftRound>=5) { draftBotTeam = arrangeBotTeam(draftBotTeam); draftPhase='ORDERING'; }
      renderDraftView();
    }

    function setDraftCaptain(i) { AnimeSFX.play('scouterBeep'); draftPlayerCaptainIdx = i; renderDraftView(); }
    function useStandArrowOn(i) { if (standArrowUsed) return; AnimeSFX.play('powerUp'); draftPlayerTeam[i].con = upgradeConGrade(draftPlayerTeam[i].con); draftPlayerTeam[i]._arrowUpgraded = true; standArrowUsed = true; renderDraftView(); }
    function moveDraftOrder(i, d) { const t = i+d; if (t<0||t>=draftPlayerTeam.length) return; AnimeSFX.play('scouterBeep'); [draftPlayerTeam[i], draftPlayerTeam[t]] = [draftPlayerTeam[t], draftPlayerTeam[i]]; if (draftPlayerCaptainIdx===i) draftPlayerCaptainIdx=t; else if (draftPlayerCaptainIdx===t) draftPlayerCaptainIdx=i; renderDraftView(); }
    function reorderDraftPlayerTeam(f, t) { if (f===t) return; AnimeSFX.play('scouterBeep'); const cap = draftPlayerTeam[draftPlayerCaptainIdx]; const [mv] = draftPlayerTeam.splice(f,1); draftPlayerTeam.splice(t,0,mv); draftPlayerCaptainIdx = draftPlayerTeam.indexOf(cap); renderDraftView(); }

    function attachDraftDragEvents() {
      if (draftPhase !== 'ORDERING') return;
      document.querySelectorAll('#draftPlayerSlotList .draft-slot-row.draggable-slot').forEach(row => {
        const idx = Number(row.dataset.slotIdx);
        row.addEventListener('dragstart', ()=>{ dragSrcIdx=idx; row.classList.add('dragging'); });
        row.addEventListener('dragover', e=>{ e.preventDefault(); row.classList.add('drag-over'); });
        row.addEventListener('dragleave', ()=>row.classList.remove('drag-over'));
        row.addEventListener('drop', e=>{ e.preventDefault(); row.classList.remove('drag-over'); if(dragSrcIdx!==null) reorderDraftPlayerTeam(dragSrcIdx, idx); dragSrcIdx=null; });
        row.addEventListener('dragend', ()=>{ row.classList.remove('dragging'); dragSrcIdx=null; });
        let tIdx=null;
        row.addEventListener('touchstart', e=>{ if(e.target.closest('button')) return; dragSrcIdx=idx; tIdx=idx; row.classList.add('dragging'); }, {passive:true});
        row.addEventListener('touchmove', e=>{ if(dragSrcIdx===null) return; e.preventDefault(); const el=document.elementFromPoint(e.touches[0].clientX, e.touches[0].clientY); const ov=el?el.closest('#draftPlayerSlotList .draft-slot-row.draggable-slot'):null; document.querySelectorAll('#draftPlayerSlotList .drag-over').forEach(x=>x.classList.remove('drag-over')); if(ov){ov.classList.add('drag-over'); tIdx=Number(ov.dataset.slotIdx);} }, {passive:false});
        row.addEventListener('touchend', ()=>{ row.classList.remove('dragging'); document.querySelectorAll('#draftPlayerSlotList .drag-over').forEach(x=>x.classList.remove('drag-over')); if(dragSrcIdx!==null&&tIdx!==null&&dragSrcIdx!==tIdx) reorderDraftPlayerTeam(dragSrcIdx, tIdx); dragSrcIdx=null; tIdx=null; });
      });
    }

    function showDraftRoundSlash(roundLabel, winner, winChar, ptsText, onFinished) {
      const pop = document.getElementById('draftRoundPopup');
      const cls = winner === 1 ? 'win' : (winner === 2 ? 'lose' : 'draw');
      const title = winner === 1 ? `⚡ ฝั่งเราชนะ! (${ptsText})` : (winner === 2 ? `💀 บอทชนะ! (${ptsText})` : '🤝 เสมอกัน! (0 แต้ม)');
      if (winner === 1) AnimeSFX.play('draftRoundWin');
      else if (winner === 2) AnimeSFX.play('draftRoundLose');
      else AnimeSFX.play('scouterBeep');

      const portraitHTML = winChar ? `<div class="draft-slash-portrait">${renderPortraitHTML(winChar)}</div>` : '';
      pop.innerHTML = `<div class="draft-slash-bar ${cls}">${portraitHTML}<div style="text-align:left;"><div class="draft-slash-kicker">${roundLabel} RESULT</div><div class="draft-slash-title">${title}</div><div class="draft-slash-sub">${winChar ? winChar.name : 'เสมอกัน'}</div></div></div>`;
      pop.classList.add('active');
      draftBattleTimer = setTimeout(() => { pop.classList.remove('active'); pop.innerHTML = ''; draftBattleTimer = setTimeout(onFinished, 500); }, 1350);
    }

    function runDraftClash(pChar, bChar, label, onClashEnd) {
      document.getElementById('clashLeft').innerHTML = renderPortraitHTML(pChar);
      document.getElementById('clashRight').innerHTML = renderPortraitHTML(bChar);
      const ov = document.getElementById('clashOverlay');
      ov.querySelector('.clash-sub').textContent = `${label}: ${pChar.name} VS ${bChar.name}`;
      ov.classList.add('active');
      AnimeSFX.play('powerUp'); setTimeout(()=>AnimeSFX.play('flashStep'),320); setTimeout(()=>AnimeSFX.play('clashImpact'),620);
      draftBattleTimer = setTimeout(() => { ov.classList.remove('active'); onClashEnd(); }, 3600);
    }

    function startDraftBattle() {
      if (draftPhase !== 'ORDERING') return;
      draftPhase = 'BATTLING'; draftMatchResults = []; renderDraftView();
      let idx = 0;
      function nextPair() {
        if (idx >= 5) {
          const pPts = draftMatchResults.reduce((s,m)=>s+m.pPts, 0), bPts = draftMatchResults.reduce((s,m)=>s+m.bPts, 0);
          if (pPts === bPts) triggerSuddenDeath();
          else { draftPhase = 'FINISHED'; AnimeSFX.play('victory'); renderDraftView(); }
          return;
        }
        const pChar = draftPlayerTeam[idx], bChar = draftBotTeam[idx], sp = draftSpecialSlots[idx] || null;
        runDraftClash(pChar, bChar, `คู่ที่ ${idx+1}/5${sp?' (สนามพิเศษ)':''}`, () => {
          let res;
          if (sp) { const s1 = sp.scoreFn(pChar), s2 = sp.scoreFn(bChar); res = { winner: Math.abs(s1-s2)<1.5?0:(s1>s2?1:2) }; }
          else res = evaluateWinner(pChar, bChar);
          let pPts = 0, bPts = 0, note = '';
          if (res.winner === 1) { pPts = idx===draftPlayerCaptainIdx ? 2 : 1; if (pPts===2) note='⭐ กัปตัน +2'; if (activeDraftAugment&&activeDraftAugment.id==='drill'&&MULT_RANK[getScaleTier(pChar.ons).mult]<MULT_RANK[getScaleTier(bChar.ons).mult]) { pPts=2; note='🌀 Core Drill +2'; } }
          else if (res.winner === 2) { bPts = idx===draftBotCaptainIdx ? 2 : 1; if (bPts===2) note='⭐ กัปตันบอท +2'; }
          draftMatchResults.push({ round: `คู่ที่ ${idx+1}`, pChar, bChar, winner: res.winner, pPts, bPts, note });
          renderDraftView();
          const winChar = res.winner===1 ? pChar : (res.winner===2 ? bChar : null);
          const ptsText = res.winner===1 ? `+${pPts} แต้ม` : (res.winner===2 ? `+${bPts} แต้ม` : '0 แต้ม');
          const curRound = idx + 1; idx++;
          showDraftRoundSlash(`ROUND ${curRound} / 5`, res.winner, winChar, ptsText, nextPair);
        });
      }
      nextPair();
    }

    function triggerSuddenDeath() {
      draftPhase = 'SUDDEN_DEATH'; renderDraftView();
      const used = new Set([...draftPlayerTeam.map(x=>x.id),...draftBotTeam.map(x=>x.id)]);
      suddenDeathPool = shuffleArr(getDraftTierCandidates(['x10','x100','x1,000','x10,000'][Math.floor(Math.random()*4)], used)).slice(0,3);
      const m = document.getElementById('draftPickModal');
      m.innerHTML = `<div class="gs-shop-box" style="border-color:#ef4444;"><div class="gs-shop-head"><div style="font-size:20px;font-weight:900;color:#fda4af;">⚡ SUDDEN DEATH! เลือก 1 จาก 3 ตัวตัดสินแชมป์</div></div><div class="gs-shop-grid cols-3">${suddenDeathPool.map((c,i)=>`<div class="gs-champ-card" style="animation-delay:${i*70}ms" onclick="pickSuddenDeath(${c.id})"><div class="portrait-layer">${renderPortraitHTML(c)}</div><div class="gs-champ-overlay"><div style="font-size:14px;font-weight:900;color:#fff;">${c.name}</div><div style="font-size:11px;color:#94a3b8;">${c.series}</div></div></div>`).join('')}</div></div>`;
      m.classList.add('active');
    }

    function pickSuddenDeath(id) {
      const pChar = suddenDeathPool.find(x=>x.id===id); if (!pChar) return;
      playCharacterVoice(pChar.name); closeDraftPickModal();
      const used = new Set([...draftPlayerTeam.map(x=>x.id),...draftBotTeam.map(x=>x.id), pChar.id]);
      const bChar = shuffleArr(getDraftTierCandidates(getScaleTier(pChar.ons).mult, used))[0] || CHARACTERS[0];
      runDraftClash(pChar, bChar, '⚡ SUDDEN DEATH', () => {
        const res = evaluateWinner(pChar, bChar);
        draftMatchResults.push({ round: '⚡ SD', pChar, bChar, winner: res.winner, pPts: res.winner===1?1:0, bPts: res.winner===2?1:0, note: 'ตัดสินแชมป์' });
        renderDraftView();
        showDraftRoundSlash('SUDDEN DEATH', res.winner, res.winner===1?pChar:(res.winner===2?bChar:null), res.winner===0?'0 แต้ม':'+1 แต้ม', () => {
          draftPhase = 'FINISHED'; AnimeSFX.play('victory'); renderDraftView();
        });
      });
    }

    function renderDraftView() {
      const root = document.getElementById('draftView');
      const pScore = draftMatchResults.reduce((s,m)=>s+m.pPts, 0), bScore = draftMatchResults.reduce((s,m)=>s+m.bPts, 0);
      let stageHTML = '';
      if (draftPhase === 'AUGMENT') stageHTML = `<div class="draft-stage-panel" style="text-align:center;"><button class="btn-battle" onclick="openAugmentModal()">✨ เปิดหน้าต่างเลือก Augment</button></div>`;
      else if (draftPhase === 'DRAFTING') stageHTML = `<div class="draft-stage-panel" style="text-align:center;"><div style="font-size:15px;color:#cbd5e1;margin-bottom:14px;">รอบที่ <strong>${draftRound+1} / 5</strong> • Reroll เหลือ: <strong style="color:#7dd3fc">${draftRerollsLeft} ครั้ง</strong></div><button class="btn-battle" onclick="rollDraftRound()">🎲 กดดราฟต์รอบที่ ${draftRound+1} / 5</button></div>`;
      else if (draftPhase === 'ORDERING') stageHTML = `<div class="draft-stage-panel" style="text-align:center;"><div style="font-size:16px;font-weight:800;color:#fde047;margin-bottom:8px;">📋 ลากสลับลำดับ (เมาส์/นิ้ว) &amp; เลือกกัปตัน (⭐ +2 แต้ม)</div><button class="btn-battle" onclick="startDraftBattle()">⚔️ เริ่มต่อสู้ (5 คู่)</button></div>`;
      else {
        const banner = draftPhase==='FINISHED'
          ? (pScore>bScore ? `<div style="font-size:24px;font-weight:900;color:#6ee7b7;">🏆 คุณชนะ! (${pScore} – ${bScore})</div>` : (bScore>pScore ? `<div style="font-size:24px;font-weight:900;color:#fda4af;">🤖 บอทชนะ! (${pScore} – ${bScore})</div>` : `<div style="font-size:24px;font-weight:900;color:#fde047;">🤝 เสมอกัน! (${pScore} – ${bScore})</div>`))
          : `<div style="font-size:16px;font-weight:800;color:#fde047;">⚔️ กำลังประลองอัตโนมัติทีละคู่...</div>`;
        stageHTML = `
          <div class="draft-scoreboard">
            <div><div style="font-size:12px;color:var(--p1);font-weight:800;">ทีมของคุณ</div><div class="draft-score-num" style="color:var(--p1)">${pScore}</div></div>
            <div style="flex:1;min-width:200px;">${banner}${draftPhase==='FINISHED'?`<div style="margin-top:12px;"><button class="btn-battle" onclick="startNewDraftGame()">🔄 เริ่มดราฟต์เกมใหม่</button></div>`:''}</div>
            <div><div style="font-size:12px;color:var(--p2);font-weight:800;">ทีมบอท</div><div class="draft-score-num" style="color:var(--p2)">${bScore}</div></div>
          </div>
          <div class="draft-stage-panel">
            <div class="draft-battle-list">
              ${draftMatchResults.map(m => `<div class="draft-match-row ${m.winner===1?'win-p':(m.winner===2?'win-b':'')}"><div class="draft-match-fighter"><div class="mini-avatar">${renderPortraitHTML(m.pChar)}</div><div><div style="font-size:13.5px;font-weight:800;">${m.round}: ${m.pChar.name}</div><div style="font-size:11px;color:#94a3b8;">ONS ${m.pChar.ons.toLocaleString()} • CON ${m.pChar.con}</div></div></div><div class="draft-match-mid"><div>${m.winner===1?`เรา +${m.pPts}`:(m.winner===2?`บอท +${m.bPts}`:'เสมอ')}</div>${m.note?`<div style="font-size:10px;color:#fde047;">${m.note}</div>`:''}</div><div class="draft-match-fighter bot"><div class="mini-avatar">${renderPortraitHTML(m.bChar)}</div><div><div style="font-size:13.5px;font-weight:800;">${m.bChar.name}</div><div style="font-size:11px;color:#94a3b8;">ONS ${m.bChar.ons.toLocaleString()} • CON ${m.bChar.con}</div></div></div></div>`).join('')}
            </div>
          </div>
        `;
      }

      const renderSlots = (team, isP) => {
        let html = '';
        for (let i=0;i<5;i++) {
          let c = team[i];
          const sp = draftSpecialSlots[i], spB = sp ? `<div class="special-slot-badge">🌐 ${sp.name}</div>` : '';
          const hideB = !isP && ((draftPhase==='DRAFTING' && window.draftSee === false) || (draftPhase==='ORDERING' && !draftRevealedBotSlots.has(i)));
          if (!c) html += `<div class="draft-slot-row" style="opacity:0.55;"><div class="draft-slot-num">${!isP && (draftPhase==='DRAFTING'||draftPhase==='ORDERING') && !draftRevealedBotSlots.has(i) ? '?' : i+1}</div><div><div style="font-size:12.5px;color:var(--muted);">รอดราฟต์รอบที่ ${i+1}</div>${spB}</div></div>`;
          else if (hideB) html += `<div class="draft-slot-row"><div class="draft-slot-num">${!isP && (draftPhase==='DRAFTING'||draftPhase==='ORDERING') && !draftRevealedBotSlots.has(i) ? '?' : i+1}</div><div><div style="font-size:13px;font-weight:700;color:#fda4af;">❓ ซ่อนตัวของบอท</div>${spB}</div></div>`;
          else {
            const canO = isP && draftPhase==='ORDERING', isCap = isP && i===draftPlayerCaptainIdx;
            const showA = canO && activeDraftAugment && activeDraftAugment.id==='arrow' && !standArrowUsed;
            html += `<div class="draft-slot-row ${canO?'draggable-slot':''}" ${canO?`draggable="true" data-slot-idx="${i}"`:''}>${canO?'<span>☰</span>':''}<div class="draft-slot-num">${!isP && (draftPhase==='DRAFTING'||draftPhase==='ORDERING') && !draftRevealedBotSlots.has(i) ? '?' : i+1}</div><div class="mini-avatar">${renderPortraitHTML(c)}</div><div style="min-width:0;flex:1;"><div style="font-size:13px;font-weight:800;">${c.name} ${c._arrowUpgraded?'<span style="color:#c084fc;font-size:11px;">(CON+1)</span>':''}</div><div style="font-size:11px;color:var(--muted);">${c.series}</div>${spB}</div>${canO?`<div class="draft-order-btns"><button class="btn-cap ${isCap?'active':''}" onclick="setDraftCaptain(${i})">${isCap?'⭐ กัปตัน (+2)':'ตั้งกัปตัน'}</button>${showA?`<button class="btn-con-up" onclick="useStandArrowOn(${i})">🏹 CON+1</button>`:''}<button class="draft-order-btn" onclick="moveDraftOrder(${i},-1)" ${i===0?'disabled':''}>↑</button><button class="draft-order-btn" onclick="moveDraftOrder(${i},1)" ${i===4?'disabled':''}>↓</button></div>`:''}</div>`;
          }
        }
        return html;
      };

      root.innerHTML = `
        <div class="draft-top-banner">
          <div><div style="font-size:20px;font-weight:900;color:#fde047;">🃏 โหมดดราฟต์ทีม 5v5 vs บอท (GSE)</div>${activeDraftAugment?`<div class="active-aug-pill"><span style="width:20px;height:20px;display:inline-block;">${activeDraftAugment.svg}</span> Augment: ${activeDraftAugment.name}</div>`:''}</div>
          <button class="btn-secondary" onclick="startNewDraftGame()">🔄 เริ่มดราฟต์ใหม่</button>
        </div>
        ${stageHTML}
        <div class="draft-teams-grid">
          <div class="draft-team-box player"><div style="color:var(--p1);font-weight:800;">👤 ทีมของคุณ (${draftPlayerTeam.length}/5)</div><div class="draft-slot-list" id="draftPlayerSlotList">${renderSlots(draftPlayerTeam, true)}</div></div>
          <div class="draft-team-box bot"><div style="color:var(--p2);font-weight:800;">🤖 ทีมบอท (${draftBotTeam.length}/5)</div><div class="draft-slot-list">${renderSlots(draftBotTeam, false)}</div></div>
        </div>
      `;
      attachDraftDragEvents();
    }

    fetch('./images.json').then(r=>r.ok?r.json():null).then(map=>{
      if(!map) return;
      CHARACTERS.forEach(c=>{const u=map[c.id]||map[c.name]; if(u&&u!=='NONE') IMAGE_CACHE[c.id]=u;});
      saveImageCache(); renderRoster();
    }).catch(()=>{});
    renderRoster();

    // จำค่าเปิด/ปิดเสียง
    try { if (localStorage.getItem('ons_sound') === '0') toggleSound(); } catch (e) {}
    // เลือกช่องผู้เล่นด้วยคีย์บอร์ด
    ['slotP1', 'slotP2'].forEach(id => document.getElementById(id).addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.currentTarget.click(); }
    }));


    // การ์ดตัวละครในรายชื่อ: Tab ถึงได้ และกด Enter/Space เพื่อเลือก
    const rosterGridEl = document.getElementById('rosterGrid');
    const makeFocusable = () => rosterGridEl.querySelectorAll('.char-card').forEach(c => { c.tabIndex = 0; c.setAttribute('role', 'button'); });
    new MutationObserver(makeFocusable).observe(rosterGridEl, { childList: true });
    makeFocusable();
    rosterGridEl.addEventListener('keydown', e => {
      if ((e.key === 'Enter' || e.key === ' ') && e.target.classList.contains('char-card')) { e.preventDefault(); e.target.click(); }
    });


    // ===== ADAPTERS FOR MODE MENU, RANDOM MATCHUP, RULES & MODAL =====
    window.closeRosterModalOnOverlay = function(e) {
      if (e && e.target && e.target.id === 'rosterModal') closeRosterModal();
    };
    window.closeModePicker = function() {
      document.getElementById('modePicker')?.classList.remove('active');
    };
    window.toggleModeMenu = function() {
      const wrap = document.getElementById('modeDropdown');
      if (wrap) wrap.classList.toggle('open');
    };
    window.selectOnline = function(mode) {
      OnlineState.mode = mode;
      selectMode('online');
    };
    window.selectMode = function(mode) {
      document.getElementById('modeDropdown')?.classList.remove('open');
      document.getElementById('modeDropMenu')?.classList.remove('open');
      closeModePicker();
      if (typeof Auction === 'object' && mode !== 'auction' && typeof Auction.close === 'function') {
        Auction.close();
      }
      // ประมูลเป็นหน้าต่างซ้อน: ไม่สลับหน้าข้างหลัง กดปิดแล้วจะกลับหน้าเดิม
      if (mode === 'auction') return Auction.menu();
      switchAppMode(mode);
    };
    window.switchMainView = window.selectMode;
    window.toggleRulesGuide = function() {
      const r = document.getElementById('rulesView');
      const isRules = r && r.classList.contains('active');
      if (isRules) {
        const back = navHistory[navIndex - 1] || '1v1';
        switchAppMode(back === 'rules' ? '1v1' : back);
      } else {
        switchAppMode('rules');
        document.getElementById('rulesView')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    };
    window.navHistBack = function() { navStep(-1); };
    window.navHistFwd = function() { navStep(1); };
    window.randomizeMatchup = function() {
      if (document.getElementById('resultsView')?.classList.contains('active')) {
        backToSelection();
      }
      randomGuessMatchup();
    };
    document.addEventListener('click', function(e) {
      const wrap = document.getElementById('modeDropdown');
      if (wrap && !wrap.contains(e.target)) wrap.classList.remove('open');
    });