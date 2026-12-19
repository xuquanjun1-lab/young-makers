/* =========================================================
   最后一舞 · 2030 世界杯决赛
   Top-down 5v5 arcade football — no dependencies
   ========================================================= */
(function () {
  'use strict';

  /* =====================================================
     基础常量与工具
     ===================================================== */
  const TAU = Math.PI * 2;
  const W = 1280;
  const H = 760;

  const FIELD = { x: 112, y: 98, w: 1056, h: 564 };
  const CX = FIELD.x + FIELD.w / 2;      // 640
  const CY = FIELD.y + FIELD.h / 2;      // 380
  const FR = FIELD.x + FIELD.w;          // 1168
  const FB = FIELD.y + FIELD.h;          // 662
  const MOUTH_HALF = 78;
  const MOUTH_TOP = CY - MOUTH_HALF;     // 302
  const MOUTH_BOTTOM = CY + MOUTH_HALF;  // 458
  const GOAL_DEPTH = 38;
  const PEN_DEPTH = 148;
  const PEN_HALF = 148;
  const SIX_DEPTH = 58;
  const SIX_HALF = 88;
  const PEN_SPOT = 104;

  const HALF_LEN = 75;          // 每半场真实秒数（对应 45 分钟）
  const STOPPAGE_MAX = 5;       // 补时最多真实秒数
  const CHARGE_TIME = 0.62;
  const PLAYER_R = 15.5;
  const BALL_R = 8.5;

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const approach = (cur, target, delta) => (cur < target ? Math.min(cur + delta, target) : Math.max(cur - delta, target));
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);

  function angleDiff(a, b) {
    let d = (a - b + Math.PI) % TAU;
    if (d < 0) d += TAU;
    return d - Math.PI;
  }
  function lerpAngle(a, b, t) {
    return a + angleDiff(b, a) * t;
  }
  function distPointSegment(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1, dy = y2 - y1;
    const l2 = dx * dx + dy * dy;
    if (l2 < 1e-6) return Math.hypot(px - x1, py - y1);
    let t = ((px - x1) * dx + (py - y1) * dy) / l2;
    t = clamp(t, 0, 1);
    return Math.hypot(px - (x1 + dx * t), py - (y1 + dy * t));
  }
  function hexToRgba(hex, a) {
    const h = hex.replace('#', '');
    const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
    return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
  }
  function $(id) { return document.getElementById(id); }

  const FONT_CN = '"PingFang SC","HarmonyOS Sans SC","Microsoft YaHei",sans-serif';
  const FONT_NUM = '"DIN Alternate","Bahnschrift","Arial Narrow","Impact",Arial,sans-serif';
  const FONT_EN = '"Avenir Next Condensed","DIN Condensed","Arial Narrow",Arial,sans-serif';

  /* =====================================================
     球队、阵型、难度
     ===================================================== */
  const TEAMS = {
    POR: {
      code: 'POR', name: '葡萄牙', en: 'PORTUGAL', dir: 1,
      primary: '#e42546', secondary: '#00915a', trim: '#ffd7dd', kitText: '#ffffff',
      gk: '#f5b82e', gkText: '#3a2604', soft: '#ff8b9d', dark: '#5c0a1a',
      keeper: { name: '迪奥戈·科斯塔', short: '科斯塔', num: 1, speed: 54, keeper: 85, pass: 78, control: 62, tackle: 40 },
      players: [
        { role: 'DEF', name: '鲁本·迪亚斯', short: '迪亚斯', num: 4, nx: 0.24, ny: 0.50, speed: 74, shoot: 56, pass: 82, control: 74, tackle: 88, stamina: 86, aggression: 0.8 },
        { role: 'MID', name: '贝尔纳多·席尔瓦', short: 'B席', num: 10, nx: 0.41, ny: 0.27, speed: 80, shoot: 80, pass: 91, control: 90, tackle: 64, stamina: 86, aggression: 0.7, side: 'left' },
        { role: 'MID', name: '布鲁诺·费尔南德斯', short: 'B费', num: 8, nx: 0.41, ny: 0.73, speed: 78, shoot: 87, pass: 90, control: 84, tackle: 68, stamina: 88, aggression: 0.85, side: 'right' },
        { role: 'FWD', name: '克里斯蒂亚诺·罗纳尔多', short: 'C罗', num: 7, nx: 0.63, ny: 0.50, speed: 84, shoot: 95, pass: 78, control: 84, tackle: 42, stamina: 80, aggression: 0.35, star: true }
      ],
      chants: ['葡萄牙的红色浪潮，正在席卷马德里！', '五盾军团距离金杯只差最后一步！', 'C罗高高跃起，全场葡萄牙球迷起立欢呼！']
    },
    ARG: {
      code: 'ARG', name: '阿根廷', en: 'ARGENTINA', dir: -1,
      primary: '#7cc9f3', secondary: '#ffffff', trim: '#0b3f86', kitText: '#08264a',
      gk: '#6552e8', gkText: '#ffffff', soft: '#bfe6ff', dark: '#0b2c57',
      keeper: { name: '埃米利亚诺·马丁内斯', short: '大马丁', num: 23, speed: 54, keeper: 89, pass: 76, control: 62, tackle: 40 },
      players: [
        { role: 'DEF', name: '克里斯蒂安·罗梅罗', short: '罗梅罗', num: 13, nx: 0.24, ny: 0.50, speed: 76, shoot: 54, pass: 78, control: 74, tackle: 90, stamina: 88, aggression: 0.85 },
        { role: 'MID', name: '恩佐·费尔南德斯', short: '恩佐', num: 24, nx: 0.41, ny: 0.27, speed: 80, shoot: 82, pass: 89, control: 86, tackle: 76, stamina: 90, aggression: 0.8, side: 'left' },
        { role: 'MID', name: '亚历克西斯·麦卡利斯特', short: '麦卡利斯特', num: 20, nx: 0.41, ny: 0.73, speed: 78, shoot: 83, pass: 88, control: 85, tackle: 74, stamina: 88, aggression: 0.78, side: 'right' },
        { role: 'FWD', name: '利昂内尔·梅西', short: '梅西', num: 10, nx: 0.63, ny: 0.50, speed: 82, shoot: 94, pass: 93, control: 96, tackle: 36, stamina: 76, aggression: 0.3, star: true }
      ],
      chants: ['蓝白色的海洋，正在为潘帕斯雄鹰沸腾！', '梅西的每一次触球，都让整座球场屏住呼吸！', '阿根廷，别为爱你的人哭泣——今夜还不到时候！']
    }
  };

  const DIFFICULTY = {
    easy: {
      name: '新星', aiSpeed: 0.9, aiShoot: 0.86, aiTackle: 0.42, userBoost: 1.04,
      keeperSpeed: 0.88, gkRead: 0.16, oppScore: 0.68, cueAccuracy: 0.82, defendMs: 2800
    },
    normal: {
      name: '标准', aiSpeed: 0.975, aiShoot: 0.96, aiTackle: 0.55, userBoost: 1.0,
      keeperSpeed: 0.96, gkRead: 0.26, oppScore: 0.8, cueAccuracy: 0.64, defendMs: 2500
    },
    hard: {
      name: '传奇', aiSpeed: 1.03, aiShoot: 1.03, aiTackle: 0.68, userBoost: 0.99,
      keeperSpeed: 1.03, gkRead: 0.38, oppScore: 0.9, cueAccuracy: 0.46, defendMs: 2200
    }
  };

  /* =====================================================
     队徽 / 奖杯 SVG
     ===================================================== */
  function crestSVG(team) {
    const shield = 'M50 3 L94 16 V54 C94 81 74 99 50 113 C26 99 6 81 6 54 V16 Z';
    if (team === 'POR') {
      return `<svg viewBox="0 0 100 116" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <defs><clipPath id="clipPor"><path d="${shield}"/></clipPath></defs>
        <path d="${shield}" fill="#d81f3c"/>
        <g clip-path="url(#clipPor)">
          <rect x="0" y="0" width="36" height="116" fill="#046a38"/>
          <rect x="0" y="0" width="100" height="116" fill="url(#porShade)"/>
          <path d="M36 0 V116" stroke="#ffd86b" stroke-width="1.4" opacity=".65"/>
        </g>
        <defs>
          <linearGradient id="porShade" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stop-color="#ffffff" stop-opacity=".2"/>
            <stop offset=".5" stop-color="#ffffff" stop-opacity="0"/>
            <stop offset="1" stop-color="#000000" stop-opacity=".22"/>
          </linearGradient>
        </defs>
        <g fill="none" stroke="#ffd86b" stroke-linecap="round">
          <circle cx="50" cy="55" r="22" stroke-width="3"/>
          <ellipse cx="50" cy="55" rx="22" ry="9.5" stroke-width="2"/>
          <path d="M50 33 V77 M28 55 H72 M34 41 C43 48 57 48 66 41 M34 69 C43 62 57 62 66 69" stroke-width="2"/>
        </g>
        <path d="M50 41 L70 44 V59 C70 70 61 79 50 85 C39 79 30 70 30 59 V44 Z" fill="#fbfdff" stroke="#0b3f8f" stroke-width="2.2" stroke-linejoin="round"/>
        <g fill="#1a57b8">
          <circle cx="41.5" cy="52" r="3"/><circle cx="50" cy="50" r="3"/><circle cx="58.5" cy="52" r="3"/>
          <circle cx="45.5" cy="61" r="3"/><circle cx="54.5" cy="61" r="3"/>
        </g>
        <path d="M40 43 L60 43" stroke="#e8c260" stroke-width="2" stroke-linecap="round"/>
        <path d="${shield}" fill="none" stroke="#ffe08a" stroke-width="4.2" stroke-linejoin="round"/>
        <path d="M14 22 L24 18.5" stroke="#ffffff" stroke-width="2.4" stroke-linecap="round" opacity=".55"/>
      </svg>`;
    }
    const rays = Array.from({ length: 12 }, (_, i) => {
      const a = (i / 12) * TAU;
      const r1 = 18.5, r2 = 25;
      return `<line x1="${(50 + Math.cos(a) * r1).toFixed(1)}" y1="${(55 + Math.sin(a) * r1).toFixed(1)}" x2="${(50 + Math.cos(a) * r2).toFixed(1)}" y2="${(55 + Math.sin(a) * r2).toFixed(1)}"/>`;
    }).join('');
    return `<svg viewBox="0 0 100 116" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <defs><clipPath id="clipArg"><path d="${shield}"/></clipPath></defs>
        <path d="${shield}" fill="#f8fbff"/>
        <g clip-path="url(#clipArg)">
          <rect x="7" y="0" width="22" height="116" fill="#71bdec"/>
          <rect x="39" y="0" width="22" height="116" fill="#71bdec"/>
          <rect x="71" y="0" width="22" height="116" fill="#71bdec"/>
          <rect x="0" y="0" width="100" height="116" fill="url(#argShade)"/>
        </g>
        <defs>
          <linearGradient id="argShade" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stop-color="#ffffff" stop-opacity=".28"/>
            <stop offset=".5" stop-color="#ffffff" stop-opacity="0"/>
            <stop offset="1" stop-color="#06224a" stop-opacity=".28"/>
          </linearGradient>
        </defs>
        <g stroke="#f2ae27" stroke-width="2.6" stroke-linecap="round">${rays}</g>
        <circle cx="50" cy="55" r="13.5" fill="#ffd35c" stroke="#d9931b" stroke-width="2"/>
        <circle cx="50" cy="55" r="8.5" fill="none" stroke="#e7a121" stroke-width="1.5" opacity=".8"/>
        <path d="M45 54.5 C47 51.5 53 51.5 55 54.5 M45 57.5 C47 60 53 60 55 57.5" fill="none" stroke="#a86a0e" stroke-width="1.6" stroke-linecap="round"/>
        <path d="${shield}" fill="none" stroke="#ffdc86" stroke-width="4.2" stroke-linejoin="round"/>
        <path d="M14 22 L24 18.5" stroke="#ffffff" stroke-width="2.4" stroke-linecap="round" opacity=".6"/>
      </svg>`;
  }

  let trophyUid = 0;
  function trophySVG() {
    const id = 'trophy' + (++trophyUid);
    return `<svg viewBox="0 0 120 150" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="${id}a" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#fff5c9"/><stop offset=".38" stop-color="#ffc852"/>
          <stop offset=".72" stop-color="#e2921d"/><stop offset="1" stop-color="#b96a0d"/>
        </linearGradient>
        <linearGradient id="${id}b" x1="1" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#ffe9a6"/><stop offset=".5" stop-color="#f0a52d"/><stop offset="1" stop-color="#a85e0a"/>
        </linearGradient>
        <radialGradient id="${id}c" cx=".35" cy=".28" r=".85">
          <stop offset="0" stop-color="#fffbe8"/><stop offset=".42" stop-color="#ffd35c"/><stop offset="1" stop-color="#cf7d12"/>
        </radialGradient>
      </defs>
      <ellipse cx="60" cy="143" rx="35" ry="5" fill="rgba(0,0,0,.28)"/>
      <path d="M38 62 C22 72 20 93 34 103 C37 105 41 102 38 98 C28 91 30 79 42 71 Z" fill="url(#${id}b)"/>
      <path d="M82 62 C98 72 100 93 86 103 C83 105 79 102 82 98 C92 91 90 79 78 71 Z" fill="url(#${id}b)"/>
      <path d="M35 57 C36 80 47 94 60 97 C73 94 84 80 85 57 C79 67 70 71 60 71 C50 71 41 67 35 57 Z" fill="url(#${id}b)"/>
      <circle cx="60" cy="43" r="28" fill="url(#${id}c)"/>
      <path d="M40 35 C48 30 62 30 73 38 C66 42 61 49 61 55 C55 51 47 49 39 49 C37 44 38 39 40 35 Z" fill="#ffe9a3" opacity=".72"/>
      <path d="M76 44 C82 46 85 51 85 56 C80 56 75 54 71 51 C72 48 74 46 76 44 Z" fill="#ffe9a3" opacity=".55"/>
      <path d="M53 96 H67 L65 116 H55 Z" fill="url(#${id}b)"/>
      <rect x="43" y="114" width="34" height="9" rx="4" fill="url(#${id}a)"/>
      <rect x="35" y="122" width="50" height="12" rx="5" fill="url(#${id}a)"/>
      <rect x="39" y="125" width="42" height="5" rx="2.5" fill="#0f8b5e"/>
      <rect x="29" y="133" width="62" height="11" rx="5" fill="url(#${id}a)"/>
      <path d="M33 137 H86" stroke="#fff3c4" stroke-width="1.6" stroke-linecap="round" opacity=".6"/>
    </svg>`;
  }

  /* =====================================================
     DOM 引用
     ===================================================== */
  const app = $('app');
  const canvas = $('gameCanvas');
  const ctx = canvas.getContext('2d');

  const menuScreen = $('menuScreen');
  const hud = $('hud');
  const pauseScreen = $('pauseScreen');
  const halfScreen = $('halfScreen');
  const fullScreen = $('fullScreen');
  const penaltyScreen = $('penaltyScreen');
  const championScreen = $('championScreen');

  const scorePorEl = $('scorePor');
  const scoreArgEl = $('scoreArg');
  const gameClockEl = $('gameClock');
  const halfLabelEl = $('halfLabel');
  const possPorEl = $('possPor');
  const possArgEl = $('possArg');
  const commentaryEl = $('commentaryText');
  const commentaryBox = commentaryEl ? commentaryEl.parentElement : null;
  const fieldToast = $('fieldToast');
  const muteBtn = $('muteBtn');
  const pauseBtn = $('pauseBtn');

  const goalBanner = $('goalBanner');
  const gbTeam = $('gbTeam');
  const gbScorer = $('gbScorer');
  const gbScore = $('gbScore');

  const halfScoreEl = $('halfScore');
  const halfStatsEl = $('halfStats');
  const fullScoreEl = $('fullScore');
  const fullStatsEl = $('fullStats');

  const pk = {
    userTeam: 'POR', oppTeam: 'ARG',
    active: false, token: 0, phase: 'idle', busy: false,
    userGoals: 0, oppGoals: 0, userKicks: 0, oppKicks: 0,
    shotsUser: [], shotsOpp: [], oppTarget: null, defendTimer: null, defTimerAnim: null,
    finished: false
  };
  const pkStage = $('pkStage');
  const pkGoal = $('pkGoal');
  const pkZones = $('pkZones');
  const pkZoneEls = Array.from(document.querySelectorAll('.pk-zone'));
  const pkKeeper = $('pkKeeper');
  const pkBall = $('pkBall');
  const pkResult = $('pkResult');
  const pkStatusEl = $('pkStatus');
  const pkTimer = $('pkTimer');
  const pkTimerBar = $('pkTimerBar');
  const pkHistory = $('pkHistory');
  const pkScorePor = $('pkScorePor');
  const pkScoreArg = $('pkScoreArg');
  const pkCue = $('pkCue');

  document.querySelectorAll('[data-crest]').forEach((el) => { el.innerHTML = crestSVG(el.dataset.crest); });
  document.querySelectorAll('[data-trophy]').forEach((el) => { el.innerHTML = trophySVG(); });
  if (pkCue) pkCue.textContent = '';

  /* =====================================================
     音效引擎（WebAudio 合成，无外部素材）
     ===================================================== */
  const Sound = {
    ctx: null, master: null, noise: null, enabled: true,
    ambientGain: null, ready: false,

    init() {
      if (this.ctx) { this.resume(); return; }
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = this.enabled ? 0.55 : 0;
        this.master.connect(this.ctx.destination);
        const len = this.ctx.sampleRate * 2;
        const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const data = buf.getChannelData(0);
        let last = 0;
        for (let i = 0; i < len; i++) {
          const white = Math.random() * 2 - 1;
          last = (last + 0.035 * white) / 1.035;
          data[i] = white * 0.55 + last * 3.2;
        }
        this.noise = buf;
        this.buildAmbient();
        this.ready = true;
      } catch (e) { /* audio not available — game still works */ }
    },

    resume() {
      if (this.ctx && this.ctx.state === 'suspended') { try { this.ctx.resume(); } catch (e) {} }
    },

    setEnabled(on) {
      this.enabled = on;
      if (this.master && this.ctx) {
        this.master.gain.setTargetAtTime(on ? 0.55 : 0, this.ctx.currentTime, 0.04);
      }
    },

    buildAmbient() {
      const c = this.ctx;
      const src = c.createBufferSource();
      src.buffer = this.noise; src.loop = true;
      const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 430; bp.Q.value = 0.55;
      const g = c.createGain(); g.gain.value = 0.055;
      src.connect(bp); bp.connect(g); g.connect(this.master); src.start();
      const lfo = c.createOscillator(); lfo.frequency.value = 0.13;
      const lfoGain = c.createGain(); lfoGain.gain.value = 0.018;
      lfo.connect(lfoGain); lfoGain.connect(g.gain); lfo.start();
      this.ambientGain = g;
    },

    noiseBurst(dur, freq, q, gainVal, type = 'bandpass', delay = 0, attack = 0.01) {
      if (!this.ctx || !this.ready) return;
      const c = this.ctx; const t = c.currentTime + delay;
      const src = c.createBufferSource(); src.buffer = this.noise;
      src.playbackRate.value = 0.8 + Math.random() * 0.4;
      const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gainVal), t + attack);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(f); f.connect(g); g.connect(this.master);
      src.start(t, Math.random() * 1.2, dur + 0.05);
    },

    tone(freq, dur, gainVal, type = 'sine', delay = 0, slideTo = null) {
      if (!this.ctx || !this.ready) return;
      const c = this.ctx; const t = c.currentTime + delay;
      const o = c.createOscillator(); o.type = type;
      o.frequency.setValueAtTime(freq, t);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gainVal), t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(this.master);
      o.start(t); o.stop(t + dur + 0.03);
    },

    ui() { this.tone(680, 0.07, 0.045, 'triangle', 0, 920); },
    select() { this.tone(520, 0.08, 0.05, 'triangle', 0, 780); this.tone(1040, 0.09, 0.025, 'sine', 0.03); },

    kick(power = 0.6, soft = false) {
      this.noiseBurst(soft ? 0.07 : 0.11, soft ? 900 : 620, 1.1, soft ? 0.1 : 0.2 + power * 0.14, 'lowpass', 0, 0.004);
      this.tone(soft ? 140 : 120, 0.12, soft ? 0.14 : 0.2 + power * 0.12, 'sine', 0, soft ? 70 : 48);
    },

    shot(power) {
      this.kick(power, false);
      this.noiseBurst(0.16, 2600, 0.8, 0.07 + power * 0.04, 'bandpass', 0.01, 0.03);
    },

    tackle() {
      this.noiseBurst(0.1, 360, 1.0, 0.22, 'lowpass', 0, 0.004);
      this.tone(90, 0.1, 0.16, 'sine', 0, 55);
    },

    board() { this.noiseBurst(0.09, 280, 0.8, 0.13, 'lowpass', 0, 0.003); },

    post() {
      this.tone(1180, 0.42, 0.22, 'triangle', 0, 610);
      this.tone(1770, 0.25, 0.1, 'sine', 0, 1100);
    },

    save() {
      this.noiseBurst(0.15, 380, 0.9, 0.22, 'lowpass', 0, 0.005);
      this.crowdOh(0.8);
    },

    crowdOh(intensity = 1) {
      this.noiseBurst(0.7, 760, 0.6, 0.11 * intensity, 'bandpass', 0, 0.12);
      this.noiseBurst(0.55, 1500, 0.8, 0.05 * intensity, 'bandpass', 0.02, 0.12);
    },

    cheer(intensity = 1) {
      this.noiseBurst(2.6, 840, 0.55, 0.2 * intensity, 'bandpass', 0, 0.2);
      this.noiseBurst(2.2, 1500, 0.7, 0.11 * intensity, 'bandpass', 0.05, 0.25);
      this.noiseBurst(2.8, 320, 0.6, 0.16 * intensity, 'lowpass', 0, 0.22);
    },

    goal() {
      this.kick(1, false);
      this.tone(523, 0.5, 0.07, 'triangle', 0.03, 784);
      this.tone(784, 0.7, 0.055, 'triangle', 0.1, 1046);
      this.cheer(1.1);
    },

    whistle(long = false) {
      if (!this.ctx || !this.ready) return;
      const c = this.ctx; const t0 = c.currentTime;
      const mk = (f, start, dur, vol) => {
        const o = c.createOscillator(); o.type = 'triangle';
        const g = c.createGain();
        o.frequency.setValueAtTime(f * 0.94, t0 + start);
        o.frequency.linearRampToValueAtTime(f, t0 + start + 0.035);
        o.frequency.setValueAtTime(f, t0 + start + dur - 0.04);
        o.frequency.linearRampToValueAtTime(f * 0.92, t0 + start + dur);
        g.gain.setValueAtTime(0.0001, t0 + start);
        g.gain.exponentialRampToValueAtTime(vol, t0 + start + 0.025);
        g.gain.setValueAtTime(vol, t0 + start + Math.max(0.03, dur - 0.05));
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + start + dur);
        o.connect(g); g.connect(this.master);
        o.start(t0 + start); o.stop(t0 + start + dur + 0.04);
      };
      if (long) { mk(2250, 0, 0.24, 0.055); mk(2250, 0.32, 0.5, 0.06); mk(2390, 0.32, 0.5, 0.04); }
      else { mk(2280, 0, 0.34, 0.058); mk(2420, 0, 0.34, 0.038); }
    },

    penaltyKick() { this.kick(0.85, false); },
    penaltyResult(good) { if (good) { this.cheer(0.7); } else { this.crowdOh(0.8); } }
  };

  /* =====================================================
     游戏状态
     ===================================================== */
  const input = {
    keys: Object.create(null),
    joyX: 0, joyY: 0, joyActive: false,
    sprint: false, touchSprint: false,
    shootDown: false
  };
  let touchMode = false;

  function createStats() {
    return {
      possession: { POR: 0, ARG: 0 },
      shots: { POR: 0, ARG: 0 },
      onTarget: { POR: 0, ARG: 0 },
      saves: { POR: 0, ARG: 0 },
      tackles: { POR: 0, ARG: 0 },
      passes: { POR: 0, ARG: 0 },
      passesCompleted: { POR: 0, ARG: 0 },
      blocks: { POR: 0, ARG: 0 }
    };
  }

  const game = {
    mode: 'attract',        // attract | match
    state: 'menu',          // menu | playing | goal | halftime | fulltime | penalty | champion
    paused: false,
    userTeam: 'POR', oppTeam: 'ARG', difficulty: 'normal',
    half: 1, clock: 0, stoppage: false, stopTime: 0,
    score: { POR: 0, ARG: 0 },
    stats: createStats(),
    players: [], outfield: [], userPlayer: null,
    freeze: 0,
    goalTimer: 0, goalScoredBy: null, goalScorer: null, goalOwnGoal: false, goalTime: 0, returnState: 'playing',
    particles: [], dust: [],
    shake: 0, flash: 0,
    charge: { active: false, time: 0, power: 0 },
    passTarget: null,
    lastKickoffTeam: 'POR',
    finalInfo: null,
    sayTags: {},
    time: 0,
    hudDirty: true, lastClockText: '', lastPoss: -1, lastPossT: 0,
    crowdFlashes: [],
    attractResetTimer: 0
  };

  const ball = {
    x: CX, y: CY, prevX: CX, prevY: CY, vx: 0, vy: 0, z: 0, vz: 0, rot: 0,
    owner: null, lastTouch: null, lastTeam: null,
    shot: false, shotBy: null, shotTeam: null, shotOnTarget: false,
    isPass: false, intendedReceiver: null, passTeam: null,
    lockPlayer: null, lockTimer: 0,
    trail: []
  };

  const keys = input.keys;

  /* =====================================================
     球队 / 位置辅助
     ===================================================== */
  function teamDir(team) { return TEAMS[team].dir; }
  function attackGoalX(team) { return team === 'POR' ? FR : FIELD.x; }
  function ownGoalX(team) { return team === 'POR' ? FIELD.x : FR; }
  function otherTeam(team) { return team === 'POR' ? 'ARG' : 'POR'; }
  function inAttackU(team, x) {
    const u = (x - FIELD.x) / FIELD.w;
    return team === 'POR' ? u : 1 - u;
  }
  function fromAttackU(team, u) {
    return team === 'POR' ? FIELD.x + u * FIELD.w : FIELD.x + (1 - u) * FIELD.w;
  }
  function getKeeper(team) { return game.players.find((p) => p.team === team && p.isGK); }
  function getOutfield(team) { return game.outfield.filter((p) => p.team === team); }
  function allOutfield() { return game.outfield; }

  function nearestOutfield(team, x, y, exclude) {
    let best = null, bd = 1e9;
    for (const p of game.outfield) {
      if (p.team !== team || p === exclude) continue;
      const d = dist(p.x, p.y, x, y);
      if (d < bd) { bd = d; best = p; }
    }
    return best;
  }

  function makePlayer(teamKey, def, idx) {
    const p = {
      id: `${teamKey}-${idx}`, idx, team: teamKey, role: def.role, isGK: def.role === 'GK',
      name: def.name, short: def.short, num: def.num, stats: def,
      x: CX, y: CY, vx: 0, vy: 0, facing: teamKey === 'POR' ? 0 : Math.PI,
      dirX: teamKey === 'POR' ? 1 : -1, dirY: 0,
      nx: def.nx, ny: def.ny, side: def.side || 'mid', star: !!def.star,
      animPhase: Math.random() * 6, speedNow: 0, stamina: 100,
      stun: 0, tackleCooldown: 0, pickupLock: 0, actionLock: 0,
      lunge: 0, lungeDirX: 0, lungeDirY: 0,
      aiDecisionTimer: 0, aiPassTimer: 0, aiShootTimer: 0, aiTackleTimer: 0,
      supportJitter: (Math.random() - 0.5) * 0.06,
      gkHold: 0, reaction: 0, lastX: CX, lastY: CY, isUser: false
    };
    return p;
  }

  function buildPlayers() {
    game.players = [];
    for (const teamKey of ['POR', 'ARG']) {
      const T = TEAMS[teamKey];
      game.players.push(makePlayer(teamKey, Object.assign({ role: 'GK', nx: 0.055, ny: 0.5, speed: T.keeper.speed, shoot: 20, pass: T.keeper.pass, control: T.keeper.control, tackle: 40, stamina: 95, keeper: T.keeper.keeper }, T.keeper), 0));
      T.players.forEach((d, i) => game.players.push(makePlayer(teamKey, d, i + 1)));
    }
    game.outfield = game.players.filter((p) => !p.isGK);
  }

  function basePosition(p, kickTeam) {
    if (p.isGK) return { x: fromAttackU(p.team, 0.06), y: CY };
    const maxU = p.role === 'FWD' ? (kickTeam && p.team !== kickTeam ? 0.395 : 0.44) : 0.42;
    const u = clamp(p.nx, 0.16, maxU);
    const v = clamp(p.ny + p.supportJitter, 0.14, 0.86);
    return { x: fromAttackU(p.team, u), y: FIELD.y + v * FIELD.h };
  }

  function formationTarget(p, phase) {
    const bU = inAttackU(p.team, ball.x);
    const bY = clamp((ball.y - FIELD.y) / FIELD.h, 0, 1);
    let u = p.isGK ? 0.06 : p.nx;
    let ny = p.isGK ? 0.5 : p.ny;
    if (!p.isGK) {
      let shift = (bU - 0.5) * (p.role === 'DEF' ? 0.30 : p.role === 'MID' ? 0.44 : 0.42);
      let adj = 0;
      if (phase === 'attack') adj = p.role === 'DEF' ? 0.06 : p.role === 'MID' ? 0.11 : 0.14;
      else if (phase === 'defend') adj = p.role === 'DEF' ? -0.085 : p.role === 'MID' ? -0.08 : -0.05;
      u = clamp(u + shift + adj, 0.11, 0.9);
      const follow = p.role === 'DEF' ? 0.2 : 0.25;
      ny = clamp(ny + (bY - 0.5) * follow, 0.12, 0.88);
      if (p.role === 'FWD') ny = clamp(0.5 + (ny - 0.5) * 0.85 + (bY - 0.5) * 0.14, 0.22, 0.78);
    }
    return { x: fromAttackU(p.team, u), y: FIELD.y + ny * FIELD.h };
  }

  function baseSpeedOf(p) {
    let s = p.isGK ? 190 + p.stats.speed * 0.45 : 182 + p.stats.speed * 1.05;
    if (game.mode === 'match') {
      if (p.team === game.oppTeam) s *= DIFFICULTY[game.difficulty].aiSpeed;
      else if (p === game.userPlayer) s *= DIFFICULTY[game.difficulty].userBoost;
    }
    return s;
  }

  /* =====================================================
     控制切换 / 蓄力
     ===================================================== */
  function cancelCharge() {
    game.charge.active = false;
    game.charge.time = 0;
    game.charge.power = 0;
  }

  function clearControl() {
    if (game.userPlayer) game.userPlayer.isUser = false;
    game.userPlayer = null;
    cancelCharge();
  }

  function assignControl(p) {
    if (!p || p.isGK) return;
    if (game.userPlayer === p) return;
    if (game.userPlayer) game.userPlayer.isUser = false;
    game.userPlayer = p;
    p.isUser = true;
    cancelCharge();
    game.passTarget = null;
  }

  /* =====================================================
     球权
     ===================================================== */
  function releaseBall(owner) {
    if (owner) { ball.lastTouch = owner; ball.lastTeam = owner.team; }
    ball.owner = null;
  }

  function giveBall(p, meta = {}) {
    const prev = ball.owner;
    ball.owner = p;
    ball.vx = 0; ball.vy = 0; ball.z = 0; ball.vz = 0;
    ball.lastTouch = p; ball.lastTeam = p.team;
    ball.shot = false; ball.shotBy = null; ball.shotTeam = null; ball.shotOnTarget = false;
    ball.isPass = false; ball.intendedReceiver = null; ball.passTeam = null;
    ball.lockPlayer = null; ball.lockTimer = 0;
    ball.trail.length = 0;
    if (p.isGK) {
      p.gkHold = 0.9; p.actionLock = 0.9; p.vx = 0; p.vy = 0;
    } else {
      p.pickupLock = 0.08;
    }
    if (meta && meta.tackle) p.tackleCooldown = Math.max(p.tackleCooldown, 0.25);

    if (game.mode === 'match' && (game.state === 'playing' || game.state === 'goal')) {
      if (p.team === game.userTeam) {
        if (!p.isGK) {
          assignControl(p);
        } else if (!game.userPlayer || game.userPlayer.isGK) {
          const c = nearestOutfield(game.userTeam, ball.x, ball.y);
          if (c) assignControl(c);
        }
      } else {
        const c = nearestOutfield(game.userTeam, ball.x, ball.y);
        if (c) assignControl(c);
      }
    }
    if (p === game.userPlayer) cancelCharge();
  }

  /* =====================================================
     进球、开球、半场
     ===================================================== */
  function showFieldToast(text) {
    if (!fieldToast) return;
    fieldToast.textContent = text;
    fieldToast.classList.remove('show');
    void fieldToast.offsetWidth;
    fieldToast.classList.add('show');
  }

  function updateScoreHud(popTeam) {
    scorePorEl.textContent = String(game.score.POR);
    scoreArgEl.textContent = String(game.score.ARG);
    if (popTeam === 'POR' || popTeam === 'ARG') {
      const el = popTeam === 'POR' ? scorePorEl : scoreArgEl;
      el.classList.remove('pop');
      void el.offsetWidth;
      el.classList.add('pop');
    }
    game.hudDirty = true;
  }

  function resetKickoff(kickTeam, opts = {}) {
    clearBallFlags();
    game.freeze = opts.freeze != null ? opts.freeze : 0.75;
    cancelCharge();
    game.passTarget = null;
    game.lastKickoffTeam = kickTeam;

    for (const p of game.players) {
      const pos = basePosition(p, kickTeam);
      p.x = pos.x; p.y = pos.y; p.lastX = p.x; p.lastY = p.y;
      p.vx = 0; p.vy = 0; p.speedNow = 0;
      p.facing = p.team === 'POR' ? 0 : Math.PI;
      p.dirX = teamDir(p.team); p.dirY = 0;
      p.stun = 0; p.tackleCooldown = 0; p.actionLock = 0; p.lunge = 0;
      p.gkHold = 0; p.reaction = 0; p.aiTackleTimer = 0; p.aiShootTimer = 0; p.aiPassTimer = 0;
      p.pickupLock = 0;
    }

    const kicking = game.players.filter((p) => p.team === kickTeam && !p.isGK);
    const fwd = kicking.find((p) => p.role === 'FWD') || kicking[0];
    const dir = teamDir(kickTeam);
    fwd.x = CX - dir * 24; fwd.y = CY; fwd.facing = dir > 0 ? 0 : Math.PI;

    ball.x = CX; ball.y = CY; ball.prevX = CX; ball.prevY = CY;
    ball.vx = 0; ball.vy = 0; ball.z = 0; ball.vz = 0; ball.rot = 0;
    ball.owner = fwd; ball.lastTouch = fwd; ball.lastTeam = kickTeam;
    ball.lockPlayer = null; ball.lockTimer = 0;
    ball.trail.length = 0;

    if (game.mode === 'match') {
      let pickP = fwd;
      if (kickTeam !== game.userTeam) {
        pickP = nearestOutfield(game.userTeam, CX, CY) || getOutfield(game.userTeam)[0];
      }
      assignControl(pickP);
      if (!opts.silent) showFieldToast(opts.toast || '开球');
    } else {
      clearControl();
    }
  }

  function clearBallFlags() {
    ball.shot = false; ball.shotBy = null; ball.shotTeam = null; ball.shotOnTarget = false;
    ball.isPass = false; ball.intendedReceiver = null; ball.passTeam = null;
    ball.lockPlayer = null; ball.lockTimer = 0;
  }

  function resetMatchState() {
    game.score.POR = 0; game.score.ARG = 0;
    game.stats = createStats();
    game.half = 1; game.clock = 0; game.stoppage = false; game.stopTime = 0;
    game.freeze = 0; game.goalTimer = 0; game.goalScoredBy = null; game.goalScorer = null; game.goalOwnGoal = false;
    game.particles.length = 0; game.dust.length = 0;
    game.shake = 0; game.flash = 0;
    game.charge.active = false; game.charge.time = 0; game.charge.power = 0;
    game.sayTags = {};
    game.paused = false; game.returnState = 'playing';
    game.finalInfo = null;
    updateScoreHud();
  }

  function resetAttract() {
    game.mode = 'attract';
    game.state = 'menu';
    game.paused = false;
    game.score.POR = 0; game.score.ARG = 0;
    game.stats = createStats();
    game.half = 1; game.clock = 0; game.stoppage = false; game.stopTime = 0;
    game.particles.length = 0; game.dust.length = 0;
    game.shake = 0; game.flash = 0; game.goalTimer = 0;
    game.returnState = 'menu';
    resetKickoff('POR', { silent: true, freeze: 0.6 });
    clearControl();
  }

  function startMatch() {
    closeAllScreens();
    Sound.init(); Sound.resume(); Sound.ui(); Sound.whistle(false);
    game.mode = 'match';
    game.state = 'playing';
    game.userTeam = menuSelection.team;
    game.oppTeam = otherTeam(game.userTeam);
    game.difficulty = menuSelection.diff;
    resetMatchState();
    resetKickoff(game.userTeam, { toast: '开球', freeze: 0.9 });
    app.classList.remove('in-menu');
    hud.classList.remove('hidden');
    hud.setAttribute('aria-hidden', 'false');
    game.lastClockText = ''; game.lastPoss = -1; game.lastPossT = 0;
    updateHud(true);
    setCommentary('马德里之夜，2030 世界杯决赛正式打响！', '');
    Sound.cheer(0.55);
  }

  function startSecondHalf() {
    halfScreen.classList.add('hidden');
    Sound.resume(); Sound.whistle(false);
    game.state = 'playing';
    game.half = 2; game.clock = 0; game.stoppage = false; game.stopTime = 0;
    resetKickoff(game.oppTeam, { toast: '下半场', freeze: 0.9 });
    setCommentary(`下半场开始，${TEAMS[game.oppTeam].name}率先开球，双方易边再战。`, '');
  }

  function endPeriod() {
    cancelCharge();
    if (game.half === 1) {
      game.state = 'halftime';
      game.paused = false;
      Sound.whistle(true);
      setCommentary('半场哨响，双方进入更衣室。', '');
      fillStatsPanel(halfScoreEl, halfStatsEl);
      halfScreen.classList.remove('hidden');
    } else {
      game.state = 'fulltime';
      game.paused = false;
      Sound.whistle(true);
      fillStatsPanel(fullScoreEl, fullStatsEl);
      if (game.score.POR === game.score.ARG) {
        setCommentary('常规时间战平，比赛进入点球大战！', 'goal');
        fullScreen.classList.remove('hidden');
      } else {
        const winner = game.score.POR > game.score.ARG ? 'POR' : 'ARG';
        setCommentary(`全场比赛结束，${TEAMS[winner].name}捧起金杯！`, 'goal');
        showChampion(winner, { penalty: null });
      }
    }
  }

  function goHome() {
    closeAllScreens();
    pk.active = false; pk.token++;
    clearPkTimer();
    hud.classList.add('hidden');
    hud.setAttribute('aria-hidden', 'true');
    goalBanner.classList.remove('show');
    app.classList.add('in-menu');
    menuScreen.classList.remove('hidden');
    resetAttract();
  }

  function pauseGame() {
    if (game.state !== 'playing' || game.paused) return;
    game.paused = true;
    cancelCharge();
    pauseScreen.classList.remove('hidden');
  }

  function resumeGame() {
    if (!game.paused) return;
    game.paused = false;
    pauseScreen.classList.add('hidden');
    Sound.resume();
    input.shootDown = false;
  }

  /* =====================================================
     传球 / 射门 / 抢断
     ===================================================== */
  function pickPassTarget(p, aim, forAI) {
    const dir = teamDir(p.team);
    const opps = game.players.filter((o) => o.team !== p.team);
    const mates = game.outfield.filter((m) => m.team === p.team && m !== p && !m.isGK);
    let best = null, bestScore = -1e9;
    for (const mate of mates) {
      const dx = mate.x - p.x, dy = mate.y - p.y;
      const d = Math.hypot(dx, dy);
      if (d < 58 || d > 600) continue;
      const ux = dx / d, uy = dy / d;
      const align = aim ? ux * aim.x + uy * aim.y : ux * dir;
      if (forAI && !aim && align < -0.5) continue;
      // lane risk
      let lane = 999;
      for (const o of opps) {
        const t = clamp(((o.x - p.x) * ux + (o.y - p.y) * uy), 0, d);
        const px = p.x + ux * t, py = p.y + uy * t;
        // opponents very close to the passer shouldn't count as blocking the lane
        if (t < 26) continue;
        const dd = Math.hypot(o.x - px, o.y - py);
        if (dd < lane) lane = dd;
      }
      let open = 200;
      for (const o of opps) {
        if (o.isGK) continue;
        const dd = Math.hypot(o.x - mate.x, o.y - mate.y);
        if (dd < open) open = dd;
      }
      const progress = (mate.x - p.x) * dir;
      const distGoalMate = Math.hypot(attackGoalX(p.team) - mate.x, CY - mate.y);
      let score = progress * 0.55 + Math.min(open, 150) * 0.72 + Math.min(lane, 72) * 1.25
        + align * (aim ? 170 : 48) - Math.abs(d - 235) * 0.27;
      if (mate.role === 'FWD') score += 14;
      if (mate.role === 'DEF') score -= 12;
      if (mate.stun > 0) score -= 65;
      if (open < 32) score -= 92;
      if (lane < 22) score -= 115;
      if (aim && align < 0.12) score -= 140;
      if (distGoalMate < 250) score += 20;
      // avoid passing across our own goal mouth
      if (mate.role === 'DEF' && inAttackU(p.team, p.x) < 0.25 && inAttackU(p.team, mate.x) < 0.25) score -= 30;
      if (score > bestScore) { bestScore = score; best = mate; }
    }
    return best ? { mate: best, score: bestScore } : null;
  }

  function passBall(p, mate, opts = {}) {
    if (!p || !mate || ball.owner !== p) return;
    const T = TEAMS[p.team];
    const dx0 = mate.x - p.x, dy0 = mate.y - p.y;
    const d = Math.hypot(dx0, dy0) || 1;
    const speed = clamp(d * 2.05 + 330, 500, 800) * (0.95 + p.stats.pass * 0.0007);
    const lead = clamp(d / speed, 0.12, 0.42) * 0.72;
    const tx = mate.x + mate.vx * lead;
    const ty = mate.y + mate.vy * lead;
    let ang = Math.atan2(ty - p.y, tx - p.x);
    // pressure
    let near = 999;
    for (const o of game.players) {
      if (o.team === p.team || o.isGK) continue;
      const dd = dist(o.x, o.y, p.x, p.y);
      if (dd < near) near = dd;
    }
    let errBase = 0.014 + (100 - p.stats.pass) * 0.0011;
    if (near < 38) errBase += 0.018;
    if (game.mode === 'match') {
      if (p.team === game.oppTeam) errBase *= game.difficulty === 'easy' ? 1.6 : game.difficulty === 'hard' ? 0.78 : 1;
      else errBase *= 1.06;
    }
    if (p.isGK) errBase *= 1.1;
    const err = (Math.random() * 2 - 1) * errBase;
    ang += err;
    releaseBall(p);
    p.actionLock = 0.14;
    ball.vx = Math.cos(ang) * speed;
    ball.vy = Math.sin(ang) * speed;
    ball.vz = 12 + Math.min(26, d * 0.035);
    ball.z = 0.5;
    ball.isPass = true; ball.passTeam = p.team; ball.intendedReceiver = mate;
    ball.shot = false; ball.shotBy = null; ball.shotTeam = null; ball.shotOnTarget = false;
    ball.lockPlayer = p; ball.lockTimer = 0.3;
    ball.lastTouch = p; ball.lastTeam = p.team;
    game.stats.passes[p.team]++;
    if (p === game.userPlayer) game.passTarget = mate;
    Sound.kick(0.5, true);
    if (!p.isGK) spawnDust(p.x, p.y, '#d8f0df', 2);
  }

  // 简化操作：射门自动瞄准远离门将的球门一角，无需手动蓄力或对准。
  function computeUserAim(p) {
    const gx = attackGoalX(p.team);
    const oppGK = getKeeper(otherTeam(p.team));
    let cornerY = CY;
    if (oppGK) cornerY = oppGK.y <= CY ? MOUTH_BOTTOM - 24 : MOUTH_TOP + 24;
    const ang = Math.atan2(cornerY - p.y, gx - p.x);
    return { angle: ang, x: Math.cos(ang), y: Math.sin(ang) };
  }

  function shootBall(p, power, angle, opts = {}) {
    const T = TEAMS[p.team];
    const gx = attackGoalX(p.team);
    power = clamp(power, 0.18, 1);
    // inaccuracy
    let sigma = 0.018 + (100 - p.stats.shoot) * 0.0011;
    if (p.team === game.oppTeam && game.mode === 'match') sigma *= game.difficulty === 'easy' ? 1.5 : game.difficulty === 'hard' ? 0.82 : 1;
    if (!opts.ai) sigma *= 0.6;
    angle += (Math.random() * 2 - 1) * sigma;

    const speed = (565 + 475 * power + (p.stats.shoot - 80) * 3.2) * (opts.ai ? 0.98 : 1);
    releaseBall(p);
    const dirX = Math.cos(angle), dirY = Math.sin(angle);
    ball.vx = dirX * speed; ball.vy = dirY * speed;
    ball.vz = 34 + power * 62; ball.z = 1;
    ball.shot = true; ball.shotBy = p; ball.shotTeam = p.team;
    ball.isPass = false; ball.intendedReceiver = null; ball.passTeam = null;
    ball.lockPlayer = p; ball.lockTimer = 0.32;
    ball.lastTouch = p; ball.lastTeam = p.team;
    p.actionLock = 0.22;
    game.stats.shots[p.team]++;

    // would it be on target?
    let onTarget = false;
    if (dirX * (gx - p.x) > 0.001) {
      const t = (gx - ball.x) / ball.vx;
      if (t > 0) {
        const yAt = ball.y + ball.vy * t;
        if (yAt > MOUTH_TOP + 2 && yAt < MOUTH_BOTTOM - 2) onTarget = true;
      }
    }
    ball.shotOnTarget = onTarget;
    // opponent keeper reaction
    const oppGK = getKeeper(otherTeam(p.team));
    if (oppGK) oppGK.reaction = 0.085 + Math.max(0, (95 - oppGK.stats.keeper) * 0.003) + (opts.ai ? 0.015 : 0);
    if (oppGK) oppGK.reaction *= p.team === game.oppTeam ? (game.difficulty === 'easy' ? 1.25 : game.difficulty === 'hard' ? 0.85 : 1) : 1;

    game.shake = Math.max(game.shake, 1.6 + power * 2.6);
    Sound.shot(power);
    spawnDust(p.x, p.y, '#e9f7ee', 3 + Math.floor(power * 3));
    game.passTarget = null;
    if (!opts.ai) cancelCharge();
  }

  function getChargePower() {
    return clamp(0.18 + clamp(game.charge.time / CHARGE_TIME, 0, 1) * 0.82, 0.18, 1);
  }

  // 简化操作：有球时按一下直接射门；无球时按一下抢断。无需长按蓄力。
  function onShootDown() {
    if (game.state !== 'playing' || game.paused || game.freeze > 0) return;
    const p = game.userPlayer;
    if (!p) return;
    input.shootDown = true;
    if (ball.owner === p) {
      const aim = computeUserAim(p);
      shootBall(p, 0.86, aim.angle, { ai: false });
    } else {
      attemptTackle(p, true);
    }
  }

  function onShootUp() {
    input.shootDown = false;
  }

  function onPassDown() {
    if (game.state !== 'playing' || game.paused || game.freeze > 0) return;
    const p = game.userPlayer;
    if (!p) return;
    if (ball.owner === p) {
      const iv = getMoveVector();
      const hasAim = Math.hypot(iv.x, iv.y) > 0.22;
      const aim = hasAim ? { x: iv.x, y: iv.y } : null;
      const best = pickPassTarget(p, aim, false);
      if (best) {
        passBall(p, best.mate);
      } else {
        // fallback: push the ball forward toward the far corner
        const mate = getOutfield(p.team).filter((m) => m !== p).sort((a, b) => (b.x - a.x) * teamDir(p.team))[0];
        if (mate) passBall(p, mate);
      }
    } else {
      // switch to the outfield player closest to the ball
      const cur = game.userPlayer;
      const cands = getOutfield(game.userTeam).filter((m) => m !== cur).sort((a, b) => dist(a.x, a.y, ball.x, ball.y) - dist(b.x, b.y, ball.x, ball.y));
      if (cands.length) {
        assignControl(cands[0]);
        Sound.ui();
      }
    }
  }

  function stageTackleFx(x, y) {
    spawnDust(x, y, '#e8f8e9', 6);
  }

  function attemptTackle(p, isUser) {
    if (p.stun > 0 || p.tackleCooldown > 0 || p.isGK || ball.owner === p) return false;
    p.tackleCooldown = 0.68;
    let tx = ball.x, ty = ball.y;
    const owner = ball.owner;
    if (owner) { tx = owner.x; ty = owner.y; }
    const dx = tx - p.x, dy = ty - p.y;
    const d = Math.hypot(dx, dy) || 1;
    p.lunge = 0.2;
    p.lungeDirX = dx / d; p.lungeDirY = dy / d;
    p.facing = Math.atan2(dy, dx);

    if (owner) {
      if (owner.isGK || owner.team === p.team) return false;
      if (d < 52) {
        let chance;
        if (isUser) {
          chance = 0.52 + (p.stats.tackle - owner.stats.control) * 0.005 + (p.stats.tackle - 70) * 0.003;
        } else {
          chance = 0.44 + (p.stats.tackle - owner.stats.control) * 0.0065 + (p.stats.tackle - 70) * 0.003;
          const df = (game.mode === 'match' && p.team === game.oppTeam) ? DIFFICULTY[game.difficulty].aiTackle / 0.55 : 0.9;
          chance *= df;
        }
        const rel = owner.vx * (p.x - owner.x) + owner.vy * (p.y - owner.y);
        if (rel > 40) chance += 0.06;
        chance = clamp(chance, 0.16, 0.9);
        if (Math.random() < chance) {
          owner.stun = 0.34; owner.lunge = 0;
          if (owner === game.userPlayer) cancelCharge();
          p.lunge = 0.13;
          giveBall(p, { tackle: true });
          game.stats.tackles[p.team]++;
          game.shake = Math.max(game.shake, 3);
          Sound.tackle();
          stageTackleFx(owner.x, owner.y);
          if (game.mode === 'match') {
            speak('tackle', pick([
              `${p.short} 精准抢断，夺回球权！`,
              `${p.short} 卡住身位，把球断了下来！`,
              `漂亮的防守！${p.short} 从脚下将球捅走。`,
              `${p.short} 贴身逼抢成功，球权易主！`
            ]), 2.2);
          }
          return true;
        } else {
          p.stun = isUser ? 0.24 : 0.34;
          return false;
        }
      }
      return false;
    }
    if (d < 46) {
      if (game.state === 'playing' || game.state === 'menu') {
        giveBall(p, { looseClaim: true });
        return true;
      }
    }
    return false;
  }

  /* =====================================================
     移动
     ===================================================== */
  function applyMovement(p, mx, my, sprint, dt, speedMul = 1) {
    if (p.isGK) return;
    p.lastX = p.x; p.lastY = p.y;
    const base = baseSpeedOf(p);

    if (p.stun > 0) {
      p.vx = approach(p.vx, 0, 1500 * dt);
      p.vy = approach(p.vy, 0, 1500 * dt);
      p.x = clamp(p.x + p.vx * dt, FIELD.x + 10, FR - 10);
      p.y = clamp(p.y + p.vy * dt, FIELD.y + 12, FB - 12);
      p.speedNow = Math.hypot(p.vx, p.vy);
      return;
    }

    if (p.lunge > 0) {
      const ls = base * 1.72;
      p.vx = p.lungeDirX * ls; p.vy = p.lungeDirY * ls;
      p.x = clamp(p.x + p.vx * dt, FIELD.x + 10, FR - 10);
      p.y = clamp(p.y + p.vy * dt, FIELD.y + 12, FB - 12);
      p.facing = lerpAngle(p.facing, Math.atan2(p.lungeDirY, p.lungeDirX), 0.4);
      p.speedNow = Math.hypot(p.vx, p.vy);
      p.animPhase += dt * 16;
      return;
    }

    const mag = Math.hypot(mx, my);
    const moving = mag > 0.08;
    const canSprint = sprint && moving && p.stamina > 5;
    let sprintMul = 1;
    if (canSprint) sprintMul = 1.17 + 0.08 * clamp(p.stamina / 65, 0, 1);
    let targetSpeed = base * speedMul * sprintMul;
    if (ball.owner === p) targetSpeed *= 0.95;
    let dvx = 0, dvy = 0;
    if (moving) {
      const n = Math.min(1, mag);
      dvx = (mx / mag) * targetSpeed * n;
      dvy = (my / mag) * targetSpeed * n;
    }
    const accel = moving ? 1650 : 2200;
    p.vx = approach(p.vx, dvx, accel * dt);
    p.vy = approach(p.vy, dvy, accel * dt);
    p.x = clamp(p.x + p.vx * dt, FIELD.x + 10, FR - 10);
    p.y = clamp(p.y + p.vy * dt, FIELD.y + 12, FB - 12);

    const sp = Math.hypot(p.vx, p.vy);
    p.speedNow = sp;
    p.dirX = p.vx; p.dirY = p.vy;

    if (moving) {
      const targetAngle = Math.atan2(my, mx);
      p.facing = lerpAngle(p.facing, targetAngle, 1 - Math.exp(-14 * dt));
    } else if (ball.owner === p) {
      const ga = teamDir(p.team) > 0 ? 0 : Math.PI;
      p.facing = lerpAngle(p.facing, ga, 1 - Math.exp(-5 * dt));
    } else if (p.role !== 'GK') {
      const ba = Math.atan2(ball.y - p.y, ball.x - p.x);
      p.facing = lerpAngle(p.facing, ba, 1 - Math.exp(-3.5 * dt));
    }

    if (canSprint && sp > 80) {
      p.stamina = Math.max(0, p.stamina - 15 * dt);
    } else if (p.stamina < 100) {
      p.stamina = Math.min(100, p.stamina + (ball.owner === p ? 4 : 10) * dt);
    }
    p.animPhase += dt * (3 + sp * 0.05);
  }

  function moveTo(p, tx, ty, sprint, dt, speedMul = 1, slowRadius = 22) {
    const dx = tx - p.x, dy = ty - p.y;
    const d = Math.hypot(dx, dy);
    if (d < 3) { applyMovement(p, 0, 0, false, dt, speedMul); return; }
    let mag = 1;
    if (slowRadius > 0 && d < slowRadius) mag = clamp(d / slowRadius, 0.28, 1);
    applyMovement(p, (dx / d) * mag, (dy / d) * mag, sprint, dt, speedMul);
  }

  function getMoveVector() {
    if (input.joyActive && Math.hypot(input.joyX, input.joyY) > 0.12) {
      return { x: input.joyX, y: input.joyY };
    }
    let x = 0, y = 0;
    if (keys.KeyA || keys.ArrowLeft || keys.KeyH) x -= 1;
    if (keys.KeyD || keys.ArrowRight || keys.KeyL) x += 1;
    if (keys.KeyW || keys.ArrowUp || keys.KeyT) y -= 1;
    if (keys.KeyS || keys.ArrowDown || keys.KeyG) y += 1;
    const l = Math.hypot(x, y);
    if (l > 1) { x /= l; y /= l; }
    return { x, y };
  }

  /* =====================================================
     AI：持球者
     ===================================================== */
  function aiShoot(p, distG, oppGK) {
    const gx = attackGoalX(p.team);
    let targetY;
    if (oppGK && oppGK.y < CY) targetY = MOUTH_BOTTOM - 20 - Math.random() * 17;
    else targetY = MOUTH_TOP + 20 + Math.random() * 17;
    if (distG < 120 && oppGK) {
      // close range: pick whichever side the keeper is not on
      targetY = oppGK.y <= CY ? MOUTH_BOTTOM - 16 : MOUTH_TOP + 16;
      if (Math.random() < 0.25) targetY = CY + (oppGK.y <= CY ? 36 : -36);
    }
    const angle = Math.atan2(targetY - p.y, gx - p.x);
    const power = clamp(0.42 + distG / 360, 0.5, 0.98);
    shootBall(p, power, angle, { ai: true });
  }

  function aiWithBall(p, dt) {
    const dir = teamDir(p.team);
    const gx = attackGoalX(p.team);
    const distG = Math.hypot(gx - p.x, CY - p.y);
    const oppGK = getKeeper(otherTeam(p.team));
    let near = 999, nearOpp = null;
    for (const o of game.players) {
      if (o.team === p.team || o.isGK) continue;
      const d = Math.hypot(o.x - p.x, o.y - p.y);
      if (d < near) { near = d; nearOpp = o; }
    }
    const diff = DIFFICULTY[game.difficulty];
    const isOpp = game.mode === 'match' && p.team === game.oppTeam;
    const aiShootFactor = isOpp ? diff.aiShoot : 0.95;

    // --- shoot?
    if (p.aiShootTimer <= 0 && p.actionLock <= 0) {
      const shootRange = 165 + p.stats.shoot * 1.35; // 95 → 293, 80 → 273
      const angleOk = Math.abs(p.y - CY) < 265 - distG * 0.28;
      if (distG < shootRange && angleOk) {
        let chance;
        if (distG < 135) chance = 0.7;
        else if (distG < 210) chance = 0.47;
        else if (distG < 255) chance = 0.23;
        else chance = 0.11;
        if (near < 46) chance += 0.1;
        if (oppGK && Math.abs(oppGK.y - CY) > 38) chance += 0.13;
        chance = clamp(chance * aiShootFactor, 0, 0.93);
        if (Math.random() < chance) {
          p.aiShootTimer = 1.0 + Math.random() * 0.7;
          aiShoot(p, distG, oppGK);
          return;
        }
        p.aiShootTimer = 0.22 + Math.random() * 0.16;
      }
    }

    // --- pass?
    if (p.aiPassTimer <= 0 && p.actionLock <= 0) {
      p.aiPassTimer = 0.26 + Math.random() * 0.22;
      const best = pickPassTarget(p, null, true);
      if (best) {
        let passChance;
        if (near < 40) passChance = 0.86;
        else if (near < 62) passChance = 0.55;
        else if (best.score > 95) passChance = 0.4;
        else if (best.score > 65) passChance = 0.2;
        else passChance = 0.07;
        if (p.role === 'DEF' && near < 82) passChance = Math.max(passChance, 0.52);
        if (p.role === 'FWD' && distG < 235) passChance *= 0.45;
        if (isOpp && game.difficulty === 'easy') passChance *= 0.92;
        if (Math.random() < passChance) {
          passBall(p, best.mate);
          return;
        }
      }
    }

    // --- carry
    let tx = gx, ty = CY;
    if (distG < 345 && oppGK) {
      ty = oppGK.y <= CY ? MOUTH_BOTTOM - 18 : MOUTH_TOP + 18;
      tx = gx;
    }
    let dx = tx - p.x, dy = ty - p.y;
    const dl = Math.hypot(dx, dy) || 1;
    dx /= dl; dy /= dl;
    let mx = dx * 1.0 + dir * 0.22;
    let my = dy * 0.62;
    // avoid opponents
    for (const o of game.players) {
      if (o.team === p.team || o.isGK) continue;
      const ox = p.x - o.x, oy = p.y - o.y;
      const od = Math.hypot(ox, oy);
      if (od < 98 && od > 0.01) {
        const w = Math.pow((98 - od) / 98, 1.45) * 1.95;
        mx += (ox / od) * w; my += (oy / od) * w;
      }
    }
    // stay away from boards
    const topD = p.y - FIELD.y, botD = FB - p.y;
    if (topD < 78) my += ((78 - topD) / 78) * 1.15;
    if (botD < 78) my -= ((78 - botD) / 78) * 1.15;
    // veer around a defender directly ahead
    if (nearOpp && nearOpp.x * dir > p.x * dir - 4 && near < 90) {
      const side = p.y >= nearOpp.y ? 1 : -1;
      my += side * 0.9; mx += dir * 0.08;
    }
    const ml = Math.hypot(mx, my) || 1;
    const sprint = (near < 115 && p.stamina > 22) || (p.role === 'FWD' && distG < 420 && p.stamina > 30) || (near < 175 && p.stamina > 55);
    applyMovement(p, mx / ml, my / ml, sprint, dt, 1);
  }

  /* =====================================================
     AI：无球进攻 / 防守
     ===================================================== */
  function offBallAI(p, dt) {
    if (p.stun > 0 || p.lunge > 0) { applyMovement(p, 0, 0, false, dt); return; }
    // intended pass receiver: go meet the ball
    if (ball.isPass && ball.passTeam === p.team && ball.intendedReceiver === p) {
      const d = Math.hypot(ball.x - p.x, ball.y - p.y);
      let tx = ball.x, ty = ball.y;
      if (d > 55) { tx = ball.x + ball.vx * 0.16; ty = ball.y + ball.vy * 0.16; }
      moveTo(p, tx, ty, d > 38, dt, 1, 6);
      return;
    }
    const dir = teamDir(p.team);
    const phase = ball.owner && ball.owner.team === p.team ? 'attack' : (ball.owner ? 'defend' : 'loose');
    if (phase !== 'attack') {
      defendAI(p, dt, phase === 'loose');
      return;
    }
    const t = formationTarget(p, 'attack');
    const owner = ball.owner;
    if (owner && owner !== p) {
      const ownerU = inAttackU(p.team, owner.x);
      if (p.role === 'FWD') {
        t.x += dir * 34;
        if (ownerU > 0.6) {
          t.x += dir * 36;
          const runY = owner.y < CY ? FIELD.y + FIELD.h * 0.64 : FIELD.y + FIELD.h * 0.36;
          t.y = lerp(t.y, runY, 0.36);
        } else {
          t.y = lerp(t.y, CY + (owner.y - CY) * 0.35, 0.25);
        }
      } else if (p.role === 'MID') {
        if (ownerU > 0.54) t.x += dir * 24;
        const dC = Math.hypot(owner.x - p.x, owner.y - p.y);
        if (dC > 150) {
          t.x = lerp(t.x, owner.x + dir * 65, 0.2);
          t.y = lerp(t.y, owner.y + (p.side === 'left' ? -58 : 58), 0.18);
        }
      } else if (p.role === 'DEF') {
        if (ownerU > 0.6 && p.side === 'left') t.x += dir * 26;
      }
    }
    // spread away from teammates
    for (const m of game.outfield) {
      if (m === p || m.team !== p.team) continue;
      const d = Math.hypot(m.x - t.x, m.y - t.y);
      if (d < 46) {
        const ang = Math.atan2(t.y - m.y, t.x - m.x) || 1;
        t.x += Math.cos(ang) * (48 - d); t.y += Math.sin(ang) * (48 - d);
      }
    }
    t.x = clamp(t.x, FIELD.x + 30, FR - 30);
    t.y = clamp(t.y, FIELD.y + 32, FB - 32);
    const d = Math.hypot(t.x - p.x, t.y - p.y);
    const ownerU = owner ? inAttackU(p.team, owner.x) : 0.5;
    const sprint = (d > 75 && p.stamina > 24) || (ownerU > 0.55 && p.role === 'FWD' && p.stamina > 30);
    moveTo(p, t.x, t.y, sprint, dt, 1, 18);
  }

  function defendAI(p, dt, loose) {
    if (p.stun > 0 || p.lunge > 0) { applyMovement(p, 0, 0, false, dt); return; }
    const owner = ball.owner;
    if (owner && owner.isGK && owner.team !== p.team) {
      const t = formationTarget(p, 'defend');
      moveTo(p, t.x, t.y, false, dt, 1, 24);
      return;
    }
    // nearest AI teammate to the ball becomes the presser
    let presser = null, pd = 1e9;
    for (const m of game.outfield) {
      if (m.team !== p.team || m === game.userPlayer) continue;
      const d = Math.hypot(m.x - ball.x, m.y - ball.y);
      if (d < pd) { pd = d; presser = m; }
    }
    if (presser === p) {
      const tx = owner ? owner.x : ball.x;
      const ty = owner ? owner.y : ball.y;
      const d = Math.hypot(tx - p.x, ty - p.y);
      if (owner && d < 39 && p.tackleCooldown <= 0 && p.aiTackleTimer <= 0) {
        p.aiTackleTimer = 0.24 + Math.random() * 0.26;
        attemptTackle(p, false);
        if (ball.owner === p) return;
      }
      const sprint = d > 34 && p.stamina > 8;
      moveTo(p, tx, ty, sprint, dt, 1, 3);
      return;
    }
    // shape + man-marking
    let t = formationTarget(p, loose ? 'loose' : 'defend');
    let mark = null, md = 1e9;
    for (const o of game.players) {
      if (o.team === p.team || o.isGK || o === owner) continue;
      const d = Math.hypot(o.x - t.x, o.y - t.y);
      if (d < md) { md = d; mark = o; }
    }
    if (mark && md < 175) {
      const dir = teamDir(p.team);
      const gx = mark.x - dir * 40; // goal-side of the opponent
      const gy = mark.y + (CY - mark.y) * 0.12;
      const ballU = inAttackU(p.team, ball.x);
      const w = ballU < 0.62 ? 0.55 : 0.36;
      t.x = lerp(t.x, gx, w); t.y = lerp(t.y, gy, w);
    }
    let u = inAttackU(p.team, t.x);
    u = clamp(u, 0.075, 0.92);
    t.x = fromAttackU(p.team, u);
    t.y = clamp(t.y, FIELD.y + 30, FB - 30);
    const d = Math.hypot(t.x - p.x, t.y - p.y);
    moveTo(p, t.x, t.y, d > 95 && p.stamina > 25, dt, 1, 22);
  }

  /* =====================================================
     门将 AI 与扑救
     ===================================================== */
  function keeperDistribute(gk) {
    const inward = gk.team === 'POR' ? 1 : -1;
    let best = pickPassTarget(gk, null, true);
    if (best && Math.random() < 0.88) {
      passBall(gk, best.mate);
    } else {
      releaseBall(gk);
      const dir = inward;
      const angle = Math.atan2(rand(-0.5, 0.5), dir);
      const sp = rand(560, 700);
      ball.vx = Math.cos(angle) * sp; ball.vy = Math.sin(angle) * sp;
      ball.vz = 75; ball.z = 1;
      ball.isPass = true; ball.passTeam = gk.team; ball.intendedReceiver = nearestOutfield(gk.team, CX + dir * 180, CY);
      ball.shot = false; ball.shotBy = null; ball.shotTeam = null; ball.shotOnTarget = false;
      ball.lockPlayer = gk; ball.lockTimer = 0.4;
      game.stats.passes[gk.team]++;
      Sound.kick(0.85, false);
    }
    gk.actionLock = 0.12;
  }

  function updateKeeper(gk, dt) {
    const inward = gk.team === 'POR' ? 1 : -1;
    const gx = ownGoalX(gk.team);
    if (gk.stun > 0) {
      gk.vx = approach(gk.vx, 0, 1500 * dt); gk.vy = approach(gk.vy, 0, 1500 * dt);
      gk.x += gk.vx * dt; gk.y += gk.vy * dt;
      return;
    }
    if (ball.owner === gk) {
      // retreat to the goal area with the ball
      const tx = gx + inward * 22, ty = CY;
      const dx = tx - gk.x, dy = ty - gk.y, d = Math.hypot(dx, dy);
      const sp = d > 2 ? Math.min(190, d * 6) : 0;
      gk.vx = d > 2 ? (dx / d) * sp : 0; gk.vy = d > 2 ? (dy / d) * sp : 0;
      gk.x += gk.vx * dt; gk.y += gk.vy * dt;
      gk.speedNow = sp; gk.animPhase += dt * (2 + sp * 0.03);
      gk.facing = Math.atan2(ball.y - gk.y, ball.x - gk.x);
      if (gk.gkHold > 0) {
        gk.gkHold -= dt;
        if (gk.gkHold <= 0 && game.state === 'playing') keeperDistribute(gk);
      }
      return;
    }

    let targetX, targetY, maxSpeed = 215, reacting = false;
    const shotIncoming = ball.shot && !ball.owner && ball.shotTeam !== gk.team && ball.vx * inward > 40;
    if (shotIncoming) {
      const tHit = (gx + inward * 8 - ball.x) / ball.vx;
      if (tHit > -0.04 && tHit < 1.35) {
        reacting = true;
        if (gk.reaction > 0) gk.reaction -= dt;
        const yAt = ball.y + ball.vy * Math.max(0, tHit);
        targetY = clamp(yAt, MOUTH_TOP - 3, MOUTH_BOTTOM + 3);
        targetX = gx + inward * 15;
        const fac = (game.mode === 'match' && gk.team === game.oppTeam) ? DIFFICULTY[game.difficulty].keeperSpeed : 1;
        maxSpeed = (338 + gk.stats.keeper * 0.66) * fac; // ~395 for 89
        if (gk.reaction > 0) maxSpeed *= 0.42;
      }
    }
    if (!reacting) {
      const distBall = Math.abs(ball.x - gx);
      const ballInBox = inAttackU(gk.team, ball.x) < 0.165 && Math.abs(ball.y - CY) < 186;
      targetY = clamp(CY + (ball.y - CY) * 0.7, MOUTH_TOP + 13, MOUTH_BOTTOM - 13);
      let step = 21;
      if (ballInBox) {
        if (!ball.owner) { step = 33; }
        else if (ball.owner.team !== gk.team) {
          step = distBall < 125 ? 44 : 29;
          targetY = clamp(ball.y, MOUTH_TOP + 8, MOUTH_BOTTOM - 8);
        }
      }
      targetX = gx + inward * step;
      maxSpeed = 245;
    }

    const dx = targetX - gk.x, dy = targetY - gk.y, d = Math.hypot(dx, dy);
    const desired = reacting ? maxSpeed : Math.min(maxSpeed, d * 9);
    let dvx = 0, dvy = 0;
    if (d > 0.4) { dvx = (dx / d) * desired; dvy = (dy / d) * desired; }
    const accel = reacting ? 4800 : 1700;
    gk.vx = approach(gk.vx, dvx, accel * dt);
    gk.vy = approach(gk.vy, dvy, accel * dt);
    const minX = inward > 0 ? gx - 2 : gx - 72;
    const maxX = inward > 0 ? gx + 72 : gx + 2;
    gk.x = clamp(gk.x + gk.vx * dt, minX, maxX);
    gk.y = clamp(gk.y + gk.vy * dt, MOUTH_TOP - 16, MOUTH_BOTTOM + 16);
    gk.speedNow = Math.hypot(gk.vx, gk.vy);
    gk.facing = Math.atan2(ball.y - gk.y, ball.x - gk.x);
    gk.animPhase += dt * (2 + gk.speedNow * 0.03);
  }

  function keeperCatch(gk, isShot) {
    const shotTeam = ball.shotTeam;
    const trueSave = !!(isShot && shotTeam && shotTeam !== gk.team && ball.shotOnTarget);
    if (trueSave) {
      game.stats.saves[gk.team]++;
      game.stats.onTarget[shotTeam]++;
      game.shake = Math.max(game.shake, 5);
      Sound.save();
      spawnDust(gk.x, gk.y, '#ffe8ad', 9);
      if (game.mode === 'match') {
        speak('save', pick([
          `神扑！${gk.short} 拒绝了这次必进之球！`,
          `${gk.short} 反应神速，单掌将球挡出！`,
          `精彩！${gk.short} 猜对了方向，力保球门不失！`
        ]), 1.6);
      }
    } else if (isShot && shotTeam && shotTeam !== gk.team && !ball.shotOnTarget) {
      // wide shot collected
    }
    giveBall(gk, { gk: true });
    gk.gkHold = 0.95; gk.actionLock = 0.95;
  }

  function handlePickups() {
    let best = null, bestD = 1e9;
    for (const p of game.players) {
      if (p.stun > 0) continue;
      if (ball.lockPlayer === p && ball.lockTimer > 0) continue;
      if (ball.owner === p) continue;
      const rad = p.isGK ? 25 : 21;
      if (!p.isGK && ball.z > 58) continue;
      const d = distPointSegment(p.x, p.y, ball.prevX, ball.prevY, ball.x, ball.y);
      if (d < rad && d < bestD) { bestD = d; best = p; }
    }
    if (!best) return;
    const wasShot = ball.shot, shotTeam = ball.shotTeam;
    const wasPass = ball.isPass, passTeam = ball.passTeam;
    if (best.isGK) {
      keeperCatch(best, wasShot && shotTeam !== best.team);
      return;
    }
    if (wasShot && shotTeam && shotTeam !== best.team) {
      game.stats.blocks[best.team]++;
      game.shake = Math.max(game.shake, 4);
      Sound.board();
      spawnDust(ball.x, ball.y, '#eaf6ef', 5);
      if (game.mode === 'match') speak('block', `${best.short} 用身体封堵了射门！`, 2.2);
    }
    if (wasPass && passTeam === best.team) {
      game.stats.passesCompleted[best.team]++;
    }
    giveBall(best, { fromLoose: true });
  }

  /* =====================================================
     进球与 FX
     ===================================================== */
  function spawnDust(x, y, color, n) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU, s = rand(20, 100);
      game.dust.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rand(0.25, 0.5), max: 0.5, r: rand(1.5, 3.6), color });
    }
  }

  function spawnGoalConfetti(team, gx, gy) {
    const T = TEAMS[team];
    const colors = [T.primary, T.soft, '#ffffff', '#ffd66b', '#ffb347', T.code === 'POR' ? '#00915a' : '#4d9de0'];
    for (let i = 0; i < 150; i++) {
      const fromLeft = Math.random() < 0.5;
      const x = fromLeft ? rand(40, 380) : rand(900, 1240);
      const y = rand(80, 360);
      const a = Math.random() * TAU;
      const sp = rand(80, 420);
      game.particles.push({
        x, y, vx: Math.cos(a) * sp + (gx < CX ? 120 : -120) + rand(-80, 80), vy: Math.sin(a) * sp - rand(140, 420),
        rot: Math.random() * TAU, vr: rand(-9, 9), w: rand(4, 8), h: rand(7, 13),
        color: pick(colors), life: rand(2.4, 4.4), max: 4.4, shape: Math.random() < 0.25 ? 'circle' : 'rect',
        grav: rand(420, 620), drag: rand(0.9, 1.5)
      });
    }
  }

  function spawnConfettiBurst(x, y, team, n = 60, power = 1) {
    const T = TEAMS[team];
    const colors = [T.primary, T.soft, '#ffffff', '#ffd66b', '#ffb347'];
    for (let i = 0; i < n; i++) {
      const a = rand(-Math.PI, 0), sp = rand(120, 480) * power;
      game.particles.push({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, rot: Math.random() * TAU, vr: rand(-10, 10),
        w: rand(4, 8), h: rand(7, 13), color: pick(colors), life: rand(1.8, 3.6), max: 3.6,
        shape: Math.random() < 0.3 ? 'circle' : 'rect', grav: rand(440, 680), drag: rand(0.8, 1.4)
      });
    }
  }

  function scoreGoal(team) {
    if (game.goalTimer > 0 || game.state === 'goal') return;
    const last = ball.lastTouch;
    let scorer = null;
    if (last && last.team === team) {
      if (ball.shot && ball.shotBy && ball.shotBy.team === team) scorer = ball.shotBy;
      else scorer = last;
    }
    const ownGoal = !scorer;
    game.score[team]++;
    if (ball.shot && ball.shotTeam === team) game.stats.onTarget[team]++;
    else if (ball.shot && ball.shotTeam && ball.shotTeam !== team) game.stats.onTarget[ball.shotTeam]++; // own goal off a shot

    // settle ball in the net
    ball.owner = null; ball.vx *= 0.12; ball.vy *= 0.12; ball.vz = 0; ball.z = 0;
    ball.isPass = false; ball.intendedReceiver = null; ball.shot = false;
    ball.trail.length = 0;

    const prevState = game.state;
    game.returnState = prevState;
    game.state = 'goal';
    game.goalTimer = 3.35;
    game.goalTime = 0;
    game.goalScoredBy = team;
    game.goalScorer = scorer;
    game.goalOwnGoal = ownGoal;
    game.freeze = 0;
    cancelCharge();
    game.shake = 14;
    game.flash = 0.75;

    spawnGoalConfetti(team, ball.x < CX ? 0 : W, ball.y);
    spawnConfettiBurst(ball.x, ball.y, team, 36, 0.9);
    Sound.goal();

    if (game.mode === 'match') {
      updateScoreHud(team);
      const T = TEAMS[team];
      gbTeam.textContent = T.name;
      gbTeam.className = 'gb-team ' + team.toLowerCase();
      const minute = Math.max(1, Math.min(90, Math.ceil(displayMinute())));
      gbScorer.textContent = scorer ? `${scorer.short} · 第 ${minute} 分钟${ball.shot ? '' : ' · 推射破门'}` : `对方乌龙球 · 第 ${minute} 分钟`;
      gbScore.textContent = `${game.score.POR} : ${game.score.ARG}`;
      goalBanner.classList.remove('show');
      void goalBanner.offsetWidth;
      goalBanner.classList.add('show');
      setCommentary(scorer ? `球进了！！！${scorer.short} 为${T.name}破门得分！` : `${T.name}笑纳乌龙大礼，皮球滚入网窝！`, 'goal');
    } else {
      // attract mode: no HUD text
    }
    game.hudDirty = true;
  }

  function finishGoalSequence() {
    const team = game.goalScoredBy;
    const scorer = game.goalScorer;
    const conceding = otherTeam(team);
    goalBanner.classList.remove('show');

    if (game.returnState === 'menu') {
      game.state = 'menu';
      resetKickoff(conceding === 'POR' ? 'POR' : 'ARG', { silent: true, freeze: 0.65 });
      clearControl();
      return;
    }

    // real match
    game.state = 'playing';
    resetKickoff(conceding, { toast: '开球', freeze: 0.8 });
    if (game.clock >= HALF_LEN) {
      // goal in stoppage time -> period ends after restart is set up
      endPeriod();
    } else {
      setCommentary(`${TEAMS[conceding].name}中圈开球，比赛继续。`, '');
    }
  }

  /* =====================================================
     主循环：更新
     ===================================================== */
  function tickTimers(dt) {
    for (const p of game.players) {
      if (p.stun > 0) p.stun = Math.max(0, p.stun - dt);
      if (p.tackleCooldown > 0) p.tackleCooldown = Math.max(0, p.tackleCooldown - dt);
      if (p.pickupLock > 0) p.pickupLock = Math.max(0, p.pickupLock - dt);
      if (p.actionLock > 0) p.actionLock = Math.max(0, p.actionLock - dt);
      if (p.lunge > 0) p.lunge = Math.max(0, p.lunge - dt);
      if (p.aiShootTimer > 0) p.aiShootTimer = Math.max(0, p.aiShootTimer - dt);
      if (p.aiPassTimer > 0) p.aiPassTimer = Math.max(0, p.aiPassTimer - dt);
      if (p.aiTackleTimer > 0) p.aiTackleTimer = Math.max(0, p.aiTackleTimer - dt);
    }
    if (ball.lockTimer > 0) {
      ball.lockTimer = Math.max(0, ball.lockTimer - dt);
      if (ball.lockTimer <= 0) ball.lockPlayer = null;
    }
  }

  function updateUser(dt) {
    const p = game.userPlayer;
    if (!p) return;
    if (p.stun > 0 || p.lunge > 0) {
      applyMovement(p, 0, 0, false, dt);
      return;
    }
    const iv = getMoveVector();
    // 简化操作：玩家自动保持冲刺与满体力，不需要按冲刺键。
    p.stamina = 100;
    applyMovement(p, iv.x, iv.y, true, dt, 1);
  }

  function updateAI(dt) {
    for (const p of game.players) {
      if (p.isGK) { updateKeeper(p, dt); continue; }
      if (p === game.userPlayer) continue;
      if (p.stun > 0 || p.lunge > 0) { applyMovement(p, 0, 0, false, dt); continue; }
      if (ball.owner === p) aiWithBall(p, dt);
      else if (!ball.owner) defendAI(p, dt, true);
      else if (ball.owner.team === p.team) offBallAI(p, dt);
      else defendAI(p, dt, false);
    }
  }

  function updateBall(dt) {
    const owner = ball.owner;
    if (owner) {
      if (owner.stun > 0 && !owner.isGK) {
        releaseBall(owner);
      } else {
        const off = owner.isGK ? 20 : 17;
        ball.x = owner.x + Math.cos(owner.facing) * off;
        ball.y = owner.y + Math.sin(owner.facing) * off;
        ball.z = 0; ball.vz = 0;
        ball.vx = owner.vx; ball.vy = owner.vy;
        ball.rot += (Math.hypot(owner.vx, owner.vy) / BALL_R) * dt * 0.25;
        ball.trail.length = 0;
      }
    }

    if (!ball.owner) {
      ball.x += ball.vx * dt;
      ball.y += ball.vy * dt;
      const drag = Math.exp(-1.15 * dt);
      ball.vx *= drag; ball.vy *= drag;
      if (ball.z > 0 || ball.vz > 0) {
        ball.vz -= 265 * dt;
        ball.z += ball.vz * dt;
        if (ball.z <= 0) {
          ball.z = 0;
          ball.vz = Math.abs(ball.vz) > 45 ? -ball.vz * 0.3 : 0;
        }
      }
      const sp = Math.hypot(ball.vx, ball.vy);
      ball.rot += sp * dt * 0.014;
      if (sp < 15) {
        ball.vx = 0; ball.vy = 0;
        if (ball.isPass && sp < 22) { ball.isPass = false; ball.intendedReceiver = null; }
      }
      if (sp > 260) {
        ball.trail.push({ x: ball.x, y: ball.y, z: ball.z, a: 0.55 });
        if (ball.trail.length > 10) ball.trail.shift();
      }
      for (const tr of ball.trail) tr.a -= dt * 1.9;
      while (ball.trail.length && ball.trail[0].a <= 0) ball.trail.shift();
    }

    checkBoundsAndGoals();
    if (game.state !== 'playing' && game.state !== 'menu') return;
    if (!ball.owner) handlePickups();
  }

  function checkBoundsAndGoals() {
    const L = FIELD.x, R = FR, T = FIELD.y, B = FB;
    const inLeftMouth = ball.y > MOUTH_TOP + 3 && ball.y < MOUTH_BOTTOM - 3;
    const inRightMouth = ball.y > MOUTH_TOP + 3 && ball.y < MOUTH_BOTTOM - 3;

    if (ball.owner) {
      if (ball.x < L - 4 && inLeftMouth) { scoreGoal('ARG'); return; }
      if (ball.x > R + 4 && inRightMouth) { scoreGoal('POR'); return; }
      return;
    }

    // top / bottom boards
    if (ball.y < T + BALL_R && ball.vy < 0) {
      ball.y = T + BALL_R; ball.vy = Math.abs(ball.vy) * 0.72; ball.vx *= 0.94;
      if (Math.hypot(ball.vx, ball.vy) > 230) { Sound.board(); spawnDust(ball.x, T + 4, '#e6f2ea', 3); }
    } else if (ball.y > B - BALL_R && ball.vy > 0) {
      ball.y = B - BALL_R; ball.vy = -Math.abs(ball.vy) * 0.72; ball.vx *= 0.94;
      if (Math.hypot(ball.vx, ball.vy) > 230) { Sound.board(); spawnDust(ball.x, B - 4, '#e6f2ea', 3); }
    }

    // left end (Portugal goal)
    if (ball.x - BALL_R < L && ball.vx < 0) {
      if (inLeftMouth) {
        if (ball.x < L - 6) { scoreGoal('ARG'); return; }
        // let it travel into the goal mouth
      } else {
        const nearPost = Math.abs(ball.y - MOUTH_TOP) <= 11 || Math.abs(ball.y - MOUTH_BOTTOM) <= 11;
        ball.x = L + BALL_R;
        if (nearPost) {
          ball.vx = Math.abs(ball.vx) * 0.68;
          ball.vy += ball.y < CY ? -75 : 75;
          ball.y += ball.y < CY ? -4 : 4;
          ball.shot = false; ball.isPass = false; ball.intendedReceiver = null; ball.shotOnTarget = false;
          Sound.post(); game.shake = Math.max(game.shake, 5);
          if (game.mode === 'match') speak('post', '击中立柱！差之毫厘！', 2.4);
        } else {
          ball.vx = Math.abs(ball.vx) * 0.7; ball.vy *= 0.92;
          const wasShot = ball.shot;
          ball.shot = false; ball.isPass = false; ball.intendedReceiver = null; ball.shotOnTarget = false;
          if (Math.hypot(ball.vx, ball.vy) > 230) {
            Sound.board();
            if (wasShot && game.mode === 'match') speak('wide', '射门偏出，皮球弹在边板上！', 2);
          }
        }
      }
    }
    // right end (Argentina goal)
    if (ball.x + BALL_R > R && ball.vx > 0) {
      if (inRightMouth) {
        if (ball.x > R + 6) { scoreGoal('POR'); return; }
      } else {
        const nearPost = Math.abs(ball.y - MOUTH_TOP) <= 11 || Math.abs(ball.y - MOUTH_BOTTOM) <= 11;
        ball.x = R - BALL_R;
        if (nearPost) {
          ball.vx = -Math.abs(ball.vx) * 0.68;
          ball.vy += ball.y < CY ? -75 : 75;
          ball.y += ball.y < CY ? -4 : 4;
          ball.shot = false; ball.isPass = false; ball.intendedReceiver = null; ball.shotOnTarget = false;
          Sound.post(); game.shake = Math.max(game.shake, 5);
          if (game.mode === 'match') speak('post', '击中立柱！差之毫厘！', 2.4);
        } else {
          ball.vx = -Math.abs(ball.vx) * 0.7; ball.vy *= 0.92;
          const wasShot = ball.shot;
          ball.shot = false; ball.isPass = false; ball.intendedReceiver = null; ball.shotOnTarget = false;
          if (Math.hypot(ball.vx, ball.vy) > 230) {
            Sound.board();
            if (wasShot && game.mode === 'match') speak('wide', '射门偏出，皮球弹在边板上！', 2);
          }
        }
      }
    }
  }

  function updateParticles(dt) {
    for (let i = game.particles.length - 1; i >= 0; i--) {
      const p = game.particles[i];
      p.life -= dt;
      if (p.life <= 0 || p.y > H + 40) { game.particles.splice(i, 1); continue; }
      p.vx *= Math.exp(-p.drag * dt * 0.6);
      p.vy += p.grav * dt * 0.55;
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.rot += p.vr * dt;
    }
    for (let i = game.dust.length - 1; i >= 0; i--) {
      const d = game.dust[i];
      d.life -= dt;
      if (d.life <= 0) { game.dust.splice(i, 1); continue; }
      d.x += d.vx * dt; d.y += d.vy * dt;
      d.vx *= Math.exp(-4 * dt); d.vy *= Math.exp(-4 * dt);
      d.r += dt * 6;
    }
    for (const f of game.crowdFlashes) {
      f.t -= dt;
      if (f.t <= 0) {
        if (f.on) { f.on = false; f.t = rand(0.6, 4.5); }
        else { f.on = true; f.t = rand(0.05, 0.12); }
      }
    }
  }

  function displayMinute() {
    const frac = clamp(game.clock / HALF_LEN, 0, 1);
    return frac * 45 + (game.half - 1) * 45;
  }

  function formatClock() {
    if (game.stoppage) return `${45 * game.half}:00+`;
    const total = Math.floor(displayMinute() * 60);
    const m = Math.floor(total / 60), s = total % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  function shouldEndStoppage() {
    if (game.stopTime >= STOPPAGE_MAX) return true;
    if (!ball.owner) {
      if (Math.hypot(ball.vx, ball.vy) < 130) return true;
      return false;
    }
    if (ball.owner.isGK) return true;
    return false;
  }

  function updateMatch(dt, isAttract) {
    if (game.freeze > 0) {
      game.freeze -= dt;
      // let celebrating dust settle a little, but keep players still
      return;
    }
    game.clock += dt;
    if (game.mode === 'match') {
      if (ball.owner) game.stats.possession[ball.owner.team] += dt;
      if (game.clock >= HALF_LEN) {
        if (!game.stoppage) { game.stoppage = true; game.stopTime = 0; }
        else {
          game.stopTime += dt;
          if (shouldEndStoppage()) {
            if (isAttract) { resetAttract(); return; }
            endPeriod();
            return;
          }
        }
      }
    } else {
      // attract mode loops a 40s exhibition
      if (game.clock >= 40) {
        game.clock = 0; game.score.POR = 0; game.score.ARG = 0; game.stats = createStats();
        resetKickoff(Math.random() < 0.5 ? 'POR' : 'ARG', { silent: true, freeze: 0.6 });
        clearControl();
        return;
      }
    }

    tickTimers(dt);

    if (game.mode === 'match') updateUser(dt);
    updateAI(dt);

    // stop user charging if they no longer have the ball
    if (game.userPlayer && ball.owner !== game.userPlayer && game.charge.active) cancelCharge();
    if (game.charge.active) {
      game.charge.time += dt;
      game.charge.power = getChargePower();
    }

    updateBall(dt);
    if (game.state !== 'playing') return;

    // update pass target marker
    if (game.passTarget && (ball.owner || !ball.isPass)) game.passTarget = null;

    // AI time-wasting guard: if ball is stuck and no one owns it, fine.
  }

  function update(dt) {
    game.time += dt;
    updateParticles(dt);
    game.shake = Math.max(0, game.shake - dt * 24);
    game.flash = Math.max(0, game.flash - dt * 2.4);
    for (const d of game.dust) { /* updated in particles */ }

    if (game.state === 'menu') {
      if (!game.paused) updateMatch(dt, true);
    } else if (game.state === 'playing') {
      if (!game.paused) updateMatch(dt, false);
    } else if (game.state === 'goal') {
      game.goalTimer -= dt;
      game.goalTime += dt;
      // gentle drift of the ball into the net
      ball.x += ball.vx * dt; ball.y += ball.vy * dt;
      ball.vx *= Math.exp(-3 * dt); ball.vy *= Math.exp(-3 * dt);
      if (game.goalTimer <= 0) finishGoalSequence();
    }
    // HUD
    if (game.mode === 'match') updateHud(false);
  }

  /* =====================================================
     解说 / HUD 文本
     ===================================================== */
  function setCommentary(text, tone = '') {
    if (!commentaryEl) return;
    commentaryEl.textContent = text;
    if (commentaryBox) {
      commentaryBox.classList.toggle('goal', tone === 'goal');
      commentaryBox.classList.remove('flash');
      void commentaryBox.offsetWidth;
      commentaryBox.classList.add('flash');
    }
  }

  function speak(tag, text, cooldown = 2) {
    if (game.mode !== 'match') return;
    const now = game.time;
    if (game.sayTags[tag] && now - game.sayTags[tag] < cooldown) return;
    game.sayTags[tag] = now;
    setCommentary(text, tag === 'goal' ? 'goal' : '');
  }

  function updateHud(force = false) {
    if (game.mode !== 'match') return;
    const ct = formatClock();
    if (force || ct !== game.lastClockText) {
      game.lastClockText = ct;
      gameClockEl.textContent = ct;
      gameClockEl.classList.toggle('stoppage', game.stoppage);
    }
    const label = game.half === 1 ? '上半场' : '下半场';
    if (halfLabelEl.textContent !== label) halfLabelEl.textContent = label;
    if (force || game.time - game.lastPossT > 0.15) {
      game.lastPossT = game.time;
      const total = game.stats.possession.POR + game.stats.possession.ARG;
      const p = total > 0.01 ? Math.round((game.stats.possession.POR / total) * 100) : 50;
      if (p !== game.lastPoss) {
        game.lastPoss = p;
        possPorEl.style.width = p + '%';
      }
    }
  }

  function renderStatRows(container, stats) {
    const totalPoss = stats.possession.POR + stats.possession.ARG;
    const pp = totalPoss > 0.01 ? Math.round((stats.possession.POR / totalPoss) * 100) : 50;
    const pct = (team) => (stats.passes[team] > 0 ? Math.round((stats.passesCompleted[team] / stats.passes[team]) * 100) : 0);
    const rows = [
      { name: '控球率', por: pp + '%', arg: (100 - pp) + '%', pw: pp, aw: 100 - pp },
      { name: '射门', por: stats.shots.POR, arg: stats.shots.ARG, pw: stats.shots.POR, aw: stats.shots.ARG },
      { name: '射正', por: stats.onTarget.POR, arg: stats.onTarget.ARG, pw: stats.onTarget.POR, aw: stats.onTarget.ARG },
      { name: '扑救', por: stats.saves.POR, arg: stats.saves.ARG, pw: stats.saves.POR, aw: stats.saves.ARG },
      { name: '抢断', por: stats.tackles.POR, arg: stats.tackles.ARG, pw: stats.tackles.POR, aw: stats.tackles.ARG },
      { name: '传球成功率', por: stats.passes.POR ? pct('POR') + '%' : '—', arg: stats.passes.ARG ? pct('ARG') + '%' : '—', pw: pct('POR'), aw: pct('ARG') }
    ];
    container.innerHTML = rows.map((r) => {
      const sum = r.pw + r.aw;
      const pw = sum > 0 ? (r.pw / sum) * 100 : 0;
      const aw = sum > 0 ? 100 - pw : 0;
      return `<div class="stat-row">
        <span class="sv por">${r.por}</span>
        <div class="stat-mid"><span class="sn">${r.name}</span><div class="stat-bar"><i class="por" style="width:${pw.toFixed(1)}%"></i><i class="arg" style="width:${aw.toFixed(1)}%"></i></div></div>
        <span class="sv arg">${r.arg}</span>
      </div>`;
    }).join('');
  }

  function renderScoreLine(el, pkMode) {
    el.innerHTML = `<div class="ss-team"><span class="crest">${crestSVG('POR')}</span>葡萄牙</div>
      <span class="ss-num por">${game.score.POR}</span><span class="ss-colon">:</span>
      <span class="ss-num arg">${game.score.ARG}</span>
      <div class="ss-team"><span class="crest">${crestSVG('ARG')}</span>阿根廷</div>`;
  }

  function fillStatsPanel(scoreEl, statsEl) {
    renderScoreLine(scoreEl);
    renderStatRows(statsEl, game.stats);
  }

  /* =====================================================
     冠军之夜
     ===================================================== */
  function showChampion(winner, opts = {}) {
    game.state = 'champion';
    game.finalInfo = { winner, penalty: opts.penalty || null };
    closeAllScreens();
    const T = TEAMS[winner];
    const loser = otherTeam(winner);
    const userWon = winner === game.userTeam;
    const pen = opts.penalty;

    $('champCrest').innerHTML = crestSVG(winner);
    $('champTitle').textContent = T.name;
    if (userWon) {
      $('champSub').textContent = pen
        ? `点球大战笑到最后！你带领${T.name}击败${TEAMS[loser].name}，在马德里捧起 2030 世界杯！`
        : `马德里之夜，终章写下！你带领${T.name}击败${TEAMS[loser].name}，捧起 2030 世界杯！`;
    } else {
      $('champSub').textContent = pen
        ? `${T.name}在点球大战中击败你率领的${TEAMS[loser].name}。金杯只有一个，四年后再来！`
        : `${T.name}在决赛中击败你率领的${TEAMS[loser].name}。马德里的眼泪与欢呼，都是足球的一部分。`;
    }
    const scoreBox = $('champScore');
    if (pen) {
      const ug = pk.userTeam === 'POR' ? pen.userGoals : pen.oppGoals;
      const og = pk.userTeam === 'ARG' ? pen.userGoals : pen.oppGoals;
      scoreBox.innerHTML = `<span class="cs-label">点球大战</span><span class="cs-num">${ug} : ${og}</span><span class="cs-label">常规时间 ${game.score.POR} : ${game.score.ARG}</span>`;
    } else {
      scoreBox.innerHTML = `<span class="cs-label">决赛比分</span><span class="cs-num">${game.score.POR} : ${game.score.ARG}</span>`;
    }
    const totalPoss = game.stats.possession.POR + game.stats.possession.ARG;
    const wp = totalPoss > 0.01 ? Math.round((game.stats.possession[winner] / totalPoss) * 100) : 50;
    $('champStats').innerHTML = `
      <span>${T.name}控球 <b>${wp}%</b></span>
      <span>射门 <b>${game.stats.shots[winner]}</b></span>
      <span>射正 <b>${game.stats.onTarget[winner]}</b></span>
      <span>扑救 <b>${game.stats.saves[winner]}</b></span>
      <span>抢断 <b>${game.stats.tackles[winner]}</b></span>`;

    // DOM confetti
    const colors = [T.primary, T.soft, '#ffffff', '#ffd66b', '#ffb347', '#8ff0c0'];
    const box = $('champConfetti');
    box.innerHTML = '';
    for (let i = 0; i < 110; i++) {
      const s = document.createElement('span');
      s.className = 'confetti';
      const left = Math.random() * 100;
      const w = rand(5, 10), h = rand(9, 17);
      s.style.left = left + '%';
      s.style.background = pick(colors);
      s.style.width = w.toFixed(1) + 'px';
      s.style.height = h.toFixed(1) + 'px';
      if (Math.random() < 0.3) s.style.borderRadius = '50%';
      s.style.setProperty('--drift', rand(-120, 120).toFixed(0) + 'px');
      s.style.setProperty('--spin', rand(280, 980).toFixed(0) + 'deg');
      s.style.animationDuration = rand(4.4, 8.2).toFixed(2) + 's';
      s.style.animationDelay = (-rand(0, 7.5)).toFixed(2) + 's';
      s.style.opacity = rand(0.55, 0.95).toFixed(2);
      box.appendChild(s);
    }

    championScreen.classList.remove('hidden');
    Sound.whistle(false);
    Sound.cheer(userWon ? 1.25 : 0.95);
    if (userWon) setTimeout(() => { if (game.state === 'champion') Sound.goal(); }, 500);
  }

  /* =====================================================
     点球大战
     ===================================================== */
  const ZONE_NAMES = ['左上角', '中上路', '右上角', '左下角', '中下路', '右下角'];
  const ZONE_COLS = ['左侧', '中路', '右侧'];

  function pkDisplayScores() {
    return {
      por: pk.userTeam === 'POR' ? pk.userGoals : pk.oppGoals,
      arg: pk.userTeam === 'ARG' ? pk.userGoals : pk.oppGoals
    };
  }

  function updatePkScoreboard() {
    const d = pkDisplayScores();
    pkScorePor.textContent = String(d.por);
    pkScoreArg.textContent = String(d.arg);
  }

  function clearPkTimer() {
    if (pk.defendTimer) { clearTimeout(pk.defendTimer); pk.defendTimer = null; }
    if (pk.defTimerAnim) { try { pk.defTimerAnim.cancel(); } catch (e) {} pk.defTimerAnim = null; }
    if (pkTimerBar) {
      pkTimerBar.getAnimations().forEach((a) => { try { a.cancel(); } catch (e) {} });
      pkTimerBar.style.transform = 'scaleX(1)';
    }
    if (pkTimer) pkTimer.classList.remove('active');
  }

  function stopPkAnim(el) {
    if (!el) return;
    el.getAnimations().forEach((a) => { try { a.cancel(); } catch (e) {} });
    el.style.transform = '';
    el._pkAnim = null;
  }

  // WAAPI with fill:none + committing the final transform into inline style.
  // This avoids Chrome leaving finished fill:forwards animations in effect
  // (which made the next kick start from the previous ball position).
  function playPkAnim(el, frames, opts, finalTransform) {
    if (!el) return;
    stopPkAnim(el);
    let anim;
    try {
      anim = el.animate(frames, Object.assign({}, opts, { fill: 'none' }));
    } catch (e) {
      el.style.transform = finalTransform || '';
      return;
    }
    el._pkAnim = anim;
    const fin = () => {
      if (el._pkAnim !== anim) return;
      el.style.transform = finalTransform || '';
      el._pkAnim = null;
      try { anim.cancel(); } catch (e) {}
    };
    if (anim.finished && anim.finished.then) anim.finished.then(fin).catch(() => {});
    else anim.onfinish = fin;
  }

  function resetPkAnims() {
    stopPkAnim(pkKeeper);
    stopPkAnim(pkBall);
    pkZoneEls.forEach((z) => { z.classList.remove('picked', 'dived', 'scored', 'saved'); });
    if (pkResult) pkResult.className = 'pk-result';
    if (pkCue) { pkCue.textContent = ''; pkCue.classList.remove('show'); }
  }

  function setZonesEnabled(on) {
    pkZoneEls.forEach((z) => { z.disabled = !on; });
  }

  function setPkStatus(text, cls = '') {
    if (!pkStatusEl) return;
    pkStatusEl.textContent = text;
    pkStatusEl.className = 'pk-status ' + cls;
  }

  function pkResultShow(text, cls) {
    if (!pkResult) return;
    pkResult.textContent = text;
    pkResult.className = 'pk-result ' + cls;
    void pkResult.offsetWidth;
    pkResult.classList.add('show');
  }

  function renderPkHistory() {
    if (!pkHistory) return;
    const total = Math.max(5, pk.shotsUser.length + (pk.phase === 'aim' ? 1 : 0), pk.shotsOpp.length + (pk.phase === 'defend' ? 1 : 0));
    const porShots = pk.userTeam === 'POR' ? pk.shotsUser : pk.shotsOpp;
    const argShots = pk.userTeam === 'POR' ? pk.shotsOpp : pk.shotsUser;
    const currentRow = pk.phase === 'defend' ? pk.oppTeam : (pk.phase === 'aim' ? pk.userTeam : null);
    const makeRow = (team, shots) => {
      let dots = '';
      for (let i = 0; i < total; i++) {
        if (i < shots.length) {
          dots += `<span class="pk-dot ${shots[i] ? 'goal' : 'miss'}">${shots[i] ? '✓' : '×'}</span>`;
        } else if (i === shots.length && currentRow === team) {
          dots += '<span class="pk-dot current"></span>';
        } else {
          dots += '<span class="pk-dot"></span>';
        }
      }
      return `<div class="pk-row"><span class="pk-row-label ${team.toLowerCase()}">${TEAMS[team].name}</span>${dots}</div>`;
    };
    pkHistory.innerHTML = makeRow('POR', porShots) + makeRow('ARG', argShots);
  }

  function startPenalties() {
    closeAllScreens();
    clearPkTimer();
    pk.token++;
    pk.userTeam = game.userTeam;
    pk.oppTeam = game.oppTeam;
    pk.userGoals = 0; pk.oppGoals = 0; pk.userKicks = 0; pk.oppKicks = 0;
    pk.shotsUser = []; pk.shotsOpp = [];
    pk.oppTarget = null; pk.phase = 'idle'; pk.busy = false; pk.finished = false;
    pk.active = true;
    game.state = 'penalty';
    game.charge.active = false;
    updatePkScoreboard();
    penaltyScreen.classList.remove('hidden');
    resetPkAnims();
    if (pkScorePor) pkScorePor.textContent = '0';
    if (pkScoreArg) pkScoreArg.textContent = '0';
    Sound.whistle(false);
    beginUserAim();
  }

  const sleep = (ms) => new Promise((res) => setTimeout(res, ms));
  function pkStill(token) { return pk.active && pk.token === token && !pk.finished; }

  function beginUserAim() {
    pk.phase = 'aim'; pk.busy = false; pk.oppTarget = null;
    resetPkAnims();
    clearPkTimer();
    pkStage.className = 'pk-stage keeper-' + pk.oppTeam.toLowerCase();
    setZonesEnabled(true);
    setPkStatus(`轮到你主罚 · 选择射门角度`, '');
    renderPkHistory();
  }

  function pickKeeperZone(shotZone) {
    const read = DIFFICULTY[game.difficulty] ? DIFFICULTY[game.difficulty].gkRead : 0.26;
    if (Math.random() < read) return shotZone;
    const others = [0, 1, 2, 3, 4, 5].filter((z) => z !== shotZone);
    return pick(others);
  }

  function animateKeeperDive(zone, flinch = false) {
    if (!pkKeeper) return;
    stopPkAnim(pkKeeper);
    if (zone == null || flinch) {
      playPkAnim(pkKeeper, [
        { transform: 'translate(0,0) rotate(0deg)' },
        { transform: 'translate(0, 7px) scaleY(.93) rotate(0deg)' },
        { transform: 'translate(0,0) rotate(0deg)' }
      ], { duration: 420, easing: 'ease-out' }, '');
      return;
    }
    const start = pkKeeper.getBoundingClientRect();
    const zEl = pkZoneEls[zone];
    const zr = zEl.getBoundingClientRect();
    const goalR = pkGoal.getBoundingClientRect();
    const col = zone % 3;
    const isTop = zone < 3;
    const startCX = start.left + start.width / 2;
    const startBottom = start.bottom;
    const targetX = clamp(zr.left + zr.width / 2, goalR.left + 24, goalR.right - 24);
    const targetY = zr.top + zr.height * (isTop ? 0.62 : 0.5);
    let dx = targetX - startCX;
    let dy = (targetY + (isTop ? 26 : 12)) - startBottom;
    // keep the dive within plausible reach of the goal mouth
    dx = clamp(dx, -zr.width * 1.34, zr.width * 1.34);
    const rot = (col - 1) * 58;
    const lift = (col === 1 ? 0 : -8) + (isTop ? -14 : 0);
    const finalT = `translate(${dx.toFixed(1)}px, ${(dy + 10 + lift).toFixed(1)}px) rotate(${rot}deg) scale(1.08)`;
    playPkAnim(pkKeeper, [
      { transform: 'translate(0px,0px) rotate(0deg) scale(1)' },
      { transform: finalT }
    ], { duration: 320, easing: 'cubic-bezier(.18,.72,.3,1)' }, finalT);
  }

  function animateBallToZone(zone, dir = 'shot') {
    if (!pkBall) return;
    stopPkAnim(pkBall);
    const start = pkBall.getBoundingClientRect();
    const zr = pkZoneEls[zone].getBoundingClientRect();
    const scx = start.left + start.width / 2, scy = start.top + start.height / 2;
    const tcx = zr.left + zr.width / 2, tcy = zr.top + zr.height / 2;
    const dx = tcx - scx, dy = tcy - scy;
    const finalT = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) scale(.56) rotate(320deg)`;
    playPkAnim(pkBall, [
      { transform: 'translate(0px,0px) scale(1) rotate(0deg)', offset: 0 },
      { transform: `translate(${(dx * 0.55).toFixed(1)}px, ${(dy * 0.72 - 14).toFixed(1)}px) scale(.74) rotate(140deg)`, offset: 0.55 },
      { transform: finalT, offset: 1 }
    ], { duration: 430, easing: 'cubic-bezier(.22,.64,.32,1)' }, finalT);
  }

  function addPkShot(who, scored) {
    if (who === 'user') {
      pk.shotsUser.push(scored); pk.userKicks++;
      if (scored) pk.userGoals++;
    } else {
      pk.shotsOpp.push(scored); pk.oppKicks++;
      if (scored) pk.oppGoals++;
    }
    updatePkScoreboard();
    renderPkHistory();
    const d = pkDisplayScores();
    pkScorePor.classList.remove('pop'); void pkScorePor.offsetWidth; pkScorePor.classList.add('pop');
  }

  async function pkUserShoot(zone) {
    if (pk.phase !== 'aim' || pk.busy) return;
    const token = pk.token;
    pk.busy = true; pk.phase = 'anim';
    setZonesEnabled(false);
    pkZoneEls[zone].classList.add('picked');
    setPkStatus('助跑 · 射门！', 'gold');
    const oppName = TEAMS[pk.oppTeam].name;
    const keeperZone = pickKeeperZone(zone);
    animateKeeperDive(keeperZone);
    await sleep(150);
    if (!pkStill(token)) return;
    animateBallToZone(zone);
    Sound.penaltyKick();
    await sleep(430);
    if (!pkStill(token)) return;

    let saved = keeperZone === zone;
    const isTopCorner = zone === 0 || zone === 2;
    if (saved && isTopCorner && Math.random() < 0.18) saved = false; // unstoppable top-corner strike
    if (saved) {
      pkZoneEls[keeperZone].classList.remove('picked');
      pkZoneEls[keeperZone].classList.add('saved');
      pkResultShow('SAVED!', 'saved');
      addPkShot('user', false);
      Sound.penaltyResult(false);
      setPkStatus(`${oppName}门将猜对了方向，将球扑出！`, 'bad');
    } else {
      pkZoneEls[zone].classList.remove('picked');
      pkZoneEls[zone].classList.add('scored');
      pkResultShow('GOAL!', 'goal');
      addPkShot('user', true);
      Sound.penaltyResult(true);
      setPkStatus(`稳稳命中！${TEAMS[pk.userTeam].name}拿下这一分。`, 'good');
    }
    await sleep(1150);
    if (!pkStill(token)) return;
    if (checkPenaltyEnd()) return;
    await sleep(260);
    if (!pkStill(token)) return;
    beginOppKick();
  }

  function pickOppTarget() {
    // uniform-ish across six zones, slight preference for corners
    const corners = [0, 2, 3, 5];
    return Math.random() < 0.55 ? pick(corners) : Math.floor(Math.random() * 6);
  }

  function beginOppKick() {
    if (!pkStill(pk.token)) return;
    const token = pk.token;
    clearPkTimer();
    resetPkAnims();
    pk.phase = 'defend'; pk.busy = false;
    pk.oppTarget = pickOppTarget();
    pkStage.className = 'pk-stage keeper-' + pk.userTeam.toLowerCase();
    setZonesEnabled(true);
    const oppName = TEAMS[pk.oppTeam].name;
    const diff = DIFFICULTY[game.difficulty];
    setPkStatus(`${oppName}准备主罚 · 选择扑救方向！`, 'gold');
    renderPkHistory();

    // cue: column hint (may be wrong depending on difficulty)
    const trueCol = pk.oppTarget % 3;
    let cueCol = trueCol;
    if (Math.random() > diff.cueAccuracy) {
      const opts = [0, 1, 2].filter((c) => c !== trueCol);
      cueCol = pick(opts);
    }
    if (pkCue) {
      pkCue.textContent = `对手助跑观察：偏向${ZONE_COLS[cueCol]}`;
      pkCue.classList.add('show');
    }

    // countdown bar
    if (pkTimer) pkTimer.classList.add('active');
    const ms = diff.defendMs;
    if (pkTimerBar) {
      try {
        pk.defTimerAnim = pkTimerBar.animate([
          { transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }
        ], { duration: ms, easing: 'linear', fill: 'forwards' });
      } catch (e) { pkTimerBar.style.transform = 'scaleX(0)'; pkTimerBar.style.transition = `transform ${ms}ms linear`; }
    }
    pk.defendTimer = setTimeout(() => {
      pk.defendTimer = null;
      if (pkStill(token) && pk.phase === 'defend' && !pk.busy) {
        pkOppResolve(null);
      }
    }, ms);
  }

  function onPkZone(zone) {
    if (!pk.active) return;
    if (pk.phase === 'aim') {
      pkUserShoot(zone);
    } else if (pk.phase === 'defend' && !pk.busy) {
      const token = pk.token;
      pk.busy = true; pk.phase = 'anim';
      clearPkTimer();
      setZonesEnabled(false);
      pkZoneEls[zone].classList.add('dived');
      setPkStatus('飞身扑救！', 'gold');
      animateKeeperDive(zone);
      Sound.ui();
      pkOppResolve(zone, token);
    }
  }

  async function pkOppResolve(userDive, tokenIn) {
    const token = tokenIn != null ? tokenIn : pk.token;
    if (!pkStill(token)) return;
    if (tokenIn == null) {
      // timeout: keeper doesn't move
      pk.phase = 'anim';
      setZonesEnabled(false);
      animateKeeperDive(null, true);
      setPkStatus('犹豫之间，对手已经起脚！', '');
    }
    await sleep(userDive != null ? 130 : 40);
    if (!pkStill(token)) return;
    const target = pk.oppTarget;
    animateBallToZone(target);
    Sound.penaltyKick();
    if (pkCue) pkCue.classList.remove('show');
    await sleep(430);
    if (!pkStill(token)) return;

    const diff = DIFFICULTY[game.difficulty];
    let saved = false;
    if (userDive != null) {
      if (userDive === target) saved = Math.random() < diff.saveChance;
      else {
        const sameRow = Math.floor(userDive / 3) === Math.floor(target / 3);
        const adjacent = Math.abs((userDive % 3) - (target % 3)) === 1;
        if (sameRow && adjacent) saved = Math.random() < 0.16;
      }
    }
    const oppName = TEAMS[pk.oppTeam].name;
    if (saved) {
      pkZoneEls[target].classList.add('saved');
      pkResultShow('SAVED!', 'saved');
      addPkShot('opp', false);
      Sound.penaltyResult(false);
      setPkStatus(`扑出去了！你猜对了方向，守住球门！`, 'good');
    } else {
      pkZoneEls[target].classList.add('scored');
      pkResultShow('GOAL!', 'goal');
      addPkShot('opp', true);
      Sound.penaltyResult(true);
      setPkStatus(`${oppName}命中点球，压力来到你这边。`, 'bad');
    }
    await sleep(1150);
    if (!pkStill(token)) return;
    if (checkPenaltyEnd()) return;
    await sleep(240);
    if (!pkStill(token)) return;
    beginUserAim();
  }

  function checkPenaltyEnd() {
    const ku = pk.userKicks, ko = pk.oppKicks, su = pk.userGoals, so = pk.oppGoals;
    if (ku <= 5 && ko <= 5) {
      const ru = 5 - ku, ro = 5 - ko;
      if (su > so + ro) { finishPenalties('user'); return true; }
      if (so > su + ru) { finishPenalties('opp'); return true; }
    }
    if (ku >= 5 && ko >= 5 && ku === ko && su !== so) {
      finishPenalties(su > so ? 'user' : 'opp');
      return true;
    }
    return false;
  }

  function finishPenalties(who) {
    pk.busy = true; pk.phase = 'done'; pk.finished = true;
    pk.active = false;
    clearPkTimer();
    setZonesEnabled(false);
    renderPkHistory();
    const winner = who === 'user' ? pk.userTeam : pk.oppTeam;
    const d = pkDisplayScores();
    const won = winner === pk.userTeam;
    setPkStatus(won ? `点球大战结束！${TEAMS[winner].name}胜出！` : `点球大战结束，${TEAMS[winner].name}胜出。`, won ? 'good' : 'bad');
    if (pkResult) pkResultShow('FULL TIME', 'saved');
    Sound.whistle(true);
    const token = pk.token;
    setTimeout(() => {
      if (game.state !== 'penalty' || pk.token !== token) return;
      showChampion(winner, { penalty: { userGoals: pk.userGoals, oppGoals: pk.oppGoals } });
    }, 1100);
  }

  pkZoneEls.forEach((z) => {
    z.addEventListener('click', () => onPkZone(Number(z.dataset.zone)));
  });

  /* =====================================================
     首页交互
     ===================================================== */
  const menuSelection = { team: 'POR', diff: 'normal' };

  function selectTeam(team) {
    menuSelection.team = team;
    document.querySelectorAll('.team-card').forEach((c) => {
      const sel = c.dataset.team === team;
      c.classList.toggle('selected', sel);
      c.setAttribute('aria-pressed', sel ? 'true' : 'false');
    });
    Sound.ui();
    menuScreen.classList.toggle('pick-arg', team === 'ARG');
  }

  function selectDiff(diff) {
    menuSelection.diff = diff;
    document.querySelectorAll('#difficulty button').forEach((b) => {
      b.classList.toggle('active', b.dataset.diff === diff);
    });
    Sound.ui();
  }

  document.querySelectorAll('.team-card').forEach((c) => {
    c.addEventListener('click', () => selectTeam(c.dataset.team));
  });
  document.querySelectorAll('#difficulty button').forEach((b) => {
    b.addEventListener('click', () => selectDiff(b.dataset.diff));
  });
  $('startBtn').addEventListener('click', startMatch);
  $('resumeBtn').addEventListener('click', resumeGame);
  $('restartBtn').addEventListener('click', () => { pauseScreen.classList.add('hidden'); startMatch(); });
  $('quitBtn').addEventListener('click', goHome);
  $('secondHalfBtn').addEventListener('click', startSecondHalf);
  $('penaltyBtn').addEventListener('click', startPenalties);
  $('againBtn').addEventListener('click', () => { if (game.state === 'champion') startMatch(); });
  $('homeBtn').addEventListener('click', goHome);
  pauseBtn.addEventListener('click', () => { if (game.paused) resumeGame(); else pauseGame(); });
  muteBtn.addEventListener('click', () => {
    Sound.init();
    Sound.setEnabled(!Sound.enabled);
    muteBtn.classList.toggle('muted', !Sound.enabled);
    Sound.ui();
  });

  function closeAllScreens() {
    menuScreen.classList.add('hidden');
    pauseScreen.classList.add('hidden');
    halfScreen.classList.add('hidden');
    fullScreen.classList.add('hidden');
    penaltyScreen.classList.add('hidden');
    championScreen.classList.add('hidden');
    goalBanner.classList.remove('show');
  }

  /* =====================================================
     输入：键盘 / 触屏
     ===================================================== */
  const GAME_KEYS = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyJ', 'KeyK', 'Space', 'KeyP', 'Escape']);
  const SHOOT_KEYS = new Set(['KeyJ', 'Space']);
  const PASS_KEYS = new Set(['KeyK', 'KeyX', 'Enter']);
  const MOVE_KEYS = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);

  window.addEventListener('keydown', (e) => {
    const code = e.code;
    if (game.state === 'penalty') {
      if (/^Digit[1-6]$/.test(code) || /^Numpad[1-6]$/.test(code)) {
        e.preventDefault();
        const n = Number(code.slice(-1)) - 1;
        onPkZone(n);
        return;
      }
    }
    if (game.state === 'champion') {
      if (code === 'Escape') { goHome(); }
      return;
    }
    if (game.state === 'halftime') {
      if (code === 'Enter' || code === 'Space') { e.preventDefault(); startSecondHalf(); }
      return;
    }
    if (game.state === 'fulltime') {
      if (code === 'Enter') { e.preventDefault(); const b = $('penaltyBtn'); if (b) b.click(); }
      return;
    }
    if (game.state !== 'playing' && game.state !== 'goal') {
      if (code === 'Escape' && game.paused) resumeGame();
      return;
    }
    if (GAME_KEYS.has(code)) e.preventDefault();
    if (game.state === 'goal') {
      keys[code] = true;
      return;
    }
    // Pause toggle
    if (code === 'Escape' || code === 'KeyP') {
      if (e.repeat) return;
      if (game.paused) resumeGame(); else pauseGame();
      return;
    }
    if (game.paused) {
      if (code === 'Enter' && !e.repeat) resumeGame();
      return;
    }
    if (MOVE_KEYS.has(code)) {
      keys[code] = true;
      return;
    }
    if (e.repeat) return;
    if (SHOOT_KEYS.has(code)) {
      onShootDown();
    } else if (PASS_KEYS.has(code)) {
      onPassDown();
    }
  });

  window.addEventListener('keyup', (e) => {
    const code = e.code;
    if (MOVE_KEYS.has(code)) keys[code] = false;
    if (SHOOT_KEYS.has(code)) {
      if (game.state === 'playing' || game.state === 'goal') onShootUp();
      else input.shootDown = false;
    }
  });

  // 鼠标：左键射门 / 抢断，右键传球 / 换人
  if (canvas) {
    canvas.addEventListener('mousedown', (e) => {
      if (e.button === 0) {
        onShootDown();
      } else if (e.button === 2) {
        e.preventDefault();
        onPassDown();
      }
    });
    canvas.addEventListener('mouseup', (e) => {
      if (e.button === 0) onShootUp();
    });
  }

  window.addEventListener('blur', () => {
    for (const k in keys) keys[k] = false;
    input.joyActive = false; input.joyX = 0; input.joyY = 0;
    input.shootDown = false;
    resetJoystickVisual();
    document.querySelectorAll('.tbtn.active').forEach((b) => b.classList.remove('active'));
    if (game.state === 'playing' && !game.paused) pauseGame();
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && game.state === 'playing' && !game.paused) pauseGame();
  });

  // ---- 触屏 ----
  function enableTouchMode() {
    if (touchMode) return;
    touchMode = true;
    app.classList.add('touch-mode');
  }
  if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) enableTouchMode();
  window.addEventListener('touchstart', enableTouchMode, { passive: true, once: true });

  const joystick = $('joystick');
  const joyKnob = $('joyKnob');
  let joyPointer = null;

  function resetJoystickVisual() {
    if (joyKnob) joyKnob.style.transform = 'translate(0px, 0px)';
    input.joyX = 0; input.joyY = 0; input.joyActive = false;
  }

  function updateJoystick(e) {
    if (!joystick) return;
    const r = joystick.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    let dx = e.clientX - cx, dy = e.clientY - cy;
    const maxR = r.width * 0.32;
    const d = Math.hypot(dx, dy);
    if (d > maxR) { dx = (dx / d) * maxR; dy = (dy / d) * maxR; }
    if (joyKnob) joyKnob.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
    input.joyX = dx / maxR; input.joyY = dy / maxR; input.joyActive = true;
  }

  if (joystick) {
    joystick.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      enableTouchMode();
      joyPointer = e.pointerId;
      try { joystick.setPointerCapture(e.pointerId); } catch (err) {}
      updateJoystick(e);
    });
    joystick.addEventListener('pointermove', (e) => {
      if (joyPointer !== e.pointerId) return;
      e.preventDefault();
      updateJoystick(e);
    });
    const endJoy = (e) => {
      if (joyPointer !== e.pointerId) return;
      joyPointer = null;
      resetJoystickVisual();
    };
    joystick.addEventListener('pointerup', endJoy);
    joystick.addEventListener('pointercancel', endJoy);
    joystick.addEventListener('lostpointercapture', endJoy);
  }

  document.querySelectorAll('.tbtn').forEach((btn) => {
    const action = btn.dataset.touch;
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      enableTouchMode();
      try { btn.setPointerCapture(e.pointerId); } catch (err) {}
      if (action === 'shoot') {
        btn.classList.add('active');
        onShootDown();
      } else if (action === 'pass') {
        btn.classList.add('active');
        onPassDown();
      }
    });
    const end = (e) => {
      if (e && e.preventDefault) e.preventDefault();
      btn.classList.remove('active');
      if (action === 'shoot') onShootUp();
    };
    btn.addEventListener('pointerup', end);
    btn.addEventListener('pointercancel', end);
    btn.addEventListener('lostpointercapture', end);
  });

  document.addEventListener('contextmenu', (e) => {
    if (game.state === 'playing' || game.state === 'penalty') e.preventDefault();
  });

  /* =====================================================
     画布：尺寸与静态背景
     ===================================================== */
  let dpr = 1;
  let view = { scale: 1, ox: 0, oy: 0, cw: W, ch: H };
  let bgCanvas = null;

  function resizeCanvas() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    const cw = window.innerWidth, ch = window.innerHeight;
    canvas.width = Math.round(cw * dpr);
    canvas.height = Math.round(ch * dpr);
    canvas.style.width = cw + 'px';
    canvas.style.height = ch + 'px';
    computeView(cw, ch);
  }

  function computeView(cw, ch) {
    const aspect = cw / ch;
    const useCover = game.mode === 'attract' || aspect >= 1.45;
    const scale = useCover ? Math.max(cw / W, ch / H) : Math.min(cw / W, ch / H);
    view.scale = scale;
    view.ox = (cw - W * scale) / 2;
    view.oy = (ch - H * scale) / 2;
    view.cw = cw; view.ch = ch;
  }

  function drawCrowd(g, x0, y0, w, h) {
    g.save();
    g.beginPath(); g.rect(x0, y0, w, h); g.clip();
    const base = g.createLinearGradient(x0, y0, x0, y0 + h);
    base.addColorStop(0, '#0a1624');
    base.addColorStop(1, '#07111c');
    g.fillStyle = base; g.fillRect(x0, y0, w, h);
    const palette = [
      'rgba(190,205,220,.62)', 'rgba(120,145,170,.46)', 'rgba(228,37,70,.55)',
      'rgba(119,200,245,.55)', 'rgba(255,207,107,.42)', 'rgba(42,68,96,.7)',
      'rgba(10,22,38,.8)', 'rgba(245,238,225,.48)', 'rgba(0,145,90,.45)'
    ];
    const sp = 7, rg = 7;
    for (let y = y0 + 4, row = 0; y < y0 + h + 4; y += rg, row++) {
      for (let x = x0 - (row % 2 ? 3 : 0); x < x0 + w + 3; x += sp) {
        const n = Math.random();
        if (n < 0.08) continue; // seat gaps
        g.globalAlpha = 0.34 + Math.random() * 0.5;
        g.fillStyle = palette[(Math.random() * palette.length) | 0];
        g.beginPath();
        g.arc(x + (Math.random() - 0.5) * 3.2, y + (Math.random() - 0.5) * 2.2, 1.45 + Math.random() * 1.25, 0, TAU);
        g.fill();
      }
    }
    g.globalAlpha = 1;
    // rail / shadow on the inner edge
    g.fillStyle = 'rgba(0,0,0,.34)';
    g.fillRect(x0, y0 + h - 8, w, 8);
    g.restore();
  }

  function buildBackground() {
    const c = document.createElement('canvas');
    c.width = W * 2; c.height = H * 2;
    const g = c.getContext('2d');
    g.scale(2, 2);

    // base
    let gr = g.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, '#071320'); gr.addColorStop(0.5, '#0a1826'); gr.addColorStop(1, '#050d16');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);

    // stands
    drawCrowd(g, 0, 0, W, 80);
    drawCrowd(g, 0, 680, W, 80);
    drawCrowd(g, 0, 80, 88, 600);
    drawCrowd(g, 1192, 80, 88, 600);

    // aisles in the stands
    g.fillStyle = 'rgba(3,8,14,.55)';
    for (const ax of [150, 430, 850, 1130]) {
      g.fillRect(ax, 0, 5, 78);
      g.fillRect(ax, 682, 5, 78);
    }
    for (const ay of [200, 380, 560]) {
      g.fillRect(0, ay, 86, 5);
      g.fillRect(1194, ay, 86, 5);
    }
    g.fillStyle = 'rgba(255,255,255,.06)';
    g.fillRect(0, 76, W, 2); g.fillRect(0, 682, W, 2);

    // tiered concrete / apron
    gr = g.createLinearGradient(0, 80, 0, 680);
    gr.addColorStop(0, '#0b1b2b'); gr.addColorStop(0.5, '#0c2230'); gr.addColorStop(1, '#081521');
    g.fillStyle = gr; g.fillRect(86, 80, W - 172, 600);

    // floodlight glows
    for (const cx of [150, 310, 970, 1130]) {
      const gl = g.createRadialGradient(cx, 4, 2, cx, 4, 190);
      gl.addColorStop(0, 'rgba(255,246,224,.5)');
      gl.addColorStop(0.22, 'rgba(255,236,194,.17)');
      gl.addColorStop(1, 'rgba(255,236,194,0)');
      g.fillStyle = gl; g.fillRect(cx - 190, -8, 380, 190);
      for (let i = 0; i < 5; i++) {
        g.fillStyle = 'rgba(255,252,240,.96)';
        g.beginPath(); g.arc(cx - 34 + i * 17, 8, 3, 0, TAU); g.fill();
      }
    }

    // top LED board
    gr = g.createLinearGradient(0, 80, 0, 98);
    gr.addColorStop(0, '#102b48'); gr.addColorStop(1, '#071627');
    g.fillStyle = gr; g.fillRect(88, 80, W - 176, 18);
    g.fillStyle = 'rgba(119,200,245,.45)'; g.fillRect(88, 80, W - 176, 1.2);
    g.fillStyle = 'rgba(228,37,70,.4)'; g.fillRect(88, 96.8, W - 176, 1.2);
    g.save();
    g.beginPath(); g.rect(88, 80, W - 176, 18); g.clip();
    g.font = `700 9.5px ${FONT_EN}`; g.textBaseline = 'middle'; g.fillStyle = 'rgba(232,242,252,.72)';
    const topText = 'WORLD CUP 2030  ·  THE FINAL  ·  PORTUGAL  vs  ARGENTINA  ·  MADRID  ·  ONE NIGHT  ·  ONE DREAM  ·  ';
    let tx = 96;
    for (let i = 0; i < 3; i++) { g.fillText(topText, tx, 89.5); tx += g.measureText(topText).width; }
    g.restore();

    // bottom LED board
    gr = g.createLinearGradient(0, 662, 0, 680);
    gr.addColorStop(0, '#0a1e34'); gr.addColorStop(1, '#061423');
    g.fillStyle = gr; g.fillRect(88, 662, W - 176, 18);
    g.fillStyle = 'rgba(228,37,70,.45)'; g.fillRect(88, 662, W - 176, 1.2);
    g.fillStyle = 'rgba(119,200,245,.4)'; g.fillRect(88, 678.8, W - 176, 1.2);
    g.save();
    g.beginPath(); g.rect(88, 662, W - 176, 18); g.clip();
    g.font = `800 9.5px ${FONT_EN}`; g.textBaseline = 'middle'; g.fillStyle = 'rgba(255,220,150,.82)';
    const botText = '2030 WORLD CUP FINAL  ·  PORTUGAL  vs  ARGENTINA  ·  MADRID  ·  JULY 2030  ·  THE LAST DANCE  ·  ';
    let bx = 70;
    for (let i = 0; i < 3; i++) { g.fillText(botText, bx, 671.5); bx += g.measureText(botText).width; }
    g.restore();

    // side LED boards
    for (const side of ['left', 'right']) {
      const x = side === 'left' ? 88 : FR + 2;
      const w = 22;
      gr = g.createLinearGradient(x, 0, x + w, 0);
      gr.addColorStop(0, '#0a2038'); gr.addColorStop(1, '#061423');
      g.fillStyle = gr; g.fillRect(x, 98, w, FB - 98);
      g.save();
      g.beginPath(); g.rect(x, 98, w, FB - 98); g.clip();
      g.translate(x + w / 2, FB);
      g.rotate(-Math.PI / 2);
      g.font = `800 10px ${FONT_EN}`; g.textBaseline = 'middle'; g.fillStyle = 'rgba(255,220,150,.58)';
      const st = 'MADRID 2030  ·  THE FINAL  ·  PORTUGAL vs ARGENTINA  ·  ';
      let sx = 10;
      for (let i = 0; i < 3; i++) { g.fillText(st, sx, 0); sx += g.measureText(st).width; }
      g.restore();
    }

    // pitch
    const FX = FIELD.x, FY = FIELD.y, FW = FIELD.w, FH = FIELD.h;
    gr = g.createLinearGradient(FX, FY, FX + FW, FY + FH);
    gr.addColorStop(0, '#0f6542'); gr.addColorStop(0.5, '#0c5738'); gr.addColorStop(1, '#0a4a30');
    g.fillStyle = gr; g.fillRect(FX, FY, FW, FH);
    // mowing stripes
    const stripes = 12;
    for (let i = 0; i < stripes; i++) {
      const sx = FX + (FW / stripes) * i;
      g.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,.035)' : 'rgba(0,0,0,.05)';
      g.fillRect(sx, FY, FW / stripes + 0.5, FH);
    }
    // subtle horizontal shading
    gr = g.createLinearGradient(0, FY, 0, FB);
    gr.addColorStop(0, 'rgba(255,255,255,.06)');
    gr.addColorStop(0.35, 'rgba(255,255,255,0)');
    gr.addColorStop(1, 'rgba(0,0,0,.14)');
    g.fillStyle = gr; g.fillRect(FX, FY, FW, FH);
    // grass speckles
    for (let i = 0; i < 1300; i++) {
      const x = FX + Math.random() * FW, y = FY + Math.random() * FH;
      g.fillStyle = Math.random() < 0.5 ? 'rgba(255,255,255,.028)' : 'rgba(0,0,0,.035)';
      g.fillRect(x, y, 1.2 + Math.random() * 1.4, 1);
    }

    // field markings
    g.save();
    g.strokeStyle = 'rgba(247,252,248,.84)';
    g.lineWidth = 2.8;
    g.lineJoin = 'round'; g.lineCap = 'round';
    g.shadowColor = 'rgba(0,0,0,.24)'; g.shadowBlur = 2; g.shadowOffsetY = 1;
    g.strokeRect(FX + 1.5, FY + 1.5, FW - 3, FH - 3);
    g.beginPath(); g.moveTo(CX, FY + 2); g.lineTo(CX, FB - 2); g.stroke();
    g.beginPath(); g.arc(CX, CY, 66, 0, TAU); g.stroke();
    g.beginPath(); g.arc(CX, CY, 3.6, 0, TAU); g.fillStyle = 'rgba(247,252,248,.9)'; g.fill();

    // penalty boxes & six-yard boxes
    g.strokeRect(FX + 1.5, CY - PEN_HALF, PEN_DEPTH, PEN_HALF * 2);
    g.strokeRect(FX + 1.5, CY - SIX_HALF, SIX_DEPTH, SIX_HALF * 2);
    g.strokeRect(FR - PEN_DEPTH, CY - PEN_HALF, PEN_DEPTH - 1.5, PEN_HALF * 2);
    g.strokeRect(FR - SIX_DEPTH, CY - SIX_HALF, SIX_DEPTH - 1.5, SIX_HALF * 2);

    // penalty spots
    g.beginPath(); g.arc(FX + PEN_SPOT, CY, 3.3, 0, TAU); g.fill();
    g.beginPath(); g.arc(FR - PEN_SPOT, CY, 3.3, 0, TAU); g.fill();

    // penalty arcs (only the part outside the box)
    const arcR = 62;
    const boxEdge = PEN_DEPTH - PEN_SPOT;
    const arcA = Math.acos(clamp(boxEdge / arcR, -1, 1));
    g.beginPath(); g.arc(FX + PEN_SPOT, CY, arcR, -arcA, arcA); g.stroke();
    g.beginPath(); g.arc(FR - PEN_SPOT, CY, arcR, Math.PI - arcA, Math.PI + arcA); g.stroke();

    // corner arcs
    const cr = 9;
    g.beginPath(); g.arc(FX, FY, cr, 0, Math.PI / 2); g.stroke();
    g.beginPath(); g.arc(FR, FY, cr, Math.PI / 2, Math.PI); g.stroke();
    g.beginPath(); g.arc(FR, FB, cr, Math.PI, Math.PI * 1.5); g.stroke();
    g.beginPath(); g.arc(FX, FB, cr, -Math.PI / 2, 0); g.stroke();

    // center watermark text
    g.shadowColor = 'transparent';
    g.font = `900 13px ${FONT_EN}`;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = 'rgba(255,255,255,.14)';
    try { g.letterSpacing = '4px'; } catch (e) {}
    g.fillText('MADRID 2030', CX, CY - 38);
    try { g.letterSpacing = '0px'; } catch (e) {}
    g.restore();

    // goals & nets
    function drawGoal(side) {
      const left = side === 'left';
      const x0 = left ? FX - GOAL_DEPTH : FR;
      const y0 = MOUTH_TOP, w = GOAL_DEPTH, h = MOUTH_HALF * 2;
      g.save();
      // interior
      g.fillStyle = 'rgba(3,12,15,.66)';
      g.fillRect(x0, y0, w, h);
      // net grid
      g.beginPath(); g.rect(x0, y0, w, h); g.clip();
      g.strokeStyle = 'rgba(240,248,252,.3)'; g.lineWidth = 1;
      for (let x = x0 - h; x < x0 + w + h; x += 15) {
        g.beginPath(); g.moveTo(x, y0); g.lineTo(x + h, y0 + h); g.stroke();
        g.beginPath(); g.moveTo(x + h, y0); g.lineTo(x, y0 + h); g.stroke();
      }
      g.strokeStyle = 'rgba(240,248,252,.16)';
      for (let x = x0; x <= x0 + w; x += 7) { g.beginPath(); g.moveTo(x, y0); g.lineTo(x, y0 + h); g.stroke(); }
      for (let y = y0; y <= y0 + h; y += 7) { g.beginPath(); g.moveTo(x0, y); g.lineTo(x0 + w, y); g.stroke(); }
      g.restore();
      // frame
      g.save();
      g.strokeStyle = 'rgba(250,253,255,.9)'; g.lineWidth = 3.2; g.lineJoin = 'round';
      g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowBlur = 4; g.shadowOffsetY = 2;
      g.beginPath();
      const bx = left ? x0 : x0 + w;
      g.moveTo(bx, y0); g.lineTo(left ? x0 : x0 + w, y0); g.lineTo(left ? x0 : x0 + w, y0 + h); g.lineTo(bx, y0 + h);
      g.stroke();
      g.restore();
    }
    drawGoal('left'); drawGoal('right');

    // posts
    g.save();
    g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 4; g.shadowOffsetY = 2;
    for (const [px, py] of [[FX, MOUTH_TOP], [FX, MOUTH_BOTTOM], [FR, MOUTH_TOP], [FR, MOUTH_BOTTOM]]) {
      g.fillStyle = '#fbfdff';
      g.beginPath(); g.arc(px, py, 4.2, 0, TAU); g.fill();
    }
    g.restore();

    // field edge shadow / vignette
    gr = g.createRadialGradient(CX, CY, 260, CX, CY, 760);
    gr.addColorStop(0, 'rgba(0,0,0,0)');
    gr.addColorStop(0.72, 'rgba(0,0,0,.14)');
    gr.addColorStop(1, 'rgba(0,0,0,.52)');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);

    bgCanvas = c;
  }

  /* =====================================================
     画布：动态渲染
     ===================================================== */
  function drawPlayer(p) {
    const T = TEAMS[p.team];
    let bounce = 0;
    if (game.state === 'goal' && p.team === game.goalScoredBy && !p.isGK) {
      bounce = Math.abs(Math.sin(game.goalTime * 7.5 + p.idx * 1.3)) * 9;
    }
    const running = clamp(p.speedNow / 170, 0, 1.15);
    const bob = Math.abs(Math.sin(p.animPhase)) * 1.8 * running;
    const px = p.x;
    const py = p.y + 0.8 * bob - bounce;
    const R = PLAYER_R;
    const isUser = p === game.userPlayer && game.mode === 'match';

    // pass target marker
    if (game.passTarget === p && !p.isGK) {
      const rp = 26 + Math.sin(game.time * 9) * 3;
      ctx.save();
      ctx.strokeStyle = 'rgba(255,214,107,.9)';
      ctx.lineWidth = 2.4;
      ctx.setLineDash([4, 5]);
      ctx.beginPath(); ctx.ellipse(p.x, p.y + 2, rp, rp * 0.56, 0, 0, TAU); ctx.stroke();
      ctx.restore();
    }

    // user selection ring
    if (isUser) {
      const pulse = 0.5 + 0.5 * Math.sin(game.time * 5.5);
      ctx.save();
      ctx.strokeStyle = `rgba(255,212,105,${0.6 + 0.3 * pulse})`;
      ctx.lineWidth = 2.6;
      ctx.shadowColor = 'rgba(255,201,84,.85)'; ctx.shadowBlur = 10;
      ctx.beginPath(); ctx.arc(px, py + 1.5, R + 8 + pulse * 2.2, 0, TAU); ctx.stroke();
      ctx.restore();
      // chevron
      ctx.save();
      ctx.fillStyle = '#ffd66b';
      ctx.strokeStyle = 'rgba(30,18,3,.55)'; ctx.lineWidth = 2; ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(px, py - 28 - pulse * 1.5); ctx.lineTo(px - 6.5, py - 37 - pulse * 1.5); ctx.lineTo(px + 6.5, py - 37 - pulse * 1.5);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
    } else if (ball.owner === p) {
      // little gold marker above ball carrier
      ctx.save();
      ctx.fillStyle = 'rgba(255,214,107,.95)';
      ctx.strokeStyle = 'rgba(30,18,3,.5)'; ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(px, py - 27); ctx.lineTo(px - 4.5, py - 34); ctx.lineTo(px + 4.5, py - 34);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
    }

    // shadow
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,.32)';
    ctx.beginPath(); ctx.ellipse(p.x + 3.2, p.y + 5.5, R * 0.98, R * 0.58, 0, 0, TAU); ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(px, py);

    // stun wobble
    if (p.stun > 0) {
      ctx.rotate(Math.sin(game.time * 40 + p.idx) * 0.07);
    }

    // facing notch
    ctx.save();
    ctx.rotate(p.facing);
    ctx.fillStyle = p.team === 'POR' ? '#a9f2cf' : '#ffffff';
    ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(R + 8, 0); ctx.lineTo(R + 1, -4.6); ctx.lineTo(R + 1, 4.6); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.restore();

    // kit
    ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU);
    if (p.isGK) {
      ctx.fillStyle = T.gk;
      ctx.fill();
    } else {
      ctx.fillStyle = T.primary;
      ctx.fill();
      ctx.save();
      ctx.beginPath(); ctx.arc(0, 0, R - 0.6, 0, TAU); ctx.clip();
      if (p.team === 'POR') {
        // green sash accent
        ctx.fillStyle = 'rgba(0,145,90,.95)';
        ctx.beginPath(); ctx.moveTo(-R, -R * 0.96); ctx.lineTo(-R * 0.6, -R); ctx.lineTo(-R, -R * 0.5); ctx.closePath(); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.14)';
        ctx.beginPath(); ctx.moveTo(R * 0.2, -R); ctx.lineTo(R, -R * 0.2); ctx.lineTo(R, R * 0.2); ctx.lineTo(R * 0.2, R); ctx.closePath(); ctx.fill();
      } else {
        // sky-blue / white stripes
        ctx.fillStyle = 'rgba(255,255,255,.86)';
        ctx.fillRect(-R * 0.68, -R, R * 0.36, R * 2);
        ctx.fillRect(R * 0.3, -R, R * 0.36, R * 2);
        ctx.fillStyle = 'rgba(255,255,255,.24)';
        ctx.beginPath(); ctx.arc(-R * 0.35, -R * 0.4, R * 0.62, 0, TAU); ctx.fill();
      }
      ctx.restore();
    }
    // top-left gloss
    ctx.save();
    ctx.beginPath(); ctx.arc(0, 0, R - 0.5, 0, TAU); ctx.clip();
    const gloss = ctx.createLinearGradient(-R, -R, R * 0.5, R);
    gloss.addColorStop(0, 'rgba(255,255,255,.3)');
    gloss.addColorStop(0.45, 'rgba(255,255,255,.04)');
    gloss.addColorStop(1, 'rgba(0,0,0,.22)');
    ctx.fillStyle = gloss; ctx.fillRect(-R, -R, R * 2, R * 2);
    ctx.restore();

    // inner + outer stroke
    ctx.lineWidth = 1.6; ctx.strokeStyle = 'rgba(3,10,18,.32)';
    ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.stroke();
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = p.isGK ? (p.team === 'POR' ? '#ffe6a8' : '#d7d2ff') : (p.team === 'POR' ? '#ffd5dd' : '#f5fbff');
    ctx.beginPath(); ctx.arc(0, 0, R + 1.4, 0, TAU); ctx.stroke();

    // number
    ctx.font = `900 ${p.stats.num > 9 ? 12.5 : 14}px ${FONT_NUM}`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const numColor = p.isGK ? T.gkText : T.kitText;
    if (p.team === 'ARG' && !p.isGK) {
      // soft backing so the number reads on the white stripes
      ctx.fillStyle = 'rgba(6,34,70,.28)';
      ctx.beginPath(); ctx.arc(0, 0.5, 8.6, 0, TAU); ctx.fill();
    }
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = p.isGK ? 'rgba(0,0,0,.28)' : (p.team === 'POR' ? 'rgba(60,4,14,.5)' : 'rgba(255,255,255,.7)');
    ctx.strokeText(String(p.num), 0, 1);
    ctx.fillStyle = numColor;
    ctx.fillText(String(p.num), 0, 1);

    // star badge
    if (p.star) {
      drawStar(ctx, R * 0.76, -R * 0.76, 5.4, 2.4, 5, '#ffd66b', 'rgba(28,16,2,.75)');
    }

    // charge ring
    if (isUser && game.charge.active) {
      const pw = game.charge.power;
      ctx.save();
      ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 5.5;
      ctx.beginPath(); ctx.arc(0, 0, R + 11.5, -Math.PI / 2, -Math.PI / 2 + TAU); ctx.stroke();
      ctx.strokeStyle = pw > 0.86 ? '#ff7a52' : '#ffd66b';
      ctx.shadowColor = pw > 0.86 ? 'rgba(255,110,70,.9)' : 'rgba(255,207,107,.85)'; ctx.shadowBlur = 10;
      ctx.lineWidth = 4.4;
      ctx.beginPath(); ctx.arc(0, 0, R + 11.5, -Math.PI / 2, -Math.PI / 2 + TAU * pw); ctx.stroke();
      ctx.restore();
    }

    // GK hold indicator
    if (p.isGK && ball.owner === p) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255,255,255,.3)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, 0, R + 8, 0, TAU); ctx.stroke();
      ctx.strokeStyle = '#ffd66b'; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(0, 0, R + 8, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(1 - p.gkHold / 0.95, 0, 1)); ctx.stroke();
      ctx.restore();
    }

    ctx.restore();

    // name tag
    ctx.save();
    ctx.font = `${isUser ? 800 : 650} 11px ${FONT_CN}`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const labelY = py + R + 14.5;
    ctx.lineJoin = 'round';
    ctx.lineWidth = 3.2; ctx.strokeStyle = 'rgba(3,9,16,.72)';
    ctx.strokeText(p.short, px, labelY);
    ctx.fillStyle = isUser ? '#ffe2a0' : 'rgba(255,255,255,.93)';
    ctx.fillText(p.short, px, labelY);
    ctx.restore();

    // small stun stars
    if (p.stun > 0) {
      ctx.save();
      for (let i = 0; i < 3; i++) {
        const a = game.time * 6 + i * (TAU / 3);
        drawStar(ctx, px + Math.cos(a) * 13, py - 25 + Math.sin(a) * 4, 3.2, 1.5, 5, '#ffe27a', 'rgba(30,18,3,.5)');
      }
      ctx.restore();
    }
  }

  function drawStar(c, x, y, outer, inner, points, fill, stroke) {
    c.save();
    c.translate(x, y);
    c.beginPath();
    for (let i = 0; i < points * 2; i++) {
      const r = i % 2 === 0 ? outer : inner;
      const a = -Math.PI / 2 + (i * Math.PI) / points;
      const px = Math.cos(a) * r, py = Math.sin(a) * r;
      if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
    }
    c.closePath();
    c.fillStyle = fill; c.fill();
    if (stroke) { c.lineWidth = 1.2; c.strokeStyle = stroke; c.stroke(); }
    c.restore();
  }

  function drawBall() {
    // trail
    if (ball.trail.length > 1) {
      for (let i = 0; i < ball.trail.length; i++) {
        const tr = ball.trail[i];
        if (tr.a <= 0) continue;
        ctx.save();
        ctx.globalAlpha = clamp(tr.a, 0, 0.55) * (i / ball.trail.length + 0.2);
        ctx.fillStyle = ball.shot ? '#ffe5a3' : '#f4fbff';
        ctx.beginPath(); ctx.arc(tr.x, tr.y - tr.z * 0.55, BALL_R * (0.35 + 0.6 * (i / ball.trail.length)), 0, TAU); ctx.fill();
        ctx.restore();
      }
    }
    // shadow
    const z = ball.z;
    ctx.save();
    ctx.fillStyle = `rgba(0,0,0,${clamp(0.32 - z * 0.004, 0.1, 0.32)})`;
    ctx.beginPath();
    ctx.ellipse(ball.x + 2.6 + z * 0.08, ball.y + 5.2, BALL_R * (1.04 + z * 0.012), BALL_R * 0.56, 0, 0, TAU);
    ctx.fill();
    ctx.restore();

    const bx = ball.x, by = ball.y - z * 0.55;
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(ball.rot);
    // ball body
    ctx.beginPath(); ctx.arc(0, 0, BALL_R, 0, TAU);
    const gr = ctx.createRadialGradient(-3, -3.5, 0.5, 0, 0, BALL_R * 1.25);
    gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.58, '#eef2f6'); gr.addColorStop(1, '#aeb9c5');
    ctx.fillStyle = gr; ctx.fill();
    // pentagon pattern
    ctx.save();
    ctx.beginPath(); ctx.arc(0, 0, BALL_R - 0.4, 0, TAU); ctx.clip();
    ctx.fillStyle = '#1b2735';
    // center pentagon
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (i * TAU) / 5;
      const px = Math.cos(a) * 3.7, py = Math.sin(a) * 3.7;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill();
    // outer patches
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + Math.PI / 5 + (i * TAU) / 5;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 9.6, Math.sin(a) * 9.6, 2.7, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
    // outline + gloss
    ctx.lineWidth = 1.4; ctx.strokeStyle = 'rgba(9,20,32,.72)';
    ctx.beginPath(); ctx.arc(0, 0, BALL_R, 0, TAU); ctx.stroke();
    ctx.beginPath(); ctx.arc(-2.6, -3, 3, 0, TAU);
    ctx.fillStyle = 'rgba(255,255,255,.65)'; ctx.fill();
    ctx.restore();
  }

  // 简化操作：带球时始终显示自动瞄准的射门方向。
  function drawAim() {
    const p = game.userPlayer;
    if (!p || game.state !== 'playing' || game.paused) return;
    if (ball.owner !== p || game.freeze > 0) return;
    const aim = computeUserAim(p);
    const len = 66;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(aim.angle);
    const gr = ctx.createLinearGradient(22, 0, len + 10, 0);
    gr.addColorStop(0, 'rgba(255,214,107,.12)');
    gr.addColorStop(1, 'rgba(255,214,107,.82)');
    ctx.strokeStyle = gr; ctx.lineWidth = 3.6; ctx.lineCap = 'round';
    ctx.setLineDash([2.5, 8]);
    ctx.beginPath(); ctx.moveTo(25, 0); ctx.lineTo(len, 0); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#ffd66b';
    ctx.strokeStyle = 'rgba(30,18,3,.5)'; ctx.lineWidth = 1.8; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(len + 14, 0); ctx.lineTo(len - 1, -7.5); ctx.lineTo(len - 1, 7.5); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  function drawParticles() {
    // dust
    for (const d of game.dust) {
      ctx.save();
      ctx.globalAlpha = clamp(d.life / d.max, 0, 1) * 0.6;
      ctx.fillStyle = d.color;
      ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, TAU); ctx.fill();
      ctx.restore();
    }
    // confetti
    for (const p of game.particles) {
      const a = clamp(p.life / 1.1, 0, 1);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      if (p.shape === 'circle') {
        ctx.beginPath(); ctx.arc(0, 0, p.w * 0.55, 0, TAU); ctx.fill();
      } else {
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * (0.45 + 0.55 * Math.abs(Math.cos(p.rot * 0.7))));
      }
      ctx.restore();
    }
  }

  function render() {
    const cw = view.cw, ch = view.ch;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#040a12';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const scale = view.scale * dpr;
    let shx = 0, shy = 0;
    if (game.shake > 0.05) {
      shx = (Math.random() * 2 - 1) * game.shake;
      shy = (Math.random() * 2 - 1) * game.shake;
    }
    ctx.setTransform(scale, 0, 0, scale, view.ox * dpr + shx * scale, view.oy * dpr + shy * scale);

    // static stadium + pitch
    if (bgCanvas) ctx.drawImage(bgCanvas, 0, 0, W, H);

    // dynamic floodlight breathing
    const glow = 0.05 + 0.025 * Math.sin(game.time * 0.9);
    for (const cx of [150, 310, 970, 1130]) {
      const gg = ctx.createRadialGradient(cx, 10, 4, cx, 10, 250);
      gg.addColorStop(0, `rgba(255,247,224,${glow * 2})`);
      gg.addColorStop(0.5, `rgba(255,240,204,${glow * 0.5})`);
      gg.addColorStop(1, 'rgba(255,240,204,0)');
      ctx.fillStyle = gg; ctx.fillRect(cx - 250, -10, 500, 250);
    }

    // camera flashes in the stands
    for (const f of game.crowdFlashes) {
      if (!f.on) continue;
      ctx.save();
      ctx.globalAlpha = 0.85;
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = '#fff7d8'; ctx.shadowBlur = 12;
      ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, TAU); ctx.fill();
      ctx.restore();
    }

    // pass target ground ring
    if (ball.isPass && ball.intendedReceiver && (game.state === 'playing' || game.state === 'menu')) {
      const m = ball.intendedReceiver;
      const pulse = 0.5 + 0.5 * Math.sin(game.time * 12);
      ctx.save();
      ctx.strokeStyle = `rgba(255,214,107,${0.55 + 0.3 * pulse})`;
      ctx.lineWidth = 2.2; ctx.setLineDash([5, 4]);
      ctx.beginPath(); ctx.ellipse(m.x, m.y + 3, 23 + pulse * 2, 12 + pulse, 0, 0, TAU); ctx.stroke();
      ctx.restore();
    }

    // players sorted by y (painter's order)
    const sorted = game.players.slice().sort((a, b) => a.y - b.y);
    for (const p of sorted) {
      if (p.isGK) continue;
      drawPlayer(p);
    }
    for (const p of sorted) {
      if (!p.isGK) continue;
      drawPlayer(p);
    }

    // ball
    drawBall();
    // aim line
    drawAim();
    // particles
    drawParticles();

    // goal flash
    if (game.flash > 0) {
      ctx.save();
      ctx.fillStyle = `rgba(255,244,214,${clamp(game.flash, 0, 1) * 0.46})`;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }

    // subtle vignette on top
    const vg = ctx.createRadialGradient(CX, CY, 320, CX, CY, 780);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(0.76, 'rgba(0,0,0,.12)');
    vg.addColorStop(1, 'rgba(0,0,0,.42)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  }

  /* =====================================================
     主循环
     ===================================================== */
  let lastFrame = 0;
  function frame(now) {
    if (!lastFrame) lastFrame = now;
    let dt = (now - lastFrame) / 1000;
    lastFrame = now;
    if (!isFinite(dt) || dt <= 0) dt = 0.016;
    dt = Math.min(dt, 0.034);
    try {
      update(dt);
    } catch (err) {
      // keep the loop alive even if a rare logic error occurs
      console.error(err);
    }
    if (game.mode === 'match') computeView(window.innerWidth, window.innerHeight);
    else computeView(window.innerWidth, window.innerHeight);
    render();
    requestAnimationFrame(frame);
  }

  /* =====================================================
     初始化
     ===================================================== */
  function initCrowdFlashes() {
    game.crowdFlashes = [];
    for (let i = 0; i < 18; i++) {
      let x, y;
      const zone = Math.floor(Math.random() * 4);
      if (zone === 0) { x = rand(20, W - 20); y = rand(8, 68); }
      else if (zone === 1) { x = rand(20, W - 20); y = rand(694, 750); }
      else if (zone === 2) { x = rand(12, 78); y = rand(110, 650); }
      else { x = rand(1202, 1268); y = rand(110, 650); }
      game.crowdFlashes.push({ x, y, r: rand(1.2, 2.4), t: rand(0, 4), on: false });
    }
  }

  function init() {
    buildPlayers();
    buildBackground();
    initCrowdFlashes();
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    window.addEventListener('orientationchange', () => setTimeout(resizeCanvas, 120));
    resetAttract();
    app.classList.add('in-menu');
    menuScreen.classList.remove('hidden');
    hud.classList.add('hidden');
    requestAnimationFrame(frame);
  }

  // expose a tiny debug API for automated tests
  window.__finalGame = { game, ball, pk, TEAMS, startMatch, startPenalties, onShootDown, onShootUp, onPassDown, goHome, endPeriod, showChampion, resetKickoff, startSecondHalf };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
