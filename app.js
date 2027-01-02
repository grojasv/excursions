// Excursions: the core (storage, languages, data, router, mascot lines), on the RV Labs kit (kit/, docs/KIT.md):
// the kit does the shared parts (languages, footer, install, What's new, updates, backup, costumes, secrets), this file the app's own.
// No build step. Feature screens live in their own files and register themselves on window.App:
//   App.routes[name] = { render(arg), tab }   a screen at #/name or #/name/arg
//   App.acts[name] = (el, event) => …         a tap on any element with data-act="name"
//   App.tabs.push({ id, hash, icon, label })  a button in the bottom nav (shown from 2 tabs)
//   App.need('file', fallback)                a data/file.json to load before the first render
//   Object.assign(App.T, { key: { es, ca, en } })  strings
window.App = (() => {
  const VERSION = '0.9.0'; // keep in sync with CHANGELOG.md and CACHE in sw.js (scripts/validate.mjs checks)
  // The names below come from app.json (node kit/tools/app-json.mjs checks that they agree, and --write sets them).
  const ID = 'excursions'; // the repo name: intro key, cache name, URL
  const STORE = 'excursions'; // the storage prefix: the repo name too, unless an older app keeps its own
  const NAME = 'Excursions';
  const LANGS = ['es', 'ca', 'en'];
  Kit.config({ id: ID, name: NAME, version: VERSION, prefix: STORE });

  const T = {
    tabHome: { es: 'Inicio', ca: 'Inici', en: 'Home' },
    mute: { es: 'Sonido', ca: 'So', en: 'Sound' },
    mascotLabel: { es: 'Sargui, la lagartija balear', ca: 'Sargui, la sargantana', en: 'Sargui, the Balearic lizard' },
    hello: { es: '¡Hola! Soy Sargui. ¿Vamos de excursión?', ca: 'Hola! Sóc en Sargui. Anam d’excursió?', en: 'Hi! I am Sargui. Ready for a walk?' },
    voiceCredit: {
      es: 'La voz de Sargui está hecha con ordenador: no lee ninguna persona. Es una voz inventada con Qwen3-TTS (Alibaba), y habla con Chatterbox (Resemble AI). El catalán es de F5-CaTTS (Barcelona Supercomputing Center) y parte de una voz pública de OpenSLR 69 (© 2018, 2019 Google, CC BY-SA 4.0), modificada: esas grabaciones se comparten con la misma licencia.',
      ca: 'La veu d’en Sargui està feta amb ordinador: no hi llegeix cap persona. És una veu inventada amb Qwen3-TTS (Alibaba), i parla amb Chatterbox (Resemble AI). El català és de F5-CaTTS (Barcelona Supercomputing Center) i parteix d’una veu pública d’OpenSLR 69 (© 2018, 2019 Google, CC BY-SA 4.0), modificada: aquestes gravacions es comparteixen amb la mateixa llicència.',
      en: 'Sargui’s voice is made by a computer: nobody is reading. It is a voice invented with Qwen3-TTS (Alibaba), and it speaks with Chatterbox (Resemble AI). The Catalan comes from F5-CaTTS (Barcelona Supercomputing Center) and is based on a public voice from OpenSLR 69 (© 2018, 2019 Google, CC BY-SA 4.0), modified: those recordings are shared under the same licence.'
    },
    updated: { es: '¡Nueva versión {v}! Mira las novedades.', ca: 'Versió nova {v}! Mira les novetats.', en: 'New version {v}! Have a look at what’s new.' },
  };

  // ---------- storage and languages (the kit: one prefix; the saved choice, else the phone's languages, else English) ----------
  const store = Kit.store(STORE);
  const L = Kit.i18n({ langs: LANGS, store, strings: T });
  const t = L.t;
  const fill = Kit.fill;
  const esc = Kit.esc;
  const $ = (id) => document.getElementById(id);
  const view = $('view'), foot = $('foot'), nav = $('nav'), toastEl = $('toast');
  const dateFmt = (iso) => new Intl.DateTimeFormat(Kit.locale(L.lang), { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(`${iso}T12:00`));
  const calm = Kit.calm;

  // ---------- data: data/<name>.json, loaded once before the first render ----------
  const data = {};
  const wanted = { lines: {}, news: [] };
  const need = (name, fallback) => { wanted[name] = fallback; };
  let news = Kit.news.create({ items: [], store }); // What's new: filled once data/news.json is in

  // ---------- the mascot: lines, bubble, toast, voice ----------
  const mascot = (pose) => (window.Mascot ? window.Mascot.svg(pose) : '');
  const lastLine = {};
  // A random line from data/lines.json, never the same one twice in a row. Falls back to T[key].
  function line(key, vars) {
    const pool = data.lines?.[key]?.[L.lang] || data.lines?.[key]?.es;
    if (!pool?.length) return t(key, vars);
    let i = Math.floor(Math.random() * pool.length);
    if (pool.length > 1 && i === lastLine[key]) i = (i + 1) % pool.length;
    lastLine[key] = i;
    return fill(pool[i], vars);
  }
  let toastTimer = 0;
  function toast(text, { pose = 'cheer', ms = 4200 } = {}) {
    toastEl.innerHTML = `<span class="toast-head">${window.Mascot ? window.Mascot.head(pose) : ''}</span><span>${esc(text)}</span>`;
    toastEl.hidden = false;
    toastEl.classList.remove('show'); void toastEl.offsetWidth; toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toastEl.hidden = true; }, ms);
  }
  // Shows a line: in the hub's bubble when it is on screen, else in a toast. Spoken unless quiet.
  function show(text, { quiet = false, pose } = {}) {
    const bubble = $('bubble');
    if (bubble) {
      bubble.textContent = text;
      bubble.classList.remove('pop'); void bubble.offsetWidth; bubble.classList.add('pop');
      if (pose && $('heroMascot')) $('heroMascot').innerHTML = mascot(pose);
    } else toast(text, { pose });
    if (!quiet) window.Sound?.speak(text, L.lang);
    return text;
  }
  // The mascot says a line from data/lines.json.
  const say = (key, vars, opts) => show(line(key, vars), opts);
  Kit.config({ say: (text) => show(text, { pose: 'cheer' }), toast: (text) => toast(text) }); // the kit speaks through Sargui

  // ---------- routes, actions, tabs ----------
  const routes = {}, acts = {}; // routes.home is the island (island.js)
  const tabs = [{ id: 'home', hash: '#/', icon: '🏠', label: 'tabHome' }];
  const go = (hash) => { if (location.hash === hash) route(); else location.hash = hash; };

  acts.mascot = (el) => {
    el.classList.remove('wiggle'); void el.offsetWidth; el.classList.add('wiggle');
    window.Sound?.play('jingle'); // Sargui's own jingle (app.json "sound"); his line waits for it to end
    say('poke');
  };
  acts.shareApp = () => Kit.shareApp();
  acts.mute = () => {
    window.Sound?.setMuted(!window.Sound.muted);
    renderMute();
    if (current === 'sounds') route(); // the sounds page says when sound is off
    window.Sound?.play('notice'); // only heard when the tap switched the sound on
  };
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act]');
    if (el && acts[el.dataset.act]) acts[el.dataset.act](el, e);
  });

  let revision = 0, current = '';
  function route() {
    if (!loaded) return;
    const [, name = 'home', arg] = location.hash.match(/^#\/([\w-]+)(?:\/(.+))?$/) || [];
    const r = routes[name] || routes.home;
    current = routes[name] ? name : 'home';
    document.body.dataset.route = current;
    toastEl.hidden = true;
    if (Kit.update.apply()) return; // a new version arrived while the app was busy: it reloads now
    const renderId = ++revision;
    const active = () => revision === renderId;
    Promise.resolve(r.render(arg ? decodeURIComponent(arg) : undefined, active)).catch(() => {
      if (active()) view.textContent = t('storageError');
    });
    renderNav(r.tab);
    window.scrollTo(0, 0);
  }
  function renderNav(active) {
    nav.hidden = tabs.length < 2;
    nav.innerHTML = tabs.map((x) => `<a href="${x.hash}" class="${x.id === active ? 'active' : ''}"${x.id === active ? ' aria-current="page"' : ''}><span aria-hidden="true">${x.icon}</span>${esc(t(x.label))}</a>`).join('');
  }

  // ---------- What's new (data/news.json, for players) and the changelog (CHANGELOG.md, technical): the kit draws both ----------
  routes.news = { tab: 'home', render() { news.page(view); footer.render(); } };
  routes.changelog = { tab: 'home', render() { Kit.news.changelog(view); } };

  // ---------- shell: footer (version, What's new, More, RV Labs, install), mute, language ----------
  const footer = Kit.footer.mount(foot, { name: NAME, version: VERSION, news: { href: '#/news', unseen: () => news.unseen() } });
  // The credit of the recorded voice, under the kit's voice picker (speech/LICENSE.md).
  const sources = { 'F5-CaTTS': 'https://huggingface.co/BSC-LT/F5-CaTTS', 'OpenSLR 69': 'https://www.openslr.org/69/', 'CC BY-SA 4.0': 'https://creativecommons.org/licenses/by-sa/4.0/' };
  Kit.more.add({ id: 'voice-credit', order: 21, render(box) {
    box.innerHTML = `<small>${Object.entries(sources).reduce((text, [name, url]) => text.replace(name, `<a href="${url}" target="_blank" rel="noopener">${name}</a>`), t('voiceCredit'))}</small>`;
  } });
  // The island has no footer: its share button is up here (style.css hides it on every other page).
  $('shareBtn').innerHTML = '<svg class="symbol" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M8.6 10.7l6.8-3.9M8.6 13.3l6.8 3.9"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="5.5" r="3"/><circle cx="18" cy="18.5" r="3"/></svg>';
  const renderShare = () => $('shareBtn').setAttribute('aria-label', Kit.t('saShare'));
  function renderMute() {
    const b = $('muteBtn'), m = window.Sound?.muted;
    b.innerHTML = `<svg class="symbol" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M3 9v6h4l6 5V4L7 9Z${m ? 'M17 9l5 6m0-6-5 6' : 'M17 8q3 4 0 8M20 5q5 7 0 14'}"/></svg>`;
    b.setAttribute('aria-label', t('mute'));
    b.setAttribute('aria-pressed', m ? 'false' : 'true'); // the button says "Sound": pressed while the sound is on
  }
  L.switcher(document.querySelector('.langs')); // the kit builds the switch: CA · ES · EN, its size and tap areas
  // Sargui's own lines, recorded, come down once the page has settled; a walk's stories when its page is opened (walks.js).
  const keepLines = () => setTimeout(() => window.Sound?.keep(Object.values(data.lines || {}).flatMap((x) => x[L.lang] || []), L.lang), 2500);
  L.onChange(() => { renderShare(); renderMute(); route(); keepLines(); }); // the footer redraws itself on a language change
  window.addEventListener('hashchange', () => { document.querySelector('dialog.kit-sheet')?.close(); route(); }); // Back leaves no sheet open

  // ---------- updates: the kit checks on return and reloads once, never while busy (App.busy) ----------
  Kit.update.start();

  let loaded = false;
  const get = (name, d) => fetch(`data/${name}.json`, { cache: 'no-cache' }).then((r) => { if (!r.ok) throw new Error(name); return r.json(); }).catch(() => d);
  // Runs after every script has registered its routes, tabs and data.
  window.addEventListener('DOMContentLoaded', () => {
    const names = Object.keys(wanted);
    Promise.all(names.map((n) => get(n, wanted[n]))).then((all) => {
      names.forEach((n, i) => { data[n] = all[i]; });
      news = Kit.news.create({ items: data.news, store }); // a first visit counts everything as seen
      footer.render(); // the dot for unseen news
      loaded = true;
      L.set(L.lang);
      if (Kit.update.justUpdated({ version: VERSION, store })) setTimeout(() => say('updated', { v: VERSION }, { quiet: true, pose: 'cheer' }), Kit.intro.on ? 2400 : 600);
    });
  });

  return {
    VERSION, ID, STORE, NAME, LANGS, T, t, esc, $, view, store, data, need, mascot, line, say, show, toast, calm,
    routes, acts, tabs, go, route, dateFmt, busy: (on, who) => Kit.update.busy(on, who),
    get lang() { return L.lang; },
  };
})();
