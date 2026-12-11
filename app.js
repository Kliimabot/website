/* Kliimabot website: language, chapter rail, 3D scene start, contact form. Plain JS, no build step. */
{
  const root = document.querySelector('.kb');
  const $ = (s) => document.querySelector(s);
  const NAMES = {
    et: ['Ülevaade', 'Ühes vaates', 'Küte', 'Päikesepark', 'Ventilatsioon', 'Soe vesi', 'Lekkehoiatus', 'Häired ja tellimused'],
    en: ['Overview', 'One view', 'Heating', 'Solar', 'Ventilation', 'Hot water', 'Leak warning', 'Alarms and orders']
  };
  const CONTACT = 'info@kliimabot.com';

  /* Context the scene code expects as `this` (see scene.js). */
  const ctx = {
    root: root, mx: 0, sCur: 0, raf: 0, renderer: null,
    state: { mode: 'apt', step: 0 },
    setState(o) { Object.assign(this.state, o); if ('step' in o) paintRail(); }
  };

  /* Language: the visitor's own choice if saved, else the browser's display language
     (Estonian for et, English for everything else until more languages exist). */
  const fromBrowser = () => {
    const list = (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || '']);
    return String(list[0] || '').toLowerCase().startsWith('et') ? 'et' : 'en';
  };
  let lang = fromBrowser();
  try { const l = localStorage.getItem('kb-lang'); if (l === 'en' || l === 'et') lang = l; } catch (e) {}

  function setLang(l, save) {
    lang = l;
    root.classList.toggle('en', l === 'en');
    document.documentElement.lang = l;
    for (const b of document.querySelectorAll('[data-lang]')) b.setAttribute('aria-pressed', String(b.dataset.lang === l));
    if (save) try { localStorage.setItem('kb-lang', l); } catch (e) {}
    paintRail();
  }

  /* Chapter rail: one button per chapter, the current one drawn long. */
  const rail = $('.dots');
  NAMES.et.forEach((_, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'dot';
    b.addEventListener('click', () => goTo(i));
    b.append(document.createElement('span'));
    rail.append(b);
  });
  function paintRail() {
    const step = ctx.state.step || 0;
    rail.querySelectorAll('button').forEach((b, i) => {
      b.setAttribute('aria-label', NAMES[lang][i]);
      b.classList.toggle('on', i === step);
      if (i === step) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
    });
    $('#stepNum').textContent = '0' + step;
    $('#stepName').textContent = NAMES[lang][step] || '';
  }
  function goTo(i) {
    const el = document.querySelectorAll('[data-sec]')[i];
    if (!el) return;
    window.scrollTo({ top: window.scrollY + el.getBoundingClientRect().top, behavior: 'smooth' });
  }

  for (const b of document.querySelectorAll('[data-lang]')) b.addEventListener('click', () => setLang(b.dataset.lang, true));
  window.addEventListener('pointermove', (e) => { ctx.mx = (e.clientX / (window.innerWidth || 1)) * 2 - 1; }, { passive: true });
  setLang(lang, false);

  /* Start the scene once three.js has loaded; the page reads fine without it. */
  (function boot(tries) {
    const T = window.THREE, canvas = root.querySelector('canvas[data-kb]');
    if (!T || !canvas) { if (tries < 60) setTimeout(() => boot(tries + 1), 150); return; }
    try { window.kbInitScene.call(ctx, T, canvas); } catch (err) { console.warn('Kliimabot 3D', err); }
  })(0);

  /* Contact form: until the site has its own endpoint, it opens an email to Kliimabot OÜ. */
  const form = $('#qf'), err = $('#qerr'), done = $('#qdone');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const en = lang === 'en';
    const fd = new FormData(form), g = (k) => String(fd.get(k) || '').trim();
    const fail = (et, eng) => { err.textContent = en ? eng : et; err.hidden = false; };
    err.hidden = true;
    if (!g('name') || !g('email')) return fail('Palun kirjutage oma nimi ja e-post.', 'Please give your name and email.');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(g('email'))) return fail('Palun kontrollige e-posti aadressi.', 'Please check the email address.');
    if (fd.get('consent') !== 'yes') return fail('Palun kinnitage, et võime Teiega ühendust võtta.', 'Please confirm we may contact you.');
    const role = form.querySelector('[name=role] option:checked');
    const lines = [
      'Nimi: ' + g('name'), 'E-post: ' + g('email'), 'Telefon: ' + (g('phone') || '-'),
      'Roll: ' + (role ? role.textContent : '-'), 'Hoone aadress: ' + (g('addr') || '-'),
      'Sõnum: ' + (g('note') || '-'), 'Keel: ' + lang.toUpperCase(), 'Nõusolek: jah'
    ];
    const href = 'mailto:' + CONTACT + '?subject=' + encodeURIComponent('Kliimabot: päring – ' + g('name')) + '&body=' + encodeURIComponent(lines.join('\n'));
    $('#qmail').href = href;
    form.hidden = true; done.hidden = false;
    try { window.location.href = href; } catch (x) {}
  });
  $('#qagain').addEventListener('click', () => { form.hidden = false; done.hidden = true; });

  /* A button for one kind of reader opens the form with that role picked. */
  document.querySelectorAll('a[data-role]').forEach((a) => a.addEventListener('click', () => {
    const sel = form.querySelector('[name=role]');
    sel.value = a.dataset.role; form.hidden = false; done.hidden = true;
  }));
}
