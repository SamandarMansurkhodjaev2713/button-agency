import { stopScroll, startScroll } from './smooth';
import { trackLead } from './analytics';

/**
 * Lead capture: dialog + two-step form shared by every CTA on the site.
 * Delivery: the agency's lead worker (same contract as /brief/) and, on the production domain, the
 * hosting's own handler that posts to the agency's Telegram chat — either one confirming is enough.
 * If neither confirms, the visitor gets a one-tap Telegram message with everything they typed.
 */
type I18n = {
  errors: Record<string, string>;
  sending: string;
  submit: string;
  header: string;
  labels: Record<string, string>;
  agencyOptions: Record<string, string>;
};

const AGENCY = ['working', 'not_working', 'want_consultation'];

export function normalisePhone(value: string): string | null {
  const v = value.trim().replace(/\p{Zs}/gu, ' ').replace(/[‐‑‒–−]/g, '-');
  if (!/^\+?[\d ().-]+$/.test(v)) return null;
  const digits = v.replace(/\D/g, '');
  const zz = v.startsWith('00');
  const intl = v.startsWith('+') || zz;
  const d = zz ? digits.slice(2) : digits;
  const full = !intl && d.length === 9 ? `998${d}` : d;
  if ((!intl && !full.startsWith('998')) || (full.startsWith('998') && !/^998[1-9]\d{8}$/.test(full))) return null;
  return /^[1-9]\d{6,14}$/.test(full) ? `+${full}` : null;
}

const prettyUz = (p: string) => {
  const s = p.slice(4);
  return `+998 ${s.slice(0, 2)} ${s.slice(2, 5)} ${s.slice(5, 7)} ${s.slice(7)}`;
};

function setupForm(form: HTMLFormElement) {
  const i18n: I18n = JSON.parse(form.dataset.i18n || '{}');
  const endpoint = form.dataset.endpoint!;
  const hostEndpoint = form.dataset.hostEndpoint;
  const onHost = !!form.dataset.host && (location.hostname === form.dataset.host || location.hostname === 'www.' + form.dataset.host);
  const steps = [...form.querySelectorAll<HTMLFieldSetElement>('[data-step]')];
  const stepMarks = [...form.querySelectorAll<HTMLLIElement>('.lead__steps li')];
  const submit = form.querySelector<HTMLButtonElement>('[data-submit]')!;
  const submitLabel = form.querySelector<HTMLElement>('[data-submit-label]')!;
  const errorBox = form.querySelector<HTMLElement>('[data-form-error]')!;
  const fallback = form.querySelector<HTMLElement>('[data-fallback]')!;
  const fallbackLink = form.querySelector<HTMLAnchorElement>('[data-fallback-link]')!;
  const status = form.querySelector<HTMLElement>('[data-form-status]')!;
  const success = document.querySelector<HTMLElement>(`[data-lead-success="${form.id}"]`);
  const startedAt = Date.now();
  let context = '';
  let busy = false;
  let done = false;
  const idem = new Map<string, string>();

  submit.disabled = false;

  const field = (name: string) => form.elements.namedItem(name) as HTMLInputElement | RadioNodeList | null;
  const val = (name: string) => {
    const f = field(name);
    if (!f) return '';
    if (f instanceof RadioNodeList) return f.value;
    return f.type === 'checkbox' ? (f.checked ? 'on' : '') : f.value;
  };
  const setError = (name: string, msg = '') => {
    const slot = form.querySelector<HTMLElement>(`[data-error="${name}"]`);
    if (slot) slot.textContent = msg;
    form.querySelectorAll<HTMLInputElement>(`[name="${name}"]`).forEach((i) => (msg ? i.setAttribute('aria-invalid', 'true') : i.removeAttribute('aria-invalid')));
  };

  const validators: Record<string, () => string> = {
    name: () => {
      const v = val('name').trim();
      return !v || v.length > 120 || !/\p{L}/u.test(v) ? i18n.errors.name : '';
    },
    phone: () => (normalisePhone(val('phone')) ? '' : i18n.errors.phone),
    company: () => (/[\p{L}\p{N}]/u.test(val('company')) ? '' : i18n.errors.company),
    industry: () => (/[\p{L}\p{N}]/u.test(val('industry')) ? '' : i18n.errors.industry),
    agency_status: () => (AGENCY.includes(val('agency_status')) ? '' : i18n.errors.agency),
    consent: () => (val('consent') ? '' : i18n.errors.consent),
  };
  const stepFields = [
    ['name', 'phone'],
    ['company', 'industry', 'agency_status', 'consent'],
  ];
  const validate = (names: string[]) => {
    let first: string | null = null;
    for (const n of names) {
      const msg = validators[n]();
      setError(n, msg);
      if (msg && !first) first = n;
    }
    if (first) (form.querySelector(`[name="${first}"]`) as HTMLElement | null)?.focus();
    return !first;
  };

  const go = (i: number) => {
    steps.forEach((s, k) => (s.hidden = k !== i));
    stepMarks.forEach((m, k) => {
      m.classList.toggle('is-active', k === i);
      m.classList.toggle('is-done', k < i);
    });
    (steps[i].querySelector('input') as HTMLInputElement | null)?.focus({ preventScroll: true });
  };

  form.querySelector('[data-next]')?.addEventListener('click', () => {
    if (validate(stepFields[0])) go(1);
  });
  form.querySelector('[data-back]')?.addEventListener('click', () => go(0));

  form.addEventListener('focusout', (e) => {
    const t = e.target as HTMLInputElement;
    if (!t.name || !(t.name in validators)) return;
    if (t.name === 'phone') {
      const p = normalisePhone(t.value);
      if (p?.startsWith('+998')) t.value = prettyUz(p);
    }
    if (t.value.trim() || t.hasAttribute('aria-invalid')) setError(t.name, validators[t.name]());
  });
  form.addEventListener('input', (e) => {
    const t = e.target as HTMLInputElement;
    if (t.hasAttribute('aria-invalid') && t.name in validators) setError(t.name, validators[t.name]());
  });
  form.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !steps[0].hidden && (e.target as HTMLElement).tagName === 'INPUT') {
      e.preventDefault();
      if (validate(stepFields[0])) go(1);
    }
  });

  const draft = () => {
    const o = i18n.agencyOptions[val('agency_status')] ?? '';
    return [
      i18n.header,
      `${i18n.labels.name}: ${val('name')}`,
      `${i18n.labels.phone}: ${val('phone')}`,
      `${i18n.labels.company}: ${val('company')}`,
      `${i18n.labels.industry}: ${val('industry')}`,
      o && `${i18n.labels.agency} ${o}`,
      context && `— ${context}`,
      location.href,
    ]
      .filter(Boolean)
      .join('\n');
  };
  // Opens the manager's chat with the enquiry prefilled (the text is also copied to the clipboard
  // for Telegram clients that ignore the ?text= parameter).
  const telegramHref = () => `${form.dataset.telegram}?text=${encodeURIComponent(draft())}`;

  const showError = (msg: string, withFallback = false) => {
    errorBox.textContent = msg;
    errorBox.hidden = !msg;
    fallback.hidden = !withFallback;
    if (withFallback) {
      fallbackLink.href = telegramHref();
      try {
        navigator.clipboard?.writeText(draft());
      } catch {}
    }
  };

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (busy || done) return;
    showError('');
    if (!validate(stepFields[0])) return go(0);
    if (!validate(stepFields[1])) return;
    if (val('website') || Date.now() - startedAt < 1200) return showError(i18n.errors.tooFast);

    const fields = {
      name: val('name').trim(),
      phone: normalisePhone(val('phone'))!,
      industry: val('industry').trim(),
      company: val('company').trim(),
      agency_status: val('agency_status'),
      consent: true,
    };
    busy = true;
    submit.disabled = true;
    form.setAttribute('aria-busy', 'true');
    submitLabel.textContent = i18n.sending;
    status.textContent = i18n.sending;
    try {
      const key = JSON.stringify(fields);
      const idk = idem.get(key) ?? crypto.randomUUID();
      idem.set(key, idk);
      const toWorker = fetch(endpoint, {
        method: 'POST',
        credentials: 'omit',
        redirect: 'error',
        headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idk },
        body: JSON.stringify({ ...fields, startedAt, website: '' }),
        signal: AbortSignal.timeout(12000),
      }).then(async (res) => ({ res, data: await res.json().catch(() => null) }));
      // the hosting handler (same origin, straight to the agency's Telegram chat) is the fallback:
      // it runs only when the worker could not take the lead, so the chat never gets it twice
      const toHost = () =>
        onHost && hostEndpoint
          ? fetch(hostEndpoint, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                form_id: 'site',
                name: fields.name,
                contact: fields.phone,
                niche: fields.industry,
                goalLabel: i18n.agencyOptions?.[fields.agency_status] || fields.agency_status,
                message: [context, fields.company].filter(Boolean).join(' · '),
                lang: document.documentElement.lang.slice(0, 2),
                page: location.href,
                ref: document.referrer,
                website: '',
              }),
              signal: AbortSignal.timeout(15000),
            }).then(async (res) => res.ok && (await res.json().catch(() => null))?.ok === true)
          : Promise.resolve(false);
      const w = await toWorker.then((v) => v, () => null);
      const res = w?.res ?? null;
      const data = w?.data ?? null;
      const workerOk = !!(res?.ok && data && data.success === true && data.saved === true && typeof data.leadId === 'string');
      // a rejected field or a rate limit is the visitor's to fix, not a delivery failure
      const userError = res?.status === 422 || res?.status === 429;
      const hostOk = !workerOk && !userError ? await toHost().catch(() => false) : false;
      if (!workerOk && !hostOk) {
        if (res?.status === 429) showError(i18n.errors.rate, true);
        else if (res?.status === 422 && data?.field) {
          setError(data.field, validators[data.field]?.() || i18n.errors[data.field] || '');
          showError(i18n.errors.network, true);
        } else showError(i18n.errors.network, true);
        return;
      }
      done = true;
      trackLead({ id: workerOk ? data.leadId : idk, created: workerOk ? data.created !== false : true, source: form.dataset.source || 'site', context });
      form.hidden = true;
      if (success) {
        const tg = success.querySelector<HTMLAnchorElement>('[data-success-telegram]');
        if (tg && context) tg.href = telegramHref();
        success.hidden = false;
        success.focus();
      }
    } catch {
      showError(i18n.errors.network, true);
    } finally {
      busy = false;
      form.removeAttribute('aria-busy');
      status.textContent = '';
      if (!done) {
        submit.disabled = false;
        submitLabel.textContent = i18n.submit;
      }
    }
  });

  return {
    setContext(c: string) {
      context = c;
    },
    reset() {
      if (!done) return;
    },
  };
}

export function initLead() {
  const forms = new Map<string, ReturnType<typeof setupForm>>();
  document.querySelectorAll<HTMLFormElement>('[data-lead-form]').forEach((f) => forms.set(f.id, setupForm(f)));

  const dialog = document.getElementById('lead-dialog') as HTMLDialogElement | null;
  if (!dialog) return;
  let opener: HTMLElement | null = null;

  const open = (context = '', trigger?: HTMLElement) => {
    opener = trigger ?? (document.activeElement as HTMLElement);
    forms.get('lead-dialog-form')?.setContext(context);
    if (!dialog.open) {
      dialog.showModal();
      stopScroll();
      document.documentElement.classList.add('dialog-open');
      setTimeout(() => (dialog.querySelector('input:not([type=hidden])') as HTMLInputElement | null)?.focus({ preventScroll: true }), 350);
    }
  };
  const close = () => dialog.close();
  dialog.addEventListener('close', () => {
    startScroll();
    document.documentElement.classList.remove('dialog-open');
    opener?.focus?.({ preventScroll: true });
  });
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) close();
  });
  dialog.querySelectorAll('[data-lead-close]').forEach((b) => b.addEventListener('click', close));

  document.addEventListener('click', (e) => {
    const t = (e.target as HTMLElement).closest?.('[data-lead]') as HTMLElement | null;
    if (!t || e.defaultPrevented) return;
    if ((e as MouseEvent).metaKey || (e as MouseEvent).ctrlKey) return;
    e.preventDefault();
    open(t.dataset.leadContext || '', t);
  });
  (window as any).buttonOpenLead = open;
  if (location.hash === '#lead') open('');
}
