'use strict';
/* 獨立版：所有資料（含照片）只存在這台電腦的瀏覽器 IndexedDB，不經過任何伺服器。
   提供與 claude.ai 版相同的 claude.use() 介面：db / user / assets / downloads。 */
(() => {
  window.STANDALONE = true;
  const IDB_NAME = 'photo-research-toolkit', DOCS = 'docs', BLOBS = 'blobs';
  const open = () => new Promise((res, rej) => { const r = indexedDB.open(IDB_NAME, 1); r.onupgradeneeded = () => { const d = r.result; if (!d.objectStoreNames.contains(DOCS)) d.createObjectStore(DOCS); if (!d.objectStoreNames.contains(BLOBS)) d.createObjectStore(BLOBS); }; r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  const idbP = open();
  const tx = async (store, mode, fn) => { const d = await idbP; return new Promise((res, rej) => { const t = d.transaction(store, mode); const s = t.objectStore(store); const out = fn(s); t.oncomplete = () => res(out?.result ?? out); t.onerror = () => rej(t.error); }); };
  const err = (code, message) => Object.assign(new Error(message), { code });

  /* ---------- 文件資料庫 ---------- */
  const mem = new Map();            // path -> data
  const listeners = new Map();      // collection path -> Set(fn)
  const ready = (async () => { const d = await idbP; await new Promise((res, rej) => { const t = d.transaction(DOCS, 'readonly'); const c = t.objectStore(DOCS).openCursor(); c.onsuccess = () => { const cur = c.result; if (cur) { mem.set(cur.key, cur.value); cur.continue(); } else res(); }; c.onerror = () => rej(c.error); }); })();
  const colOf = path => path.split('/').slice(0, -1).join('/');
  const freeze = o => JSON.parse(JSON.stringify(o));
  const snapDoc = (path, data) => ({ id: path.split('/').pop(), exists: data !== undefined, data: () => data === undefined ? undefined : freeze(data), metadata: { fromCache: false, hasPendingWrites: false } });
  const snapCol = col => { const docs = []; for (const [p, d] of mem) if (colOf(p) === col) docs.push(snapDoc(p, d)); docs.sort((a, b) => a.id < b.id ? -1 : 1); return { docs, size: docs.length, empty: !docs.length, docChanges: () => [], metadata: { fromCache: false, hasPendingWrites: false } }; };
  const notify = col => setTimeout(() => (listeners.get(col) || []).forEach(fn => { try { fn(snapCol(col)); } catch (e) { console.error(e); } }), 0);
  const merge = (a, b) => { for (const k in b) { if (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a[k] && typeof a[k] === 'object' && !Array.isArray(a[k])) a[k] = merge({ ...a[k] }, b[k]); else a[k] = b[k]; } return a; };
  const persist = (path, data) => tx(DOCS, 'readwrite', s => data === undefined ? s.delete(path) : s.put(data, path));
  function docRef(path) {
    return {
      id: path.split('/').pop(), path,
      async get() { await ready; return snapDoc(path, mem.get(path)); },
      async set(data) { await ready; const d = freeze(data); mem.set(path, d); notify(colOf(path)); await persist(path, d); },
      async update(data) { await ready; if (!mem.has(path)) throw err('invalid_argument', 'document does not exist'); const d = merge(freeze(mem.get(path)), freeze(data)); mem.set(path, d); notify(colOf(path)); await persist(path, d); },
      async delete() { await ready; mem.delete(path); notify(colOf(path)); await persist(path, undefined); },
      onSnapshot(next) { let live = true; ready.then(() => live && next(snapDoc(path, mem.get(path)))); return () => { live = false; }; },
      collection: sub => colRef(path + '/' + sub)
    };
  }
  function colRef(col) {
    return {
      path: col,
      doc: id => docRef(col + '/' + (id || Math.random().toString(36).slice(2, 12))),
      async add(data) { const r = docRef(col + '/' + Math.random().toString(36).slice(2, 12)); await r.set(data); return r; },
      async get() { await ready; return snapCol(col); },
      onSnapshot(next) { const set = listeners.get(col) || new Set(); listeners.set(col, set); set.add(next); ready.then(() => set.has(next) && next(snapCol(col))); return () => set.delete(next); },
      where() { return this; }, orderBy() { return this; }, limit() { return this; }
    };
  }
  const db = { doc: docRef, collection: colRef };

  /* ---------- 使用者（單機：本人即為研究主持人） ---------- */
  let uid = localStorage.getItem('prt-uid'); if (!uid) { uid = 'local-' + Math.random().toString(36).slice(2, 10); localStorage.setItem('prt-uid', uid); }
  const user = {
    id: async () => uid, me: async () => ({ id: uid, name: localStorage.getItem('prt-name') || '' }),
    isOwner: async () => true, canEdit: async () => true, can: async () => true,
    profiles: async ids => Object.fromEntries(ids.map(i => [i, { id: i, name: i === uid ? (localStorage.getItem('prt-name') || '我') : '' }]))
  };

  /* ---------- 照片儲存 ---------- */
  const urls = new Map(), loading = new Set();
  const assets = {
    async upload(blob) { const id = 'img-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); await tx(BLOBS, 'readwrite', s => s.put(blob, id)); urls.set(id, URL.createObjectURL(blob)); return { id, url: urls.get(id), sizeBytes: blob.size, contentType: blob.type }; },
    async delete(id) { await tx(BLOBS, 'readwrite', s => s.delete(id)); if (urls.has(id)) { URL.revokeObjectURL(urls.get(id)); urls.delete(id); } },
    async list() { return { assets: [], usage: {} }; }
  };
  /* 同步取得照片網址：未載入時先回傳空白，載入後重畫 */
  window.blobUrl = id => {
    if (!id) return ''; if (urls.has(id)) return urls.get(id);
    if (!loading.has(id)) { loading.add(id); tx(BLOBS, 'readonly', s => s.get(id)).then(b => { if (b) { urls.set(id, URL.createObjectURL(b)); typeof schedule === 'function' && schedule(); } }); }
    return 'data:image/gif;base64,R0lGODlhAQABAAAAACw=';
  };
  window.getBlob = id => tx(BLOBS, 'readonly', s => s.get(id));

  /* ---------- 下載 ---------- */
  const downloads = {
    async save({ filename, data }) { const b = data instanceof Blob ? data : new Blob([data]); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = filename; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); return { status: 'saved' }; }
  };

  /* ---------- 完整備份（含照片）與還原 ---------- */
  const toDataURL = b => new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(b); });
  window.backupAll = async () => {
    await ready; const docs = Object.fromEntries(mem); const blobs = {};
    const keys = await tx(BLOBS, 'readonly', s => s.getAllKeys());
    for (const k of keys) { const b = await window.getBlob(k); if (b) blobs[k] = await toDataURL(b); }
    return JSON.stringify({ schema: 'moment-photo-research/backup-v1', exportedAt: new Date().toISOString(), docs, blobs });
  };
  window.restoreAll = async (text, mode) => {
    const data = JSON.parse(text); if (data.schema !== 'moment-photo-research/backup-v1') throw new Error('不是此工具的備份檔');
    await ready;
    if (mode === 'replace') { mem.clear(); await tx(DOCS, 'readwrite', s => s.clear()); }
    for (const [p, d] of Object.entries(data.docs || {})) { if (mode !== 'replace' && mem.has(p)) continue; mem.set(p, d); await persist(p, d); }
    for (const [k, uri] of Object.entries(data.blobs || {})) { const b = await (await fetch(uri)).blob(); await tx(BLOBS, 'readwrite', s => s.put(b, k)); }
    new Set([...mem.keys()].map(colOf)).forEach(notify); ['scenes', 'photos', 'classifications', 'validations', 'sets', 'comparisons', 'disagreements', 'criteria', 'insights', 'config'].forEach(notify);
  };
  window.wipeAll = async () => { mem.clear(); await tx(DOCS, 'readwrite', s => s.clear()); await tx(BLOBS, 'readwrite', s => s.clear()); ['scenes', 'photos', 'classifications', 'validations', 'sets', 'comparisons', 'disagreements', 'criteria', 'insights', 'config'].forEach(notify); };

  navigator.storage?.persist?.().catch(() => {});
  const caps = { db, user, assets, downloads };
  window.claude = { use: async name => caps[name] ?? null };
})();
