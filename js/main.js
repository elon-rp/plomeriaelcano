/* Plomero el Caño · interacciones */
(function () {
  'use strict';
  var paneles = Array.prototype.slice.call(document.querySelectorAll('.panel'));
  var ids = paneles.map(function (p) { return p.id; });
  var pestanas = document.querySelectorAll('.pest-lista a');
  var indicador = document.querySelector('.indicador');
  var cabecera = document.getElementById('cabecera');
  var reducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Pestañas principales ---------- */
  function moverIndicador() {
    var act = document.querySelector('.pest-lista a[aria-selected="true"]');
    if (!act || !indicador) return;
    indicador.style.width = act.offsetWidth + 'px';
    indicador.style.transform = 'translateX(' + act.offsetLeft + 'px)';
  }

  function mostrar(id, desplazar) {
    if (ids.indexOf(id) === -1) id = 'inicio';
    paneles.forEach(function (p) { p.classList.toggle('activo', p.id === id); });
    pestanas.forEach(function (a) {
      var on = a.getAttribute('data-ir') === id;
      a.setAttribute('aria-selected', on ? 'true' : 'false');
      if (on && a.scrollIntoView && window.innerWidth < 860) {
        a.parentNode.parentNode.scrollTo({ left: a.offsetLeft - 20, behavior: 'smooth' });
      }
    });
    moverIndicador();
    var titulos = { inicio: 'Plomero en San Rafael, Mendoza', servicios: 'Servicios de plomería en San Rafael', trabajos: 'Trabajos realizados', opiniones: 'Opiniones de clientes', contacto: 'Contacto y presupuesto' };
    document.title = titulos[id] + ' | Plomero el Caño';
    if (desplazar) {
      var y = document.getElementById(id).getBoundingClientRect().top + window.pageYOffset - cabecera.offsetHeight;
      window.scrollTo({ top: Math.max(0, id === 'inicio' ? 0 : y), behavior: reducido ? 'auto' : 'smooth' });
    }
    observarRevelar();
  }

  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[data-ir]');
    if (!a) return;
    e.preventDefault();
    var id = a.getAttribute('data-ir');
    if (location.hash !== '#' + id) history.pushState(null, '', '#' + id);
    mostrar(id, true);
  });
  window.addEventListener('popstate', function () { mostrar(location.hash.slice(1), true); });
  window.addEventListener('resize', moverIndicador);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(moverIndicador);

  /* Cabecera con sombra al bajar */
  window.addEventListener('scroll', function () {
    cabecera.classList.toggle('scrolleada', window.pageYOffset > 10);
  }, { passive: true });

  /* ---------- Revelar al hacer scroll ---------- */
  var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (ents) {
    ents.forEach(function (en) {
      if (en.isIntersecting) {
        en.target.classList.add('visto');
        io.unobserve(en.target);
        contar(en.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }) : null;

  function observarRevelar() {
    var els = document.querySelectorAll('.panel.activo .rev:not(.visto), .franja .rev:not(.visto)');
    els.forEach(function (el, i) {
      if (!io) { el.classList.add('visto'); return; }
      el.style.transitionDelay = (i % 4) * 0.08 + 's';
      io.observe(el);
    });
  }

  /* Contadores */
  function contar(cont) {
    cont.querySelectorAll('[data-contar]').forEach(function (el) {
      var fin = parseFloat(el.getAttribute('data-contar'));
      var dec = parseInt(el.getAttribute('data-dec') || '0', 10);
      if (reducido) return;
      var t0 = null, dur = 1400;
      function paso(t) {
        if (!t0) t0 = t;
        var k = Math.min(1, (t - t0) / dur), v = fin * (1 - Math.pow(1 - k, 3));
        el.textContent = v.toFixed(dec).replace('.', ',');
        if (k < 1) requestAnimationFrame(paso);
      }
      requestAnimationFrame(paso);
    });
  }

  /* ---------- Sub-pestañas de servicios ---------- */
  var subTabs = document.querySelectorAll('.sub-tabs [role="tab"]');
  subTabs.forEach(function (b, idx) {
    b.addEventListener('click', function () { activarSub(b); });
    b.addEventListener('keydown', function (e) {
      var n = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!n) return;
      var sig = subTabs[(idx + n + subTabs.length) % subTabs.length];
      sig.focus(); activarSub(sig);
    });
  });
  function activarSub(b) {
    var cont = b.parentNode;
    if (cont.scrollWidth > cont.clientWidth) cont.scrollTo({ left: b.offsetLeft - 20, behavior: 'smooth' });
    subTabs.forEach(function (o) {
      var on = o === b;
      o.setAttribute('aria-selected', on);
      o.tabIndex = on ? 0 : -1;
      var p = document.getElementById(o.getAttribute('aria-controls'));
      p.hidden = !on;
      p.classList.toggle('activo', on);
    });
  }

  /* ---------- Antes / después ---------- */
  var ab = document.getElementById('ab');
  if (ab) {
    var rango = ab.querySelector('input');
    rango.addEventListener('input', function () { ab.style.setProperty('--pos', rango.value + '%'); });
  }

  /* ---------- Filtros de galería ---------- */
  var figs = Array.prototype.slice.call(document.querySelectorAll('.galeria figure'));
  document.querySelectorAll('.filtros button').forEach(function (b) {
    b.addEventListener('click', function () {
      document.querySelectorAll('.filtros button').forEach(function (o) { o.classList.toggle('on', o === b); });
      var f = b.getAttribute('data-filtro');
      figs.forEach(function (fig) {
        var ok = f === 'todos' || fig.getAttribute('data-cat').split(' ').indexOf(f) > -1;
        fig.classList.toggle('oculta', !ok);
        fig.classList.remove('aparece');
        if (ok) { void fig.offsetWidth; fig.classList.add('aparece'); }
      });
    });
  });

  /* ---------- Visor de fotos ---------- */
  var visor = document.getElementById('visor');
  var vImg = visor.querySelector('img'), vCap = visor.querySelector('figcaption'), actual = 0;
  function visibles() { return figs.filter(function (f) { return !f.classList.contains('oculta'); }); }
  function abrir(i) {
    var lista = visibles();
    actual = (i + lista.length) % lista.length;
    var img = lista[actual].querySelector('img');
    vImg.src = img.src; vImg.alt = img.alt;
    vCap.textContent = lista[actual].querySelector('figcaption').textContent;
    if (!visor.open) visor.showModal();
  }
  figs.forEach(function (f) {
    f.tabIndex = 0;
    f.setAttribute('role', 'button');
    f.addEventListener('click', function () { abrir(visibles().indexOf(f)); });
    f.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); abrir(visibles().indexOf(f)); } });
  });
  visor.querySelector('.v-cerrar').addEventListener('click', function () { visor.close(); });
  visor.querySelector('.v-ant').addEventListener('click', function () { abrir(actual - 1); });
  visor.querySelector('.v-sig').addEventListener('click', function () { abrir(actual + 1); });
  visor.addEventListener('click', function (e) { if (e.target === visor) visor.close(); });
  visor.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight') abrir(actual + 1);
    if (e.key === 'ArrowLeft') abrir(actual - 1);
  });

  /* ---------- Formulario → WhatsApp ---------- */
  var form = document.getElementById('form-wa');
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var d = new FormData(form);
    var nombre = (d.get('nombre') || '').trim(), zona = (d.get('zona') || '').trim(), det = (d.get('detalle') || '').trim();
    var msg = '¡Hola!' + (nombre ? ' Soy ' + nombre + '.' : '') + ' Necesito un plomero por ' + d.get('problema') + '. ' + d.get('urgencia') + '.';
    if (zona) msg += ' Estoy en ' + zona + '.';
    if (det) msg += ' Detalle: ' + det;
    window.open('https://wa.me/5492604848632?text=' + encodeURIComponent(msg), '_blank', 'noopener');
  });

  /* ---------- Sonidos suaves (Web Audio, sin archivos) ---------- */
  var AC = window.AudioContext || window.webkitAudioContext;
  var ctx = null;
  var SEL = 'a.btn, button, .pest-lista a, .chips label, .galeria figure, .barra-movil a, .wa-flota, summary, .sello, .logo, .pie a';
  var ultimo = 0;
  function audio() {
    if (!AC) return null;
    if (!ctx) ctx = new AC();
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  /* gota de agua: seno que sube de tono con caída rápida */
  function gota(f0, f1, vol, dur) {
    var c = audio(); if (!c || c.state !== 'running') return;
    var t = c.currentTime, o = c.createOscillator(), g = c.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(f1, t + dur * 0.6);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(c.destination);
    o.start(t); o.stop(t + dur + 0.02);
  }
  function sonidoHover() { var a = Date.now(); if (a - ultimo < 70) return; ultimo = a; gota(900, 1500, 0.035, 0.09); }
  function sonidoClick() { gota(420, 1250, 0.09, 0.18); setTimeout(function () { gota(1300, 1700, 0.025, 0.08); }, 60); }

  document.addEventListener('pointerover', function (e) {
    if (e.pointerType !== 'mouse') return;
    var el = e.target.closest(SEL);
    if (!el || (e.relatedTarget && el.contains(e.relatedTarget))) return;
    sonidoHover();
  });
  document.addEventListener('pointerdown', function (e) {
    audio(); /* el navegador solo habilita el audio tras la primera interacción */
    if (e.target.closest(SEL)) sonidoClick();
  });

  /* Año del pie */
  var anio = document.getElementById('anio');
  if (anio) anio.textContent = new Date().getFullYear();

  /* Inicio */
  mostrar(location.hash.slice(1) || 'inicio', false);
})();
