// A transaction commits one whole visit, including its draft and resized media.
// The kit includes all visits in its portable backup.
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
  function valid(v) {
    return (
      v &&
      /^\d{13}$/.test(v.id) &&
      v.walk === 'ufanes' &&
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
  return { all, get, put };
})();
