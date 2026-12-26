/* ==========================================================
   Sapno Ki Rani — behaviour
   Modules: stars, sparkles canvas, reveal, parallax, flow, music
   ========================================================== */
(function() {
'use strict';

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
var io = 'IntersectionObserver' in window
             ? new IntersectionObserver(
                   function(entries) {
                     entries.forEach(function(e) {
                       if (e.isIntersecting) {
                         e.target.classList.add('in');
                         io.unobserve(e.target);
                       }
                     });
                   },
                   {threshold : 0.2})
             : null;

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
  replayId += 1;                      // cancel any replay still in progress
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

/* ---------- 6. Optional music: generated with Web Audio (no files) ----------
   Soft ambient chord pad. Only starts after an explicit click. */
var audio = null, musicOn = false;
var musicBtn = $('musicBtn');

function createPad() {
  var AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) {
    return null;
  }
  try {
    return buildPad(new AC());
  } catch (e) {
    return null;
  } // construction can throw
}

function buildPad(ac) {
  var master = ac.createGain();
  master.gain.value = 0;
  var filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 900;
  filter.connect(master);
  master.connect(ac.destination);
  // Cmaj9-ish chord, gently detuned for warmth
  [130.81, 196.0, 261.63, 329.63, 392.0, 587.33].forEach(function(f, i) {
    [-4, 4].forEach(function(detune) {
      var o = ac.createOscillator(), g = ac.createGain();
      o.type = 'sine';
      o.frequency.value = f;
      o.detune.value = detune;
      g.gain.value = 0.05 / (1 + i * 0.25);
      o.connect(g);
      g.connect(filter);
      o.start();
    });
  });
  // Slow breathing on the filter
  var lfo = ac.createOscillator(), lg = ac.createGain();
  lfo.frequency.value = 0.08;
  lg.gain.value = 300;
  lfo.connect(lg);
  lg.connect(filter.frequency);
  lfo.start();
  return {ac : ac, master : master};
}

musicBtn.addEventListener('click', function() {
  if (!audio) {
    audio = createPad();
  }
  if (!audio) {
    musicBtn.disabled = true;
    musicBtn.title = 'Audio not supported';
    return;
  }
  musicOn = !musicOn;
  var t = audio.ac.currentTime;
  if (musicOn) {
    audio.ac.resume();
  }
  audio.master.gain.cancelScheduledValues(t);
  audio.master.gain.setTargetAtTime(musicOn ? 0.5 : 0, t, 0.6);
  if (!musicOn) {
    setTimeout(function() {
      if (!musicOn) {
        audio.ac.suspend();
      }
    }, 2500);
  }
  musicBtn.setAttribute('aria-pressed', String(musicOn));
  musicBtn.title = 'Soft music (' + (musicOn ? 'on' : 'off') + ')';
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
})();
