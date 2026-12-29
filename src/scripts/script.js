/* ==========================================================
   Sapno Ki Rani — behaviour
   Modules: stars, sparkles canvas, reveal, parallax, flow, music
   ========================================================== */
(function() {
'use strict';

// Pages cached from before the <head> marker existed still need it for the
// hide-until-revealed styles; add it as early as possible.
document.documentElement.classList.add('js');

var reduceMotion =
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
var $ = function(id) { return document.getElementById(id); };

/* ---------- 1. CSS-generated stars ---------- */
function buildStars() {
  var box = $('stars');
  var count = window.innerWidth < 600 ? 70 : 140;
  var frag = document.createDocumentFragment();
  for (var i = 0; i < count; i += 1) {
    var s = document.createElement('span');
    var size = Math.random() * 2 + 0.8;
    s.className = 'star';
    s.style.cssText = 'left:' + Math.random() * 100 +
                      '%;top:' + Math.random() * 100 + '%;' +
                      'width:' + size + 'px;height:' + size + 'px;' +
                      '--t:' + (3 + Math.random() * 4) +
                      's;--dl:' + (-Math.random() * 6) + 's;';
    frag.appendChild(s);
  }
  box.appendChild(frag);
}

/* ---------- 2. Sparkle canvas (ambient particles + bursts) ---------- */
var canvas = $('sparkles');
var ctx = canvas.getContext('2d');
// The stylesheet lays the canvas over the page (position: absolute). If it
// failed to load, the canvas would sit in the page flow at viewport size x
// pixel ratio, wider than a phone screen, so the browser zooms the page out,
// resizes, and the canvas grows again. Skip the sparkles in that case.
// (Stylesheets in <head> finish loading before this script runs.)
// This applies even without a 2D context: the unstyled canvas would still
// take 300x150 of space in the page.
if (getComputedStyle(canvas).position !== 'absolute') {
  canvas.hidden = true;
  ctx = null;
}
var particles = [];
var running = false;
var rafId = 0; // pending animation frame, if any
var dpr = Math.min(window.devicePixelRatio || 1, 2);
var COLORS = [ '246,193,217', '201,184,255', '255,244,230' ];

function resize() {
  if (!ctx) {
    return;
  } // no 2D context: skip sparkles, keep the page working
  canvas.width = window.innerWidth * dpr;
  canvas.height = window.innerHeight * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function ambient() {
  return {
    x : Math.random() * window.innerWidth,
    y : window.innerHeight + 10,
    vx : (Math.random() - 0.5) * 0.3,
    vy : -(0.2 + Math.random() * 0.5),
    r : 0.8 + Math.random() * 1.8,
    life : 1,
    decay : 0.0015 + Math.random() * 0.002,
    c : COLORS[(Math.random() * 3) | 0],
    burst : false
  };
}

// Burst of sparkles from a point (used when the secret is revealed)
function burst(x, y) {
  if (reduceMotion || !ctx) {
    return;
  }
  for (var i = 0; i < 40; i += 1) {
    var a = Math.random() * Math.PI * 2, sp = 1 + Math.random() * 3.2;
    particles.push({
      x : x,
      y : y,
      vx : Math.cos(a) * sp,
      vy : Math.sin(a) * sp - 0.6,
      r : 1.2 + Math.random() * 2.4,
      life : 1,
      decay : 0.014 + Math.random() * 0.012,
      c : COLORS[(Math.random() * 3) | 0],
      burst : true
    });
  }
  start();
}

function frame() {
  rafId = 0;
  if (!running) {
    return;
  }
  ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
  if (!reduceMotion && particles.length < 45 && Math.random() < 0.12) {
    particles.push(ambient());
  }
  for (var i = particles.length - 1; i >= 0; i -= 1) {
    var p = particles[i];
    p.x += p.vx;
    p.y += p.vy;
    p.life -= p.decay;
    if (p.burst) {
      p.vy += 0.04;
      p.vx *= 0.99;
    }
    if (p.life <= 0) {
      particles.splice(i, 1);
      continue;
    }
    ctx.beginPath();
    ctx.fillStyle = 'rgba(' + p.c + ',' + (p.life * 0.85).toFixed(2) + ')';
    ctx.shadowColor = 'rgba(' + p.c + ',0.9)';
    ctx.shadowBlur = 8;
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  rafId = requestAnimationFrame(frame);
}
function start() {
  if (!ctx) {
    return;
  }
  running = true;
  if (!rafId) {
    rafId = requestAnimationFrame(frame);
  } // never queue a second loop
}

// Pause the loop when the tab is hidden to save battery
document.addEventListener('visibilitychange', function() {
  if (document.hidden) {
    running = false;
  } else if (!reduceMotion) {
    start();
  }
});

/* ---------- 3. Reveal on scroll ---------- */
var io = null;
if ('IntersectionObserver' in window) {
  io = new IntersectionObserver(function(entries) {
    entries.forEach(function(e) {
      if (e.isIntersecting) {
        e.target.classList.add('in');
        io.unobserve(e.target);
      }
    });
  }, {threshold : 0.2});
}

function observeReveals() {
  document.querySelectorAll('.reveal').forEach(function(el) {
    if (io) {
      io.observe(el);
    } else {
      el.classList.add('in');
    }
  });
}

/* ---------- 4. Subtle parallax (rAF-throttled) ---------- */
var parallaxEls = [].slice.call(document.querySelectorAll('[data-parallax]'));
var ticking = false;
function applyParallax() {
  var y = window.scrollY;
  parallaxEls.forEach(function(el) {
    var f = parseFloat(el.getAttribute('data-parallax'));
    var sec = el.closest('section');
    var rel = sec ? y - sec.offsetTop : y; // offset relative to its own section
    el.style.translate = '0 ' + (-rel * f).toFixed(1) + 'px';
  });
  ticking = false;
}
if (!reduceMotion) {
  window.addEventListener('scroll', function() {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(applyParallax);
    }
  }, {passive : true});
}

/* ---------- 5. Page flow: enter / secret / replay ---------- */
var body = document.body;
var secretBtn = $('secretBtn'), secretMsg = $('secretMsg');

function scrollToId(id) {
  var el = $(id);
  if (el) {
    el.scrollIntoView(
        {behavior : reduceMotion ? 'auto' : 'smooth', block : 'start'});
  }
}

$('enterBtn').addEventListener('click', function() {
  replayId += 1;                   // cancel any replay still in progress
  body.classList.remove('locked'); // unlock scrolling
  requestAnimationFrame(function() { scrollToId('queen'); });
});

secretBtn.addEventListener('click', function() {
  secretMsg.classList.add('show');
  secretMsg.setAttribute('aria-hidden', 'false');
  secretBtn.setAttribute('aria-expanded', 'true');
  secretBtn.disabled = true;
  var r = secretMsg.getBoundingClientRect();
  burst(r.left + r.width / 2, r.top + r.height / 2);
});

/* Replay: scroll back to the top first, and only then reset reveals and lock
 * the page. */
var replayId = 0;

function finishReplay(id) {
  if (id !== replayId) {
    return;
  } // user pressed Enter again meanwhile
  if (io) {
    document.querySelectorAll('.reveal').forEach(function(el) {
      el.classList.remove('in');
      io.observe(el);
    });
  } // without IntersectionObserver everything stays visible
  body.classList.add('locked');
  window.scrollTo(0, 0);
}

function replay() {
  var id = replayId += 1;
  resetMeet();
  secretMsg.classList.remove('show');
  secretMsg.setAttribute('aria-hidden', 'true');
  secretBtn.disabled = false;
  secretBtn.setAttribute('aria-expanded', 'false');
  if (window.scrollY <= 1) {
    finishReplay(id);
    return;
  }
  window.scrollTo({top : 0, behavior : reduceMotion ? 'auto' : 'smooth'});
  var waited = 0;
  var timer =
      setInterval(function() { // poll until the scroll really reaches the top
        waited += 100;
        if (id !== replayId) {
          clearInterval(timer);
          return;
        }
        if (window.scrollY <= 1 || waited >= 4000) {
          clearInterval(timer);
          finishReplay(id);
        }
      }, 100);
}
$('replayBtn').addEventListener('click', replay);
$('replayBtn2').addEventListener('click', replay);

/* ---------- 5b. Small ask: she picks place and date/time and lets you know
   ---- Opens WhatsApp with a pre-filled message (click-to-chat link, no
   backend). With no number in data-whatsapp, WhatsApp asks her which chat to
   send it to; with a number, it opens that chat directly. */
var meetForm = $('meetForm');
var meetWaLabel = $('meetWaLabel');
var waHello = $('waHello');
var meetError = $('meetError');
var meetReply = $('meetReply');
var meetReplyText = $('meetReplyText');
var meetTime = $('meetTime');

// Optional WhatsApp number from the page config: digits only, with country code
function waNumber() {
  return ($('meet').getAttribute('data-whatsapp') || '').replace(/[^0-9]/g, '');
}

// api.whatsapp.com/send is used instead of wa.me: wa.me redirects there and
// replaces every emoji with "\uFFFD" (shown as a question mark box) on the way.
// Pre-filled text when a caller passes none. WhatsApp rejects a click-to-chat
// link with neither a phone nor a text ("This link is incorrect"), and the
// closing-note button promises this greeting, so it is used with or without a
// number.
var WA_DEFAULT_TEXT = 'Hi ✨';

function waLink(text) {
  var phone = waNumber();
  var message = text || WA_DEFAULT_TEXT;
  var params = [];
  if (phone) {
    params.push('phone=' + phone);
  }
  params.push('text=' + encodeURIComponent(message));
  return 'https://api.whatsapp.com/send?' + params.join('&');
}

function meetMessage(place, time, note) {
  var lines = [
    'Haan, chalo! ☕', '', '📍 Place: ' + place, '🕰 When: ' + prettyTime(time)
  ];
  if (note) {
    lines.push('💌 ' + note);
  }
  return lines.join('\n');
}

// Open WhatsApp in a new tab/app; if a popup blocker stops it, navigate
// instead. ('noopener' is not passed as a feature because it makes
// window.open return null, which would look like a blocked popup; the opener
// is cleared instead.)
function openWhatsApp(url) {
  var win = window.open(url, '_blank');
  if (win) {
    win.opener = null;
  } else {
    window.location.href = url;
  }
}

// Earliest selectable time: now, in local time, for the datetime-local picker
function localNow() {
  var d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
}

function prettyTime(value) {
  var d = new Date(value);
  if (isNaN(d.getTime())) {
    return value;
  }
  return d.toLocaleString('en-IN', {
    weekday : 'short',
    day : 'numeric',
    month : 'short',
    hour : 'numeric',
    minute : '2-digit'
  });
}

function showMeetError(text) {
  meetError.textContent = text;
  meetError.hidden = false;
}

// True when the chosen time has already started. The picker works in whole
// minutes, so "min" alone would still allow the current minute after it has
// begun; this compares against the exact current time instead.
function isPastTime(value) {
  var chosen = new Date(value).getTime();
  return !isNaN(chosen) && chosen < Date.now();
}

function validateMeet() {
  var ok = true;
  [$('meetPlace'), meetTime].forEach(function(input) {
    var valid = input.value.trim() !== '' && input.checkValidity() &&
                !(input === meetTime && isPastTime(input.value));
    input.setAttribute('aria-invalid', String(!valid));
    if (!valid && ok) {
      input.focus();
    }
    ok = ok && valid;
  });
  return ok;
}

// Opening WhatsApp does not mean the message was sent, so this is a nudge to
// tap Send, not a confirmation. The form stays visible so she can edit the plan
// or reopen WhatsApp if she closed it without sending.
function showMeetSent(place, time) {
  meetReplyText.textContent =
      'WhatsApp khul gaya ✨ Bas Send dabana, phir milte hain ' + place + ', ' +
      prettyTime(time) + '.';
  if (meetWaLabel) {
    meetWaLabel.textContent = 'WhatsApp phir se kholo ☕';
  }
  meetReply.classList.add('show');
  meetReply.setAttribute('aria-hidden', 'false');
  var r = meetReplyText.getBoundingClientRect();
  burst(r.left + r.width / 2, r.top + r.height / 2);
}

// The earliest allowed time moves with the clock. Refresh it whenever it
// matters, so a page left open for hours still rejects times that have passed.
function refreshMinTime() { meetTime.min = localNow(); }

meetForm.addEventListener('submit', function(event) {
  event.preventDefault();
  meetError.hidden = true;
  refreshMinTime();
  if (!validateMeet()) {
    showMeetError('Bas jagah aur waqt choose kar lo. 🙂');
    return;
  }
  var place = $('meetPlace').value.trim();
  var time = meetTime.value;
  openWhatsApp(waLink(meetMessage(place, time, $('meetNote').value.trim())));
  showMeetSent(place, time);
});

// Closing-note button: open WhatsApp with just a short greeting.
// (Guarded: a cached older page may not have this button.)
if (waHello) {
  waHello.href = waLink(WA_DEFAULT_TEXT);
}
var WA_LABEL = meetWaLabel ? meetWaLabel.textContent : '';

// Clear the red underline (and the hint) as soon as she edits a field
meetForm.addEventListener('input', function(event) {
  meetError.hidden = true;
  if (event.target.getAttribute('aria-invalid') === 'true' &&
      event.target.value.trim() !== '') {
    event.target.setAttribute('aria-invalid', 'false');
  }
});

function resetMeet() {
  meetForm.reset();
  refreshMinTime();
  if (meetWaLabel) {
    meetWaLabel.textContent = WA_LABEL;
  }
  meetError.hidden = true;
  meetReply.classList.remove('show');
  meetReply.setAttribute('aria-hidden', 'true');
  meetForm.querySelectorAll('[aria-invalid]')
      .forEach(function(el) { el.removeAttribute('aria-invalid'); });
}

refreshMinTime();
// Also whenever she opens the picker, so it does not offer times already
// gone. Focus alone is not enough: the field can stay focused while time
// passes and the picker is opened again by tap or keyboard. (The form has
// novalidate, so a stale "min" can never block the submit handler, which
// refreshes it before validating.)
['focus', 'pointerdown', 'keydown'].forEach(function(
    type) { meetTime.addEventListener(type, refreshMinTime); });

/* ---------- 6. Optional music: an original lullaby, generated live ----------
   Web Audio only (no files, no licensing). Starts only after an explicit click.
   Layers: warm pad + soft bass + music-box melody, all through a small reverb.
   Progression: Fmaj7 - G6 - Em7 - Am7 (IV-V-iii-vi), 8 bars looping. */
var audio = null, musicOn = false;
var musicBtn = $('musicBtn');

var BEAT = 60 / 66; // 66 BPM
var BAR = BEAT * 4;
var CHORDS = [
  // pad voicings (MIDI) and bass note
  {pad : [ 53, 57, 60, 64 ], bass : 41}, // Fmaj7
  {pad : [ 55, 59, 62, 64 ], bass : 43}, // G6
  {pad : [ 52, 55, 59, 62 ], bass : 40}, // Em7
  {pad : [ 57, 60, 64, 67 ], bass : 45}  // Am7
];
// Music-box melody: 8 eighth notes per bar, 0 = rest. Second phrase answers the
// first.
var MELODY = [
  [ 76, 0, 72, 0, 69, 72, 76, 0 ], [ 74, 0, 71, 0, 67, 71, 74, 76 ],
  [ 71, 0, 67, 0, 64, 67, 71, 0 ], [ 72, 0, 76, 0, 79, 0, 76, 0 ],
  [ 81, 0, 79, 76, 72, 0, 76, 0 ], [ 79, 0, 74, 0, 71, 74, 79, 0 ],
  [ 76, 0, 71, 67, 64, 0, 67, 71 ], [ 72, 76, 79, 0, 81, 0, 0, 0 ]
];

function hz(m) { return 440 * Math.pow(2, (m - 69) / 12); }

function createMusic() {
  var AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) {
    return null;
  }
  try {
    return buildMusic(new AC());
  } catch (e) {
    return null;
  } // construction can throw
}

function buildMusic(ac) {
  var master = ac.createGain();
  master.gain.value = 0;
  master.connect(ac.destination);

  // Reverb from a generated, decaying noise impulse
  var verb = ac.createConvolver();
  var len = Math.floor(ac.sampleRate * 3);
  var ir = ac.createBuffer(2, len, ac.sampleRate);
  for (var ch = 0; ch < 2; ch += 1) {
    var d = ir.getChannelData(ch);
    for (var k = 0; k < len; k += 1) {
      d[k] = (Math.random() * 2 - 1) * Math.pow(1 - k / len, 3);
    }
  }
  verb.buffer = ir;
  var wet = ac.createGain();
  wet.gain.value = 0.45;
  verb.connect(wet);
  wet.connect(master);

  var dry = ac.createGain();
  dry.gain.value = 0.7;
  dry.connect(master);
  dry.connect(verb);

  // Gentle low-pass keeps everything soft
  var tone = ac.createBiquadFilter();
  tone.type = 'lowpass';
  tone.frequency.value = 2600;
  tone.connect(dry);

  return {ac : ac, master : master, out : tone, step : 0, next : 0, timer : 0};
}

// One enveloped oscillator voice
function voice(a, type, freq, t, attack, hold, release, level, detune) {
  var o = a.ac.createOscillator(), g = a.ac.createGain();
  o.type = type;
  o.frequency.value = freq;
  o.detune.value = detune || 0;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(level, t + attack);
  g.gain.setValueAtTime(level, t + attack + hold);
  g.gain.exponentialRampToValueAtTime(0.0001, t + attack + hold + release);
  o.connect(g);
  g.connect(a.out);
  o.start(t);
  o.stop(t + attack + hold + release + 0.05);
}

// Music-box note: fundamental plus a faint bell-like overtone
function bell(a, m, t, level) {
  voice(a, 'sine', hz(m), t, 0.005, 0.02, 1.6, level);
  voice(a, 'sine', hz(m) * 3.01, t, 0.003, 0.0, 0.5, level * 0.12);
}

function scheduleBar(a, bar, t) {
  var c = CHORDS[bar % 4];
  c.pad.forEach(function(m) {
    voice(a, 'triangle', hz(m), t, 1.2, BAR - 1.2, 1.8, 0.022, -5);
    voice(a, 'sine', hz(m), t, 1.2, BAR - 1.2, 1.8, 0.022, 5);
  });
  voice(a, 'sine', hz(c.bass), t, 0.08, BEAT * 2, 2.5, 0.09);
  voice(a, 'sine', hz(c.bass + 12), t + BEAT * 2, 0.08, BEAT, 2, 0.04);
  MELODY[bar % 8].forEach(function(m, i) {
    if (m) {
      // tiny timing and velocity variation so it feels played, not sequenced
      bell(a, m, t + i * BEAT / 2 + Math.random() * 0.012,
           0.06 + Math.random() * 0.025);
    }
  });
}

// Look-ahead scheduler: queue bars slightly before they are due
function tick() {
  var a = audio;
  while (a.next < a.ac.currentTime + 0.4) {
    scheduleBar(a, a.step, a.next);
    a.step += 1;
    a.next += BAR;
  }
}

function startMusic() {
  audio.ac.resume();
  var t = audio.ac.currentTime;
  audio.master.gain.cancelScheduledValues(t);
  audio.master.gain.setValueAtTime(audio.master.gain.value, t);
  audio.master.gain.linearRampToValueAtTime(1.6, t + 1.5);
  audio.step = 0;
  audio.next = t + 0.1;
  tick();
  audio.timer = setInterval(tick, 150);
}

function stopMusic() {
  var t = audio.ac.currentTime;
  clearInterval(audio.timer);
  audio.master.gain.cancelScheduledValues(t);
  audio.master.gain.setValueAtTime(audio.master.gain.value, t);
  audio.master.gain.linearRampToValueAtTime(0, t + 1.2);
  setTimeout(function() {
    if (!musicOn) {
      audio.ac.suspend();
    }
  }, 1500);
}

musicBtn.addEventListener('click', function() {
  if (!audio) {
    audio = createMusic();
  }
  if (!audio) {
    musicBtn.disabled = true;
    musicBtn.title = 'Audio not supported';
    return;
  }
  musicOn = !musicOn;
  if (musicOn) {
    startMusic();
  } else {
    stopMusic();
  }
  musicBtn.setAttribute('aria-pressed', String(musicOn));
  musicBtn.title = 'Soft music (' + (musicOn ? 'on' : 'off') + ')';
});

// Pause music with the tab hidden; resume when back
document.addEventListener('visibilitychange', function() {
  if (audio && musicOn) {
    if (document.hidden) {
      audio.ac.suspend();
    } else {
      audio.ac.resume();
    }
  }
});

/* ---------- Init ---------- */
buildStars();
resize();
window.addEventListener('resize', resize);
observeReveals();
if (!reduceMotion) {
  start();
}
window.scrollTo(0, 0);
// Tells the fallback in <head> that start-up finished (see index.html).
window.__dreamReady = true;
})();
