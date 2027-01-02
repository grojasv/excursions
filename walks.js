// The walks: their list, their pages (the guide and each stop) and their stamps.
// To add one: write data/<id>.json and its photos (SPEC.md, "How to add a walk"), add it to LIST and its JSON to SHELL in sw.js.
(() => {
  const { T, t, view, acts, routes, go, $, esc, store } = App;
  const tr = (es, ca, en) => ({ es, ca, en });

  // `soon`: not ready yet. The island shows three dots there and its card says "Aviat"; there is no JSON to load.
  // When the guide is written, delete `soon` (its name, town and place then come from the JSON).
  const LIST = [
    { id: 'ufanes' },
    { id: 'sa-roca' },
    { id: 'punta-amer' },
    { id: 'mondrago' },
    { id: 'dragonera' },
    { id: 'cuber' },
    { id: 'es-trenc' },
    { id: 'boquer' },
    { id: 'freu' },
    { id: 'cura' },
    { id: 'gracia' },
  ];
  for (const w of LIST) if (!w.soon) App.need(w.id, null);

  Object.assign(T, {
    easy: tr('Fácil', 'Fàcil', 'Easy'),
    medium: tr('Media', 'Mitjana', 'Medium'),
    or: tr('{a} o {b}', '{a} o {b}', '{a} or {b}'),
    pick: tr('Elegid la ruta', 'Triau la ruta', 'Choose your route'),
    send: tr('Compartir', 'Comparteix', 'Share'),
    invite: tr('¿Quién se apunta?', 'Qui s’hi apunta?', 'Who’s in?'),
    walks: tr('Excursiones', 'Excursions', 'Walks'),
    someWalk: tr('Excursión', 'Excursió', 'Walk'),
    lookGuide: tr('Mirad la guía', 'Mirau la guia', 'Look at the guide'),
    late: tr('¡Queremos el sello!', 'Volem el segell!', 'We want our stamp!'),
    finish: tr('¡Hemos terminado!', 'Hem acabat!', 'We’ve finished!'),
    listen: tr('Escuchad la historia', 'Escoltau la història', 'Listen to the story'),
    answer: tr('Respuesta', 'Resposta', 'Answer'),
    begin: tr('¡Empezamos!', 'Començam!', 'Let’s start!'),
    maps: tr('Cómo llegar', 'Com arribar-hi', 'Get there'),
    steps: tr('Paradas', 'Aturades', 'Stops'),
    stop: tr('Parada {n} de {all}', 'Aturada {n} de {all}', 'Stop {n} of {all}'),
    arrive: tr('En coche, hasta', 'Amb cotxe, fins a', 'By car, to'),
    start: tr('Inicio a pie', 'Inici a peu', 'Start on foot'),
    careful: tr('Atención', 'Alerta', 'Take care'),
    source: tr('Guía oficial', 'Guia oficial', 'Official guide'),
    next: tr('Siguiente', 'Següent', 'Next'),
    prev: tr('Anterior', 'Anterior', 'Previous'),
    album: tr('Fotos', 'Fotos', 'Photos'),
    trailMap: tr('Mapa de la ruta', 'Mapa de la ruta', 'Trail map'),
    closeGuide: tr('Cerrar', 'Tanca', 'Close'),
    zoom: tr('Ampliar', 'Amplia', 'Zoom in'),
    fit: tr('Ajustar', 'Ajusta', 'Fit'),
    dry: tr('Época seca', 'Temps sec', 'Dry weather'),
    rain: tr('Lluvia intensa', 'Pluja intensa', 'Heavy rain'),
    discovery: tr('Descubre con Sargui', 'Descobreix amb en Sargui', 'Explore with Sargui'),
    guideSource: tr('Fuente', 'Font', 'Source'),
    offline: tr('Disponible sin conexión', 'Disponible sense connexió', 'Available offline'),
    storing: tr('Guardamos las fotos para usarlas sin conexión…', 'Desam les fotos per tenir-les sense connexió…', 'Saving the photos for offline use…'),
    notStored: tr(
      'Las fotos aún no están guardadas. Abrid esta página con conexión antes de salir.',
      'Les fotos encara no estan desades. Obriu aquesta pàgina amb connexió abans de sortir.',
      'The photos are not saved yet. Open this page with a connection before you leave.',
    ),
  });

  // ---------- small pieces every page uses ----------
  const paths = {
    walks: 'M2 19 10 5l4 7 3-5 5 12ZM7 11l3 2 3-2',
    book: 'M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15',
    pin: 'M19 10q0 5-7 12Q5 15 5 10a7 7 0 1 1 14 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
    photo: 'M2 7h5l2-3h6l2 3h5v13H2ZM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
    draw: 'm3 21 5-1L21 7l-4-4L4 16ZM14 6l4 4',
    clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2',
    sound: 'M3 9v6h4l6 5V4L7 9ZM17 8q3 4 0 8M20 5q5 7 0 14',
    send: 'M8.6 10.7l6.8-3.9M8.6 13.3l6.8 3.9M9 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0M21 5.5a3 3 0 1 1-6 0 3 3 0 1 1 6 0M21 18.5a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
    left: 'M20 12H4m7-7-7 7 7 7',
    right: 'M4 12h16m-7-7 7 7-7 7',
  };
  const icon = (k) =>
    `<svg class="symbol" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${paths[k]}"/></svg>`;
  const back = (url, label) => `<a class="back" href="#/${url}">← ${label}</a>`;
  const link = (url, label, cls = '') => `<a class="btn ${cls}" href="#/${url}">${label}</a>`;
  const button = (key, cls = '') =>
    `<button type="button" class="btn ${cls}" data-act="${key}">${paths[key] ? icon(key) : ''}${t(key)}</button>`;
  const place = (name) => `<span class="place">${icon('pin')}${name}</span>`;

  // ---------- one walk ----------
  const byId = (id) => LIST.find((w) => w.id === id);
  const guide = (id) => (byId(id)?.soon ? null : App.data[id]) || null; // the whole guide, or null while it is not ready
  // What a stamp or a page of the scrapbook needs, also for a walk this version does not know (a copy from a newer one).
  const about = (id) => guide(id) || { id, name: t('someWalk'), town: 'Mallorca', ...byId(id)?.soon };

  // Family time: "40–60" → "40–60 min"; from two hours on, in hours: "120–150" → "2–2,5 h".
  function time(w) {
    const n = String(w.minutes).split('–').map(Number);
    if (n.at(-1) < 120) return `${w.minutes} min`;
    const hours = n.map((m) => (Math.round(m / 30) / 2).toLocaleString(App.lang));
    return `${[...new Set(hours)].join('–')} h`;
  }
  const km = (w) => `${w.km.toLocaleString(App.lang)} km`;
  const stats = (w) => `<div class="stats">${icon('walks')} ${km(w)} <i></i>${icon('clock')} ${time(w)} <i></i>${t(w.level)}</div>`;

  // ---------- a walk with more than one route (`ways`) ----------
  // The walk itself is the long one. A route says only what is different: its length, its stops, perhaps where it starts.
  // `on(w, 'short')` is the same walk seen along that route, and `w.way` is then its id. The stamp is the same on all of them.
  function on(w, id) {
    const way = w.ways?.find((x) => x.id === id);
    if (!way) return w;
    const steps = way.steps.map(([step, title, how]) => {
      const same = w.steps.find(([x]) => x === step);
      return [step, title || same[1], how || same[2]];
    });
    return { ...w, ...way, steps, id: w.id, name: w.name, wayName: way.name, way: id };
  }
  const address = (w) => [w.id, w.way].filter(Boolean).join('/');
  // The route each walk was last seen on, and the stop: the island's card and "Keep walking" go back there. An address always wins.
  const trail = (id) => store.get('trail')?.[id] || {};
  const follow = (w, stop = 0) => store.set('trail', { ...store.get('trail'), [w.id]: { way: w.way, stop } });
  const chosen = (id) => on(guide(id) || { id }, trail(id).way);
  // The stop that comes after the stamp, or the later one they have already reached; nothing after the last.
  function resume(id) {
    const w = chosen(id),
      { stop = 0 } = trail(id),
      next = Math.max(w.steps?.findIndex(([x]) => x === w.stamp) + 2, stop);
    return w.steps?.[next - 1] && stop < w.steps.length ? `step/${address(w)}/${next}` : null;
  }
  const line = (w) => `${km(w)} · ${time(w)} · ${t(w.level)}`;
  // Short first, with the name each has on the page. A walk seen along one route is only that one.
  const routesIn = (w) => (w.way || !w.ways ? [w] : [...w.ways, { ...w, name: w.wayName }].sort((a, b) => a.km - b.km));
  // For the island's card: "1 o 5,3 km · 0,5–3,5 h · Fàcil o mitjana".
  function facts(w) {
    const all = routesIn(w),
      mins = all.flatMap((x) => x.minutes.split('–').map(Number)).sort((a, b) => a - b),
      either = (list) => ((list = [...new Set(list)]).length > 1 ? t('or', { a: list[0], b: list.at(-1) }) : list[0]);
    const levels = ['easy', 'medium'].filter((l) => all.some((x) => x.level === l)).map((l, i) => (i ? t(l).toLocaleLowerCase() : t(l)));
    return [`${either(all.map((x) => x.km.toLocaleString(App.lang)))} km`, time({ minutes: all.length > 1 ? `${mins[0]}–${mins.at(-1)}` : w.minutes }), either(levels)].join(' · ');
  }
  const routesOf = (w) => `<section class="ways" role="group" aria-labelledby="pick"><h2 id="pick">${t('pick')}</h2>${routesIn(guide(w.id))
    .map((x) => {
      const id = x.wayName ? '' : x.id; // the long one is the walk itself
      return `<button type="button" data-act="way" data-walk="${w.id}" data-way="${id}" aria-pressed="${id === (w.way || '')}"><strong>${t(x.name)}</strong><span>${km(x)} · ${time(x)}</span><em class="${x.level}">${t(x.level)}</em></button>`;
    })
    .join('')}</section>`;
  // Another route: the same page, without moving it under the finger, and no extra step for Back.
  let picked = ''; // the walk whose route they have tapped: then only that route is sent
  acts.way = (el) => {
    const { walk, way } = el.dataset,
      y = scrollY;
    picked = walk;
    history.replaceState(null, '', `#/walk/${walk}${way ? `/${way}` : ''}`);
    App.route();
    scrollTo(0, y);
    view.querySelector(`.ways [data-way="${way}"]`)?.focus({ preventScroll: true });
  };

  // ---------- send a walk to the group ----------
  // The link is a small page of its own, w/<id>/<language>.html or w/<id>/<route>/<language>.html (scripts/cards.mjs makes them):
  // chats read from it the walk's photo and facts, and it opens the guide. A route chosen here travels with it.
  const card = (w) => ({ title: `${w.name} · ${w.town}`, text: `${w.way ? `${t(w.wayName)}: ` : ''}${routesIn(w).map(line).join(' / ')}. ${t(w.tagline)}` });
  const words = (x) => (typeof x === 'string' ? x : t(x)); // a place: only its name, or a text in three languages
  acts.send = (el) => {
    const w = on(guide(el.dataset.walk), el.dataset.way),
      routes = picked === w.id ? [w] : routesIn(w);
    const which = routes.length > 1 ? `:\n${routes.map((x) => `• ${t(x.name)}: ${line(x)}`).join('\n')}\n` : `${w.ways ? ` (${t(w.wayName)})` : ''}. ${line(w)}.\n📍 ${words(w.arrival)}\n`;
    Kit.shareApp({
      name: w.name,
      text: `${t('invite')} ${w.name}, ${w.town}${which}`,
      url: Kit.url(`w/${address(w)}/${App.lang}.html`),
    });
  };

  // ---------- photos ----------
  const imagePath = (w, id) => `data/${w.id}/${id}.jpg`;
  // A tall photo is cut to a low one: `focus` says which part to keep, from 0 (the top) to 100.
  const focus = (w, id) => (w.images[id].focus != null ? ` style="object-position:50% ${w.images[id].focus}%"` : '');
  const picture = (w, id) => `<img loading="lazy"${focus(w, id)} src="${imagePath(w, id)}" alt="${esc(t(w.images[id].title))}" onerror="this.remove()">`;
  const album = (w) => [...new Set(Object.values(w.guide).flatMap((g) => (g.extra ? [g.photo, g.extra] : [g.photo])))];
  const openImage = (w, id, body, cls = '') =>
    `<button type="button" class="open-image ${cls}" data-act="inspect" data-walk="${w.id}" data-image="${id}">${body}</button>`;
  const credit = (i) => [i.credit, i.licence].filter(Boolean).join(' · ');
  const fieldPhoto = (w, id, label = '⤢') => `<figure class="field-photo">
    ${openImage(w, id, `${picture(w, id)}<span>${label}</span>`)}
    <figcaption>${t(w.images[id].title)} · ${credit(w.images[id])}</figcaption></figure>`;
  const guideTools = (w) =>
    `<div class="guide-tools">${w.images.map ? openImage(w, w.map || 'map', icon('walks') + t('trailMap')) : ''}${openImage(w, album(w)[0], `${icon('photo')}${t('album')} (${album(w).length})`)}</div>`;
  const outside = (url, text) => `<a href="${esc(url)}" target="_blank" rel="noopener">${text} ↗</a>`;
  const attribution = (w) => `<small class="attribution">${t('guideSource')} · ${outside(w.source, w.sourceName)}</small>`;

  acts.inspect = (el) => {
    const w = guide(el.dataset.walk);
    const ids = album(w).includes(el.dataset.image) ? album(w) : [el.dataset.image];
    let index = ids.indexOf(el.dataset.image);
    const dialog = document.createElement('dialog');
    dialog.className = 'viewer';
    dialog.setAttribute('aria-labelledby', 'image-title');
    dialog.innerHTML = `<header><strong id="image-title"></strong><button type="button" class="dismiss" aria-label="${t('closeGuide')}">×</button></header>
      <div class="frame" tabindex="0">${ids.map((id) => `<div class="slide">${picture(w, id).replace('loading="lazy"', '')}</div>`).join('')}</div><small class="credit"></small>
      <div class="viewer-actions">${ids.length > 1 ? `<button type="button" aria-label="${t('prev')}">←</button><span aria-live="polite"></span><button type="button" aria-label="${t('next')}">→</button>` : ''}
      <button type="button" class="zoom"></button></div>`;
    const frame = dialog.querySelector('.frame'),
      slides = [...frame.children],
      zoom = dialog.querySelector('.zoom');
    // The photos are side by side: a finger moves the strip (scroll snap, style.css) and the words follow the photo it stops at.
    const step = () => (slides[1] ? slides[1].offsetLeft - slides[0].offsetLeft : 1);
    function words() {
      const item = w.images[ids[index]];
      frame.classList.toggle('first', !index);
      dialog.querySelector('strong').textContent = t(item.title);
      zoom.textContent = t('zoom');
      dialog.querySelector('.credit').innerHTML = `${credit(item)} · ${outside(item.source || w.source, t('guideSource'))}`;
      if (ids.length > 1) dialog.querySelector('[aria-live]').textContent = `${index + 1} / ${ids.length}`;
    }
    function display(delta = 0) {
      slides[index].classList.remove('enlarged');
      index = (index + delta + ids.length) % ids.length;
      frame.scrollLeft = index * step();
      words();
    }
    frame.onscroll = () => {
      if (!dialog.open) return; // closing moves the strip too, when it has no width any more
      const at = Math.max(0, Math.min(ids.length - 1, Math.round(frame.scrollLeft / step())));
      if (at === index) return;
      index = at;
      words();
    };
    zoom.onclick = () => {
      const slide = slides[index];
      zoom.textContent = t(slide.classList.toggle('enlarged') ? 'fit' : 'zoom');
      frame.scrollLeft = index * step();
      slide.scrollTo((slide.scrollWidth - slide.clientWidth) / 2, (slide.scrollHeight - slide.clientHeight) / 2);
    };
    frame.onclick = () => zoom.click();
    if (ids.length > 1) {
      const [prev, next] = dialog.querySelectorAll('.viewer-actions button');
      prev.onclick = () => display(-1);
      next.onclick = () => display(1);
    }
    dialog.onkeydown = (e) => {
      const [x, y] = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }[e.key] || [0, 0];
      const large = slides[index].classList.contains('enlarged');
      if (!x && !(y && large)) return;
      e.preventDefault(); // or the strip would move by itself too
      if (large) slides[index].scrollBy(x * 60, y * 60);
      else if (ids.length > 1) display(x);
    };
    dialog.querySelector('.dismiss').onclick = () => dialog.close();
    // The phone's Back closes the photo and stays on the page: an open photo is one more entry of the history.
    const away = () => dialog.close();
    dialog.onclose = () => {
      removeEventListener('popstate', away);
      if (history.state?.photo) history.back();
      dialog.remove();
    };
    view.append(dialog);
    dialog.showModal();
    display();
    history.pushState({ photo: true }, '');
    addEventListener('popstate', away);
  };

  // ---------- a walk's photos stay on the phone once its page has been opened (sw.js keeps this cache across versions) ----------
  async function keepPhotos(w, active, stories) {
    const say = (key) => {
      if (active() && $('offline')) $('offline').textContent = (key === 'offline' ? '✓ ' : '') + t(key);
    };
    if (!window.caches || !navigator.serviceWorker) return;
    try {
      const cache = await caches.open(`${App.ID}-photos`);
      const missing = [];
      for (const id of Object.keys(w.images)) if (!(await cache.match(imagePath(w, id)))) missing.push(imagePath(w, id));
      if (missing.length) say('storing');
      for (const url of missing) {
        const res = await fetch(url);
        if (!res.ok) throw Error(url);
        await cache.put(url, res);
      }
      await navigator.serviceWorker.ready; // the app itself is stored too
      await stories; // Sargui's recordings of this walk; if they do not come, the phone's voice reads
      say('offline');
    } catch {
      say('notStored');
    }
  }

  // ---------- the walk's page ----------
  const claimButton = (w, cls = '', late = false) =>
    `<button type="button" class="btn ${cls}" data-act="claim" data-walk="${w.id}">${late ? t('late') : t(w.claim)}</button>`;
  // Today's visit to a walk, once its stamp is won: the walk then ends with "We've finished!", not with the stamp again.
  const wonToday = async (id) => {
    const visits = await Journal.all().catch(() => []);
    return visits.find((v) => v.walk === id && v.date === App.today());
  };
  // A phone number in a text can be tapped.
  const phones = (text) => text.replace(/(?:\+34 )?\d{3} \d{2} \d{2} \d{2}/g, (n) => `<a href="tel:${n.startsWith('+') ? '' : '+34'}${n.replace(/ /g, '')}">${n}</a>`);
  // A walk that is not ready, or that nobody knows, opens on the island.
  function open(id, way) {
    const w = guide(id);
    if (!w) {
      if (byId(id)) store.set('place', id);
      go('#/');
    }
    return w && on(w, way);
  }
  routes.walk = {
    tab: 'home',
    render(arg = 'ufanes', active) {
      const [id, way] = arg.split('/');
      const w = open(id, way);
      if (!w) return;
      if (trail(id).way !== w.way) follow(w);
      const fact = (key, text) => `<p><strong>${t(key)}</strong> · ${text}</p>`;
      view.innerHTML = `<div class="where">${back('', t('walks'))}<button type="button" class="send" data-act="send" data-walk="${w.id}" data-way="${w.way || ''}">${icon('send')}${t('send')}</button></div>
        <h1>${w.name}</h1>${place(w.town)}
        ${fieldPhoto(w, w.cover, `${icon('photo')} ${album(w).length} ${t('album').toLocaleLowerCase()}`)}
        ${w.ways ? routesOf(w) : stats(w)}${w.closed ? `<p class="closed">${t(w.closed)}</p>` : ''}<p class="lead">${t(w.tagline)}</p>
        <section class="paper"><p>${t(w.loop)}</p>${fact('arrive', words(w.arrival))}${fact('start', words(w.entrance))}<p>${phones(t(w.access))}</p>
        ${w.season ? `<p>${t(w.season)}</p>` : ''}<p class="careful"><strong>${t('careful')}</strong> · ${t(w.warning)}</p></section>
        ${guideTools(w)}
        <h2>${t('steps')}</h2>
        <ol class="stops">${w.steps
          .map(
            ([step, title], i) => `<li><a href="#/step/${address(w)}/${i + 1}"><img class="stop-thumb" loading="lazy" alt=""${focus(w, w.guide[step].photo)} src="${imagePath(w, w.guide[step].photo)}">
          <div>${t(title)}<small>${t(w.guide[step].title)}</small></div>${step === w.stamp ? stamp(w.id) : ''}<span>›</span></a></li>`,
          )
          .join('')}</ol>
        ${claimButton(w, 'ghost')}${attribution(w)}<p id="offline" role="status"></p>
        <div class="bar"><a class="btn ghost" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=${w.pin.join('%2C')}&travelmode=driving">${t('maps')}</a>${link(`step/${address(w)}/1`, t(w.closed ? 'lookGuide' : 'begin'), w.closed ? 'ghost' : '')}</div>`;
      keepPhotos(w, active, Sound.keep(Object.values(w.guide).map(told), App.lang).catch(() => 0));
    },
  };

  // ---------- one stop: where to go, then what to discover. The bar at the bottom always has the way on ----------
  const waterState = (w, id) =>
    `${openImage(w, id, picture(w, id), 'diagram')}<small>${credit(w.images[id])}</small><p>${t(w.water[id])}</p>`;
  acts.weather = (el) => {
    view.querySelectorAll('[data-act=weather]').forEach((b) => b.setAttribute('aria-pressed', b === el));
    $('aquifer').innerHTML = waterState(guide(el.dataset.walk), el.dataset.weather);
  };
  function discover(w, id) {
    const g = w.guide[id];
    const water =
      w.water && id === w.stamp
        ? `<div class="pair weather">${['dry', 'rain'].map((k) => `<button type="button" class="btn" aria-pressed="${k === 'dry'}" data-act="weather" data-walk="${w.id}" data-weather="${k}">${t(k)}</button>`).join('')}</div>
      <div id="aquifer" aria-live="polite">${waterState(w, 'dry')}</div>`
        : '';
    return `<section class="discovery"><button type="button" class="byline" data-act="listen" data-walk="${w.id}" data-step="${id}" aria-label="${t('listen')}">${Mascot.head('idle')}<span>${t('discovery')}</span>${icon('sound')}</button>
      <h2>${t(g.title)}</h2><p>${t(g.story)}</p>${g.extra ? fieldPhoto(w, g.extra) : ''}${water}<strong>${t(g.prompt)}</strong>${g.answer ? `<details class="answer"><summary>${t('answer')}</summary>${t(g.answer)}</details>` : ''}</section>`;
  }
  // Sargui tells the story, in his recorded voice (speech/phrases.mjs joins the same three texts). A second tap stops it.
  const told = (g) => [g.title, g.story, g.prompt].map((x) => t(x).replace(/([^.!?…])$/, '$1.')).join(' ');
  let telling = false;
  const quiet = () => {
    if (telling) Sound.hush();
    telling = false;
  };
  addEventListener('hashchange', quiet); // the next stop starts in silence
  acts.listen = (el) => {
    if (telling && document.body.classList.contains('talking')) return quiet();
    telling = true;
    if (Sound.muted) acts.mute();
    const g = guide(el.dataset.walk).guide[el.dataset.step];
    Sound.speak(told(g), App.lang);
  };
  routes.step = {
    tab: 'home',
    async render(arg = '', active) {
      const [, id = 'ufanes', way, n] = arg.match(/^(?:([\w-]+)\/(?:([\w-]+)\/)?)?(\d+)$/) || []; // #/step/4 is from when there was one walk
      const w = open(id, way);
      if (!w) return;
      const i = n - 1,
        last = w.steps.length - 1,
        s = w.steps[i];
      if (!s) return go(`#/walk/${address(w)}`);
      follow(w, +n);
      const won = await wonToday(w.id);
      if (!active()) return;
      const arrow = (to, key) => `<a class="btn ghost arrow" href="#/step/${address(w)}/${to + 1}" aria-label="${t(key)}">${icon(to < i ? 'left' : 'right')}</a>`;
      const atStamp = w.steps.findIndex(([x]) => x === w.stamp);
      const main = won && i === last ? link(`visit/${won.id}`, t('finish')) : !won && (i === atStamp || i === last) ? claimButton(w, '', i > atStamp) : link(`step/${address(w)}/${i + 2}`, t('next') + icon('right'));
      view.innerHTML = `<div class="where">${back(`walk/${address(w)}`, w.name)}<span>${t('stop', { n: i + 1, all: last + 1 })}</span></div>
        <div class="dots" aria-hidden="true">${w.steps.map((_, k) => `<i class="${k <= i ? 'on' : ''}"></i>`).join('')}</div>
        ${fieldPhoto(w, w.guide[s[0]].photo)}<h1>${t(s[1])}</h1><p class="instruction">${t(s[2])}</p>
        ${discover(w, s[0])}${!won && i > atStamp && i < last ? claimButton(w, 'ghost', true) : ''}${guideTools(w)}
        <small class="attribution">${t(w.warning)}</small>${attribution(w)}
        <div class="bar">${i ? arrow(i - 1, 'prev') : ''}${main}${!won && i === atStamp && i < last ? arrow(i + 1, 'next') : ''}</div>`;
    },
  };

  // ---------- stamps: the drawings are in stamps.js ----------
  // A walk with no drawing yet gets two mountains.
  const smallMotif = (id) => window.Motifs?.small[id] || '<path d="M6 31 16 13l5 8 3-4 10 14ZM13 19l3 2 2-3"/>';
  const bigMotif = (id) =>
    window.Motifs?.big[id] || `<g transform="translate(66 52) scale(4.2)" fill="none" stroke-width="2" stroke-linejoin="round">${smallMotif(id)}</g>`;
  // The dated impression, for the scrapbook and the postcard. The date only comes with a visit.
  function stamp(id, visit) {
    const w = about(id),
      ink = '#ae4326',
      paper = '#fff8e4',
      date = visit?.date.split('-').reverse().join('.');
    // Independent glyphs let multiple SVG stamps coexist without shared path IDs. A long name gets smaller letters.
    function arc(label, radius, size, step, most, bottom = false) {
      const letters = [...label.toUpperCase()],
        turn = Math.min(step, most / (letters.length - 1));
      return `<g font-size="${((size * turn) / step).toFixed(1)}">${letters
        .map((ch, i) => `<text transform="rotate(${((i - (letters.length - 1) / 2) * turn * (bottom ? -1 : 1)).toFixed(2)} 150 150)" x="150" y="${150 + (bottom ? radius : -radius)}">${esc(ch)}</text>`)
        .join('')}</g>`;
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" class="stamp" viewBox="0 0 300 300" width="900" height="900" role="img" aria-label="${esc(w.name)} ${date || ''}">
    <g transform="rotate(-7 150 150)" stroke="${ink}" fill="${ink}" font-family="Arial,sans-serif" text-anchor="middle" font-weight="900">
      <circle cx="150" cy="150" r="143" fill="${paper}" stroke-width="6"/>
      <circle cx="150" cy="150" r="135" fill="none" stroke-width="2" stroke-dasharray="2 2"/>
      <circle cx="150" cy="150" r="101" fill="none" stroke-width="3"/>
      ${arc(w.name, 107, 24, 9.9, 156)}${arc(w.town, 128, 21, 10.4, 68, true)}
      <path d="M32 137l4 10 10 3-10 4-4 10-4-10-10-4 10-3zM268 137l4 10 10 3-10 4-4 10-4-10-10-4 10-3z" stroke="none"/>
      <g transform="translate(15 14) scale(.9)">${bigMotif(id)}</g>
      <rect x="65" y="198" width="170" height="37" rx="5" fill="${ink}" stroke="${paper}" stroke-width="4"/>
      <text x="150" y="225" font-family="monospace" font-size="23" stroke="none" fill="${paper}">${date || 'MALLORCA'}</text>
    </g></svg>`;
  }

  App.walks = { LIST, guide, on, about, resume, page: (id) => `walk/${address(chosen(id))}`, facts, card, stamp, smallMotif, imagePath, tr, icon, back, link, button };
})();
