// Clicking any [data-service] link preselects that service in #book and prefills WhatsApp / Viber.
// Shared by every variant: each Booking section uses the same data attributes.
const section = document.getElementById('book');
if (section) {
  const box = section.querySelector<HTMLElement>('[data-selected]');
  const name = section.querySelector<HTMLElement>('[data-selected-name]');
  const links = section.querySelectorAll<HTMLAnchorElement>('[data-msg-base]');

  const select = (service: string | null) => {
    if (box) box.hidden = !service;
    if (name) name.textContent = service ?? '';
    const text = service ? section.dataset.msg!.replace('{service}', service) : section.dataset.msgAny!;
    links.forEach((a) => {
      const base = a.dataset.msgBase!;
      a.href = `${base}${base.includes('?') ? '&' : '?'}${a.dataset.msgParam}=${encodeURIComponent(text)}`;
    });
    document.querySelectorAll<HTMLElement>('[data-service-pick]').forEach((el) =>
      el.setAttribute('aria-pressed', String(el.dataset.service === service)),
    );
  };

  document.querySelectorAll<HTMLElement>('[data-service]').forEach((el) =>
    el.addEventListener('click', () => select(el.dataset.service!)),
  );
  section.querySelector('[data-clear]')?.addEventListener('click', () => select(null));
}
