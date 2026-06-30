'use strict';

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// --------------------------------------------------------------------------
// COOKIE BANNER
// --------------------------------------------------------------------------
(function initCookieBanner() {
  var banner  = document.getElementById('cookieBanner');
  var accept  = document.getElementById('cookieAccept');
  var decline = document.getElementById('cookieDecline');
  if (!banner) return;

  if (!localStorage.getItem('cookie_consent')) {
    banner.removeAttribute('hidden');
  }

  function dismiss(value) {
    localStorage.setItem('cookie_consent', value);
    banner.setAttribute('hidden', '');
  }

  if (accept)  accept.addEventListener('click',  function () { dismiss('accepted'); });
  if (decline) decline.addEventListener('click', function () { dismiss('declined'); });
})();

// --------------------------------------------------------------------------
// FOOTER YEAR
// --------------------------------------------------------------------------
const yearEl = document.getElementById('footerYear');
if (yearEl) yearEl.textContent = new Date().getFullYear();

// --------------------------------------------------------------------------
// SCROLL PROGRESS BAR
// --------------------------------------------------------------------------
(function initScrollProgress() {
  var bar = document.getElementById('scrollProgress');
  if (!bar) return;

  function update() {
    var scrolled = window.scrollY;
    var total = document.documentElement.scrollHeight - window.innerHeight;
    var progress = total > 0 ? scrolled / total : 0;
    bar.style.transform = 'scaleX(' + progress + ')';
  }

  window.addEventListener('scroll', update, { passive: true });
  update();
})();

// --------------------------------------------------------------------------
// WEBGL SHADER (Three.js – warm cinnamon-brown light rays on cream)
// --------------------------------------------------------------------------
(function initShader() {
  const canvas = document.getElementById('heroCanvas');
  if (!canvas || typeof THREE === 'undefined') return;

  const scene    = new THREE.Scene();
  const camera   = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, -1);
  const renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: false, alpha: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setClearColor(new THREE.Color(0xFDFAF5));

  const uniforms = {
    resolution: { value: [window.innerWidth, window.innerHeight] },
    time:       { value: 0.0 },
    xScale:     { value: 1.0 },
    yScale:     { value: 0.45 },
    distortion: { value: 0.06 },
  };

  const vertexShader = `
    attribute vec3 position;
    void main() {
      gl_Position = vec4(position, 1.0);
    }
  `;

  const fragmentShader = `
    precision highp float;
    uniform vec2  resolution;
    uniform float time;
    uniform float xScale;
    uniform float yScale;
    uniform float distortion;

    void main() {
      vec2 p = (gl_FragCoord.xy * 2.0 - resolution) / min(resolution.x, resolution.y);

      float d  = length(p) * distortion;
      float rx = p.x * (1.0 + d);
      float gx = p.x;
      float bx = p.x * (1.0 - d);

      float wr = 0.04 / abs(p.y + sin((rx + time) * xScale) * yScale);
      float wg = 0.04 / abs(p.y + sin((gx + time) * xScale) * yScale);
      float wb = 0.04 / abs(p.y + sin((bx + time) * xScale) * yScale);

      float raw  = wr * 0.60 + wg * 0.48 + wb * 0.09;
      float wave = 1.0 - 1.0 / (1.0 + raw * 1.8);

      // Cream base: #FDFAF5
      vec3 cream  = vec3(0.992, 0.980, 0.961);
      // Cinnamon brown: #8B6347
      vec3 cinna  = vec3(0.545, 0.388, 0.278);
      // Deeper brown: #6B4A35
      vec3 deep   = vec3(0.420, 0.290, 0.208);

      vec3 waveCol = mix(cinna, deep, wave * 0.5);
      vec3 color   = mix(cream, waveCol, wave * 0.40);

      gl_FragColor = vec4(color, 1.0);
    }
  `;

  const posData  = new Float32Array([
    -1.0, -1.0, 0.0,
     1.0, -1.0, 0.0,
    -1.0,  1.0, 0.0,
     1.0, -1.0, 0.0,
    -1.0,  1.0, 0.0,
     1.0,  1.0, 0.0,
  ]);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(posData, 3));

  const material = new THREE.RawShaderMaterial({
    vertexShader:   vertexShader,
    fragmentShader: fragmentShader,
    uniforms:       uniforms,
    side:           THREE.DoubleSide,
  });

  const mesh = new THREE.Mesh(geometry, material);
  scene.add(mesh);

  var hero = document.getElementById('hero');

  function resize() {
    var w = hero ? hero.offsetWidth  : window.innerWidth;
    var h = hero ? hero.offsetHeight : window.innerHeight;
    renderer.setSize(w, h, false);
    uniforms.resolution.value = [w, h];
  }

  resize();
  window.addEventListener('resize', resize, { passive: true });

  var animId;
  function animate() {
    uniforms.time.value += 0.005;
    renderer.render(scene, camera);
    animId = requestAnimationFrame(animate);
  }

  if (reducedMotion) {
    uniforms.time.value = 0.8;
    renderer.render(scene, camera);
  } else {
    animate();
  }

  window.addEventListener('beforeunload', function () {
    cancelAnimationFrame(animId);
    window.removeEventListener('resize', resize);
    scene.remove(mesh);
    geometry.dispose();
    material.dispose();
    renderer.dispose();
  });
})();

// --------------------------------------------------------------------------
// HERO CHART BACKGROUND (transparente 3D-Balken hinter dem Hero-Text)
// --------------------------------------------------------------------------
(function initHeroChartBg() {
  var canvas = document.getElementById('heroChartBg');
  if (!canvas || typeof THREE === 'undefined') return;

  var w = canvas.offsetWidth  || window.innerWidth;
  var h = canvas.offsetHeight || window.innerHeight;

  var scene    = new THREE.Scene();
  var camera   = new THREE.PerspectiveCamera(38, w / h, 0.1, 100);
  camera.position.set(1.2, 3.8, 11);
  camera.lookAt(1.0, 0.5, 0);

  var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true });
  renderer.setSize(w, h, false);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setClearColor(0x000000, 0);

  // Bright white lights – bars look cream/light like in the reference image
  var ambient  = new THREE.AmbientLight(0xffffff, 1.4);
  var dirLight = new THREE.DirectionalLight(0xffffff, 1.8);
  dirLight.position.set(3, 8, 5);
  scene.add(ambient, dirLight);

  // 7 bars growing left→right, last one gold
  var maxH    = 3.8;
  var spacing = 0.82;
  var bW      = 0.52;
  var defs    = [
    [0.18, 0xF5EFE3, 0.30],
    [0.30, 0xF5EFE3, 0.30],
    [0.42, 0xF5EFE3, 0.32],
    [0.55, 0xF5EFE3, 0.34],
    [0.67, 0xF5EFE3, 0.34],
    [0.80, 0xEDE4D4, 0.36],
    [1.00, 0xC4982C, 0.38], // gold
  ];

  var yBase = -1.8; // shift everything down

  var bars = defs.map(function(d, i) {
    var geo = new THREE.BoxGeometry(bW, maxH, bW * 0.65);
    var mat = new THREE.MeshPhongMaterial({
      color: d[1], specular: 0xffffff, shininess: 55,
      transparent: true, opacity: d[2],
    });
    var mesh = new THREE.Mesh(geo, mat);
    mesh.position.x = (i - 3) * spacing;
    mesh.scale.y    = 0.001;
    mesh.position.y = yBase;
    mesh._t         = d[0];
    scene.add(mesh);
    return mesh;
  });

  // Thin floor line
  var flGeo = new THREE.BoxGeometry(defs.length * spacing + 0.6, 0.04, bW * 0.8);
  var flMat = new THREE.MeshPhongMaterial({ color: 0xF5EFE3, transparent: true, opacity: 0.20 });
  var flMesh = new THREE.Mesh(flGeo, flMat);
  flMesh.position.y = yBase;
  scene.add(flMesh);

  // Timing – slow, calming cycle
  var STAGGER  = 0.35;
  var GROW     = 1.80;
  var GROW_END = (bars.length - 1) * STAGGER + GROW; // ~4.25s
  var HOLD     = 2.20;
  var HOLD_END = GROW_END + HOLD;                     // ~6.45s
  var SHRINK   = 0.90;
  var TOTAL    = HOLD_END + SHRINK;                   // ~7.35s

  function easeOut(x) { return 1 - Math.pow(1 - Math.min(Math.max(x, 0), 1), 3); }
  function easeIn(x)  { return Math.pow(Math.min(Math.max(x, 0), 1), 2); }

  var clock  = new THREE.Clock();
  var animId;

  function tick() {
    var elapsed = clock.getElapsedTime();
    var ct      = elapsed % TOTAL;

    if (ct < GROW_END) {
      bars.forEach(function(b, i) {
        var s = easeOut((ct - i * STAGGER) / GROW) * b._t;
        s = Math.max(s, 0.001);
        b.scale.y    = s;
        b.position.y = yBase + s * maxH / 2;
      });
    } else if (ct < HOLD_END) {
      bars.forEach(function(b) {
        b.scale.y    = b._t;
        b.position.y = yBase + b._t * maxH / 2;
      });
    } else {
      var t = (ct - HOLD_END) / SHRINK;
      bars.forEach(function(b) {
        var s = b._t * (1 - easeIn(t));
        s = Math.max(s, 0.001);
        b.scale.y    = s;
        b.position.y = yBase + s * maxH / 2;
      });
    }

    renderer.render(scene, camera);
    animId = requestAnimationFrame(tick);
  }

  if (reducedMotion) {
    bars.forEach(function(b) {
      b.scale.y    = b._t;
      b.position.y = yBase + b._t * maxH / 2;
    });
    renderer.render(scene, camera);
  } else {
    tick();
  }

  window.addEventListener('resize', function () {
    var nw = canvas.offsetWidth;
    var nh = canvas.offsetHeight;
    if (!nw || !nh) return;
    camera.aspect = nw / nh;
    camera.updateProjectionMatrix();
    renderer.setSize(nw, nh, false);
  }, { passive: true });

  window.addEventListener('beforeunload', function () {
    cancelAnimationFrame(animId);
    renderer.dispose();
  });
})();

// --------------------------------------------------------------------------
// STICKY NAV
// --------------------------------------------------------------------------
(function initNav() {
  var nav = document.getElementById('nav');
  if (!nav) return;

  function onScroll() {
    nav.classList.toggle('scrolled', window.scrollY > 24);
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
})();

// --------------------------------------------------------------------------
// MOBILE MENU
// --------------------------------------------------------------------------
(function initMobileMenu() {
  var burger = document.getElementById('navBurger');
  var menu   = document.getElementById('navMobile');
  if (!burger || !menu) return;

  function openMenu() {
    burger.classList.add('open');
    menu.classList.add('open');
    burger.setAttribute('aria-expanded', 'true');
    menu.removeAttribute('aria-hidden');
    document.body.style.overflow = 'hidden';
  }

  function closeMenu() {
    burger.classList.remove('open');
    menu.classList.remove('open');
    burger.setAttribute('aria-expanded', 'false');
    menu.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  burger.addEventListener('click', function () {
    burger.classList.contains('open') ? closeMenu() : openMenu();
  });

  menu.querySelectorAll('a').forEach(function (link) {
    link.addEventListener('click', closeMenu);
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && burger.classList.contains('open')) {
      closeMenu();
      burger.focus();
    }
  });
})();

// --------------------------------------------------------------------------
// SLOT MACHINE HEADLINE
// --------------------------------------------------------------------------
(function initSlotMachine() {
  if (reducedMotion) return;

  var el = document.getElementById('slotWord');
  if (!el) return;

  var words   = ['Social Media', 'Websites', 'Foto & Video', 'Werbung', 'Mehr Umsatz'];
  var index   = 0;
  var stopped = false;
  var PAUSE   = 1800;

  function swap() {
    if (stopped) return;

    el.classList.remove('slot-enter');
    el.classList.add('slot-exit');

    setTimeout(function () {
      index = (index + 1) % words.length;
      var word    = words[index];
      var isFinal = index === words.length - 1;

      el.textContent = word;
      el.classList.remove('slot-exit');
      el.classList.add('slot-enter');

      if (isFinal) {
        el.classList.add('slot-final');
        stopped = true;
      }
    }, 280);
  }

  setTimeout(function () {
    if (!stopped) {
      el.classList.add('slot-enter');
      var tick = setInterval(function () {
        swap();
        if (stopped) clearInterval(tick);
      }, PAUSE);
    }
  }, 1200);
})();

// --------------------------------------------------------------------------
// HEADLINE WORD ROTATOR
// --------------------------------------------------------------------------
(function initHeadlineRotator() {
  if (reducedMotion) return;
  var el = document.getElementById('heroRotatingWord');
  if (!el) return;

  var words = ['Umsatz.', 'Wachstum.', 'Erfolg.', 'Reichweite.', 'Image.'];
  var index = 0;
  var DURATION = 700;

  function swap() {
    el.classList.remove('rw-swap');
    void el.offsetWidth; // force reflow so animation restarts
    el.classList.add('rw-swap');
    setTimeout(function () {
      index = (index + 1) % words.length;
      el.textContent = words[index];
    }, DURATION * 0.45); // text switches at opacity-0 midpoint
  }

  setTimeout(function () { setInterval(swap, 2200); }, 2000);
})();

// --------------------------------------------------------------------------
// COUNTER ANIMATION
// --------------------------------------------------------------------------
function animateCounter(el) {
  var target   = parseFloat(el.dataset.target);
  var suffix   = el.dataset.suffix   || '';
  var decimals = parseInt(el.dataset.decimals) || 0;
  var duration = 2000;
  var startTs  = performance.now();

  function easeOut(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  function fmt(val) {
    var n = decimals > 0 ? val.toFixed(decimals) : Math.round(val).toString();
    return n.replace('.', ',') + suffix;
  }

  function step(now) {
    var elapsed  = now - startTs;
    var progress = Math.min(elapsed / duration, 1);
    el.textContent = fmt(target * easeOut(progress));
    if (progress < 1) {
      requestAnimationFrame(step);
    } else {
      el.textContent = fmt(target);
    }
  }

  requestAnimationFrame(step);
}

// --------------------------------------------------------------------------
// HERO COUNTERS (animate on page load)
// --------------------------------------------------------------------------
(function initHeroCounters() {
  var counters = document.querySelectorAll('.hero-stat__num.counter');
  if (!counters.length) return;

  if (reducedMotion) {
    counters.forEach(function (el) {
      var t = parseFloat(el.dataset.target);
      var s = el.dataset.suffix || '';
      var d = parseInt(el.dataset.decimals) || 0;
      el.textContent = (d > 0 ? t.toFixed(d).replace('.', ',') : t) + s;
    });
    return;
  }

  setTimeout(function () {
    counters.forEach(function (el) { animateCounter(el); });
  }, 900);
})();

// --------------------------------------------------------------------------
// INTERSECTION OBSERVER – REVEAL + SECTION COUNTERS
// --------------------------------------------------------------------------
(function initObservers() {
  var revealEls = document.querySelectorAll('.reveal');

  if (reducedMotion) {
    revealEls.forEach(function (el) { el.classList.add('in-view'); });
  } else {
    var revealObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var parent = entry.target.closest('.problem-grid, .services-grid, .results-grid');
        var delay  = parent
          ? Array.from(entry.target.parentElement.children).indexOf(entry.target) * 80
          : 0;
        setTimeout(function () { entry.target.classList.add('in-view'); }, delay);
        revealObs.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

    revealEls.forEach(function (el) { revealObs.observe(el); });
  }

  var counters = document.querySelectorAll('.result-stat__num.counter');
  if (!counters.length) return;

  if (reducedMotion) {
    counters.forEach(function (el) {
      var t = parseFloat(el.dataset.target);
      var s = el.dataset.suffix || '';
      var d = parseInt(el.dataset.decimals) || 0;
      el.textContent = (d > 0 ? t.toFixed(d).replace('.', ',') : t) + s;
    });
    return;
  }

  var counterObs = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      animateCounter(entry.target);
      counterObs.unobserve(entry.target);
    });
  }, { threshold: 0.3 });

  counters.forEach(function (el) { counterObs.observe(el); });
})();

// --------------------------------------------------------------------------
// 3D TILT ON SERVICE CARDS
// --------------------------------------------------------------------------
(function initCardTilt() {
  if (reducedMotion) return;

  var cards = document.querySelectorAll('.service-card');

  cards.forEach(function (card) {
    card.addEventListener('mousemove', function (e) {
      var rect = card.getBoundingClientRect();
      var x = (e.clientX - rect.left) / rect.width  - 0.5;
      var y = (e.clientY - rect.top)  / rect.height - 0.5;
      card.style.transform =
        'perspective(700px) rotateY(' + (x * 9) + 'deg) ' +
        'rotateX(' + (-y * 9) + 'deg) translateY(-5px) scale(1.015)';
      card.style.boxShadow =
        (x * 12) + 'px ' + (-y * 12) + 'px 40px rgba(28,21,16,.14)';
    });

    card.addEventListener('mouseleave', function () {
      card.style.transform = '';
      card.style.boxShadow = '';
    });
  });
})();

// --------------------------------------------------------------------------
// FORM VALIDATION & SUBMISSION
// --------------------------------------------------------------------------
(function initContactForm() {
  var form      = document.getElementById('contactForm');
  var submitBtn = document.getElementById('submitBtn');
  var success   = document.getElementById('formSuccess');
  if (!form) return;

  function getError(input) {
    if (!input.value.trim()) return 'Dieses Feld ist erforderlich.';
    if (input.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.value.trim())) {
      return 'Bitte eine gültige E-Mail-Adresse eingeben.';
    }
    return null;
  }

  function clearError(input) {
    var group = input.closest('.form-group');
    if (!group) return;
    group.classList.remove('has-error');
    var errEl = group.querySelector('.form-error');
    if (errEl) errEl.textContent = '';
  }

  function showError(input, msg) {
    var group = input.closest('.form-group');
    if (!group) return;
    group.classList.add('has-error');
    var errEl = group.querySelector('.form-error');
    if (errEl) errEl.textContent = msg;
  }

  form.querySelectorAll('input, textarea').forEach(function (field) {
    field.addEventListener('blur', function () {
      if (field.required && getError(field)) {
        showError(field, getError(field));
      } else {
        clearError(field);
      }
    });
    field.addEventListener('input', function () { clearError(field); });
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();

    var fields   = Array.from(form.querySelectorAll('input[required], textarea[required]'));
    var firstBad = null;

    fields.forEach(function (field) {
      var err = getError(field);
      if (err) {
        showError(field, err);
        if (!firstBad) firstBad = field;
      } else {
        clearError(field);
      }
    });

    if (firstBad) { firstBad.focus(); return; }

    submitBtn.disabled    = true;
    submitBtn.textContent = 'Wird gesendet …';

    setTimeout(function () {
      form.hidden    = true;
      success.hidden = false;
      success.focus();
    }, 1400);
  });
})();

// --------------------------------------------------------------------------
// SMOOTH SCROLL
// --------------------------------------------------------------------------
(function initSmoothScroll() {
  if (reducedMotion) return;

  document.querySelectorAll('a[href^="#"]').forEach(function (link) {
    link.addEventListener('click', function (e) {
      var target = document.querySelector(link.getAttribute('href'));
      if (!target) return;
      e.preventDefault();
      var navH = parseInt(
        getComputedStyle(document.documentElement).getPropertyValue('--nav-h')
      ) || 72;
      var top = target.getBoundingClientRect().top + window.scrollY - navH;
      window.scrollTo({ top: top, behavior: 'smooth' });
    });
  });
})();
