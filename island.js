// The first screen: the island of Mallorca, in pencil, that gets its colours. Each walk with a visit colours its corner and leaves
// its stamp; a card at the bottom says what the chosen place is like. It only reads the visits: nothing here changes them.
//   ?done=ufanes,cuber   shows those places as done, instead of the saved visits    ?colour=cuber   plays the colour moment of one
(() => {
  const { T, t, view, acts, routes, $, esc, store, calm } = App;
  const { LIST, guide, about, km, time, stamp, smallMotif, imagePath, tr, icon, link, button } = App.walks;
  Object.assign(T, {
    go: tr('¡Vamos!', 'Hi anam!', 'Let’s go!'),
    seePage: tr('Ver la página del cuaderno', 'Veure la pàgina del quadern', 'See the scrapbook page'),
    seeGuide: tr('Abrir la guía', 'Obrir la guia', 'Open the guide'),
    soon: tr('Pronto', 'Aviat', 'Soon'),
    soonLine: tr('Sargui está preparando esta excursión.', 'En Sargui prepara aquesta excursió.', 'Sargui is getting this walk ready.'),
    been: tr('estuvisteis el {date}', 'hi vàreu ser {date}', 'you were there on {date}'),
    isDone: tr('hecha', 'feta', 'done'),
    isTodo: tr('por hacer', 'per fer', 'to do'),
    sayClosed: tr('Ahora no podemos ir.', 'Ara no hi podem anar.', 'We can’t go just now.'),
    sayTodo: tr('¿Vamos hoy?', 'Hi anam avui?', 'Shall we go today?'),
    sayDone: tr('¡Aquí ya hemos estado!', 'Ja hi hem estat!', 'We’ve been here!'),
    saySoon: tr('¡Pronto iremos!', 'Aviat hi anirem!', 'We’ll go soon!'),
    origin: tr('¿Desde dónde salís?', 'Des d’on sortiu?', 'Where do you start?'),
    originWhy: tr(
      'Así veréis a cuántos kilómetros está cada sitio, en línea recta.',
      'Així veureu a quants de quilòmetres és cada lloc, en línia recta.',
      'Then you can see how far each place is, in a straight line.',
    ),
    gps: tr('Usar mi ubicación', 'Usa la meva ubicació', 'Use my location'),
    here: tr('Mi ubicación', 'La meva ubicació', 'My location'),
    forget: tr('No decirlo', 'No dir-ho', 'Rather not say'),
    far: tr('a unos {n} km de {from}', 'a uns {n} km {from}', 'about {n} km from {from}'),
    farHere: tr('a unos {n} km de aquí', 'a uns {n} km d’aquí', 'about {n} km from here'),
    denied: tr('Ubicación no disponible. Elegid un pueblo.', 'Ubicació no disponible. Triau un poble.', 'Location unavailable. Choose a town.'),
  });
  const TOWNS = {
    Alcúdia: [39.853, 3.123],
    Andratx: [39.575, 2.42],
    Artà: [39.694, 3.35],
    Binissalem: [39.688, 2.843],
    Calvià: [39.566, 2.504],
    Campanet: [39.775, 2.965],
    Campos: [39.43, 3.019],
    Capdepera: [39.703, 3.434],
    Felanitx: [39.47, 3.148],
    Inca: [39.721, 2.91],
    Llucmajor: [39.49, 2.89],
    Manacor: [39.57, 3.21],
    Marratxí: [39.64, 2.75],
    Muro: [39.736, 3.055],
    Palma: [39.57, 2.65],
    Pollença: [39.877, 3.016],
    'Sa Pobla': [39.77, 3.025],
    Santanyí: [39.354, 3.129],
    Sóller: [39.768, 2.715],
    Valldemossa: [39.71, 2.622],
  };

  // ---------- the pictures (data/island/): 1000 × 1778, measured here in units of a picture 360 wide ----------
  const W = 360,
    H = 640;
  const TOP = 126,
    BOTTOM = 478; // from Formentor to ses Salines: what must always be seen
  const SEA = { day: ['#dee8e2', '#3980c5'], night: ['#162d2a', '#132a8b'] }; // the open sea of each pair, in pencil and in colour
  function project([lat, lon]) {
    const x = ((lon - 2.35) * 85.8 - 48) * 1.5,
      z = ((39.97 - lat) * 111 - 43) * 2.05,
      k = 1 / (0.454091 - 0.00033194 * z);
    return [180 + (x + 6) * k, (143.204 + 0.788254 * z) * k];
  }
  const spot = (w) => project(w.at || w.pin);
  // Moves points apart until every two are `gap` away, inside a box and out of its bottom left corner (cx, cy: Sargui and his
  // bubble) and its top left one (fx, fy: the town they start from): stamps never share a tap.
  function spread(points, gap, [x0, y0, x1, y1], [fx, fy], [cx, cy] = [-Infinity, 0]) {
    const p = points.map((q) => [...q]);
    for (let round = 0; round < 200; round++) {
      let moved = false;
      for (let i = 0; i < p.length; i++)
        for (let j = i + 1; j < p.length; j++) {
          const dx = p[j][0] - p[i][0] || 0.01,
            dy = p[j][1] - p[i][1],
            d = Math.hypot(dx, dy);
          if (d >= gap - 0.1) continue;
          const push = (gap - d) / 2 / d;
          p[i] = [p[i][0] - dx * push, p[i][1] - dy * push];
          p[j] = [p[j][0] + dx * push, p[j][1] + dy * push];
          moved = true;
        }
      for (const q of p) {
        q[0] = Math.min(x1, Math.max(x0, q[0]));
        q[1] = Math.min(y1, Math.max(y0, q[1]));
        if (q[0] < cx && q[1] > cy) {
          moved = true;
          if (cx - q[0] < q[1] - cy) q[0] = cx;
          else q[1] = cy;
        }
        if (q[0] < fx && q[1] < fy) {
          moved = true;
          if (fx - q[0] < fy - q[1]) q[0] = fx;
          else q[1] = fy;
        }
      }
      if (!moved) break;
    }
    return p;
  }

  // ---------- the watercolour: a patch of the colour picture round each place, with an uneven, soft edge ----------
  // The edge is worked out once, small, in a canvas (GRAIN units a pixel); the big picture is only masked with it.
  const REACH = 74, // how far a walk's colour gets
    BEYOND = 90, // sea painted past both sides of the picture, for wide screens
    GRAIN = 2;
  const rand = (x, y) => {
    const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
    return s - Math.floor(s);
  };
  function noise(x, y) {
    const i = Math.floor(x),
      j = Math.floor(y),
      ease = (v) => v * v * (3 - 2 * v),
      u = ease(x - i),
      v = ease(y - j);
    return (rand(i, j) * (1 - u) + rand(i + 1, j) * u) * (1 - v) + (rand(i, j + 1) * (1 - u) + rand(i + 1, j + 1) * u) * v;
  }
  const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: Math.round(w), height: Math.round(h) });
  function blot([x, y], reach) {
    const r = REACH * 1.5,
      n = Math.round((r * 2) / GRAIN),
      c = canvas(n, n),
      ctx = c.getContext('2d'),
      image = ctx.createImageData(n, n);
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const dx = i * GRAIN - r,
          dy = j * GRAIN - r,
          px = x + dx,
          py = y + dy;
        const rough = noise(px / 26, py / 26) * 0.6 + noise(px / 11, py / 11) * 0.28 + noise(px / 5, py / 5) * 0.12;
        const inside = (reach * (0.62 + rough * 0.76) - Math.hypot(dx, dy)) / 9;
        image.data[(j * n + i) * 4 + 3] = 255 * Math.min(1, Math.max(0, inside));
      }
    ctx.putImageData(image, 0, 0);
    return { c, x: x - r, y: y - r, size: r * 2 };
  }
  // The colour picture inside some blots, as a canvas that covers [x, y, w, h] (units) of the picture.
  function painted(pic, sea, blots, [x, y, w, h], density) {
    const c = canvas(w * density, h * density),
      ctx = c.getContext('2d');
    ctx.scale(density, density);
    ctx.translate(-x, -y);
    for (const b of blots) ctx.drawImage(b.c, b.x, b.y, b.size, b.size);
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = sea;
    ctx.fillRect(x, y, w, h);
    ctx.drawImage(pic, 0, 0, W, H);
    for (const [from, to] of [[0, 14], [W, W - 14]]) { // the picture melts into the sea at both sides
      const g = ctx.createLinearGradient(from, 0, to, 0);
      g.addColorStop(0, sea);
      g.addColorStop(1, `${sea}00`);
      ctx.fillStyle = g;
      ctx.fillRect(Math.min(from, to), y, 14, h);
    }
    Object.assign(c.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px` });
    return c;
  }

  // ---------- where the family starts: the town is remembered; an exact position never is ----------
  let position = null;
  const origin = () => {
    const name = store.get('town');
    return position ? { point: position } : TOWNS[name] ? { name, point: TOWNS[name] } : null;
  };
  function distance([lat, lon], [a, b]) {
    const rad = Math.PI / 180;
    const h = Math.sin(((lat - a) * rad) / 2) ** 2 + Math.cos(lat * rad) * Math.cos(a * rad) * Math.sin(((lon - b) * rad) / 2) ** 2;
    return 12742 * Math.asin(Math.sqrt(h));
  }
  function far(w) {
    const o = origin();
    if (!o) return '';
    const n = Math.max(1, Math.round(distance(o.point, w.pin)));
    if (!o.name) return t('farHere', { n });
    const small = o.name.replace(/^Sa /, 'sa ');
    return t('far', { n, from: App.lang === 'ca' ? (/^[aeiouàèéíòóú]/i.test(small) ? `d’${small}` : `de ${small}`) : o.name });
  }
  acts.origin = () => {
    const now = origin();
    const { body, close } = Kit.sheet.open({
      title: t('origin'),
      className: 'origin-sheet',
      body: `<p>${t('originWhy')}</p>${button('gps')}<p id="error" role="status"></p>
        <div class="towns">${Object.keys(TOWNS).map((n) => `<button type="button" data-town="${n}" aria-pressed="${n === now?.name}">${n}</button>`).join('')}</div>
        ${now ? `<button type="button" class="btn ghost" data-town="">${t('forget')}</button>` : ''}`,
    });
    const choose = (name, point) => {
      position = point;
      store.set('town', name);
      close();
      if (document.body.dataset.route === 'home') App.route();
    };
    body.querySelectorAll('[data-town]').forEach((b) => (b.onclick = () => choose(b.dataset.town || null, null)));
    acts.gps = (b) => {
      const failed = () => {
        if (!b.isConnected) return;
        $('error').textContent = t('denied');
        b.disabled = false;
      };
      b.disabled = true;
      if (!navigator.geolocation) return failed();
      navigator.geolocation.getCurrentPosition(({ coords }) => b.isConnected && choose(null, [coords.latitude, coords.longitude]), failed, { timeout: 9000 });
    };
  };

  // ---------- what is done ----------
  const asked = new URLSearchParams(location.search);
  const listed = (key) => (asked.get(key) || '').split(',').filter((id) => LIST.some((w) => w.id === id));
  let colour = listed('colour')[0]; // the place whose colour is still to come
  async function latest() {
    const visits = asked.has('done') || asked.has('colour')
      ? [...new Set([...listed('done'), ...listed('colour')])].map((walk, i) => ({ walk, date: `2026-${String(11 - i).padStart(2, '0')}-${String(8 + i * 2).padStart(2, '0')}` }))
      : await Journal.all().catch(() => []); // no storage: the island still opens
    const done = {};
    for (const v of visits) done[v.walk] ||= v; // newest first
    return done;
  }

  // ---------- the stamps on the island ----------
  const DOTS = '<g fill="currentColor" stroke="none"><circle cx="12" cy="20" r="2.6"/><circle cx="20" cy="20" r="2.6"/><circle cx="28" cy="20" r="2.6"/></g>';
  function shortDate(iso) {
    const parts = new Intl.DateTimeFormat(Kit.locale(App.lang), { day: 'numeric', month: 'short' }).formatToParts(new Date(`${iso}T12:00`));
    const get = (type) => parts.find((p) => p.type === type).value;
    return `${get('day')} ${get('month').replace(/^de |^d’|\.$/g, '').slice(0, 3)}`;
  }
  const seal = (id, visit) =>
    `<svg viewBox="0 0 40 40" aria-hidden="true"><circle class="disc" cx="20" cy="20" r="18.8"/>${visit ? '<circle class="rim" cx="20" cy="20" r="16.4"/>' : ''}
    <g class="motif" transform="${visit ? 'translate(4.4 1.6) scale(.78)' : guide(id) ? 'translate(2.8 2.8) scale(.86)' : ''}">${visit || guide(id) ? smallMotif(id) : DOTS}</g>
    ${visit ? `<rect class="plate" x="4" y="26.6" width="32" height="9.6" rx="2"/><text x="20" y="34" text-anchor="middle">${shortDate(visit.date)}</text>` : ''}</svg>`;

  // ---------- the card ----------
  // "el 8 de novembre", with the year when it is another one.
  function longDate(iso) {
    const options = { day: 'numeric', month: 'long' };
    if (iso.slice(0, 4) !== String(new Date().getFullYear())) options.year = 'numeric';
    const s = new Intl.DateTimeFormat(Kit.locale(App.lang), options).format(new Date(`${iso}T12:00`));
    return App.lang === 'ca' ? (/^(1|11)\b/.test(s) ? `l’${s}` : `el ${s}`) : s;
  }
  function card(id, visit) {
    const w = about(id),
      ready = guide(id),
      page = visit?.id ? `visit/${visit.id}` : 'book';
    const facts = !ready ? w.town : visit ? `${w.town} · ${t('been', { date: longDate(visit.date) })}` : [w.town, km(w), time(w), t(w.level)].join(' · ');
    const distanceTag = ready && !visit && far(w) ? `<span class="far">${icon('pin')}${far(w)}</span>` : '';
    return `<div class="card-body">
      <div class="cover">${ready ? `<img src="${imagePath(w, w.cover)}" alt="" onerror="this.remove()">` : '<i></i><i></i><i></i>'}${distanceTag}${visit ? stamp(id, visit) : ''}</div>
      <div class="card-text"><h1>${w.name}</h1><p class="facts">${facts}</p>
      <p class="tagline">${!ready ? t('soonLine') : visit ? `<a class="quiet kit-tap" href="#/walk/${id}">${t('seeGuide')} ›</a>` : w.closed ? `<span class="closed">${t(w.closed)}</span>` : t(w.tagline)}</p></div></div>
      ${!ready ? `<span class="btn off">${t('soon')}</span>` : visit ? link(page, t('seePage'), 'ghost') : link(`walk/${id}`, t(w.closed ? 'seeGuide' : 'go'), w.closed ? 'ghost' : '')}`;
  }

  // ---------- the screen ----------
  let screen = null; // what is on it now: { done, places, chosen, … }
  const night = () => {
    const theme = document.documentElement.dataset.theme;
    return theme ? theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  };
  // The place to open on: the last one chosen; the first time, the nearest easy walk still to do.
  function firstPlace(done) {
    const last = store.get('place');
    if (LIST.some((w) => w.id === last)) return last;
    const ready = LIST.map((w) => guide(w.id)).filter(Boolean),
      todo = ready.filter((w) => !done[w.id]),
      from = origin();
    const worth = (w) => (w.closed ? 5000 : 0) + (w.level === 'easy' ? 0 : 1000) + (from ? distance(from.point, w.pin) : 0);
    return (todo.length ? todo : ready).sort((a, b) => worth(a) - worth(b))[0].id;
  }
  function choose(id, { quiet = false } = {}) {
    const visit = screen.done[id];
    screen.chosen = id;
    view.querySelectorAll('.spot').forEach((b) => b.setAttribute('aria-pressed', b.dataset.place === id));
    $('card').innerHTML = card(id, visit);
    $('card').dataset.state = visit ? 'done' : guide(id) ? 'todo' : 'soon';
    if (!quiet) App.show(t(visit ? 'sayDone' : guide(id)?.closed ? 'sayClosed' : guide(id) ? 'sayTodo' : 'saySoon'), { quiet: true, pose: visit ? 'cheer' : 'idle' });
  }
  acts.place = (el) => {
    store.set('place', el.dataset.place);
    choose(el.dataset.place);
  };

  routes.home = {
    tab: 'home',
    async render(_, active) {
      const done = await latest();
      if (!active()) return;
      const pending = colour || store.get('colour');
      const play = done[pending] && guide(pending) ? pending : null;
      const chosen = play || firstPlace(done);
      const newHere = !Object.keys(done).length && !store.get('place');
      screen = { done, play, chosen, all: LIST.every((w) => done[w.id]) };
      const n = Object.keys(done).filter((id) => LIST.some((w) => w.id === id)).length;
      view.innerHTML = `<div class="isle ${screen.all && !play ? 'all' : ''}">
        <div class="scene"><div class="picture"><img class="pencil" alt=""><img class="full" alt=""><svg class="threads" viewBox="0 0 ${W} ${H}" aria-hidden="true"></svg></div>
        <div class="spots">${LIST.map((w) => {
          const v = done[w.id],
            state = v ? 'done' : guide(w.id) ? 'todo' : 'soon';
          return `<button type="button" class="spot ${state}" data-act="place" data-place="${w.id}" aria-label="${esc(about(w.id).name)}, ${t(v ? 'isDone' : guide(w.id) ? 'isTodo' : 'soon')}">${seal(w.id, w.id === play ? null : v)}</button>`;
        }).join('')}</div></div>
        <button type="button" class="from" data-act="origin">${icon('pin')}${origin() ? esc(origin().name || t('here')) : t('origin')}</button>
        <div class="dock"><div class="host"><button type="button" class="mascot" id="heroMascot" data-act="mascot" aria-label="${esc(t('mascotLabel'))}">${App.mascot(done[chosen] ? 'cheer' : 'idle')}</button>
          <p class="bubble kit-bubble" data-tail="left" id="bubble"></p></div>
          <section class="place-card" id="card"></section></div></div>`;
      $('bubble').textContent = newHere ? App.line('hello') : t(done[chosen] ? 'sayDone' : guide(chosen)?.closed ? 'sayClosed' : guide(chosen) ? 'sayTodo' : 'saySoon');
      document.body.classList.toggle('all-colour', screen.all && !play);
      choose(chosen, { quiet: true });
      layout();
      if (play && !calm()) view.querySelector('.isle').classList.add('playing'); // the card waits below: the island has the screen to itself
      await paint(active);
      if (play) await playColour(play, active);
    },
  };

  // Fits the island between the top bar and the card (beside the card on a wide screen), and puts the stamps on it.
  function layout() {
    const isle = view.querySelector('.isle');
    if (!isle) return;
    const root = document.documentElement.style;
    root.setProperty('--top-h', `${document.querySelector('.top').offsetHeight}px`);
    root.setProperty('--nav-h', `${$('nav').offsetHeight}px`);
    const box = isle.getBoundingClientRect(),
      at = $('card').getBoundingClientRect(),
      top = document.querySelector('.top').offsetHeight;
    const wide = at.left > box.width * 0.4;
    const width = wide ? at.left - 12 : box.width,
      bottom = wide ? box.height - 8 : at.top - box.top - 2;
    const scale = Math.min(width / W, (bottom - top) / (BOTTOM - TOP)),
      left = (width - W * scale) / 2,
      up = top + (bottom - top - (BOTTOM - TOP) * scale) * (wide ? 0.5 : 0.25) - TOP * scale;
    Object.assign(screen, { scale, left, up });
    view.querySelector('.picture').style.transform = `translate(${left}px, ${up}px) scale(${scale})`;
    const size = Math.min(72, Math.max(44, 44 * scale)),
      points = LIST.map((w) => spot(about(w.id)).map((v, i) => v * scale + (i ? up : left)));
    const host = view.querySelector('.host').getBoundingClientRect(),
      from = view.querySelector('.from').getBoundingClientRect(),
      bubble = $('bubble').getBoundingClientRect(),
      corner = wide ? undefined : [bubble.left - box.left + parseFloat(getComputedStyle($('bubble')).maxWidth) + size / 2 + 2, Math.min(host.top + 12, bubble.top) - box.top - size / 2];
    const spots = spread(points, size + 3, [size / 2 + 2, top + size / 2 - 6, width - size / 2 - 2, bottom - size / 2], [from.right - box.left + size / 2, from.bottom - box.top + size / 2 - 6], corner);
    isle.style.setProperty('--spot', `${size}px`);
    isle.style.setProperty('--card-h', `${wide ? 0 : at.height}px`);
    view.querySelectorAll('.spot').forEach((b, i) => {
      b.style.left = `${spots[i][0]}px`;
      b.style.top = `${spots[i][1]}px`;
    });
    // A stamp that had to move away keeps a thin line to its place.
    const unit = (p) => [(p[0] - left) / scale, (p[1] - up) / scale];
    view.querySelector('.threads').innerHTML = points
      .map((p, i) => {
        if (Math.hypot(p[0] - spots[i][0], p[1] - spots[i][1]) < size * 0.3) return '';
        const [a, b] = [unit(p), unit(spots[i])];
        return `<path d="M${a}L${b}"/><circle cx="${a[0]}" cy="${a[1]}" r="2.4"/>`;
      })
      .join('');
  }

  // The pictures for the theme, and the colour of what is done (all but the place whose colour is about to spread).
  async function paint(active) {
    const at = view.querySelector('.isle');
    if (!at) return;
    const mode = night() ? 'night' : 'day',
      [pencil, full] = at.querySelectorAll('.picture > img'),
      { done, play, all } = screen;
    at.style.setProperty('--sea', SEA[mode][0]);
    at.style.setProperty('--full-sea', SEA[mode][1]);
    pencil.src = `data/island/pencil-${mode}.webp`;
    const blots = LIST.filter((w) => done[w.id] && w.id !== play).map((w) => blot(spot(about(w.id)), REACH));
    if (!blots.length && !play) return;
    full.src = `data/island/island-${mode}.webp`;
    await full.decode().catch(() => {});
    if (!active() || !at.isConnected) return;
    at.querySelectorAll('.wash').forEach((c) => c.remove());
    if ((all && !play) || !blots.length) return;
    const c = painted(full, SEA[mode][1], blots, [-BEYOND, 0, W + 2 * BEYOND, H], density());
    c.className = 'wash';
    full.after(c);
  }
  const density = () => Math.min(1000 / W, screen.scale * Math.min(devicePixelRatio, 2));

  // ---------- the colour moment: the stamp lands, and its colour spreads over the pencil ----------
  // Seven sizes of the same blot, painted beforehand, appear one after another: only opacity and transform move.
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  async function playColour(id, active) {
    const isle = view.querySelector('.isle'),
      button = isle.querySelector(`[data-place="${id}"]`);
    // From here on the island is finished, whatever happens: a reload shows it in colour.
    colour = null;
    if (store.get('colour')) store.set('colour', null);
    const finish = () => {
      screen.play = null;
      isle.classList.remove('playing');
      if (screen.all) isle.classList.add('waking', 'all'); // the last one: the whole island and its sea
      document.body.classList.toggle('all-colour', screen.all);
      App.say(screen.all ? 'all' : 'colour', null, { pose: 'cheer' });
    };
    const land = () => (button.innerHTML = seal(id, screen.done[id]));
    const mode = night() ? 'night' : 'day',
      full = isle.querySelector('.full'),
      at = spot(about(id)),
      r = REACH * 1.5;
    const sizes = calm() ? [1] : [0.16, 0.32, 0.48, 0.63, 0.77, 0.89, 1];
    const washes = sizes.map((s) => {
      const c = painted(full, SEA[mode][1], [blot(at, REACH * s)], [at[0] - r, at[1] - r, r * 2, r * 2], density());
      c.className = 'wash';
      if (!calm()) c.style.opacity = 0;
      return c;
    });
    full.after(...washes);
    if (calm()) {
      land();
      return finish();
    }
    App.busy(true, 'colour');
    try {
      await wait(Kit.intro.on ? 2600 : 550); // she sees the island as it was
      if (!active()) return;
      land();
      const svg = button.firstElementChild;
      await svg.animate(
        [
          { transform: 'translateY(-70px) scale(3.2) rotate(-24deg)', opacity: 0 },
          { opacity: 1, offset: 0.35 },
          { transform: 'none', opacity: 1 },
        ],
        { duration: 420, easing: 'cubic-bezier(.6,0,.9,.6)' },
      ).finished;
      if (!active()) return;
      Sound.play('success');
      svg.animate({ transform: ['scale(1.18, .84)', 'scale(.95, 1.06)', 'none'] }, { duration: 320, easing: 'ease-out' });
      isle.querySelector('.scene').animate({ transform: ['none', 'translateY(5px)', 'translateY(-2px)', 'none'] }, { duration: 260 });
      await Promise.all(washes.map((c, i) => c.animate({ opacity: [0, 1] }, { duration: 620, delay: i * 210, easing: 'ease-out', fill: 'forwards' }).finished));
      if (!active()) return;
      App.fx.burst(button);
      await wait(800); // she looks at it before the card comes back
      if (!active()) return;
      finish();
      $('heroMascot').firstElementChild.animate({ transform: ['none', 'translateY(-16px)', 'none', 'translateY(-9px)', 'none'] }, { duration: 760, easing: 'ease-out' });
    } catch {
      /* she left in the middle: everything is saved */
    } finally {
      App.busy(false, 'colour');
    }
  }

  // ---------- another size, another theme ----------
  let later = 0;
  const again = () => {
    clearTimeout(later);
    later = setTimeout(() => {
      if (document.body.dataset.route !== 'home' || Kit.turn?.up || !screen || screen.play) return;
      layout();
      paint(() => document.body.dataset.route === 'home');
    }, 120);
  };
  window.addEventListener('resize', again);
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', again);
  document.fonts?.ready.then(again);

  App.island = { project, spread };
})();
