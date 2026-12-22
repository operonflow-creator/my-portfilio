// Runs the demos on the home page and the picture viewer on the project pages. Nothing here sends or saves anything.
// If any of it fails, the page falls back to its plain version with all text showing.
(function () {
  'use strict';
  var root = document.documentElement;
  var $ = function (s, from) { return (from || document).querySelector(s); };
  var $$ = function (s, from) { return Array.prototype.slice.call((from || document).querySelectorAll(s)); };
  var calm = matchMedia('(prefers-reduced-motion: reduce)');
  var STOP = {};

  // A sleep that waits while the demo is paused, off screen or in a hidden tab, and stops when a newer run starts.
  function clock() {
    var run = 0;
    var c = {
      paused: false, away: false,
      start: function () { return ++run; },
      sleep: function (ms, id) {
        return new Promise(function (ok, no) {
          var left = ms, last = performance.now();
          (function tick() {
            if (id !== run) return no(STOP);
            var now = performance.now();
            if (!c.paused && !c.away && !document.hidden) left -= now - last;
            last = now;
            if (left <= 0) ok(); else setTimeout(tick, Math.max(4, Math.min(40, left)));
          })();
        });
      }
    };
    return c;
  }
  function quiet(error) { if (error !== STOP) throw error; }
  function fill(sel, text, from) { $$(sel, from).forEach(function (e) { e.textContent = text; }); }
  function restart(el, name) { el.classList.remove(name); void el.getBoundingClientRect(); el.classList.add(name); }
  function onceSeen(el, share, fn) {
    if (calm.matches) return;
    var watch = new IntersectionObserver(function (entries) {
      if (entries[0].isIntersecting) { watch.disconnect(); fn(); }
    }, { threshold: share });
    watch.observe(el);
  }

  function hero() {
    var machine = $('#machine'), view = $('.view', machine), card = $('.card', machine), world = $('.world', machine);
    var pause = $('#pause'), who = $('#who'), live = $('#hero-live'), fields = $$('.f', machine), labels = $$('.labels button', machine);
    var c = clock(), at = 6, follow = false, scale = 1, idle = true, MOVE = 600;
    var ANGLE = { 'Later': -60, 'Call first': 0 };
    var samples = [
      { raw: 'maya  lopez', sort: 'Call first', need: 'Quote for a website', sample: true },
      { raw: 'DANIEL okafor', sort: 'Later', need: 'Asking about prices', sample: true },
      { raw: 'sofia  rossi', sort: 'Call first', need: 'Needs help this week', sample: true }
    ];
    var turn = 0, last = samples[0];

    var html = '';
    for (var i = -25; i < 44; i++) html += '<g class="roll"><circle cx="' + (i * 80 + 20) + '" cy="394" r="13" fill="#4A2630"/><path d="M' + (i * 80 + 12) + ' 394h16" stroke="#FFC83D" stroke-width="4" stroke-linecap="round"/></g>';
    $('#rollers').innerHTML = html;

    function camera() {
      var w = view.clientWidth, x = (w - 1480 * scale) / 2;
      if (follow) {
        x = w / 2 - (140 + 240 * (at - 1)) * scale;
        if (w >= 600) x = Math.max(w - 1450 * scale, Math.min(0, x));
      }
      machine.style.setProperty('--cam', x + 'px');
    }
    // On desktop the whole machine, labels included, is sized to fit under the headline.
    function fit() {
      var w = view.clientWidth;
      follow = w < 1160;
      machine.classList.toggle('follow', follow);
      if (follow) scale = w < 600 ? .94 : 1;
      else {
        var room = innerHeight - ($('#intro').getBoundingClientRect().bottom + scrollY);
        scale = Math.max(.74, Math.min(w / 1480, room / 490, 1.35));
      }
      machine.style.setProperty('--s', scale);
      camera();
    }
    function instantly(fn) { machine.classList.add('instant'); fn(); machine.classList.add('instant'); void world.offsetWidth; machine.classList.remove('instant'); }
    function setPaused(on) {
      c.paused = on;
      pause.textContent = on ? 'Play' : 'Pause';
      machine.getAnimations({ subtree: true }).forEach(function (a) { try { if (on) a.pause(); else a.play(); } catch (e) { /* already finished */ } });
    }
    function setIdle(on) { idle = on; if (on) pause.textContent = 'Play demo'; }

    function person(lead) {
      var raw = lead.raw.slice(0, 24);
      var name = raw.trim().replace(/\s+/g, ' ').split(' ').map(function (w) {
        return (lead.sample && w === w.toUpperCase() ? w.charAt(0) + w.slice(1).toLowerCase() : w).replace(/^./, function (ch) { return ch.toUpperCase(); });
      }).join(' ');
      var slug = name.split(' ')[0].normalize('NFD').replace(/[^A-Za-z0-9]/g, '').toLowerCase() || 'you';
      return { raw: raw, name: name, email: slug + '@example.com', rawEmail: slug.charAt(0).toUpperCase() + slug.slice(1) + '@Example.COM', sort: lead.sort, need: lead.need };
    }
    function mark(n) {
      at = n;
      for (var i = 1; i < 7; i++) machine.classList.toggle('at' + i, i === n);
      machine.style.setProperty('--at', n);
      $('#now-count').textContent = 'Step ' + n + ' of 6';
      $('#now-name').textContent = $('b', labels[n - 1]).textContent;
      $$('.segs i', machine).forEach(function (s, i) { s.className = i + 1 < n ? 'did' : i + 1 === n ? 'on' : ''; });
      labels.forEach(function (b, i) { if (i + 1 === n) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
      camera();
    }
    function act(n, on) { machine.classList.toggle('act' + n, on); }
    function finish(n, p) {
      act(n, false);
      machine.classList.add('s' + n);
      if (n === 1) machine.classList.remove('waiting', 'out');
      if (n === 2) { $('[data-name]', card).textContent = p.name; $('[data-email]', card).textContent = p.email; }
      if (n === 4) machine.classList.remove('un4');
    }
    function reset(p) {
      machine.className = 'machine instant waiting un4' + (follow ? ' follow' : '');
      fill('[data-name]', p.name, machine); fill('[data-email]', p.email, machine); fill('[data-sort]', p.sort, machine); fill('[data-need]', p.need, machine);
      machine.style.setProperty('--sort', ANGLE[p.sort] + 'deg');
      $('[data-name]', card).textContent = p.raw; $('[data-email]', card).textContent = p.rawEmail;
      $('#in-name').textContent = p.raw; $('#in-email').textContent = p.rawEmail;
      $('#in-name').classList.toggle('messy', p.raw !== p.name);
      fields.forEach(function (f) { f.textContent = ''; f.classList.remove('on'); });
      $$('.fx', machine).forEach(function (e) { e.remove(); });
    }
    async function type(f, text, id) {
      f.classList.add('on');
      for (var k = 1; k <= text.length; k++) { f.textContent = text.slice(0, k); if (!calm.matches) await c.sleep(k % 3 ? 20 : 34, id); }
      f.classList.remove('on');
    }
    function throwTo(el, from, to, ms) {
      if (calm.matches) return;
      el.classList.add('fx');
      world.appendChild(el);
      var put = function (p, turn) { return 'translate(' + p[0] + 'px,' + p[1] + 'px) scale(' + p[2] + ') rotate(' + (turn ? p[3] || 0 : 0) + 'deg)'; };
      el.animate([{ transform: put(from, true), opacity: 1 }, { transform: put(to, true), opacity: 1, offset: .9 }, { transform: put(to), opacity: 0 }], { duration: ms, easing: 'cubic-bezier(.5,0,.3,1)' }).onfinish = function () { el.remove(); };
    }
    var steps = {
      1: async function (p, id) {
        await type(fields[0], p.raw, id); await type(fields[1], p.rawEmail, id); await type(fields[2], p.need, id);
        await c.sleep(180, id); machine.classList.add('press'); await c.sleep(190, id); machine.classList.remove('press');
        machine.classList.add('out'); await c.sleep(600, id);
      },
      2: function (p, id) { return c.sleep(850, id); },
      3: function (p, id) { return c.sleep(1150, id); },
      4: function (p, id) { return c.sleep(950, id); },
      5: function (p, id) {
        var ghost = card.cloneNode(true);
        ghost.style.cssText = 'left:0;top:0;transition:none;transform-origin:0 0';
        throwTo(ghost, [1008, 272, 1], [996, 181, .62], 480);
        return c.sleep(400, id);
      },
      6: function (p, id) {
        var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        s.setAttribute('viewBox', '0 0 48 44');
        s.style.cssText = 'left:0;top:0;width:58px;height:54px';
        s.innerHTML = '<path d="M2 20 46 2 36 42 22 30 40 9 15 26Z" fill="#fff" stroke="#221016" stroke-width="3" stroke-linejoin="round"/>';
        throwTo(s, [1300, 280, .7, 10], [1318, 96, 1.15, -8], 520);
        return c.sleep(430, id);
      }
    };
    async function play(lead, from) {
      var id = c.start(), p = person(lead), mine = !lead.sample;
      last = lead; from = from || 1;
      setIdle(false); setPaused(false); live.textContent = '';
      instantly(function () { reset(p); for (var i = 1; i < from; i++) finish(i, p); mark(from); });
      if (from > 1) fields.forEach(function (f, i) { f.textContent = [p.raw, p.rawEmail, p.need][i]; });
      try {
        for (var n = from; n < 7; n++) {
          if (n !== from) { mark(n); machine.classList.add('moving'); await c.sleep(MOVE, id); machine.classList.remove('moving'); }
          else await c.sleep(200, id);
          act(n, true); await steps[n](p, id); finish(n, p);
          if (n === 6) act(6, true);
          await c.sleep(n === 6 ? 1000 : 300, id); act(n, false);
        }
        machine.classList.add('done');
        if (mine) {
          live.textContent = 'Demo finished. ' + p.name + ' is saved to Google Sheets and the team is alerted. Nothing was really sent.';
          setIdle(true);
        } else { await c.sleep(5500, id); next(); }
      } catch (e) { quiet(e); }
    }
    function next() { play(samples[turn++ % samples.length]); }

    $('#try').addEventListener('submit', function (e) {
      e.preventDefault();
      var name = who.value;
      who.blur();
      var box = machine.getBoundingClientRect();
      if (box.bottom > innerHeight + 4 || box.top < 56) machine.scrollIntoView({ block: follow ? 'end' : 'center', behavior: calm.matches ? 'auto' : 'smooth' });
      play({ raw: name.trim() ? name : 'test  lead', sort: 'Call first', need: 'Quote for a website' });
    });
    labels.forEach(function (b, i) { b.addEventListener('click', function () { play(last, i + 1); }); });
    pause.addEventListener('click', function () { if (idle) next(); else setPaused(!c.paused); });
    new IntersectionObserver(function (e) { c.away = !e[0].isIntersecting; }, { threshold: .1 }).observe(view);
    addEventListener('resize', function () { instantly(fit); });

    instantly(function () { fit(); mark(6); if (!calm.matches) { reset(person(samples[0])); mark(1); } });
    setIdle(true);
    var ready = document.fonts ? document.fonts.ready : Promise.resolve();
    ready.then(function () {
      instantly(fit);
      if (!calm.matches) setTimeout(function () { if (idle) next(); }, 400);
    });
  }

  function jam() {
    var box = $('#jam'), button = $('#jam-button'), log = $$('#jam-log li'), live = $('#jam-live'), card = $('.j-card', box), c = clock(), busy = false;
    var html = '';
    for (var i = 0; i < 8; i++) html += '<g class="roll"><circle cx="' + (i * 72 + 8) + '" cy="341" r="12" fill="#4A2630"/><path d="M' + i * 72 + ' 341h16" stroke="#FF5A30" stroke-width="4" stroke-linecap="round"/></g>';
    $('#jam-rollers').innerHTML = html;

    function state(names) { box.setAttribute('class', 'jam ' + names); }
    function place(x, y, ms) { card.style.setProperty('--t', ms + 'ms'); card.style.setProperty('--x', x + 'px'); card.style.setProperty('--y', y + 'px'); }
    function say(n) {
      log.forEach(function (li, i) { li.className = i < n ? 'did' : i === n ? 'on' : ''; });
      if (log[n]) live.textContent = log[n].textContent;
    }
    button.addEventListener('click', async function () {
      if (busy) return;
      busy = true;
      button.setAttribute('aria-disabled', 'true');
      button.textContent = 'Watch it recover';
      var id = c.start(), r = box.getBoundingClientRect();
      if (r.top < 56 || r.bottom > innerHeight) box.scrollIntoView({ block: 'center', behavior: calm.matches ? 'auto' : 'smooth' });
      try {
        say(-1); state('run'); place(-130, 246, 0); void card.getBoundingClientRect();
        place(206, 246, 900); await c.sleep(900, id);
        say(0); state('hit down'); await c.sleep(2000, id);
        say(1); state('down'); place(24, 128, 800); await c.sleep(2100, id);
        say(2); state('down trying'); await c.sleep(1300, id); state('down'); await c.sleep(1000, id);
        say(3); state('down trying'); await c.sleep(1400, id); place(206, 246, 600); state('run'); await c.sleep(600, id); state('run saved'); await c.sleep(1400, id);
        say(4); state('run saved alert'); await c.sleep(500, id); place(540, 246, 1300); await c.sleep(1900, id);
        say(5); await c.sleep(1600, id);
      } catch (e) { quiet(e); }
      state('idle saved alert');
      button.textContent = 'Jam it again';
      button.removeAttribute('aria-disabled');
      busy = false;
    });
  }

  function sorter() {
    var box = $('#sorter'), queue = $('#queue'), bins = $$('.bin', box), button = $('#sort-button'), busy = false, turn = 0;
    var leads = [['Needs help this week', 0], ['Wants to talk in spring', 1], ['Wants a job with you', 2], ['Asks for a call today', 0]];
    var first = bins.map(function (b) { return $('.lead-card', b); });
    async function go() {
      if (busy) return;
      busy = true;
      var lead = leads[turn % leads.length], card = $('.lead-card', queue), bin = bins[lead[1]];
      if ($$('.lead-card', bin).length > 1) $$('.lead-card', box).forEach(function (e) { if (e !== card && first.indexOf(e) < 0) e.remove(); });
      var a = card.getBoundingClientRect();
      bin.appendChild(card);
      var b = card.getBoundingClientRect();
      bin.classList.add('hot');
      if (!calm.matches) await card.animate([
        { transform: 'translate(' + (a.left - b.left) + 'px,' + (a.top - b.top) + 'px)', background: '#FF5A30' },
        { transform: 'none', background: '#FFFFFF' }
      ], { duration: 650, easing: 'cubic-bezier(.65,0,.25,1)' }).finished;
      bin.classList.remove('hot');
      turn++;
      var fresh = document.createElement('p');
      fresh.className = 'lead-card';
      fresh.textContent = leads[turn % leads.length][0];
      queue.appendChild(fresh);
      if (!calm.matches) fresh.animate([{ opacity: 0, transform: 'translateY(-12px)' }, { opacity: 1, transform: 'none' }], { duration: 250 });
      busy = false;
    }
    button.addEventListener('click', go);
    onceSeen(box, .9, go);
  }

  function cleaner() {
    var box = $('#cleaner'), button = $('#clean-button'), sum = $('#clean-sum'), rows = $$('li', box), c = clock(), tidy = true;
    var done = sum.textContent;
    function mess() {
      tidy = false;
      box.classList.remove('clean');
      rows.forEach(function (r) { r.classList.remove('done', 'look'); });
      $$('[data-messy]', box).forEach(function (e) { e.textContent = e.dataset.messy; });
      sum.textContent = '5 leads in';
      button.textContent = 'Clean the list';
    }
    async function clean() {
      var id = c.start();
      tidy = true;
      button.textContent = 'Show the messy list';
      try {
        for (var i = 0; i < rows.length; i++) {
          rows[i].classList.add('look');
          await c.sleep(calm.matches ? 10 : 380, id);
          rows[i].classList.remove('look');
          rows[i].classList.add('done');
          $$('[data-tidy]', rows[i]).forEach(function (e) { e.textContent = e.dataset.tidy; });
        }
        sum.textContent = done;
      } catch (e) { quiet(e); }
    }
    button.addEventListener('click', function () { if (tidy) { c.start(); mess(); } else clean(); });
    if (calm.matches) { button.textContent = 'Show the messy list'; return; }
    mess();
    onceSeen(box, .9, function () { setTimeout(function () { if (!tidy) clean(); }, 700); });
  }

  function linker() {
    var box = $('#linker'), button = $('#link-button'), c = clock();
    async function go() {
      var id = c.start();
      box.classList.add('instant'); box.classList.remove('sent', 'go', 'press'); void box.offsetWidth; box.classList.remove('instant');
      try {
        await c.sleep(300, id); box.classList.add('press');
        await c.sleep(220, id); box.classList.remove('press'); restart(box, 'go');
        await c.sleep(calm.matches ? 10 : 600, id); box.classList.add('sent'); box.classList.remove('go');
      } catch (e) { quiet(e); }
    }
    button.addEventListener('click', go);
    onceSeen(box, .9, go);
  }

  // On phones the three systems share one place, with tabs. On wider screens they all show.
  function systemTabs() {
    var tabs = $$('#system-tabs button'), panels = $$('.system'), phone = matchMedia('(max-width: 599px)'), now = 0;
    function show(i) {
      now = i;
      tabs.forEach(function (t, k) { t.setAttribute('aria-selected', k === i); t.tabIndex = k === i ? 0 : -1; });
      panels.forEach(function (p, k) { p.hidden = phone.matches && k !== i; });
    }
    function mode() {
      panels.forEach(function (p, k) {
        if (phone.matches) { p.setAttribute('role', 'tabpanel'); p.setAttribute('aria-labelledby', 'tab-' + (k + 1)); }
        else { p.removeAttribute('role'); p.removeAttribute('aria-labelledby'); }
      });
      show(now);
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { show(i); });
      t.addEventListener('keydown', function (e) {
        var to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
        if (to === undefined) return;
        e.preventDefault();
        to = (to + tabs.length) % tabs.length;
        show(to); tabs[to].focus();
      });
    });
    phone.addEventListener('change', mode);
    mode();
  }

  function viewer() {
    var dialog = $('#zoom'), pane = $('#zoom-pane'), img = $('#zoom-img'), level = 1, base = 0;
    if (!dialog || !dialog.showModal) return; // older browsers just open the picture
    function set(to, px, py) {
      var before = img.clientWidth || 1, r = pane.getBoundingClientRect();
      px = px === undefined ? r.width / 2 : px - r.left; py = py === undefined ? r.height / 2 : py - r.top;
      var sx = (pane.scrollLeft + px) / before, sy = (pane.scrollTop + py) / before;
      level = Math.max(1, Math.min(6, to));
      img.style.width = Math.round(base * level) + 'px';
      pane.scrollLeft = sx * img.clientWidth - px; pane.scrollTop = sy * img.clientWidth - py;
      $('#zoom-out').disabled = level <= 1; $('#zoom-in').disabled = level >= 6;
    }
    $$('[data-zoom]').forEach(function (link) {
      link.addEventListener('click', function (e) {
        if (e.ctrlKey || e.metaKey || e.shiftKey) return;
        e.preventDefault();
        var small = $('img', link);
        img.alt = small.alt;
        img.src = link.href;
        $('#zoom-title').textContent = link.dataset.zoom;
        dialog.showModal();
        root.style.overflow = 'hidden';
        var ratio = small.getAttribute('width') / small.getAttribute('height');
        img.style.aspectRatio = ratio;
        base = Math.min(pane.clientWidth, pane.clientHeight * ratio);
        level = 1;
        // Start big enough to read: on a phone that's wider than the screen, so you can drag around.
        set(Math.max(1, Math.min(820, small.getAttribute('width')) / base));
        pane.scrollLeft = 0; pane.scrollTop = 0;
      });
    });
    $('#zoom-in').addEventListener('click', function () { set(level * 1.5); });
    $('#zoom-out').addEventListener('click', function () { set(level / 1.5); });
    $('#zoom-close').addEventListener('click', function () { dialog.close(); });
    dialog.addEventListener('close', function () { root.style.overflow = ''; });
    pane.addEventListener('wheel', function (e) { if (!e.ctrlKey) return; e.preventDefault(); set(level * (e.deltaY < 0 ? 1.15 : 1 / 1.15), e.clientX, e.clientY); }, { passive: false });
    var from = null, moved = false;
    pane.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse' || e.button) return; from = [e.clientX, e.clientY, pane.scrollLeft, pane.scrollTop]; moved = false; pane.setPointerCapture(e.pointerId); pane.classList.add('drag'); });
    pane.addEventListener('pointermove', function (e) { if (!from) return; if (Math.abs(e.clientX - from[0]) + Math.abs(e.clientY - from[1]) > 5) moved = true; pane.scrollLeft = from[2] - e.clientX + from[0]; pane.scrollTop = from[3] - e.clientY + from[1]; });
    pane.addEventListener('pointerup', function (e) { if (!from) return; from = null; pane.classList.remove('drag'); if (!moved) set(level >= 6 ? 1 : level * 1.5, e.clientX, e.clientY); });
    pane.addEventListener('pointercancel', function () { from = null; pane.classList.remove('drag'); });
  }

  function squares() {
    $$('[data-squares]').forEach(function (box) { for (var i = 0; i < +box.dataset.squares; i++) box.appendChild(document.createElement('i')); });
  }

  function menuAndClock() {
    var top = $('.top');
    new IntersectionObserver(function (e) { top.classList.toggle('past', !e[0].isIntersecting); }, { rootMargin: '-56px 0px 0px' }).observe($('#hero'));
    function time() {
      try { $('#clock').textContent = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kathmandu' }).format(new Date()); $('#clock-note').textContent = 'My time right now'; } catch (e) { /* keeps the time zone text */ }
    }
    time(); setInterval(time, 15000);
  }

  try {
    squares(); viewer();
    if ($('#hero')) { menuAndClock(); systemTabs(); hero(); jam(); sorter(); cleaner(); linker(); }
  } catch (error) { root.className = ''; throw error; }
})();
