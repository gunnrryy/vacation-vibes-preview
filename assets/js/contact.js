/* Private-enquiry form. Posts JSON to /api/enquiry (Cloudflare Pages Function).
   Never shows a false "sent" state: success is only shown on an explicit {ok:true} from the server. */
(function () {
  'use strict';
  var form = document.getElementById('enquiry-form');
  if (!form) return;

  var statusEl = document.getElementById('form-status');
  var fallback = document.getElementById('form-fallback');
  var submit = form.querySelector('button[type="submit"]');

  // Pre-fill from links such as /contact?type=visa&destination=Maldives (values are only ever set via .value, never as HTML).
  try {
    var qs = new URLSearchParams(window.location.search);
    var t = qs.get('type');
    if (t && form.elements.type.querySelector('option[value="' + t.replace(/[^a-z-]/g, '') + '"]')) form.elements.type.value = t.replace(/[^a-z-]/g, '');
    var d = qs.get('destination');
    if (d) form.elements.destination.value = d.slice(0, 120);
    // The trip planner passes its answer in the #fragment, which browsers never send to a server.
    var h = new URLSearchParams(window.location.hash.slice(1));
    ['destination', 'window', 'message'].forEach(function (k) {
      var f = form.elements[k];
      if (h.get(k)) f.value = h.get(k).slice(0, f.maxLength > 0 ? f.maxLength : 2000);
    });
  } catch (e) { /* non-critical */ }

  function setStatus(kind, text, showFallback) {
    statusEl.hidden = false;
    statusEl.className = 'alert ' + (kind === 'ok' ? 'alert--ok' : 'alert--err');
    statusEl.textContent = text;
    statusEl.setAttribute('role', kind === 'ok' ? 'status' : 'alert');
    if (fallback) fallback.hidden = !showFallback;
    statusEl.setAttribute('tabindex', '-1');
    statusEl.focus({ preventScroll: true });
    statusEl.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  function resetCaptcha() {
    try { if (window.turnstile) window.turnstile.reset(); } catch (e) { /* ignore */ }
  }

  function clearInvalid() {
    Array.prototype.forEach.call(form.elements, function (el) { el.removeAttribute('aria-invalid'); });
  }

  // Mirrors the visual :user-invalid state for assistive technology (guide: validate-input-after-interaction).
  function mirror(el) {
    if (!el.dataset || !el.dataset.error || !CSS.supports('selector(:user-invalid)')) return;
    var bad = el.matches(':user-invalid');
    if (bad) { el.setAttribute('aria-invalid', 'true'); el.setAttribute('aria-describedby', el.dataset.error); }
    else { el.removeAttribute('aria-invalid'); el.removeAttribute('aria-describedby'); }
  }
  ['focusout', 'input'].forEach(function (t) { form.addEventListener(t, function (e) { mirror(e.target); }); });

  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    clearInvalid();
    if (!form.checkValidity()) { form.reportValidity(); requestAnimationFrame(function () { Array.prototype.forEach.call(form.elements, mirror); }); return; }

    if (navigator.onLine === false) {
      setStatus('err', 'You appear to be offline. Please reconnect and try again, or reach us directly using the options below.', true);
      return;
    }

    var tokenEl = form.querySelector('[name="cf-turnstile-response"]');
    var token = tokenEl ? tokenEl.value : '';
    if (!token) {
      setStatus('err', 'This is a preview, so the form is not connected yet and nothing was sent. Please reach us directly.', true);
      return;
    }

    var f = form.elements;
    var payload = {
      name: f.name.value,
      email: f.email.value,
      phone: f.phone.value,
      type: f.type.value,
      destination: f.destination.value,
      window: f.window.value,
      message: f.message.value,
      consent: f.consent.checked,
      bot_field: f.bot_field.value,
      turnstile: token
    };

    submit.disabled = true;
    var original = submit.textContent;
    submit.textContent = 'Sending…';
    var ctl = typeof AbortController === 'function' ? new AbortController() : null;
    var timer = ctl ? setTimeout(function () { ctl.abort(); }, 20000) : null;

    fetch('/api/enquiry', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: ctl ? ctl.signal : undefined
    })
      .then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (body) { return { status: res.status, body: body }; });
      })
      .then(function (r) {
        if (r.status === 200 && r.body && r.body.ok === true) {
          form.reset();
          setStatus('ok', 'Thank you. Your enquiry has reached us and will be answered personally by our team.', false);
          return;
        }
        if (r.status === 422 && r.body && Array.isArray(r.body.fields)) {
          var labels = { name: 'name', email: 'email', phone: 'phone number', type: 'enquiry type', destination: 'destination', window: 'travel dates', message: 'message', consent: 'consent box' };
          var names = [];
          r.body.fields.forEach(function (n) { if (f[n]) { f[n].setAttribute('aria-invalid', 'true'); names.push(labels[n] || n); } });
          setStatus('err', 'Please check your ' + names.join(', ') + ' and try again.', false);
          if (f[r.body.fields[0]]) f[r.body.fields[0]].focus();
        } else if (r.body && r.body.code === 'captcha') {
          setStatus('err', 'The security check did not complete. Please try again.', false);
        } else {
          setStatus('err', 'We could not send your enquiry just now. Please reach us directly using any of the options below. We will gladly help.', true);
        }
      })
      .catch(function () {
        setStatus('err', 'We could not send your enquiry just now. Please reach us directly using any of the options below. We will gladly help.', true);
      })
      .then(function () {
        if (timer) clearTimeout(timer);
        submit.disabled = false;
        submit.textContent = original;
        resetCaptcha();
      });
  });
})();
