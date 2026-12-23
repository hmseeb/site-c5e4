/* Foundry Financial — Pleasant Grove, Utah
   Progressive enhancement only: every feature below degrades to plain HTML. */
(function () {
  'use strict';

  var ENDPOINT = 'https://vision.leadrai.com/api/forms/834472f4a4615102dd46eb9aa6c9e7c8';

  /* ---------------------------------------------------- current year --- */
  var year = document.getElementById('year');
  if (year) { year.textContent = String(new Date().getFullYear()); }

  /* ---------------------------------------------------- sticky header -- */
  var header = document.getElementById('siteHeader');
  if (header) {
    var onScroll = function () {
      if (window.scrollY > 8) { header.classList.add('is-stuck'); }
      else { header.classList.remove('is-stuck'); }
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  /* ---------------------------------------------------- form elements -- */
  var form = document.getElementById('quoteForm');
  var pageField = document.getElementById('pageField');
  var status = document.getElementById('formStatus');
  var errorBox = document.getElementById('formError');
  var submitBtn = document.getElementById('submitBtn');

  /* Hidden _page field always carries the current URL. */
  if (pageField) { pageField.value = window.location.href; }

  /* ---------------------------------------------------- confirmation --- */
  function showConfirmation(scroll) {
    if (!status) { return; }
    status.hidden = false;
    if (form) { form.hidden = true; }
    if (scroll) {
      try {
        status.scrollIntoView({ block: 'center', behavior: 'smooth' });
      } catch (e) {
        status.scrollIntoView();
      }
    }
  }

  /* ---------------------------------------------------- validation ----- */
  function setError(message, field) {
    if (!errorBox) { return; }
    if (message) {
      errorBox.textContent = message;
      errorBox.hidden = false;
      if (field) {
        field.classList.add('is-invalid');
        field.focus();
      }
    } else {
      errorBox.hidden = true;
      errorBox.textContent = '';
    }
  }

  /* A US number (area code and exchange start 2-9), or an international one with a leading +. */
  function phoneOk(value) {
    var main = value.replace(/\s*(?:ext\.?|extension|x|#)\s*\d{1,6}\s*$/i, '');
    if (!/^\+?[\d\s().\-]+$/.test(main)) { return false; }
    var digits = main.replace(/\D/g, '');
    if (main.charAt(0) === '+' && digits.charAt(0) !== '1') { return /^[2-9]\d{7,14}$/.test(digits); }
    return /^1?[2-9]\d{2}[2-9]\d{6}$/.test(digits);
  }

  function clearInvalid() {
    var marked = form.querySelectorAll('.is-invalid');
    for (var i = 0; i < marked.length; i++) {
      marked[i].classList.remove('is-invalid');
    }
  }

  if (form) {
    var nameEl = form.querySelector('#name');
    var phoneEl = form.querySelector('#phone');
    var emailEl = form.querySelector('#email');
    var sending = false;

    var setSending = function (on) {
      sending = on;
      var fields = form.querySelectorAll('input, textarea, button');
      for (var i = 0; i < fields.length; i++) { fields[i].disabled = on; }
      if (submitBtn) { submitBtn.textContent = on ? 'Sending…' : 'Request a quote'; }
    };

    [nameEl, phoneEl, emailEl].forEach(function (el) {
      if (!el) { return; }
      el.addEventListener('input', function () {
        el.classList.remove('is-invalid');
        if (errorBox && !errorBox.hidden) { setError(''); }
      });
    });

    form.addEventListener('submit', function (event) {
      if (sending) { event.preventDefault(); return; }
      clearInvalid();
      setError('');

      var nameVal = nameEl ? nameEl.value.trim() : '';
      var phoneVal = phoneEl ? phoneEl.value.trim() : '';
      var emailVal = emailEl ? emailEl.value.trim() : '';

      if (!/[^\s\d!-\/:-@\[-`{-~]/.test(nameVal)) {
        event.preventDefault();
        setError('Please add your name.', nameEl);
        return;
      }
      if (!phoneVal && !emailVal) {
        event.preventDefault();
        setError('Please add a phone number or an email address — one of the two is enough.', phoneEl);
        return;
      }
      if (phoneVal && !phoneOk(phoneVal)) {
        event.preventDefault();
        setError('Please check the phone number. Include the area code.', phoneEl);
        return;
      }
      if (emailVal && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(emailVal)) {
        event.preventDefault();
        setError('That email address looks incomplete.', emailEl);
        return;
      }

      /* Keep the return URL fresh, then try the quiet fetch path. */
      if (pageField) { pageField.value = window.location.href; }

      if (typeof window.fetch !== 'function' || typeof FormData !== 'function') {
        return; /* plain POST to the action attribute */
      }

      event.preventDefault();

      var payload = {};
      var data = new FormData(form);
      data.forEach(function (value, key) { payload[key] = value; });
      payload._page = window.location.href;

      setSending(true);

      fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify(payload)
      })
        .then(function (response) {
          if (!response.ok) { throw new Error('rejected'); }
          return response.json();
        })
        .then(function (result) {
          if (result && result.ok === true) {
            showConfirmation(true);
          } else {
            throw new Error('rejected');
          }
        })
        .catch(function () {
          setSending(false);
          setError('That did not go through. Please try the button once more.');
        });
    });
  }
})();
