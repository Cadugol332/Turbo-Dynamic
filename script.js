// ── STATE ──
let gameState = 'idle'; // idle | countdown | ready | done
let greenTime = null;
let p1done = false, p2done = false;
let p1time = null, p2time = null;
let leaderboard = JSON.parse(localStorage.getItem('td_board') || '[]');

// ── KEYBOARD ──
document.addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if (k === 'y') startSequence();
  if (k === 'a') triggerPlayer(1);
  if (k === 'l') triggerPlayer(2);
});

// ── SEMAPHORE ──
function setLights(pattern) {
  pattern.forEach((s, i) => {
    const el = document.getElementById('light' + i);
    el.className = 'light';
    if (s === 'red')   el.classList.add('on-red');
    if (s === 'green') el.classList.add('on-green');
    if (s === 'off')   el.classList.add('off-dark');
  });
}

function allOff() {
  setLights(['off','off','off','off','off']);
}

function flashOverlay(cls, ms) {
  const el = document.getElementById('flash-overlay');
  el.className = cls;
  setTimeout(() => el.className = '', ms);
}

// ── START SEQUENCE ──
let seqTimeout = null;
function startSequence() {
  if (gameState === 'countdown') return;
  clearTimeout(seqTimeout);
  resetRound();

  gameState = 'countdown';
  document.getElementById('start-main-text').textContent = 'AGUARDE...';

  setStatus(1, 'PREPARANDO...', '');
  setStatus(2, 'PREPARANDO...', '');

  const delays = [300, 700, 1100, 1500];
  delays.forEach((d, i) => {
    seqTimeout = setTimeout(() => {
      const pattern = ['off','off','off','off','off'];
      for (let j = 0; j <= i; j++) pattern[j] = 'red';
      setLights(pattern);
    }, d);
  });

  const waitAfter = 1900 + Math.random() * 2500;
  seqTimeout = setTimeout(() => {
    allOff();
    const goDelay = 400 + Math.random() * 800;
    seqTimeout = setTimeout(() => {
      setLights(['green','green','green','green','green']);
      greenTime = performance.now();
      gameState = 'ready';
      flashOverlay('green-flash', 300);
      setStatus(1, 'VÁ! VÁ! VÁ!', 'status-ready');
      setStatus(2, 'VÁ! VÁ! VÁ!', 'status-ready');
      document.getElementById('start-main-text').textContent = 'INICIAR';

      seqTimeout = setTimeout(() => {
        if (gameState === 'ready') {
          gameState = 'done';
          allOff();
          if (!p1done) setStatus(1, 'TEMPO ESGOTADO', 'status-early');
          if (!p2done) setStatus(2, 'TEMPO ESGOTADO', 'status-early');
        }
      }, 5000);
    }, goDelay);
  }, waitAfter);
}

function triggerPlayer(p) {
  if (gameState === 'countdown') {
    flashOverlay('red-flash', 400);
    const card = document.getElementById('card' + p);
    card.classList.add('shake');
    setTimeout(() => card.classList.remove('shake'), 500);
    setStatus(p, 'LARGADA ANTECIPADA!', 'status-early');
    return;
  }
  if (gameState !== 'ready') return;

  const t = Math.round(performance.now() - greenTime);

  if (p === 1 && !p1done) {
    p1done = true; p1time = t;
    document.getElementById('time1').textContent = formatTime(t);
    setStatus(1, 'PAROU: ' + t + ' MS', 'status-done');
  }
  if (p === 2 && !p2done) {
    p2done = true; p2time = t;
    document.getElementById('time2').textContent = formatTime(t);
    setStatus(2, 'PAROU: ' + t + ' MS', 'status-done');
  }

  if (p1done && p2done) finishRound();
}

function finishRound() {
  gameState = 'done';
  allOff();

  const n1 = document.getElementById('name1').value.trim() || 'PILOTO 1';
  const n2 = document.getElementById('name2').value.trim() || 'PILOTO 2';

  const today = new Date().toLocaleDateString('pt-BR');
  if (p1time !== null) addToBoard(n1, p1time, today);
  if (p2time !== null) addToBoard(n2, p2time, today);
  renderBoard();

  let winName, winTime;
  if (p1time !== null && p2time !== null) {
    if (p1time <= p2time) { winName = n1; winTime = p1time; }
    else { winName = n2; winTime = p2time; }
  } else if (p1time !== null) { winName = n1; winTime = p1time; }
  else if (p2time !== null) { winName = n2; winTime = p2time; }

  if (winName) {
    setTimeout(() => showWinner(winName, winTime), 600);
  }
}

function showWinner(name, ms) {
  document.getElementById('wb-name').textContent = name;
  document.getElementById('wb-time').textContent = ms + ' MS';
  document.getElementById('winner-banner').style.display = 'block';
}

function closeWinner() {
  document.getElementById('winner-banner').style.display = 'none';
  resetRound();
}

function resetRound() {
  gameState = 'idle';
  p1done = false; p2done = false;
  p1time = null; p2time = null;
  greenTime = null;
  document.getElementById('time1').textContent = '--,---';
  document.getElementById('time2').textContent = '--,---';
  setStatus(1, 'AGUARDANDO...', 'status-waiting');
  setStatus(2, 'AGUARDANDO...', 'status-waiting');
  allOff();
  document.getElementById('start-main-text').textContent = 'INICIAR';
}

function setStatus(p, msg, cls) {
  const el = document.getElementById('status' + p);
  el.textContent = msg;
  el.className = 'status-value ' + (cls || 'status-waiting');
}

function formatTime(ms) {
  const secs = Math.floor(ms / 1000);
  const rem = ms % 1000;
  return secs > 0 ? secs + ',' + String(rem).padStart(3,'0') : '--,' + String(rem).padStart(3,'0');
}

// ── LEADERBOARD ──
function addToBoard(name, ms, date) {
  leaderboard.push({ name, ms, date });
  leaderboard.sort((a,b) => a.ms - b.ms);
  leaderboard = leaderboard.slice(0, 5);
  localStorage.setItem('td_board', JSON.stringify(leaderboard));
}

function renderBoard() {
  const tbody = document.getElementById('ranking-body');
  const medals = [
    '<span class="pos-badge gold">1º</span>',
    '<span class="pos-badge silver">2º</span>',
    '<span class="pos-badge bronze">3º</span>',
    '<span class="pos-badge">4º</span>',
    '<span class="pos-badge">5º</span>',
  ];
  let html = '';
  for (let i = 0; i < 5; i++) {
    const e = leaderboard[i];
    if (e) {
      html += `<tr>
        <td>${medals[i]}</td>
        <td style="color:#fff;font-weight:700;">${e.name}</td>
        <td style="color:var(--gold);font-family:var(--font-head);">${e.ms}</td>
        <td style="color:#777;">${e.date}</td>
      </tr>`;
    } else {
      html += `<tr>
        <td>${medals[i]}</td>
        <td>—</td>
        <td class="dash-value">—</td>
        <td class="dash-value">—</td>
      </tr>`;
    }
  }
  tbody.innerHTML = html;
}

function scrollToRanking() {
  document.getElementById('ranking').scrollIntoView({ behavior: 'smooth' });
}

// Init
allOff();
renderBoard();