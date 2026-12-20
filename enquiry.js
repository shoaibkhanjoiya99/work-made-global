"use strict";
// Remove ChatGPT click tracking without a network redirect or page reload.
(() => {
  const clean = new URL(window.location.href);
  if (clean.searchParams.get("utm_source")?.toLowerCase() === "chatgpt.com") {
    clean.searchParams.delete("utm_source");
    history.replaceState(history.state, "", clean.pathname + clean.search + clean.hash);
  }
})();

(() => {
  const form = document.querySelector('.enquiry-form');
  if (!form) return;
  const button = form.querySelector('.send-enquiry'), label = form.querySelector('.send-label'), status = form.querySelector('.enquiry-status');
  function notify(message, state) { status.hidden = false; status.textContent = message; status.dataset.state = state; }
  form.addEventListener('input', () => { if (!button.disabled) status.hidden = true; });
  form.addEventListener('submit', async e => {
    e.preventDefault(); if (button.disabled) return;
    const data = new FormData(form); const name = String(data.get('name') || '').trim(), email = String(data.get('email') || '').trim(), service = String(data.get('service') || '').trim();
    if (!name) { form.elements.name.setCustomValidity('Please enter your name.'); form.elements.name.reportValidity(); return; }
    if (!form.reportValidity() || !service) return;
    if (data.get('_honey')) { notify('Unable to submit. Please try again.', 'error'); return; }
    button.disabled = true; button.classList.add('is-sending'); label.textContent = 'Sending…'; notify('Submitting your enquiry…', 'pending');
    const controller = new AbortController(); const timer = setTimeout(() => controller.abort(), 22000);
    try {
      const response = await fetch('https://workmadeglobal.mrshoaib.workers.dev/api/enquiry', { method:'POST', headers:{'Content-Type':'application/json','Accept':'application/json'}, body:JSON.stringify({name,email,service,botcheck:data.get('_honey') || ''}), signal:controller.signal });
      const result = await response.json();
      const message = String(result.message || '');
      if (result.code === 'unconfigured') throw new Error('Email delivery is awaiting owner activation. Please try again later.');
      if (!response.ok || !(result.success === true || result.success === 'true')) throw new Error('Your enquiry could not be sent. Please try again.');
      notify('Enquiry submitted successfully. Thank you! I’ll reply by email.', 'success'); label.textContent = 'Sent'; form.reset(); form.dispatchEvent(new Event('enquiry-sent'));
    } catch(err) { notify(err.name === 'AbortError' ? 'Sending timed out. Please try again.' : err.message.startsWith('Email delivery') || err.message.startsWith('Your enquiry') ? err.message : 'Unable to connect to the email service. Please try again.', 'error'); label.textContent = 'Send'; }
    finally { clearTimeout(timer); button.disabled = false; button.classList.remove('is-sending'); }
  });
  form.elements.name.addEventListener('input', () => form.elements.name.setCustomValidity(''));
  form.addEventListener('input', () => { if (!button.disabled) label.textContent = 'Send'; });
})();
