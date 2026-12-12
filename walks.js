(() => {
  const { T, t, view, acts, routes, go, $, esc, mascot, dateFmt } = App;
  App.need('ufanes', null);
  const tr = (es, ca, en) => ({ es, ca, en });
  Object.assign(T, {
    explore: tr('¡A explorar!', 'A explorar!', 'Explore!'),
    walks: tr('Excursiones', 'Excursions', 'Walks'),
    book: tr('Cuaderno', 'Quadern', 'Scrapbook'),
    family: tr('Cuaderno familiar', 'Quadern familiar', 'Family scrapbook'),
    soon: tr('Próximamente', 'Aviat', 'Coming soon'),
    easy: tr('Fácil', 'Fàcil', 'Easy'),
    route: tr('Ver itinerario', 'Veure itinerari', 'View itinerary'),
    steps: tr('Itinerario', 'Itinerari', 'Itinerary'),
    map: tr('Abrir Google Maps', 'Obre Google Maps', 'Open Google Maps'),
    arrive: tr('Llegada', 'Arribada', 'Arrival'),
    start: tr('Inicio a pie', 'Inici a peu', 'Trail entrance'),
    source: tr('Guía oficial', 'Guia oficial', 'Official guide'),
    warning: tr(
      'Ruta piloto pendiente de comprobar sobre el terreno. Seguid las señales de la finca. Puede haber barro.',
      'Ruta pilot pendent de comprovar sobre el terreny. Seguiu els senyals de la finca. Hi pot haver fang.',
      'Pilot route awaiting a field check. Follow the signs on site. Paths can be muddy.',
    ),
    claim: tr('¡Ya estamos en las fuentes!', 'Ja som a les fonts!', 'We’re at the springs!'),
    next: tr('Siguiente', 'Següent', 'Next'),
    prev: tr('Anterior', 'Anterior', 'Previous'),
    resume: tr('Continuar la vuelta', 'Continua la tornada', 'Continue the walk'),
    new: tr('Nueva visita', 'Nova visita', 'New visit'),
    again: tr(
      '¿Crear otra página con la fecha de hoy?',
      'Voleu crear una altra pàgina amb la data d’avui?',
      'Start a separate page dated today?',
    ),
    empty: tr(
      'Al llegar a las fuentes, recoged vuestro primer sello.',
      'Quan arribeu a les fonts, recolliu el primer segell.',
      'Collect your first stamp when you reach the springs.',
    ),
    photo: tr('Añadir foto', 'Afegeix una foto', 'Add a photo'),
    draw: tr('Hacer un dibujo', 'Fes un dibuix', 'Make a drawing'),
    prompt: tr(
      '¿Dónde se esconde el agua bajo las piedras?',
      'On s’amaga l’aigua sota les pedres?',
      'Where does the water hide under the rocks?',
    ),
    undo: tr('Deshacer', 'Desfés', 'Undo'),
    erase: tr('Goma', 'Goma', 'Eraser'),
    save: tr('Guardar dibujo', 'Desa el dibuix', 'Save drawing'),
    postcard: tr('Compartir excursión', 'Comparteix l’excursió', 'Share the walk'),
    includeMedia: tr('Incluir fotos y dibujos', 'Inclou fotos i dibuixos', 'Include photos and drawings'),
    choose: tr('Elegir imágenes', 'Tria les imatges', 'Choose images'),
    photoLabel: tr('Foto', 'Foto', 'Photo'),
    drawingLabel: tr('Dibujo', 'Dibuix', 'Drawing'),
    previewError: tr(
      'No se pudo crear la postal. Prueba con menos imágenes.',
      'No s’ha pogut crear la postal. Prova amb menys imatges.',
      'Couldn’t create the postcard. Try fewer images.',
    ),
    share: tr('Compartir', 'Comparteix', 'Share'),
    download: tr('Guardar imagen', 'Desa la imatge', 'Save image'),
    backup: tr('Copia de seguridad', 'Còpia de seguretat', 'Back up or restore'),
    storageError: tr(
      'No se pudo abrir o guardar la página. Comprueba el espacio disponible.',
      'No s’ha pogut obrir o desar la pàgina. Comprova l’espai disponible.',
      'Couldn’t open or save this page. Check available storage.',
    ),
    retry: tr(
      'Prueba otra foto de tu galería.',
      'Prova una altra foto de la galeria.',
      'Try another photo from your library.',
    ),
    offline: tr('Disponible sin conexión', 'Disponible sense connexió', 'Available offline'),
    noShare: tr(
      'Guarda la imagen para compartirla.',
      'Desa la imatge per compartir-la.',
      'Save the image to share it.',
    ),
    remove: tr('¿Eliminar esta imagen?', 'Voleu eliminar aquesta imatge?', 'Delete this image?'),
  });
  const paths = {
    walks: 'M2 19 10 5l4 7 3-5 5 12ZM7 11l3 2 3-2',
    book: 'M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15',
    pin: 'M19 10q0 5-7 12Q5 15 5 10a7 7 0 1 1 14 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
    arrow: 'M4 12h16m-7-7 7 7-7 7',
    photo: 'M2 7h5l2-3h6l2 3h5v13H2ZM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
    draw: 'm3 21 5-1L21 7l-4-4L4 16ZM14 6l4 4',
    clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2',
  };
  const icon = (k) =>
    `<svg class="symbol" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${paths[k]}"/></svg>`;
  App.tabs.splice(
    0,
    1,
    ...['walks', 'book'].map((label, i) => ({
      label,
      hash: i ? '#/book' : '#/',
      id: i ? 'book' : 'home',
      icon: icon(label),
    })),
  );
  const walk = () => App.data.ufanes;
  const photo = (i) => `<div aria-hidden="true" class="scene s${i}"></div>`;
  const back = (url, key) => `<a class="back" href="#/${url}">← ${t(key)}</a>`;
  const link = (url, key, alt = false) =>
    `<a class="btn ${alt ? 'ghost' : ''}" href="#/${url}">${t(key)}</a>`;
  const button = (key, alt = false) =>
    `<button class="btn ${alt ? 'ghost' : ''}" data-act="${key}">${paths[key] ? icon(key) : ''}${t(key)}</button>`;
  const place = (name) => `<span class="place">${icon('pin')}${name}</span>`;
  const stats = () =>
    `<div class="stats">${icon('walks')} ${walk().km.toLocaleString(App.lang)} km <i></i>${icon('clock')} 40–60 min <i></i>${t('easy')}</div>`;
  App.homeCards.push(
    () => `<div class="catalog">
<a href="#/walk" class="tile mainTile">${photo(0)}<div><h2>Ses Fonts Ufanes</h2>${place('Campanet')}${stats()}</div><b>${icon('arrow')}</b></a>
${['Sa Roca', 'Sa Punta de n’Amer'].map((name, i) => `<article class="tile">${photo(i + 1)}<div><h2>${name}</h2>${place(i ? 'Cala Millor' : 's’Albufera')}<small>${t('soon')}</small></div></article>`).join('')}</div>`,
  );
  const claim = () => button('claim');
  Object.assign(T, {
    album: tr('Fotos', 'Fotos', 'Photos'),
    trailMap: tr('Mapa de la ruta', 'Mapa de la ruta', 'Trail map'),
    closeGuide: tr('Cerrar', 'Tanca', 'Close'),
    zoom: tr('Ampliar', 'Amplia', 'Zoom in'),
    fit: tr('Ajustar', 'Ajusta', 'Fit'),
    dry: tr('Época seca', 'Temps sec', 'Dry weather'),
    rain: tr('Lluvia intensa', 'Pluja intensa', 'Heavy rain'),
    discovery: tr('Descubre con Sargui', 'Descobreix amb en Sargui', 'Explore with Sargui'),
    guideSource: tr('Fuente', 'Font', 'Source'),
    loop: tr(
      'Recorrido casi circular · 30–45 min según la guía, 40–60 min en familia.',
      'Recorregut gairebé circular · 30–45 min segons la guia, 40–60 min en família.',
      'Mostly circular · The guide estimates 30–45 min. Allow 40–60 min at family pace.',
    ),
  });
  const imagePath = (id) => 'data/ufanes/' + id + '.jpg';
  const picture = (id) => `<img src="${imagePath(id)}" alt="${esc(t(walk().images[id].title))}">`;
  const photos = () => Object.values(walk().guide).flatMap((g) => (g.extra ? [g.photo, g.extra] : [g.photo]));
  const openImage = (id, body, cls = '') =>
    `<button class="open-image ${cls}" data-act="inspect" data-image="${id}">${body}</button>`;
  const fieldPhoto = (id, cover = false) => `<figure class="field-photo">
    ${openImage(id, picture(id) + `<span>${cover ? icon('photo') + ' ' + photos().length + ' ' + t('album').toLocaleLowerCase() : '⤢'}</span>`)}
    <figcaption>${t(walk().images[id].title)} · ${walk().images[id].credit}</figcaption></figure>`;
  const guideTools = () =>
    `<div class="guide-tools">${openImage('map', icon('walks') + t('trailMap'))}${openImage('gate', icon('photo') + t('album') + ' (' + photos().length + ')')}</div>`;
  const attribution = () =>
    `<small class="attribution">${t('guideSource')} · <a href="${walk().source}" target="_blank" rel="noopener">Govern de les Illes Balears · El Monument Natural de Ses Fonts Ufanes ↗</a></small>`;

  acts.inspect = (el) => {
    const album = photos();
    const ids = album.includes(el.dataset.image) ? album : [el.dataset.image];
    let index = ids.indexOf(el.dataset.image);
    const dialog = document.createElement('dialog');
    dialog.className = 'viewer';
    dialog.setAttribute('aria-labelledby', 'image-title');
    dialog.innerHTML = `<header><strong id="image-title"></strong><button class="dismiss" aria-label="${t('closeGuide')}">×</button></header>
      <div class="frame" tabindex="0"></div><small class="credit"></small>
      <div class="viewer-actions">${ids.length > 1 ? `<button aria-label="${t('prev')}">←</button><span aria-live="polite"></span><button aria-label="${t('next')}">→</button>` : ''}
      <button class="zoom"></button></div>${attribution()}`;
    const frame = dialog.querySelector('.frame'),
      zoom = dialog.querySelector('.zoom');
    function display(delta = 0) {
      index = (index + delta + ids.length) % ids.length;
      const id = ids[index],
        item = walk().images[id];
      dialog.querySelector('strong').textContent = t(item.title);
      frame.innerHTML = picture(id);
      frame.classList.remove('enlarged');
      frame.scrollTo(0, 0);
      zoom.textContent = t('zoom');
      dialog.querySelector('.credit').textContent = item.credit;
      if (ids.length > 1) dialog.querySelector('[aria-live]').textContent = index + 1 + ' / ' + ids.length;
    }
    zoom.onclick = () => {
      zoom.textContent = t(frame.classList.toggle('enlarged') ? 'fit' : 'zoom');
    };
    frame.onclick = () => zoom.click();
    if (ids.length > 1) {
      const [prev, next] = dialog.querySelectorAll('.viewer-actions button');
      prev.onclick = () => display(-1);
      next.onclick = () => display(1);
      dialog.onkeydown = (e) => {
        if (frame.classList.contains('enlarged')) return;
        if (e.key === 'ArrowRight') display(1);
        if (e.key === 'ArrowLeft') display(-1);
      };
    }
    dialog.querySelector('.dismiss').onclick = () => dialog.close();
    dialog.onclose = () => dialog.remove();
    view.append(dialog);
    display();
    dialog.showModal();
  };
  function waterState(id) {
    return `${openImage(id, picture(id), 'diagram')}<small>${walk().images[id].credit}</small><p>${t(walk().water[id])}</p>`;
  }
  acts.weather = (el) => {
    view.querySelectorAll('[data-act=weather]').forEach((b) => b.setAttribute('aria-pressed', b === el));
    $('aquifer').innerHTML = waterState(el.dataset.weather);
  };
  function discover(id) {
    const g = walk().guide[id];
    return `<section class="discovery">
      <div class="byline">${Mascot.head('idle')}${t('discovery')}</div>
      <h2>${t(g.title)}</h2><p>${t(g.story)}</p>
      ${g.extra ? fieldPhoto(g.extra) : ''}
      ${
        id === 'springs'
          ? `<div class="pair weather">${['dry', 'rain'].map((k) => `<button class="btn" aria-pressed="${k === 'dry'}" data-act="weather" data-weather="${k}">${t(k)}</button>`).join('')}</div>
      <div id="aquifer" aria-live="polite">${waterState('dry')}</div>`
          : ''
      }
      <strong>${t(g.prompt)}</strong>
    </section>`;
  }
  routes.walk = {
    tab: 'home',
    render() {
      const w = walk();
      view.innerHTML =
        back('', 'walks') +
        `<h1>${w.name}</h1>${place(w.town)}${fieldPhoto('springs', true)}${stats()}
 <div class="pair">${link('step/1', 'route')}<a class="btn ghost" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=${w.pin.join('%2C')}&travelmode=driving">${t('map')} ↗</a></div>
 ${guideTools()}<section class="paper"><p>${t('loop')}</p><strong>${t('arrive')}</strong> · ${w.arrival}<br><strong>${t('start')}</strong> · ${w.entrance}<p>${t(w.access)}</p>
 <small>${t('warning')} <a href="${w.source}" target="_blank" rel="noopener">${t('source')} ↗</a></small></section>
 <h2>${t('steps')}</h2><ol>${w.steps.map(([id, title], i) => `<li><a href="#/step/${i + 1}"><img class="stop-thumb" alt="" src="${imagePath(w.guide[id].photo)}"><div>${t(title)}<small class="story-name">${t(w.guide[id].title)}</small></div> ${id === w.stamp ? stamp() : ''}<span>›</span></a></li>`).join('')}</ol>${claim()}${attribution()}<p id="offline"></p>`;
      navigator.serviceWorker?.ready.then(() => {
        if ($('offline')) $('offline').textContent = '✓ ' + t('offline');
      });
    },
  };
  routes.step = {
    tab: 'home',
    render(arg) {
      const w = walk(),
        i = Number(arg) - 1,
        s = w.steps[i];
      if (!s) return go('#/walk');
      view.innerHTML =
        back('walk', 'steps') +
        `<div class="dots">${w.steps.map((_, n) => `<a href="#/step/${n + 1}" class="${i === n ? 'chosen' : ''}">${n + 1}</a>`).join('')}</div>
 ${fieldPhoto(w.guide[s[0]].photo)}<h1>${t(s[1])}</h1><p class="instruction">${t(s[2])}</p>${i >= w.steps.findIndex((x) => x[0] === w.stamp) ? claim() : ''}
 <div class="pair">${i ? link('step/' + i, 'prev', true) : ''}${i + 1 < w.steps.length ? link('step/' + (i + 2), 'next', i >= 3) : link('walk', 'steps', true)}</div>${guideTools()}${discover(s[0])}<small>${t('warning')}</small>${attribution()}`;
    },
  };
  // Each walk owns a motif. Put the date on the ink impression only after a visit.
  const motifs = {
    ufanes: `<g stroke-linecap="round" stroke-linejoin="round">
      <path d="M56 147l43-38 17 10 39-39 40 37 15-12 37 37" stroke-width="4" fill="none"/>
      <path d="M135 100l20-20 21 21-14-6-6 7-7-8z" stroke="none"/>
      <g transform="translate(6 0)">
        <path d="M87 169Q104 144 87 121L71 110l5-4 19 10-2-26 8 2 3 28 24-19 4 5-23 27q-3 19 12 35l-17-5-7 6-1-8z"/>
        <path d="M56 110q-3-14 12-17-1-14 15-14 7-17 24-10 14-8 22 6 14-2 17 13 13 8 0 17l-15-1-9-5-16 7-10-6-17 8-7-2q-14 12-16 4" stroke-width="2"/>
        <path d="M72 94l10-4m9-10 9-3m18 10 7-2m-26 52 3 16" stroke="#fff9df" fill="none" stroke-width="3"/>
      </g>
      <path d="M147 167q-11-18-27-15 11-11 30 3-7-22-21-26 21-3 29 24 3-31 22-38-11 12-13 37 16-21 34-15-19 5-28 25 15-12 27-4-17 0-22 11z" stroke="none"/>
      <g stroke="none"><circle cx="158" cy="122" r="4"/><circle cx="185" cy="125" r="3"/><circle cx="135" cy="139" r="3"/>
      <path d="M55 175l10-14 16-3 12 16zm137-2 12-19 16-5 12 9 10 15z"/></g>
      <path d="M65 182q10-6 21 0t21 0 21 0 21 0 21 0 21 0 21 0 21 0M95 192q10-5 21 0t21 0 21 0 21 0 21 0" fill="none" stroke-width="4"/>
    </g>`,
  };
  function stamp(visit) {
    const w = walk(),
      ink = '#ae4326',
      paper = '#fff8e4';
    const date = visit?.date.split('-').reverse().join('.');
    // Independent glyphs let multiple SVG stamps coexist without shared path IDs.
    function arc(label, radius, span, bottom = false) {
      const letters = Array.from(label.toUpperCase());
      return letters
        .map((ch, i) => {
          const angle = span * (i / (letters.length - 1) - 0.5) * (bottom ? -1 : 1);
          return `<text transform="rotate(${angle} 150 150)" x="150" y="${150 + (bottom ? radius : -radius)}">${esc(ch)}</text>`;
        })
        .join('');
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" class="stamp" viewBox="0 0 300 300" width="900" height="900" role="img" aria-label="${esc(w.name)} ${date || ''}">
    <g transform="rotate(-7 150 150)" stroke="${ink}" fill="${ink}" font-family="Arial,sans-serif" text-anchor="middle" font-weight="900">
      <circle cx="150" cy="150" r="143" fill="${paper}" stroke-width="6"/>
      <circle cx="150" cy="150" r="135" fill="none" stroke-width="2" stroke-dasharray="2 2"/>
      <circle cx="150" cy="150" r="101" fill="none" stroke-width="3"/>
      <g font-size="24">${arc(w.name, 107, 149)}</g>
      <g font-size="21">${arc(w.town, 128, 73, true)}</g>
      <path d="M32 137l4 10 10 3-10 4-4 10-4-10-10-4 10-3zM268 137l4 10 10 3-10 4-4 10-4-10-10-4 10-3z" stroke="none"/>
      <g transform="translate(15 14) scale(.9)">${motifs[visit?.walk || w.id]}</g>
      <rect x="65" y="198" width="170" height="37" rx="5" fill="${ink}" stroke="${paper}" stroke-width="4"/>
      <text x="150" y="225" font-family="monospace" font-size="23" stroke="none" fill="${paper}">${date || 'MALLORCA'}</text>
    </g></svg>`;
  }
  let claiming = false,
    reveal = false;
  async function claimVisit(fresh) {
    if (claiming) return;
    claiming = true;
    App.busy(true, 'stamp');
    try {
      let v = (await Journal.all())[0];
      if (!v || fresh) {
        const now = new Date();
        v = {
          id: String(+now),
          date: new Date(+now - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10),
          walk: walk().id,
          media: [],
          draft: [],
        };
        await Journal.put(v);
        reveal = true;
        Sound.play('win');
      }
      go('#/visit/' + v.id);
    } catch {
      App.toast(t('storageError'));
    } finally {
      claiming = false;
      App.busy(false, 'stamp');
    }
  }
  acts.claim = () => claimVisit(false);
  acts.new = () => {
    if (confirm(t('again'))) claimVisit(true);
  };
  acts.backup = () => Kit.backup.open();
  routes.book = {
    tab: 'book',
    async render(_, active) {
      const visits = await Journal.all();
      if (!active()) return;
      view.innerHTML =
        `<h1>${t('family')}</h1>` +
        (visits.length
          ? visits
              .map(
                (v) =>
                  `<a class="tile entry" href="#/visit/${v.id}">${stamp(v)}<div><h2>${walk().name}</h2>${dateFmt(v.date)}</div>${v.media.length ? `<img src="${v.media.at(-1).src}" alt="">` : ''}</a>`,
              )
              .join('') + button('new', true)
          : `<div class="empty">${mascot('idle')}<p>${t('empty')}</p>${link('walk', 'walks')}</div>`) +
        button('backup', true);
    },
  };
  function visitRoute(render) {
    return {
      tab: 'book',
      async render(id, active) {
        const v = await Journal.get(id);
        if (!active()) return;
        if (!v) return go('#/book');
        render(v, active);
      },
    };
  }
  async function save(v) {
    try {
      await Journal.put(v);
      return true;
    } catch {
      App.toast(t('storageError'));
      return false;
    }
  }
  routes.visit = visitRoute((v, active) => {
    view.innerHTML =
      back('book', 'family') +
      `<div class="page"><h1>${walk().name}</h1>${dateFmt(v.date)}
 <div class="earned">${stamp(v)}${mascot('cheer')}</div>
 <div class="gallery">${v.media.map((m, i) => `<figure><img alt="${t(m.kind === 'art' ? 'draw' : 'photo')}" src="${m.src}"><button aria-label="${t('remove')}" data-remove="${i}">×</button></figure>`).join('')}</div>
 <div class="pair">${button('photo')}${button('draw')}</div><input hidden type="file" accept="image/*" id="file">
 ${button('postcard', true)}${link('step/5', 'resume', true)}</div>`;
    if (reveal) {
      reveal = false;
      App.fx.burst(view.querySelector('.stamp'));
      Sound.speak(App.line('stamp'), App.lang);
    }
    acts.draw = () => go('#/draw/' + v.id);
    acts.postcard = () => go('#/postcard/' + v.id);
    acts.photo = () => $('file').click();
    view.querySelectorAll('[data-remove]').forEach(
      (b) =>
        (b.onclick = async () => {
          if (
            confirm(t('remove')) &&
            (await save({ ...v, media: v.media.filter((_, i) => i !== +b.dataset.remove) })) &&
            active()
          )
            App.route();
        }),
    );
    $('file').onchange = async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      App.busy(true, 'photo');
      try {
        const img = await createImageBitmap(file),
          ratio = Math.min(1, 1440 / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = img.width * ratio;
        canvas.height = img.height * ratio;
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        img.close();
        if (
          (await save({
            ...v,
            media: [...v.media, { kind: 'photo', src: canvas.toDataURL('image/jpeg', 0.86) }],
          })) &&
          active()
        )
          App.route();
      } catch {
        App.toast(t('retry'));
      } finally {
        App.busy(false, 'photo');
        e.target.value = '';
      }
    };
  });
  routes.draw = visitRoute((v) => {
    const colors = ['#185540', '#138bb0', '#eda71d', '#ce502e', '#9957ae'];
    view.innerHTML =
      back('visit/' + v.id, 'family') +
      `<h1>${t('draw')}</h1><p>${t('prompt')}</p>
 <canvas id="pad" width="1000" height="900"></canvas><div class="tools">${colors.map((c, i) => `<button style="--color:${c}" aria-label="${t([tr('Verde', 'Verd', 'Green'), tr('Azul', 'Blau', 'Blue'), tr('Amarillo', 'Groc', 'Yellow'), tr('Rojo', 'Vermell', 'Red'), tr('Violeta', 'Violeta', 'Purple')][i])}" data-color="${c}"></button>`).join('')}<button data-color="#ffffff">${t('erase')}</button></div><div class="pair">${button('undo', true)}${button('save')}</div>`;
    const pad = $('pad'),
      ctx = pad.getContext('2d'),
      tools = [...view.querySelectorAll('[data-color]')];
    let color, stroke;
    tools.forEach(
      (b) =>
        (b.onclick = () => {
          color = b.dataset.color;
          tools.forEach((x) => x.setAttribute('aria-pressed', x === b));
        }),
    );
    tools[0].click();
    function paint(s, points) {
      ctx.strokeStyle = s.color;
      ctx.lineWidth = s.color === '#ffffff' ? 55 : 14;
      ctx.lineCap = ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(...points[0]);
      points.forEach((p) => ctx.lineTo(...p));
      ctx.stroke();
    }
    function redraw() {
      ctx.fillStyle = 'white';
      ctx.fillRect(0, 0, 1000, 900);
      v.draft.forEach((s) => paint(s, s.points));
      view.querySelector('[data-act=save]').disabled = !v.draft.length;
    }
    redraw();
    function point(e) {
      const r = pad.getBoundingClientRect();
      return [((e.clientX - r.left) * 1000) / r.width, ((e.clientY - r.top) * 900) / r.height];
    }
    pad.onpointerdown = (e) => {
      if (!e.isPrimary) return;
      pad.setPointerCapture(e.pointerId);
      App.busy(true, 'pen');
      stroke = { color, points: [point(e)] };
      v.draft.push(stroke);
      paint(stroke, stroke.points);
    };
    pad.onpointermove = (e) => {
      if (stroke && e.isPrimary) {
        stroke.points.push(point(e));
        paint(stroke, stroke.points.slice(-2));
      }
    };
    pad.onlostpointercapture = async () => {
      if (stroke) {
        stroke = null;
        redraw();
        await save(v);
        App.busy(false, 'pen');
      }
    };
    acts.undo = () => {
      v.draft.pop();
      redraw();
      save(v);
    };
    acts.save = async () => {
      if (await save({ ...v, draft: [], media: [...v.media, { kind: 'art', src: pad.toDataURL() }] }))
        go('#/visit/' + v.id);
    };
  });
  async function load(src) {
    const img = new Image();
    img.src = src;
    await img.decode();
    return img;
  }
  const vector = (svg) => load('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg));
  routes.postcard = visitRoute((v, active) => {
    const included = v.media.map(() => true);
    view.innerHTML =
      back('visit/' + v.id, 'family') +
      `<h1>${t('postcard')}</h1>
      ${v.media.length ? `<label class="include-media"><input id="include" type="checkbox" role="switch" checked>${t('includeMedia')}</label>` : ''}
      <canvas width="1080" height="1080" id="preview" aria-label="${esc(walk().name + ' · ' + dateFmt(v.date))}"></canvas>
      <div id="preview-error" role="alert"></div>
      <div class="pair">${button('share')}${button('download', true)}</div>
      ${
        v.media.length
          ? `<details id="choices"><summary>${t('choose')} <span></span></summary>
        <div class="media-options">${v.media.map((m, i) => `<button aria-pressed="true" aria-label="${t(m.kind === 'art' ? 'drawingLabel' : 'photoLabel')} ${i + 1}"><img src="${m.src}" alt=""></button>`).join('')}</div>
      </details>`
          : ''
      }`;
    const canvas = $('preview'),
      toggle = $('include'),
      options = [...view.querySelectorAll('#choices button')];
    const actions = view.querySelectorAll('[data-act=share],[data-act=download]');
    let revision = 0,
      file;
    const artwork = Promise.all([vector(stamp(v)), vector(mascot('cheer'))]);
    async function preview() {
      const rev = ++revision,
        current = () => active() && rev === revision;
      file = null;
      actions.forEach((b) => (b.disabled = true));
      $('preview-error').textContent = '';
      const media = v.media.filter((_, i) => toggle.checked && included[i]);
      if (toggle) {
        $('choices').hidden = !toggle.checked;
        $('choices').querySelector('span').textContent = '(' + media.length + '/' + v.media.length + ')';
        options.forEach((b, i) => b.setAttribute('aria-pressed', included[i]));
      }
      // Keep the date legible and fit whole drawings, including the corners.
      // Grow the grid for bigger albums while keeping mobile canvas memory bounded.
      const cols = Math.max(2, Math.ceil(Math.sqrt(media.length * 0.72)));
      const rows = Math.ceil(media.length / cols),
        cell = 936 / cols;
      const height = media.length ? 810 + Math.round(rows * cell * 0.85) : 1080;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      try {
        const [seal, lizard] = await artwork;
        if (!current()) return;
        ctx.fillStyle = '#fffae9';
        ctx.fillRect(0, 0, 1080, height);
        ctx.strokeStyle = '#30644d';
        ctx.lineWidth = 6;
        ctx.strokeRect(28, 28, 1024, height - 56);
        ctx.textAlign = 'center';
        ctx.fillStyle = '#185540';
        ctx.font = '900 84px system-ui';
        ctx.fillText(walk().name, 540, 141, 940);
        ctx.font = 'bold 40px system-ui';
        ctx.fillText(walk().town + ' · Mallorca', 540, 207);
        const size = media.length ? 478 : 660;
        ctx.drawImage(seal, 540 - size * 0.755, 245, size, size);
        ctx.drawImage(lizard, 540 + size * 0.2, 245 + size * 0.35, size * 0.55, size * 0.605);
        for (let i = 0; i < media.length; i++) {
          const im = await load(media[i].src);
          if (!current()) return;
          const row = Math.floor(i / cols),
            count = Math.min(cols, media.length - row * cols);
          const scale = Math.min((count === 1 ? 864 : cell * 0.89) / im.width, (cell * 0.72) / im.height);
          const w = im.width * scale,
            h = im.height * scale;
          ctx.save();
          ctx.translate(540 + ((i % cols) - (count - 1) / 2) * cell, 728 + (row + 0.5) * cell * 0.85);
          ctx.rotate(i % 2 ? 0.033 : -0.033);
          ctx.fillStyle = '#fff';
          ctx.shadowBlur = 14;
          ctx.shadowColor = '#4334';
          ctx.shadowOffsetY = 5;
          const border = cell * 0.026;
          ctx.fillRect(-w / 2 - border, -h / 2 - border, w + 2 * border, h + 2 * border);
          ctx.shadowColor = 'transparent';
          ctx.drawImage(im, -w / 2, -h / 2, w, h);
          ctx.restore();
        }
        ctx.font = 'bold 32px system-ui';
        ctx.fillText(App.NAME, 540, height - 58);
        // Chrome can defer toBlob indefinitely while a phone is scrolling.
        // Encode the bounded preview once and send those exact bytes to both actions.
        const blob = await fetch(canvas.toDataURL('image/png')).then((response) => response.blob());
        if (!current()) return;
        if (!blob.size || blob.type !== 'image/png') throw Error('PNG');
        file = new File([blob], v.walk + '-' + v.date + '.png', { type: 'image/png' });
        actions.forEach((b) => (b.disabled = false));
      } catch {
        if (current()) $('preview-error').textContent = t('previewError');
      }
    }
    if (toggle) toggle.onchange = preview;
    options.forEach(
      (b, i) =>
        (b.onclick = () => {
          included[i] = !included[i];
          if (!included.some(Boolean)) {
            toggle.checked = false;
            included.fill(true);
          }
          preview();
        }),
    );
    acts.download = () => {
      if (!file) return;
      const a = document.createElement('a');
      a.download = file.name;
      a.href = URL.createObjectURL(file);
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 30000);
    };
    acts.share = async () => {
      if (!file) return;
      const files = [file];
      if (!navigator.canShare?.({ files })) return App.toast(t('noShare'));
      try {
        await navigator.share({ files });
      } catch (e) {
        if (e.name !== 'AbortError') App.toast(t('noShare'));
      }
    };
    preview();
  });
  Object.assign(T, {
    origin: tr('¿Desde dónde salís?', 'Des d’on sortiu?', 'Where are you starting?'),
    gps: tr('Usar mi ubicación', 'Usa la meva ubicació', 'Use my location'),
    town: tr('Elegir un pueblo', 'Tria un poble', 'Choose a town'),
    change: tr('Cambiar', 'Canvia', 'Change'),
    here: tr('Mi ubicación', 'La meva ubicació', 'My location'),
    distance: tr(
      'En línea recta hasta la ermita, junto al inicio',
      'En línia recta fins a l’ermita, devora l’inici',
      'Straight line to the chapel near the start',
    ),
    denied: tr(
      'Ubicación no disponible. Elige un pueblo.',
      'Ubicació no disponible. Tria un poble.',
      'Location unavailable. Choose a town.',
    ),
  });
  const towns = {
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
  let origin,
    request = 0;
  function distance([lat, lng], [a, b]) {
    const rad = Math.PI / 180;
    const h =
      Math.sin(((lat - a) * rad) / 2) ** 2 +
      Math.cos(lat * rad) * Math.cos(a * rad) * Math.sin(((lng - b) * rad) / 2) ** 2;
    return 12742 * Math.asin(Math.sqrt(h));
  }
  App.homeCards.unshift(
    () =>
      `<section class="origin">${
        origin
          ? `<div>${place(origin.name || t('here'))}<button data-act="change">${t('change')}</button></div><small>≈ ${distance(
              origin.point,
              walk().pin,
            )
              .toFixed(1)
              .replace('.', App.lang === 'en' ? '.' : ',')} km · ${t('distance')}</small>`
          : `<strong>${t('origin')}</strong><div class="pair">${button('gps')}<label class="btn ghost">${t('town')} ⌄<select aria-label="${t('town')}" id="town"><option value="">${t('town')}</option>${Object.keys(
              towns,
            )
              .map((n) => `<option>${n}</option>`)
              .join('')}</select></label></div><small id="error" role="status"></small>`
      }</section>`,
  );
  function choose(value) {
    request++;
    origin = value;
    if (document.body.dataset.route === 'home') App.route();
  }
  document.addEventListener('change', (e) => {
    if (e.target.id === 'town' && towns[e.target.value])
      choose({ name: e.target.value, point: towns[e.target.value] });
  });
  acts.change = () => choose(null);
  acts.gps = (b) => {
    const id = ++request;
    b.disabled = true;
    b.textContent = '…';
    const failed = () => {
      if (id === request && $('error')) {
        $('error').textContent = t('denied');
        b.disabled = false;
        b.textContent = t('gps');
      }
    };
    if (!navigator.geolocation) return failed();
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (id === request) choose({ point: [coords.latitude, coords.longitude] });
      },
      failed,
      { timeout: 9000 },
    );
  };
})();
