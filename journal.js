// A transaction commits one whole visit, including its draft and resized media.
// The kit includes all visits in its portable backup. The pages of the scrapbook are below.
window.Journal = (() => {
  const db = new Promise((resolve, reject) => {
    const req = indexedDB.open(App.ID, 1);
    req.onupgradeneeded = () => req.result.createObjectStore('visits', { keyPath: 'id' });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  async function transaction(write, run) {
    const connection = await db;
    return new Promise((resolve, reject) => {
      const tx = connection.transaction('visits', write ? 'readwrite' : 'readonly');
      const result = run(tx.objectStore('visits'));
      tx.oncomplete = () => resolve(result?.result);
      tx.onabort = () => reject(tx.error);
    });
  }
  const all = () => transaction(false, (s) => s.getAll()).then((items) => items.reverse());
  const get = (id) => transaction(false, (s) => s.get(id));
  const put = (visit) => transaction(true, (s) => s.put(visit));
  const remove = (id) => transaction(true, (s) => s.delete(id));
  function valid(v) {
    return (
      v &&
      /^\d{13}$/.test(v.id) &&
      /^[a-z][a-z0-9-]{0,39}$/.test(v.walk) && // also a walk this version does not know: its page is kept
      /^\d{4}-\d\d-\d\d$/.test(v.date) &&
      Array.isArray(v.media) &&
      v.media.every(
        (m) =>
          ['photo', 'art'].includes(m.kind) && /^data:image\/(jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(m.src),
      ) &&
      Array.isArray(v.draft) &&
      v.draft.every(
        (s) =>
          /^#[a-f0-9]{6}$/i.test(s.color) &&
          s.points.every((p) => p.length === 2 && p.every(Number.isFinite)),
      )
    );
  }
  Kit.backup.start({
    collect: all,
    restore(items) {
      if (!Array.isArray(items) || !items.every(valid)) throw Error('Invalid journal');
      return transaction(true, (s) => {
        s.clear();
        for (const v of items) s.put(v);
      });
    },
  });
  return { all, get, put, remove };
})();

// The scrapbook: winning a stamp, the list of visits, a visit's page, the drawing and the postcard.
(() => {
  const { T, t, view, acts, routes, go, $, esc, mascot, dateFmt, store } = App;
  const { about, resume, stamp, tr, back, link, button } = App.walks;
  Object.assign(T, {
    book: tr('Cuaderno', 'Quadern', 'Scrapbook'),
    family: tr('Cuaderno familiar', 'Quadern familiar', 'Family scrapbook'),
    see: tr('¡Mirad la isla!', 'Mirau l’illa!', 'Look at the island!'),
    toIsland: tr('Ir a la isla', 'Cap a l’illa', 'To the island'),
    resume: tr('Seguir la excursión', 'Continuau l’excursió', 'Continue the walk'),
    againTitle: tr('Ya tenéis este sello', 'Ja teniu aquest segell', 'You already have this stamp'),
    again: tr(
      '¿Hacemos una página nueva para hoy? La del {date} se queda como está.',
      'Feim una pàgina nova per avui? La del {date} queda com està.',
      'Shall we start a new page for today? The one from {date} stays as it is.',
    ),
    newPage: tr('Página nueva', 'Pàgina nova', 'New page'),
    oldPage: tr('Abrir la del {date}', 'Obrir la del {date}', 'Open the one from {date}'),
    empty: tr(
      'Aquí guardaréis los sellos de vuestras excursiones, con fotos y dibujos.',
      'Aquí hi desareu els segells de les vostres excursions, amb fotos i dibuixos.',
      'Your stamps will live here, one for each walk, with photos and drawings.',
    ),
    photo: tr('Foto', 'Foto', 'Photo'),
    draw: tr('Dibujo', 'Dibuix', 'Drawing'),
    undo: tr('Deshacer', 'Desfés', 'Undo'),
    erase: tr('Goma', 'Goma', 'Eraser'),
    save: tr('Guardar dibujo', 'Desa el dibuix', 'Save drawing'),
    postcard: tr('Compartir excursión', 'Comparteix l’excursió', 'Share the walk'),
    includeMedia: tr('Incluir fotos y dibujos', 'Inclou fotos i dibuixos', 'Include photos and drawings'),
    choose: tr('Elegir imágenes', 'Tria les imatges', 'Choose images'),
    previewError: tr(
      'No se pudo crear la postal. Prueba con menos imágenes.',
      'No s’ha pogut crear la postal. Prova amb menys imatges.',
      'Couldn’t create the postcard. Try fewer images.',
    ),
    share: tr('Compartir', 'Comparteix', 'Share'),
    download: tr('Guardar imagen', 'Desa la imatge', 'Save image'),
    backup: tr('Copia de seguridad', 'Còpia de seguretat', 'Back up or restore'),
    storageError: tr(
      'No se pudo abrir o guardar la página. Comprobad el espacio disponible.',
      'No s’ha pogut obrir o desar la pàgina. Comprovau l’espai disponible.',
      'Couldn’t open or save this page. Check available storage.',
    ),
    retry: tr(
      'Prueba otra foto de tu galería.',
      'Prova una altra foto de la galeria.',
      'Try another photo from your library.',
    ),
    noShare: tr(
      'Guarda la imagen para compartirla.',
      'Desa la imatge per compartir-la.',
      'Save the image to share it.',
    ),
    remove: tr('¿Eliminar esta imagen?', 'Voleu eliminar aquesta imatge?', 'Delete this image?'),
    forget: tr('Eliminar excursiones', 'Elimina excursions', 'Delete walks'),
    forgetHint: tr(
      'Se borra la página del cuaderno, con sus fotos y dibujos. Si era la única de ese lugar, vuelve a estar a lápiz en la isla.',
      'S’elimina la pàgina del quadern, amb les fotos i els dibuixos. Si era l’única d’aquell lloc, torna a estar en llapis a l’illa.',
      'This deletes the scrapbook page, with its photos and drawings. If it was the only one of that place, the island shows it in pencil again.',
    ),
    forgetOne: tr('Eliminar: {walk}, {date}', 'Elimina: {walk}, {date}', 'Delete: {walk}, {date}'),
    forgetAsk: tr(
      '{walk}, {date}. ¿Eliminar esta página, con sus fotos y dibujos? No se puede deshacer.',
      '{walk}, {date}. Voleu eliminar aquesta pàgina, amb les fotos i els dibuixos? No es pot desfer.',
      '{walk}, {date}. Delete this page, with its photos and drawings? This cannot be undone.',
    ),
  });
  App.tabs.splice(
    0,
    1,
    { id: 'home', hash: '#/', icon: App.walks.icon('walks'), label: 'walks' },
    { id: 'book', hash: '#/book', icon: App.walks.icon('book'), label: 'book' },
  );

  // ---------- winning a stamp ----------
  // A walk with no visit makes one. Another day it is a new page, asked first. The same day it opens today's.
  let claiming = false,
    reveal = false;
  const today = () => {
    const now = new Date();
    return new Date(+now - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  };
  App.today = today;
  async function newVisit(walk, first) {
    if (claiming) return;
    claiming = true;
    App.busy(true, 'stamp');
    try {
      const v = { id: String(Date.now()), date: today(), walk, media: [], draft: [] };
      await Journal.put(v);
      if (first) store.set('colour', walk); // the island still has to get this colour: island.js plays it once
      store.set('place', walk);
      reveal = true;
      Sound.play('win');
      go(`#/visit/${v.id}`);
    } catch {
      App.toast(t('storageError'));
    } finally {
      claiming = false;
      App.busy(false, 'stamp');
    }
  }
  acts.claim = async (el) => {
    const walk = el.dataset.walk;
    let last;
    try {
      last = (await Journal.all()).find((v) => v.walk === walk);
    } catch {
      return App.toast(t('storageError'));
    }
    if (!last) return newVisit(walk, true);
    if (last.date === today()) return go(`#/visit/${last.id}`);
    const date = dateFmt(last.date);
    const { body, close } = Kit.sheet.open({
      title: t('againTitle'),
      body: `<p>${t('again', { date })}</p><button type="button" class="btn">${t('newPage')}</button><button type="button" class="btn ghost">${t('oldPage', { date })}</button>`,
    });
    const [fresh, old] = body.querySelectorAll('button');
    fresh.onclick = () => (close(), newVisit(walk, false));
    old.onclick = () => (close(), go(`#/visit/${last.id}`));
  };

  // ---------- the scrapbook ----------
  acts.backup = () => Kit.backup.open();
  routes.book = {
    tab: 'book',
    async render(_, active) {
      const visits = await Journal.all();
      if (!active()) return;
      view.innerHTML = `<h1>${t('family')}</h1>${
        visits.length
          ? visits
              .map(
                (v) => `<a class="entry" href="#/visit/${v.id}">${stamp(v.walk, v)}<div><h2>${about(v.walk).name}</h2>${dateFmt(v.date)}</div>${v.media.length ? `<img src="${v.media.at(-1).src}" alt="">` : ''}</a>`,
              )
              .join('')
          : `<div class="empty">${mascot('idle')}<p>${t('empty')}</p>${link('', t('toIsland'))}</div>`
      }${button('backup', 'ghost')}`;
    },
  };

  // ---------- deleting a visit: folded away at the end of the footer's More ----------
  async function forget(v) {
    await Journal.remove(v.id);
    if ((await Journal.all()).some((x) => x.walk === v.walk)) return;
    // Its last page: the walk is as new, so its next stamp gives the island its colour again.
    const { [v.walk]: _, ...trail } = store.get('trail') || {};
    store.set('trail', trail);
    if (store.get('colour') === v.walk) store.set('colour', null);
  }
  Kit.more.add({
    id: 'forget',
    order: 90,
    async render(box, sheet) {
      const section = box.parentElement;
      section.hidden = true; // until there is something to delete
      const visits = await Journal.all();
      if (!visits.length) return;
      const words = (v) => ({ walk: about(v.walk).name, date: dateFmt(v.date) });
      box.innerHTML = `<details class="forget"><summary>${t('forget')}</summary><p>${t('forgetHint')}</p><ul>${visits
        .map((v) => `<li><span><b>${words(v).walk}</b> ${words(v).date}</span><button type="button" aria-label="${esc(t('forgetOne', words(v)))}">×</button></li>`)
        .join('')}</ul></details>`;
      section.hidden = false;
      box.querySelectorAll('button').forEach((b, i) => {
        b.onclick = async () => {
          const v = visits[i];
          if (!confirm(t('forgetAsk', words(v)))) return;
          try {
            await forget(v);
          } catch {
            sheet.close();
            return App.toast(t('storageError'));
          }
          b.parentElement.remove();
          section.hidden = !box.querySelector('li');
          if (location.hash.endsWith(`/${v.id}`)) go('#/book'); // its own page was open: this closes the sheet too
          else App.route();
        };
      });
    },
  });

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
    const w = about(v.walk),
      onward = v.date === today() && resume(v.walk);
    view.innerHTML = `${back('book', t('family'))}<div class="page"><h1>${w.name}</h1>${dateFmt(v.date)}
      <div class="earned">${stamp(v.walk, v)}${mascot('cheer')}</div>
      ${button('see', 'big')}${onward ? link(onward, t('resume'), 'ghost') : ''}
      <div class="gallery">${v.media.map((m, i) => `<figure><img alt="${t(m.kind === 'art' ? 'draw' : 'photo')}" src="${m.src}"><button type="button" aria-label="${t('remove')}" data-remove="${i}">×</button></figure>`).join('')}</div>
      <div class="pair">${button('photo', 'ghost')}${button('draw', 'ghost')}</div><input hidden type="file" accept="image/*" id="file">
      ${button('postcard', 'ghost')}</div>`;
    acts.see = () => {
      store.set('place', v.walk);
      go('#/');
    };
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
    const colors = ['#185540', '#138bb0', '#eda71d', '#ce502e', '#9957ae', '#8a5a35'];
    view.innerHTML =
      back(`visit/${v.id}`, about(v.walk).name) +
      `<h1 class="ask">${t(about(v.walk).prompt || 'draw')}</h1>
 <canvas id="pad" width="1000" height="900"></canvas><div class="tools">${colors.map((c, i) => `<button style="--color:${c}" aria-label="${t([tr('Verde', 'Verd', 'Green'), tr('Azul', 'Blau', 'Blue'), tr('Amarillo', 'Groc', 'Yellow'), tr('Rojo', 'Vermell', 'Red'), tr('Violeta', 'Violeta', 'Purple'), tr('Marrón', 'Marró', 'Brown')][i])}" data-color="${c}"></button>`).join('')}<button data-color="#ffffff">${t('erase')}</button></div><div class="bar">${button('undo', 'ghost')}${button('save')}</div>`;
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
    const w = about(v.walk),
      included = v.media.map(() => true);
    view.innerHTML =
      back(`visit/${v.id}`, w.name) +
      `<h1>${t('postcard')}</h1>
      ${v.media.length ? `<label class="include-media"><input id="include" type="checkbox" role="switch" checked>${t('includeMedia')}</label>` : ''}
      <canvas width="1080" height="1080" id="preview" aria-label="${esc(w.name + ' · ' + dateFmt(v.date))}"></canvas>
      <div id="preview-error" role="alert"></div>
      ${
        v.media.length
          ? `<details id="choices"><summary>${t('choose')} <span></span></summary>
        <div class="media-options">${v.media.map((m, i) => `<button aria-pressed="true" aria-label="${t(m.kind === 'art' ? 'draw' : 'photo')} ${i + 1}"><img src="${m.src}" alt=""></button>`).join('')}</div>
      </details>`
          : ''
      }<div class="bar">${button('share')}${button('download', 'ghost')}</div>`;
    const canvas = $('preview'),
      toggle = $('include'),
      options = [...view.querySelectorAll('#choices button')];
    const actions = view.querySelectorAll('[data-act=share],[data-act=download]');
    let revision = 0,
      file;
    const artwork = Promise.all([vector(stamp(v.walk, v)), vector(mascot('cheer'))]);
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
        ctx.fillText(w.name, 540, 141, 940);
        ctx.font = 'bold 40px system-ui';
        ctx.fillText(w.town + (w.town === 'Mallorca' ? '' : ' · Mallorca'), 540, 207);
        const size = media.length ? 478 : 660;
        ctx.drawImage(seal, 540 - size * 0.755, 245, size, size);
        ctx.drawImage(lizard, 540 + size * 0.2, 245 + size * 0.35, size * 0.55, size * 0.605);
        for (let i = 0; i < media.length; i++) {
          const im = await load(media[i].src);
          if (!current()) return;
          const row = Math.floor(i / cols),
            count = Math.min(cols, media.length - row * cols);
          const scale = Math.min((count === 1 ? 864 : cell * 0.89) / im.width, (cell * 0.72) / im.height);
          const wide = im.width * scale,
            h = im.height * scale;
          ctx.save();
          ctx.translate(540 + ((i % cols) - (count - 1) / 2) * cell, 728 + (row + 0.5) * cell * 0.85);
          ctx.rotate(i % 2 ? 0.033 : -0.033);
          ctx.fillStyle = '#fff';
          ctx.shadowBlur = 14;
          ctx.shadowColor = '#4334';
          ctx.shadowOffsetY = 5;
          const border = cell * 0.026;
          ctx.fillRect(-wide / 2 - border, -h / 2 - border, wide + 2 * border, h + 2 * border);
          ctx.shadowColor = 'transparent';
          ctx.drawImage(im, -wide / 2, -h / 2, wide, h);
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
})();
