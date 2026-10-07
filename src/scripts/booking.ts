// Booking form: service preselect (from [data-service] links or ?service=slug), Turnstile, and submit to /api/bookings.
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

  // Turnstile loads async with render=explicit; render once it is ready.
  const holder = form.querySelector<HTMLElement>('[data-turnstile]')!;
  let token = '';
  let widgetId: string | undefined;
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
  renderWidget();

  const showError = (msg: string | null) => {
    errorBox.textContent = msg ?? '';
    errorBox.classList.toggle('hidden', !msg);
  };
  const setFieldErrors = (errors: Record<string, string[] | undefined>) => {
    form.querySelectorAll<HTMLElement>('[data-field-error]').forEach((el) => el.remove());
    form.querySelectorAll('[aria-invalid]').forEach((el) => el.removeAttribute('aria-invalid'));
    for (const [name, msgs] of Object.entries(errors)) {
      const input = form.elements.namedItem(name);
      if (!(input instanceof HTMLElement) || !msgs?.length) continue;
      input.setAttribute('aria-invalid', 'true');
      const p = document.createElement('p');
      p.dataset.fieldError = '';
      p.className = 'mt-2 text-sm text-red-600 dark:text-red-400';
      p.textContent = msgs[0];
      input.insertAdjacentElement('afterend', p);
    }
  };

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    showError(null);
    setFieldErrors({});
    if (!form.reportValidity()) return;
    if (!token) return showError(t.verify!);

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
      if (res.status === 422 && body.details) setFieldErrors(body.details);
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
