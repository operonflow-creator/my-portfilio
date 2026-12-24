// Sends the contact form to n8n, which emails it on.
// Without this script the form opens the visitor's own email app instead.
(function () {
  var ENDPOINT = 'https://operonflow.tech/webhook/fb383930-e315-4fa3-b09b-901f2ab03934';
  var EMAIL = 'lalit@operonflow.software';
  var TIMEOUT_MS = 15000;
  var MIN_FILL_MS = 3000; // people take longer than this, bots usually don't

  var form = document.getElementById('contact-form');
  if (!form || !window.fetch) return;

  var button = form.querySelector('button[type="submit"]');
  var status = document.getElementById('form-status');
  var openedAt = Date.now();
  var sending = false;

  form.noValidate = true;

  var checks = {
    name: function (el) { return el.value.trim() ? '' : 'Add your name so I know who to reply to.'; },
    email: function (el) {
      if (!el.value.trim()) return 'Add your email so I can reply.';
      return el.validity.valid && /@[^@\s]+\.[^@\s]+$/.test(el.value.trim()) ? '' : 'This email looks incomplete. Check it and try again.';
    },
    message: function (el) { return el.value.trim() ? '' : 'Write a line or two about how you handle leads now.'; }
  };

  function showError(id, text) {
    var el = document.getElementById(id);
    var note = document.getElementById(id + '-error');
    note.textContent = text;
    note.hidden = !text;
    if (text) {
      el.setAttribute('aria-invalid', 'true');
      el.setAttribute('aria-describedby', note.id);
    } else {
      el.removeAttribute('aria-invalid');
      el.removeAttribute('aria-describedby');
    }
  }

  function firstProblem() {
    var first = null;
    Object.keys(checks).forEach(function (id) {
      var el = document.getElementById(id);
      var text = checks[id](el);
      showError(id, text);
      if (text && !first) first = el;
    });
    return first;
  }

  function setSending(on) {
    sending = on;
    button.textContent = on ? 'Sending…' : 'Send message';
    if (on) button.setAttribute('aria-disabled', 'true');
    else button.removeAttribute('aria-disabled');
  }

  // Keeps what the visitor typed and puts it in a ready-made email.
  function showFailure() {
    var link = document.createElement('a');
    link.className = 'email';
    link.textContent = EMAIL;
    link.href = 'mailto:' + EMAIL + '?subject=' + encodeURIComponent('My new leads') +
      '&body=' + encodeURIComponent(form.elements.message.value.trim().slice(0, 1500) + '\n\n' + form.elements.name.value.trim());
    var text = document.createElement('p');
    text.textContent = "Your message didn’t send, but it’s still in the form. Please email me instead:";
    status.replaceChildren(text, link);
    status.focus();
  }

  function showSuccess() {
    var text = document.createElement('p');
    text.textContent = "Thanks, your message is sent. I’ll reply within 24 hours.";
    status.replaceChildren(text);
    status.focus();
  }

  Object.keys(checks).forEach(function (id) {
    var el = document.getElementById(id);
    el.addEventListener('input', function () {
      if (el.hasAttribute('aria-invalid')) showError(id, checks[id](el));
    });
  });

  form.addEventListener('submit', async function (event) {
    event.preventDefault();
    if (sending) return;
    status.replaceChildren();

    var problem = firstProblem();
    if (problem) { problem.focus(); return; }

    // Spam checks. A real person caught by mistake still gets the email address.
    if (form.elements.leave_blank.value || Date.now() - openedAt < MIN_FILL_MS) { showFailure(); return; }

    setSending(true);
    var stop = new AbortController();
    var timer = setTimeout(function () { stop.abort(); }, TIMEOUT_MS);
    try {
      var response = await fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: stop.signal,
        body: JSON.stringify({
          name: form.elements.name.value.trim(),
          email: form.elements.email.value.trim(),
          project_type: 'Lead system', // the n8n workflow was built for a form with this field
          message: form.elements.message.value.trim(),
          submitted_at: new Date().toISOString()
        })
      });
      if (!response.ok) throw new Error('Form address answered ' + response.status);
      form.reset();
      openedAt = Date.now();
      showSuccess();
    } catch (error) {
      showFailure();
    } finally {
      clearTimeout(timer);
      setSending(false);
    }
  });
})();
