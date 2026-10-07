// Booking form: service preselect (from [data-service] links or ?service=slug), date limits, lazy Turnstile, and submit to /api/bookings.
declare global {
  interface Window {
    turnstile?: {
      render: (el: HTMLElement, opts: Record<string, unknown>) => string;
      reset: (id?: string) => void;
    };
  }
}

const section = document.getElementById('book');
const form = section?.querySelector<HTMLFormElement>('[data-booking-form]');

if (section && form) {
  const picks = form.querySelectorAll<HTMLInputElement>('[data-service-pick]');
  const links = section.querySelectorAll<HTMLAnchorElement>('[data-msg-base]');
  const errorBox = form.querySelector<HTMLElement>('[data-form-error]')!;
  const submit = form.querySelector<HTMLButtonElement>('button[type=submit]')!;
  const submitLabel = form.querySelector<HTMLElement>('[data-submit-label]')!;
  const idle = submitLabel.textContent;
  const t = section.dataset;

  // Keep the WhatsApp / Viber prefilled text in step with the chosen service.
  const syncMessages = () => {
    const title = [...picks].find((p) => p.checked)?.dataset.title;
    const text = title ? t.msg!.replace('{service}', title) : t.msgAny!;
    links.forEach((a) => {
      const base = a.dataset.msgBase!;
      a.href = `${base}${base.includes('?') ? '&' : '?'}${a.dataset.msgParam}=${encodeURIComponent(text)}`;
    });
  };
  const pick = (match: (p: HTMLInputElement) => boolean) => {
    const el = [...picks].find(match);
    if (el) el.checked = true;
    syncMessages();
  };

  picks.forEach((p) => p.addEventListener('change', syncMessages));
  document.querySelectorAll<HTMLElement>('a[data-service]').forEach((a) =>
    a.addEventListener('click', () => pick((p) => p.dataset.title === a.dataset.service)),
  );
  const slug = new URLSearchParams(location.search).get('service');
  if (slug) pick((p) => p.dataset.slug === slug);

  // The date limits are set here, not in the cached HTML, so they move with the calendar. Same rule as the server.
  const athens = (days = 0) => new Date(Date.now() + days * 86_400_000).toLocaleDateString('en-CA', { timeZone: 'Europe/Athens' });
  const date = form.querySelector<HTMLInputElement>('#bk-date')!;
  date.min = athens();
  date.max = athens(180);

  // Turnstile's script loads only once the form is near the screen or gets focus, so other pages stay light.
  const holder = form.querySelector<HTMLElement>('[data-turnstile]')!;
  let token = '';
  let widgetId: string | undefined;
  let loading = false;
  const renderWidget = () => {
    if (!window.turnstile) return void setTimeout(renderWidget, 200);
    widgetId = window.turnstile.render(holder, {
      sitekey: holder.dataset.sitekey,
      action: 'booking',
      theme: 'auto',
      callback: (v: string) => { token = v; },
      'expired-callback': () => { token = ''; },
      'error-callback': () => { token = ''; },
    });
  };
  const loadTurnstile = () => {
    if (loading) return;
    loading = true;
    observer.disconnect();
    const script = document.createElement('script');
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    script.async = true;
    script.onload = renderWidget;
    document.head.appendChild(script);
  };
  const observer = new IntersectionObserver((entries) => entries.some((e) => e.isIntersecting) && loadTurnstile(), { rootMargin: '400px' });
  observer.observe(form);
  form.addEventListener('focusin', loadTurnstile, { once: true });

  const showError = (msg: string | null) => {
    errorBox.classList.toggle('hidden', !msg);
    // Set the text after the box is visible so screen readers announce the alert.
    requestAnimationFrame(() => { errorBox.textContent = msg ?? ''; });
  };
  // Shows server field errors next to their controls, linked with aria-describedby. Returns the controls it marked.
  const setFieldErrors = (errors: Record<string, string[] | undefined>) => {
    form.querySelectorAll<HTMLElement>('[data-field-error]').forEach((el) => el.remove());
    form.querySelectorAll('[aria-invalid]').forEach((el) => el.removeAttribute('aria-invalid'));
    form.querySelectorAll('[aria-describedby^="bk-err-"]').forEach((el) => el.removeAttribute('aria-describedby'));
    const marked: HTMLElement[] = [];
    for (const [name, msgs] of Object.entries(errors)) {
      const item = form.elements.namedItem(name);
      // Radio groups (service, time window) come back as a RadioNodeList; their error goes under the whole group.
      const controls = item instanceof RadioNodeList
        ? [...item].filter((el): el is HTMLInputElement => el instanceof HTMLInputElement)
        : item instanceof HTMLElement ? [item] : [];
      if (!controls.length || !msgs?.length) continue;
      const p = document.createElement('p');
      p.id = `bk-err-${name}`;
      p.dataset.fieldError = '';
      p.className = 'mt-2 text-sm text-red-600 dark:text-red-400';
      p.textContent = msgs[0];
      for (const c of controls) {
        c.setAttribute('aria-invalid', 'true');
        c.setAttribute('aria-describedby', p.id);
      }
      if (item instanceof RadioNodeList) {
        const group = controls[0].closest<HTMLElement>('[role=radiogroup]');
        if (group) group.insertAdjacentElement('afterend', p);
        else controls[0].closest('fieldset')?.appendChild(p);
      } else {
        controls[0].insertAdjacentElement('afterend', p);
      }
      marked.push(controls.find((c) => (c as HTMLInputElement).checked) ?? controls[0]);
    }
    return marked;
  };
  // Focus the first marked control in page order, so keyboard and screen reader users land on the problem.
  const focusFirst = (els: HTMLElement[]) =>
    els.sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1))[0]?.focus();

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    showError(null);
    setFieldErrors({});
    if (!form.reportValidity()) return;
    if (!token) {
      loadTurnstile();
      return showError(t.verify!);
    }

    const data = Object.fromEntries(new FormData(form)) as Record<string, string>;
    submit.disabled = true;
    submitLabel.textContent = t.sending!;
    try {
      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...data, serviceId: data.serviceId || null, turnstileToken: token }),
      });
      const body = (await res.json().catch(() => ({}))) as { ref?: string; error?: string; details?: Record<string, string[]> };
      if (res.ok) {
        location.assign(`/book/thanks?ref=${encodeURIComponent(body.ref ?? '')}`);
        return;
      }
      const marked = res.status === 422 && body.details ? setFieldErrors(body.details) : [];
      if (marked.length) focusFirst(marked);
      else showError(body.error ?? t.failed!);
    } catch {
      showError(t.failed!);
    }
    // A token is single-use, so every failed attempt needs a fresh one.
    token = '';
    window.turnstile?.reset(widgetId);
    submit.disabled = false;
    submitLabel.textContent = idle;
  });
}

export {};
