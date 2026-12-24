/* The trip planner (home page only) and the document checklist (country pages).
   Works dates backwards from the first morning, using the official rules the build writes into each place's <input>.
   Choosing a place also brings its photograph up from the cloth.
   Nothing is stored or sent: the only output is on the page and in the links the visitor chooses to follow. */
(function () {
  'use strict';
  var WA = 'https://wa.me/919321661180?text=';
  var form = document.getElementById('trip');
  if (form) planner(form);
  var list = document.getElementById('papers');
  if (list) papers(list);

  function el(tag, text, cls) { var e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; }

  function planner(form) {
    var date = form.elements.date, who = form.elements.who;
    var out = document.getElementById('plan'), verdict = document.getElementById('verdict');
    var steps = document.getElementById('steps'), src = document.getElementById('plan-src');
    var title = document.getElementById('plan-h'), ask = document.querySelectorAll('[data-ask]');
    var now = new Date(), today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    function iso(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
    function add(d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); }
    function back(d, m) { var t = new Date(d.getFullYear(), d.getMonth() - m, 1); var last = new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate(); t.setDate(Math.min(d.getDate(), last)); return t; }
    function say(d) { return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }); }
    function short(d) { return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) + (d.getFullYear() !== today.getFullYear() ? ' ' + d.getFullYear() : ''); }
    function parse(v) { var p = v.split('-'); return p.length === 3 ? new Date(+p[0], p[1] - 1, +p[2]) : null; }

    date.min = iso(add(today, 1));
    if (!date.value) date.value = iso(add(today, 90));

    function work(name, r, d) {
      var s = [], v;
      if (r.kind === 'window') {
        var open = back(d, r.openMonths), safe = add(d, -r.safeDays), close = r.closeDays ? add(d, -r.closeDays) : null;
        s.push([open, 'Applications open', close ? 'Six months before travel is the earliest a mission accepts them.' : 'Three months before travel is the earliest you can apply.']);
        s.push([safe, 'The date to work to', close ? 'Decisions normally take up to 15 days, but can be extended to 45. Applying by now leaves room for both.' : 'Decisions usually come within three weeks, so earlier than this is better.']);
        if (close) s.push([close, 'Applications close', 'Fifteen days before travel is the latest an application is accepted.']);
        if (close && today > close) v = 'That morning is too soon for a new Schengen visa. If you already hold a valid one, tell Zarna. If not, look at dates from ' + say(add(today, r.closeDays)) + '.';
        else if (today > safe) v = close ? 'Possible, but tight. The paperwork should start today.' : 'That is less than the three weeks a decision usually takes. Speak to Zarna before you book anything.';
        else if (today < open) v = 'You are early, which is the best way to be. Applications open on ' + say(open) + '.';
        else v = 'The window is open now, and there is time to do this properly.';
      } else if (r.kind === 'interview') {
        s.push([today, 'Start the application', 'The DS-160 form comes first, then the interview booking.']);
        v = 'Start now. The wait for an interview changes with location and season, so the appointment decides the trip.';
      } else if (r.kind === 'short') {
        s.push([add(d, -2), 'The very last moment', 'Dubai states 48 hours for processing. Treat that as a limit, not a plan.']);
        v = today > add(d, -2) ? 'That morning is too soon. Dubai states 48 hours for processing a single-entry tourist visa.' : (today > add(d, -7) ? 'Quick, but possible.' : 'There is comfortable time.') + ' Dubai states 48 hours for processing a single-entry tourist visa.';
      } else if (r.kind === 'arrival') {
        s.push([add(d, -r.declareDays), 'Traveller Declaration opens', 'Every traveller, children included, submits one in the last 96 hours before arrival. It is free.']);
        v = 'No visa to arrange beforehand. The Maldives grants a tourist visa on arrival, if you carry confirmed return tickets and a prepaid stay.';
      } else if (r.kind === 'list') { // rules written out in data/visas.json
        r.steps.forEach(function (x) { s.push([x[0] === 'today' ? today : add(d, -x[0]), x[1], x[2]]); });
        v = r.late && today > add(d, -r.late) ? r.lateText : r.tight && today > add(d, -r.tight) ? r.tightText : r.ok;
      } else {
        v = 'Zarna will tell you what your passport needs for that destination, and when to begin.';
      }
      s.push([d, name ? 'You wake up in ' + name : 'You wake up there', '']);
      return { v: v, s: s };
    }

    function draw() {
      var opt = form.querySelector('[name=place]:checked') || form.querySelector('[name=place]');
      var name = opt.getAttribute('data-name') || '', r = JSON.parse(opt.getAttribute('data-rule')), d = parse(date.value);
      show(opt.value);
      if (!d || d <= today) { verdict.textContent = 'Choose a morning in the future to see the dates.'; steps.textContent = ''; return; }
      var w = work(name, r, d);
      if (title && opt.type === 'radio') title.textContent = (name ? name.charAt(0).toUpperCase() + name.slice(1) + ', ' : '') + say(d);
      verdict.textContent = w.v;
      // Equal steps in date order, with today among them: a sequence reads better than a scale here.
      steps.textContent = '';
      var list = w.s.slice(), t0 = list.filter(function (x) { return +x[0] === +today; })[0];
      if (!t0) { list.push([today, 'Today', '', 'now']); list.sort(function (a, b) { return a[0] - b[0]; }); }
      list.forEach(function (x, i) {
        var now = x[3] || x === t0, li = el('li', '', (x[0] < today ? 'past' : now ? 'now' : '') + (i === list.length - 1 ? ' last' : ''));
        var t = el('time', short(x[0])); t.dateTime = iso(x[0]);
        li.append(t, el('h3', x === t0 ? x[1] + ', today' : x[1])); if (x[2]) li.append(el('p', x[2])); steps.append(li);
      });
      if (src) {
        src.textContent = '';
        var u = opt.getAttribute('data-src'), g = opt.getAttribute('data-guide');
        if (u) { var l = el('a', opt.getAttribute('data-srcname')); l.href = u; l.rel = 'noopener noreferrer'; l.target = '_blank'; src.append('Rule from ', l, ', checked ' + form.getAttribute('data-checked') + '. '); }
        if (g) { var a2 = el('a', 'See everything this visa asks for'); a2.href = g; src.append(a2, '.'); }
      }
      var party = who && who.value ? ', ' + who.options[who.selectedIndex].text : '';
      var msg = 'I would like to wake up in ' + (name || 'somewhere new') + ' on ' + say(d) + party + '. Could you help me plan it?';
      ask.forEach(function (n) {
        n.href = n.getAttribute('data-ask') === 'wa' ? WA + encodeURIComponent('Hello Zarna. ' + msg)
          : '/vacation-vibes-preview/contact#' + new URLSearchParams({ destination: name.replace(/^the /, ''), window: say(d), message: msg });
      });
    }

    // The chosen photograph is drawn up over the old one, which stays put until it is covered.
    // It waits for the picture to arrive, so nothing empty is ever shown.
    var layers = document.querySelectorAll('[data-view]'), wanted = '';
    function layer(id) { return document.querySelector('[data-view="' + id + '"]'); }
    function fetchPicture(id) { var l = layer(id), i = l && l.querySelector('img'); if (i) i.loading = 'eager'; return i; }
    function show(id) {
      if (!layers.length || id === wanted) return;
      var first = !wanted; wanted = id;
      if (first && !layer(id).hidden) return;
      var i = fetchPicture(id), ready = i && i.decode ? i.decode().catch(function () {}) : Promise.resolve();
      ready.then(function () {
        if (id !== wanted) return;
        var next = layer(id);
        layers.forEach(function (l) { if (l !== next) l.classList.remove('rising'); });
        next.hidden = false;
        next.parentNode.insertBefore(next, next.parentNode.querySelector('.view-title'));
        next.classList.add('rising');
        setTimeout(function () { if (id === wanted) layers.forEach(function (l) { l.hidden = l !== next; l.classList.remove('rising'); }); }, 1100);
      });
    }
    ['pointerover', 'focusin'].forEach(function (t) { form.addEventListener(t, function (e) { var n = e.target.closest && e.target.closest('label'), i = n && n.querySelector('[name=place]'); if (i) fetchPicture(i.value); }); });

    form.addEventListener('input', draw);
    form.addEventListener('submit', function (e) { e.preventDefault(); draw(); out.scrollIntoView(); if (title) title.focus({ preventScroll: true }); });
    draw();
  }

  function papers(list) {
    var link = document.getElementById('papers-ask'), count = document.getElementById('papers-count');
    var boxes = list.querySelectorAll('input'), dest = list.getAttribute('data-dest');
    function tally() {
      var missing = [];
      boxes.forEach(function (b) { if (!b.checked) missing.push(b.parentNode.textContent.trim()); });
      count.textContent = missing.length === boxes.length ? 'Tick what you already have, and send Zarna the rest.'
        : missing.length ? missing.length + ' of ' + boxes.length + ' still to find. That is the part we help with.'
        : 'You have everything on the list. Zarna can check it before you submit.';
      link.textContent = missing.length ? 'Send Zarna what is missing' : 'Ask Zarna to check it';
      link.href = WA + encodeURIComponent('Hello Zarna. I am preparing a visa application for ' + dest + '. ' + (missing.length ? 'I still need help with:\n- ' + missing.join('\n- ') : 'I have everything on your list. Could you check it before I submit?'));
    }
    list.addEventListener('change', tally);
    tally();
  }
})();
