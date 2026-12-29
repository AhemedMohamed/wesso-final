// إعدادات الموقع — وضع التجربة يفتح بعد دقيقة واحدة من تحميل الصفحة.
const TEST = false; // true للتجربة بس (العداد دقيقة). رجّعها false قبل الرفع
const SONG = new Audio().canPlayType('audio/mpeg') ? 'music/song.mp3' : 'music/song.m4a'; // الأغنية بصيغتين
const VOICE_NOTE = 'audio/voice-note.mp3'; // ضع تسجيلك هنا اختياريًا.

let LETTER = '';

const $ = id => document.getElementById(id);
const OPEN_AT = TEST ? Date.now() + 60000 : new Date(2027, 0, 1, 0, 0, 0).getTime();
let opened = false;
let typed = '';
let typingTimer = null;

function go(n) {
  document.querySelector('.screen.on')?.classList.remove('on');
  $('s' + n)?.classList.add('on');
  window.scrollTo({ top: 0, behavior: 'smooth' });
  if (n >= 2 && SONG) { $('bar').style.display = 'flex'; playSong(); }
  if (n === 7 && !document.querySelector('.scratch-card canvas')) initScratchCards();
  playTone(n === 3 ? 520 : 660, 0.07);
}

// نغمة قصيرة من المتصفح لفتح الظرف والانتقالات؛ لا تحتاج ملفات صوتية.
let audioContext;
function playTone(frequency = 600, duration = 0.06) {
  try {
    audioContext ||= new (window.AudioContext || window.webkitAudioContext)();
    if (audioContext.state === 'suspended') audioContext.resume();
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.type = 'sine'; oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.0001, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.035, audioContext.currentTime + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, audioContext.currentTime + duration);
    oscillator.connect(gain); gain.connect(audioContext.destination);
    oscillator.start(); oscillator.stop(audioContext.currentTime + duration + 0.02);
  } catch (_) { /* الصوت تجميلي فقط */ }
}

// المقدمة السينمائية ثم العداد.
let started = false;
$('begin').addEventListener('click', () => {
  started = true;
  // لو العداد لسه شغال: نفتح الصوت بالدوسة دي (صامت) عشان الأغنية تقدر تبدأ مع القلب
  if (audio && OPEN_AT > Date.now()) {
    audio.muted = true;
    audio.play().then(() => { audio.pause(); audio.currentTime = 0; audio.muted = false; }).catch(() => { audio.muted = false; });
  }
  go(1); tick();
});

// لوحة الرقم السري.
function renderDots() {
  $('dots').innerHTML = Array.from({ length: 6 }, (_, i) => `<i class="${typed[i] ? 'filled' : ''}" aria-hidden="true"></i>`).join('');
}
const keys = ['1','2','3','4','5','6','7','8','9','⌫','0','مسح'];
keys.forEach(key => {
  const button = document.createElement('button');
  button.type = 'button'; button.textContent = key;
  button.setAttribute('aria-label', key === '⌫' ? 'حذف آخر رقم' : key === 'مسح' ? 'مسح الرمز' : key);
  $('pad').append(button);
  button.addEventListener('click', () => {
    playTone(420, 0.035);
    if (key === '⌫') typed = typed.slice(0, -1);
    else if (key === 'مسح') typed = '';
    else if (typed.length < 6) typed += key;
    renderDots();
    if (typed.length === 6) {
      if (typed.length === 6) { tryUnlock(typed); }
      else { $('msg').textContent = 'مش ده، جربي تاني.'; typed = ''; window.setTimeout(renderDots, 450); }
    }
  });
});
renderDots();

// الظرف والرسالة المتدرجة.
$('env').addEventListener('click', () => {
  if ($('env').classList.contains('open')) return;
  playTone(520, 0.18); $('env').classList.add('open');
  window.setTimeout(() => { go(4); typeLetter(); }, 850);
});
function typeLetter() {
  const target = $('letter'); target.textContent = '';
  if (typingTimer) clearInterval(typingTimer);
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { target.textContent = LETTER; return; }
  let i = 0;
  typingTimer = window.setInterval(() => {
    target.textContent = LETTER.slice(0, ++i);
    if (i >= LETTER.length) clearInterval(typingTimer);
  }, 25);
}

// زر التالي لكل مرحلة.
[4, 5, 6].forEach(number => {
  const section = $('s' + number);
  const button = document.createElement('button');
  button.type = 'button'; button.className = 'next-btn';
  button.textContent = number === 6 ? 'كمّلي للنهاية ✦' : 'التالي ✦';
  button.addEventListener('click', () => go(number + 1));
  section.append(button);
});

// قسم «لما تكوني مستعدة» يظل مغلقًا إلى أن تختار فتحه بنفسها.
$('ready-toggle').addEventListener('click', () => {
  const button = $('ready-toggle'); const message = $('ready-message');
  const expanded = button.getAttribute('aria-expanded') === 'true';
  button.setAttribute('aria-expanded', String(!expanded)); message.hidden = expanded;
  button.textContent = expanded ? 'افتحي دي لما تكوني مستعدة ✧' : 'خدي وقتك واقري براحتك';
  playTone(580, 0.08);
});

// بطاقات الخربشة — تعمل باللمس والماوس.
function initScratchCards() {
  document.querySelectorAll('.scratch-card').forEach(card => {
    const canvas = document.createElement('canvas'); card.append(canvas);
    const ctx = canvas.getContext('2d');
    const drawCover = () => {
      const rect = card.getBoundingClientRect(); const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(rect.width * dpr)); canvas.height = Math.max(1, Math.round(rect.height * dpr));
      canvas.style.width = rect.width + 'px'; canvas.style.height = rect.height + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const gradient = ctx.createLinearGradient(0, 0, rect.width, rect.height);
      gradient.addColorStop(0, '#b75a79'); gradient.addColorStop(1, '#6f3458');
      ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = gradient; ctx.fillRect(0, 0, rect.width, rect.height);
      ctx.fillStyle = '#fff0f3'; ctx.font = '700 16px Tajawal'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('اخربشيني ✦', rect.width / 2, rect.height / 2);
    };
    drawCover(); let scratching = false;
    const erase = event => {
      if (!scratching) return;
      const rect = canvas.getBoundingClientRect(); ctx.globalCompositeOperation = 'destination-out';
      ctx.beginPath(); ctx.arc(event.clientX - rect.left, event.clientY - rect.top, 22, 0, Math.PI * 2); ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
    };
    canvas.addEventListener('pointerdown', event => { scratching = true; canvas.setPointerCapture?.(event.pointerId); erase(event); });
    canvas.addEventListener('pointermove', erase);
    ['pointerup','pointercancel','lostpointercapture'].forEach(name => canvas.addEventListener(name, () => { scratching = false; }));
  });
}

// ملاحظة صوتية اختيارية: تظهر فقط عند وجود الملف بالفعل.
fetch(VOICE_NOTE, { method: 'HEAD' }).then(response => {
  if (response.ok) $('voice-box').hidden = false;
}).catch(() => {});

// مشغل الأغنية: يظهر مع شاشة كلمة السر.
function playSong() {
  if (!audio || isPlaying) return;
  audio.play().then(() => { isPlaying = true; $('mute').textContent = 'Ⅱ'; $('bar').classList.add('playing'); }).catch(() => {});
}
let audio = null; let isPlaying = false;
if (SONG) {
  audio = new Audio(SONG); audio.loop = true; audio.preload = 'metadata';
  $('mute').disabled = false; $('seek').disabled = false; $('song').textContent = 'أغنيتنا';
  $('pad').addEventListener('click', playSong, { once: true });
  $('mute').addEventListener('click', async () => {
    try {
      if (isPlaying) { audio.pause(); isPlaying = false; $('mute').textContent = '▶'; $('bar').classList.remove('playing'); }
      else { await audio.play(); isPlaying = true; $('mute').textContent = 'Ⅱ'; $('bar').classList.add('playing'); }
    } catch { $('song').textContent = 'تعذر تشغيل الملف — راجع مساره.'; }
  });
  audio.addEventListener('timeupdate', () => {
    $('time').textContent = `${Math.floor(audio.currentTime / 60)}:${String(Math.floor(audio.currentTime % 60)).padStart(2, '0')}`;
    if (audio.duration) $('seek').value = audio.currentTime / audio.duration * 100;
  });
  $('seek').addEventListener('input', event => { if (audio.duration) audio.currentTime = Number(event.target.value) / 100 * audio.duration; });
  audio.addEventListener('error', () => { $('song').textContent = 'ملف الأغنية غير موجود.'; });
}

// نجوم/قلوب عائمة خفيفة.
for (let i = 0; i < 10; i++) {
  const heart = document.createElement('span'); heart.className = 'float'; heart.textContent = '♡';
  heart.style.cssText = `left:${Math.random() * 96}%;font-size:${12 + Math.random() * 13}px;animation-duration:${13 + Math.random() * 12}s;animation-delay:-${Math.random() * 18}s`;
  document.body.append(heart);
}

function heartShow() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const canvas = document.createElement('canvas'); canvas.id = 'show'; document.body.append(canvas); document.body.classList.add('showing');
  const ctx = canvas.getContext('2d'); const width = canvas.width = window.innerWidth; const height = canvas.height = window.innerHeight;
  const scale = Math.min(width, height) / 38; const points = [];
  for (let i = 0; i < 56; i++) {
    const angle = i / 56 * Math.PI * 2;
    points.push({ x: Math.random() * width, y: Math.random() * height, delay: i * 17,
      tx: width / 2 + 16 * Math.sin(angle) ** 3 * scale,
      ty: height / 2 - (13 * Math.cos(angle) - 5 * Math.cos(2 * angle) - 2 * Math.cos(3 * angle) - Math.cos(4 * angle)) * scale });
  }
  const start = performance.now();
  function frame(now) {
    const elapsed = now - start; ctx.clearRect(0, 0, width, height); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = '700 13px Tajawal';
    points.forEach((point, index) => {
      const progress = Math.min(1, Math.max(0, (elapsed - point.delay) / 2100)); const ease = 1 - (1 - progress) ** 3;
      ctx.fillStyle = index % 3 ? '#d889a1' : '#d8b987'; ctx.fillText('بحبك', point.x + (point.tx - point.x) * ease, point.y + (point.ty - point.y) * ease);
    });
    ctx.globalAlpha = Math.min(1, Math.max(0, (elapsed - 2600) / 900)); ctx.fillStyle = '#fff0f3'; ctx.font = `700 ${scale * 6}px Amiri`; ctx.fillText('ويسو', width / 2, height / 2); ctx.globalAlpha = 1;
    if (elapsed < 5200) requestAnimationFrame(frame); else { canvas.remove(); document.body.classList.remove('showing'); }
  }
  requestAnimationFrame(frame);
}

function tick() {
  if (!started || opened) return;
  const remaining = OPEN_AT - Date.now();
  if (remaining <= 0) { opened = true; clearInterval(countdownTimer); go(2); heartShow(); return; }
  const seconds = Math.floor(remaining / 1000);
  [['d', Math.floor(seconds / 86400)], ['h', Math.floor(seconds / 3600) % 24], ['m', Math.floor(seconds / 60) % 60], ['s', seconds % 60]]
    .forEach(([id, value]) => { $(id).textContent = String(value).padStart(2, '0'); });
}
const countdownTimer = window.setInterval(tick, 250);
tick();
window.addEventListener('hashchange', tick);

// فك التشفير: من غير الرمز الصح المحتوى مش بيتقري
const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
let unlocking = false;
async function tryUnlock(code) {
  if (unlocking) return;
  unlocking = true; $('msg').textContent = 'لحظة...';
  try {
    const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(code), 'PBKDF2', false, ['deriveKey']);
    const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: bytes(SECRET.s), iterations: 600000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes(SECRET.i) }, key, bytes(SECRET.d));
    const data = JSON.parse(new TextDecoder().decode(plain));
    LETTER = data.letter;
    document.querySelectorAll('[data-lock]').forEach(el => { el.innerHTML = data.blocks[el.dataset.lock]; });
    $('msg').textContent = 'الجواب مستنيكي.'; go(3);
  } catch (error) {
    unlocking = false; $('msg').textContent = 'مش ده الرمز، جربي تاني';
    typed = ''; renderDots();
  }
}
// تصعيب حفظ الصور
['contextmenu', 'dragstart'].forEach(type => document.addEventListener(type, e => e.preventDefault()));
