'use strict';
/* ---------- 基礎工具 ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uniq = a => [...new Set(a.filter(Boolean))];
const arr = v => Array.isArray(v) ? v : [];
const todayStr = () => { const t = new Date(); return t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0'); };
const fmtTime = ms => { if (!ms) return ''; const t = new Date(ms); return (t.getMonth() + 1) + '/' + t.getDate() + ' ' + String(t.getHours()).padStart(2, '0') + ':' + String(t.getMinutes()).padStart(2, '0'); };
const rid = (n = 4) => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => '0123456789ABCDEFGHJKLMNPQRSTUVWXYZ'[b % 34]).join('');
function newPid() { const t = new Date(); return 'P-' + String(t.getFullYear()).slice(2) + String(t.getMonth() + 1).padStart(2, '0') + String(t.getDate()).padStart(2, '0') + '-' + rid(4); }
function setPath(o, path, v) { const ks = path.split('.'); let c = o; ks.slice(0, -1).forEach(k => { c[k] = (c[k] && typeof c[k] === 'object' && !Array.isArray(c[k])) ? { ...c[k] } : {}; c = c[k]; }); c[ks[ks.length - 1]] = v; return o; }
const getPath = (o, path) => path.split('.').reduce((a, k) => a?.[k], o);
function deepMerge(a, b) { for (const k in b) { if (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a[k] && typeof a[k] === 'object' && !Array.isArray(a[k])) a[k] = deepMerge({ ...a[k] }, b[k]); else a[k] = b[k]; } return a; }
const clone = o => JSON.parse(JSON.stringify(o ?? null));

/* ---------- 狀態 ---------- */
const COLS = ['scenes', 'photos', 'classifications', 'validations', 'sets', 'comparisons', 'disagreements', 'criteria', 'insights', 'config'];
const S = {}; COLS.forEach(c => S[c] = new Map());
const LOADED = new Set();
let DB = null, USER = null, ASSETS = null, DL = null, ME = null, CAN_EDIT = false, IS_OWNER = false, ROLE = 'researcher', READY = false, DB_FAIL = false;
const NAMES = {}; const ASKED = new Set();
const UI = {
  view: 'overview', lib: { q: '', moment: '', usage: '', consent: '', status: '', sort: 'new', mode: 'grid', sel: [] },
  chk: { moment: '', open: {} }, div: { tab: 'matrix', dim: 'subject', moment: 'daily', pick: [] },
  cls: { pid: null, filter: 'todo', moment: '', showOthers: false, tab: 'batch', bsel: [] },
  val: { list: 'queue', usage: '', moment: '', page: 0 },
  dis: { cat: '', show: 'open' }, fnd: { cell: null }, crit: { st: '' }, rq: { kind: '' }, drawer: null
};

/* ---------- 資料選取 ---------- */
const photos = () => [...S.photos.values()].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
const scenes = () => [...S.scenes.values()].sort((a, b) => MOMENTS.findIndex(m => m.k === a.moment) - MOMENTS.findIndex(m => m.k === b.moment) || (a.order ?? 99) - (b.order ?? 99) || String(a.code).localeCompare(String(b.code)));
const project = () => S.config.get('project') || {};
const momentsOf = p => uniq([...arr(p.sceneIds).map(id => S.scenes.get(id)?.moment), ...arr(p.extraMoments)]);
const photosOfScene = id => photos().filter(p => arr(p.sceneIds).includes(id));
const classOf = pid => [...S.classifications.values()].filter(c => c.photoId === pid);
const hasClass = c => c && (arr(c.usages).length || c.review);
function teamUsages(pid) {
  const cs = classOf(pid).filter(hasClass); if (!cs.length) return null;
  const cnt = {}; cs.forEach(c => arr(c.usages).forEach(u => cnt[u] = (cnt[u] || 0) + 1));
  return USAGES.map(u => u.k).filter(u => cnt[u] * 2 >= cs.length);
}
function teamBrief(pid) { const cs = classOf(pid).filter(hasClass).sort((a, b) => (b.confidence === 'high') - (a.confidence === 'high')); return cs.map(c => c.brief).filter(Boolean)[0] || cs.flatMap(c => Object.values(c.reasons || {}).map(r => r?.text)).filter(Boolean)[0] || ''; }
function agreement(pid) {
  const v = S.validations.get(pid); if (!v || !v.verdict) return null;
  if (v.verdict === 'unsure') return 'unsure';
  const t = arr(v.teamSnapshot ?? teamUsages(pid)), f = arr(v.final);
  const same = t.length === f.length && t.every(x => f.includes(x));
  if (same) return 'agree';
  return t.some(x => f.includes(x)) ? 'partial' : 'disagree';
}
function sceneStatus(sc) {
  if (sc.status && sc.status !== 'auto') return sc.status;
  const n = photosOfScene(sc.id).length, target = project().targetPerScene || 3;
  return n === 0 ? 'none' : n >= target ? 'done' : 'partial';
}
const SC_ST = { none: '未收集 Not Collected', partial: '部分收集 Partially', done: '已收集 Collected' };
const isQueued = p => !S.validations.get(p.id)?.verdict && classOf(p.id).some(hasClass);
function consentOk(p, usage) { return p.consent?.[USAGE_CONSENT[usage]] === 'granted'; }
const canWrite = () => READY && ROLE !== 'observer';

/* ---------- 名稱 ---------- */
function nameOf(uid) {
  if (!uid) return '—'; if (DEMO_PEOPLE[uid]) return DEMO_PEOPLE[uid];
  if (uid === ME && !NAMES[uid]) return '我';
  if (NAMES[uid]) return NAMES[uid];
  if (USER && !ASKED.has(uid)) { ASKED.add(uid); USER.profiles([uid]).then(ps => { const n = ps?.[uid]?.name; if (n) { NAMES[uid] = n; schedule(); } }).catch(() => {}); }
  return '研究成員';
}

/* ---------- 圖像 ---------- */
const ART = new Map();
function hash(s) { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
function demoArt(p) {
  if (ART.has(p.id)) return ART.get(p.id);
  const h = hash(p.id), m = MOM[momentsOf(p)[0]] || MOM.unexpected, n = { '個人': 1, '雙人': 2, '小團體': 3, '大團體': 7, '無明確人物主體': 0 }[p.obs?.subject] ?? 2;
  const skins = ['#e9c9a8', '#d9b08c', '#c8956c', '#f0d5bb'], shirts = ['#7d9bb5', '#b58d7d', '#8fa67a', '#a88fb5', '#c9a35f', '#6f8f8a'];
  let figs = '';
  const far = n > 4; const sc = far ? .55 : 1;
  for (let i = 0; i < n; i++) {
    const x = n === 1 ? 200 : 70 + i * (260 / Math.max(1, n - 1)), y = far ? 175 : 160 + ((h >> i) & 1) * 6;
    const hair = (h >> (i + 3)) & 1 ? '#d8d6d0' : '#a9a49b';
    figs += `<g transform="translate(${x} ${y}) scale(${sc})"><rect x="-26" y="10" width="52" height="70" rx="22" fill="${shirts[(h + i) % shirts.length]}"/><circle cy="-8" r="20" fill="${skins[(h + i) % 4]}"/><path d="M-20 -12 a20 20 0 0 1 40 0 q-20 -8 -40 0z" fill="${hair}"/></g>`;
  }
  const obj = n === 0 ? '<rect x="120" y="150" width="160" height="50" rx="6" fill="#c9b79c"/><circle cx="200" cy="140" r="14" fill="#e6a65d"/>' : '';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><rect width="400" height="300" fill="${m.c}" opacity=".18"/><rect width="400" height="300" fill="#f4efe6" opacity=".55"/><rect y="215" width="400" height="85" fill="${m.c}" opacity=".22"/><rect x="40" y="205" width="320" height="16" rx="4" fill="#bfa98a" opacity=".8"/>${obj}${figs}<rect x="10" y="268" width="150" height="22" rx="4" fill="#fff" opacity=".85"/><text x="18" y="283" font-size="12" font-family="sans-serif" fill="#555">示範插圖・虛構人物</text></svg>`;
  const uri = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  ART.set(p.id, uri); return uri;
}
const imgSrc = p => p.demo ? demoArt(p) : (p.assetId ? (window.blobUrl ? window.blobUrl(p.assetId) : '/_blob/' + encodeURIComponent(p.assetId)) : '');
const img = (p, cls = '') => `<img class="${cls}" src="${esc(imgSrc(p))}" alt="照片 ${esc(p.id)}" loading="lazy">`;

/* ---------- 標籤 ---------- */
const tag = (txt, c, extra = '') => `<span class="tag" style="--c:${c}" ${extra}>${esc(txt)}</span>`;
const mTag = k => MOM[k] ? tag(MOM[k].zh, MOM[k].c) : '';
const uTag = k => USE[k] ? tag(USE[k].zh, USE[k].c) : (REVIEW[k] ? tag(REVIEW[k], '#77736b') : '');
const aTag = a => a ? tag(AGREE[a].zh, AGREE[a].c) : '';
const vTag = v => VERDICT[v] ? tag(VERDICT[v].zh, VERDICT[v].c) : '';
const demoBadge = p => p.demo ? '<span class="demo">示範</span>' : '';

/* ---------- 寫入 ---------- */
const WQ = new Map();
let pending = 0;
function setSync(txt, kind = '') { const el = $('#sync'); if (el) { el.textContent = txt; el.dataset.k = kind; } }
function queueWrite(path, fn) {
  pending++; setSync('儲存中…');
  const prev = WQ.get(path) || Promise.resolve();
  const next = prev.then(fn).then(() => { if (--pending === 0) setSync('已自動儲存 ' + fmtTime(Date.now()), 'ok'); })
    .catch(e => { pending--; console.error(e); setSync('儲存失敗', 'warn'); toast(e?.code === 'invalid_argument' ? '沒有寫入權限，請聯絡研究主持人' : e?.code === 'quota_exceeded' ? '資料庫已滿，請刪除部分資料' : '儲存失敗，請稍後再試'); });
  WQ.set(path, next); return next;
}
const HIST_DONE = new Set();
function snapshotOf(c) { const o = clone(c); delete o.history; delete o.id; return o; }
function patch(col, id, fieldPath, value, extra) {
  if (!canWrite()) { toast('目前角色為唯讀'); return; }
  const cur = S[col].get(id);
  const upd = fieldPath ? setPath({}, fieldPath, value) : {};
  Object.assign(upd, extra || {}); upd.updatedAt = Date.now(); upd.updatedBy = ME;
  if (col === 'classifications' && cur && hasClass(cur) && !HIST_DONE.has(id)) { upd.history = [...arr(cur.history), { ...snapshotOf(cur), savedAt: cur.updatedAt || cur.createdAt }].slice(-20); HIST_DONE.add(id); }
  if (col === 'classifications') HIST_DONE.add(id);
  const local = cur ? deepMerge(clone(cur), upd) : { ...(DEFAULTS[col]?.(id) || {}), ...upd };
  delete local.id; S[col].set(id, { ...local, id });
  schedule();
  return queueWrite(col + '/' + id, () => cur ? DB.doc(col + '/' + id).update(upd) : DB.doc(col + '/' + id).set(local));
}
function put(col, id, data) { if (!canWrite()) { toast('目前角色為唯讀'); return Promise.resolve(); } const d = clone(data); delete d.id; d.updatedAt = Date.now(); d.updatedBy = ME; S[col].set(id, { ...d, id }); schedule(); return queueWrite(col + '/' + id, () => DB.doc(col + '/' + id).set(d)); }
function del(col, id) { if (!canWrite()) return Promise.resolve(); S[col].delete(id); schedule(); return queueWrite(col + '/' + id, () => DB.doc(col + '/' + id).delete()); }
const DEFAULTS = {
  classifications: id => { const [photoId, researcher] = id.split('__'); return { photoId, researcher, usages: [], review: '', reasons: {}, whyNot: '', uncertain: '', hypothesis: '', brief: '', confidence: '', createdAt: Date.now(), history: [] }; },
  disagreements: id => ({ photoId: id, cats: [], newFactors: '', note: '' })
};

/* ---------- 上傳 ---------- */
async function shrink(file) {
  try {
    const bmp = await createImageBitmap(file); const max = 2048, r = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const cv = document.createElement('canvas'); cv.width = Math.round(bmp.width * r); cv.height = Math.round(bmp.height * r);
    cv.getContext('2d').drawImage(bmp, 0, 0, cv.width, cv.height);
    return await new Promise(res => cv.toBlob(b => res(b || file), 'image/jpeg', .86));
  } catch { return file; }
}
async function uploadFiles(files, sceneId) {
  files = [...files].filter(f => f.type.startsWith('image/') || /\.(jpe?g|png|heic|webp)$/i.test(f.name));
  if (!files.length) return;
  if (!ASSETS) { toast('此帳號無上傳權限（需 Contributor 以上），或照片儲存尚未就緒'); return; }
  if (!canWrite()) { toast('目前角色為唯讀'); return; }
  const sc = sceneId && S.scenes.get(sceneId); let done = 0, last = null;
  for (const f of files) {
    setSync(`上傳中 ${done + 1}/${files.length}…`);
    try {
      const blob = await shrink(f); const a = await ASSETS.upload(blob); const id = newPid();
      await put('photos', id, { pid: id, assetId: a.id, date: todayStr(), researcher: ME, sceneIds: sc ? [sc.id] : [], extraMoments: [], obs: {}, visual: {}, values: [], obsNote: '', interpNote: '', consent: { research: 'pending', internal: 'pending', family: 'pending', public: 'pending' }, consentNote: '', createdAt: Date.now(), createdBy: ME });
      done++; last = id;
    } catch (e) { console.error(e); toast(e?.code === 'unsupported_type' ? e.message : '有照片上傳失敗：' + (e?.message || '')); }
  }
  setSync(`已上傳 ${done} 張`, 'ok'); toast(`已上傳 ${done} 張照片${sc ? '，連結至 ' + sc.code : ''}`);
  if (done === 1 && last) openPhoto(last);
}

/* ---------- 對話框 / 提示 ---------- */
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => t.hidden = true, 3200); }
function modal(html, onMount) { const m = $('#modal'); $('#modalBody').innerHTML = html; m.hidden = false; onMount?.($('#modalBody')); setTimeout(() => $('#modalBody [autofocus]')?.focus(), 30); }
function closeModal() { $('#modal').hidden = true; $('#modalBody').innerHTML = ''; }
function confirmBox(msg, ok) { modal(`<h3>請確認</h3><p>${esc(msg)}</p><div class="row end"><button class="btn" data-act="closeModal">取消</button><button class="btn danger" id="cfOk">確定</button></div>`, b => $('#cfOk', b).onclick = () => { closeModal(); ok(); }); }

/* ---------- 渲染排程 ---------- */
let rq = false, dirty = false;
const typing = () => { const a = document.activeElement; return a && a.closest?.('#view, #drawer') && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && a.type !== 'checkbox' && a.type !== 'file'; };
function schedule() { if (rq) return; rq = true; requestAnimationFrame(() => { rq = false; if (typing()) { dirty = true; return; } render(); }); }
document.addEventListener('focusout', () => setTimeout(() => { if (dirty && !typing()) { dirty = false; render(); } }, 60));

/* ---------- 路由 ---------- */
const NAV = [
  ['overview', 'Research Overview', '研究總覽'], ['checklist', 'Photo Collection Checklist', '收集清單'], ['library', 'Photo Library', '照片庫'],
  ['diversity', 'Photo Diversity', '畫面差異'], ['classify', 'Photo Classification', '研究者分類'], ['validate', 'Expert Validation', '執行長驗證'],
  ['disagree', 'Disagreement Analysis', '差異分析'], ['findings', 'Findings & Insights', '研究發現'], ['criteria', 'Criteria Library', '分類標準'],
  ['questions', 'Research Questions', '研究問題'], ['settings', 'Project Settings', '專案設定']
];
function route() { const h = location.hash.slice(1); UI.view = NAV.some(n => n[0] === h) ? h : 'overview'; document.body.classList.remove('navopen'); render(); window.scrollTo(0, 0); }
window.addEventListener('hashchange', route);

function render() {
  $$('#nav a').forEach(a => a.classList.toggle('on', a.dataset.v === UI.view));
  $$('#bnav a').forEach(a => a.classList.toggle('on', a.dataset.v === UI.view));
  const n = NAV.find(n => n[0] === UI.view); $('#crumb').textContent = n[2] + ' · ' + n[1];
  $('#role').textContent = READY ? ROLES[ROLE] : '';
  const v = $('#view');
  if (DB_FAIL) { v.innerHTML = `<div class="empty"><h2>需要登入才能存取研究資料</h2><p>此工具的照片與研究紀錄只對受邀的研究團隊開放。請以 claude.ai 帳號登入，並請研究主持人將你加入此工具（Contributor 以上可寫入）。</p></div>`; return; }
  if (!READY) { v.innerHTML = `<div class="empty"><p class="mute">正在載入研究資料…</p></div>`; return; }
  try { v.innerHTML = VIEWS[UI.view](); VIEWS[UI.view + 'After']?.(v); }
  catch (e) { console.error(e); v.innerHTML = `<div class="empty"><p>畫面發生錯誤：${esc(e.message)}</p></div>`; }
  if (UI.drawer) renderDrawer();
}

/* ---------- 事件委派 ---------- */
const ACT = {};
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]'); if (!el) return;
  const f = ACT[el.dataset.act]; if (f) { e.preventDefault(); f(el, e); }
});
function bindVal(el) {
  const [col, id, field] = el.dataset.bind.split('|');
  let v = el.type === 'checkbox' ? el.checked : el.type === 'number' ? Number(el.value) : el.value;
  patch(col, id, field, v);
}
const deb = new Map();
document.addEventListener('input', e => {
  const el = e.target; if (!el.dataset?.bind || el.tagName === 'SELECT' || el.type === 'checkbox') return;
  clearTimeout(deb.get(el.dataset.bind)); setSync('編輯中…');
  deb.set(el.dataset.bind, setTimeout(() => bindVal(el), 900));
});
document.addEventListener('change', e => {
  const el = e.target;
  if (el.dataset?.bind) { clearTimeout(deb.get(el.dataset.bind)); bindVal(el); return; }
  if (el.dataset?.up !== undefined) { uploadFiles(el.files, el.dataset.up || null); el.value = ''; return; }
  if (el.dataset?.ui) { setPath(UI, el.dataset.ui, el.type === 'checkbox' ? el.checked : el.value); schedule(); }
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { if (!$('#modal').hidden) closeModal(); else if (UI.drawer) ACT.closeDrawer(); }
});
ACT.closeModal = () => closeModal();
/* 多選 / 單選 chips：data-bind="col|id|field" data-v */
ACT.toggle = el => { const [col, id, field] = el.dataset.bind.split('|'); const cur = arr(getPath(S[col].get(id) || {}, field)); const v = el.dataset.v; patch(col, id, field, cur.includes(v) ? cur.filter(x => x !== v) : [...cur, v]); };
ACT.pick = el => { const [col, id, field] = el.dataset.bind.split('|'); const cur = getPath(S[col].get(id) || {}, field); patch(col, id, field, cur === el.dataset.v ? '' : el.dataset.v); };
ACT.ui = el => { setPath(UI, el.dataset.k, el.dataset.v); schedule(); };
ACT.nav = () => document.body.classList.toggle('navopen');

/* chips 產生器 */
function chips(bind, opts, cur, multi = true, colorOf) {
  const sel = multi ? arr(cur) : [cur];
  return `<div class="chips">${opts.map(o => { const v = typeof o === 'string' ? o : o.k, l = typeof o === 'string' ? o : o.zh, on = sel.includes(v); const c = colorOf?.(v);
    return `<button type="button" class="chip${on ? ' on' : ''}" ${c ? `style="--c:${c}"` : ''} aria-pressed="${on}" data-act="${multi ? 'toggle' : 'pick'}" data-bind="${esc(bind)}" data-v="${esc(v)}">${esc(l)}</button>`; }).join('')}</div>`;
}
/* 本地 chips（不寫入 DB）：data-act="lt" data-k(UI path) */
function lchips(key, opts, cur, multi = true, colorOf) {
  const sel = multi ? arr(cur) : [cur];
  return `<div class="chips">${opts.map(o => { const v = typeof o === 'string' ? o : o.k, l = typeof o === 'string' ? o : o.zh, on = sel.includes(v); const c = colorOf?.(v);
    return `<button type="button" class="chip${on ? ' on' : ''}" ${c ? `style="--c:${c}"` : ''} aria-pressed="${on}" data-act="lt" data-m="${multi ? 1 : 0}" data-k="${esc(key)}" data-v="${esc(v)}">${esc(l)}</button>`; }).join('')}</div>`;
}
const LOCAL = {}; /* 模態表單的暫存 */
ACT.lt = el => { const k = el.dataset.k, v = el.dataset.v, multi = el.dataset.m === '1'; const cur = getPath(LOCAL, k);
  const nv = multi ? (arr(cur).includes(v) ? arr(cur).filter(x => x !== v) : [...arr(cur), v]) : (cur === v ? '' : v);
  setPath(LOCAL, k, nv); const wrap = el.parentElement; $$('.chip', wrap).forEach(b => { const on = multi ? arr(nv).includes(b.dataset.v) : nv === b.dataset.v; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
  el.dispatchEvent(new CustomEvent('lt', { bubbles: true })); };
const ucolor = k => USE[k]?.c, mcolor = k => MOM[k]?.c;

/* ---------- 匯出 ---------- */
function csv(rows) { return '﻿' + rows.map(r => r.map(v => { v = Array.isArray(v) ? v.join('; ') : String(v ?? ''); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(',')).join('\r\n'); }
async function save(filename, data) {
  if (!DL) { toast('此檢視無法下載檔案'); return; }
  try { await DL.save({ filename, data }); } catch (e) { if (e?.code !== 'declined') toast('下載未完成：' + (e?.message || e?.code)); }
}
function exportPhotosCSV() {
  const head = ['PhotoID', 'Demo', 'CollectionDate', 'Researcher', 'Moments', 'SceneIDs', 'SceneNames', ...OBS.map(o => o.k), ...VISUAL.map(v => 'visual_' + v.k), 'PotentialValues(interpretation)', 'ObservedBehavior(fact)', 'ResearcherInterpretation', ...CONSENT_KEYS.map(c => 'consent_' + c.k), 'ClassifiedBy', 'TeamPredictedUsages(majority)', 'ExpertVerdict', 'ExpertFinalUsages', 'ValidationMode', 'ExpertReason', 'ExpertKeyFactors', 'Agreement', 'DisagreementCategories'];
  const rows = photos().map(p => { const v = S.validations.get(p.id) || {}, d = S.disagreements.get(p.id) || {}, cs = classOf(p.id).filter(hasClass);
    return [p.id, p.demo ? 'yes' : '', p.date, nameOf(p.researcher), momentsOf(p).map(k => MOM[k]?.en), arr(p.sceneIds), arr(p.sceneIds).map(i => S.scenes.get(i)?.name), ...OBS.map(o => p.obs?.[o.k] || ''), ...VISUAL.map(x => p.visual?.[x.k] || ''), arr(p.values), p.obsNote, p.interpNote, ...CONSENT_KEYS.map(c => p.consent?.[c.k] || ''), cs.map(c => nameOf(c.researcher)), arr(teamUsages(p.id)).map(u => USE[u].en), v.verdict || '', arr(v.final).map(u => USE[u]?.en), v.mode || '', v.reason || '', arr(v.keyFactors), agreement(p.id) || '', arr(d.cats)]; });
  save('photo-research-photos-' + todayStr() + '.csv', csv([head, ...rows]));
}
function exportClassCSV() {
  const head = ['PhotoID', 'Researcher', 'PredictedUsages', 'ReviewStatus', ...USAGES.flatMap(u => [u.en + '_factors', u.en + '_why']), 'WhyNotOtherUsages', 'Uncertain', 'Hypothesis', 'BriefReason', 'Confidence', 'UpdatedAt', 'RevisionCount'];
  const rows = [...S.classifications.values()].filter(hasClass).map(c => [c.photoId, nameOf(c.researcher), arr(c.usages).map(u => USE[u]?.en), c.review ? REVIEW[c.review] : '', ...USAGES.flatMap(u => [arr(c.reasons?.[u.k]?.factors), c.reasons?.[u.k]?.text || '']), c.whyNot, c.uncertain, c.hypothesis, c.brief, c.confidence, c.updatedAt ? new Date(c.updatedAt).toISOString() : '', arr(c.history).length]);
  save('photo-research-classifications-' + todayStr() + '.csv', csv([head, ...rows]));
}
function exportJSON() {
  const out = { exportedAt: new Date().toISOString(), schema: 'moment-photo-research/v1', note: 'Photo binaries are not included; assetId links each record to the private photo store.' };
  COLS.forEach(c => out[c] = [...S[c].values()]);
  save('photo-research-' + todayStr() + '.json', JSON.stringify(out, null, 2));
}

/* ---------- 啟動 ---------- */
(async () => {
  render();
  const timer = setTimeout(() => { if (!READY) { setSync('資料暫時無法連線，顯示的可能不是最新資料', 'warn'); if (LOADED.size || S.scenes.size) { READY = true; schedule(); } } }, 10000);
  const use = n => (window.claude?.use ? window.claude.use(n).catch(() => null) : Promise.resolve(null));
  DB = await use('db');
  if (!DB) { DB_FAIL = true; clearTimeout(timer); render(); return; }
  USER = await use('user');
  if (USER) { try { ME = await USER.id(); CAN_EDIT = !!(await USER.canEdit()); IS_OWNER = !!(await USER.isOwner()); } catch { } }
  ME = ME || 'anon';
  use('assets').then(a => { ASSETS = a; schedule(); }); use('downloads').then(d => { DL = d; });
  const computeRole = () => { const map = S.config.get('roles')?.map || {}; ROLE = IS_OWNER ? 'lead' : (map[ME] || (CAN_EDIT ? 'lead' : 'researcher')); };
  COLS.forEach(c => DB.collection(c).onSnapshot(snap => {
    const m = new Map(); let changed = snap.docs.length !== S[c].size;
    snap.docs.forEach(d => { const v = { ...d.data(), id: d.id }; m.set(d.id, v); if (!changed) { const o = S[c].get(d.id); if (!o || JSON.stringify(o) !== JSON.stringify(v)) changed = true; } });
    S[c] = m;
    if (!changed && READY) { if (!snap.metadata.fromCache) LOADED.add(c); return; }
    if (!snap.metadata.fromCache) LOADED.add(c);
    if (LOADED.size === COLS.length && !READY) { READY = true; clearTimeout(timer); setSync('已同步', 'ok'); if (ROLE === 'expert' && !location.hash) location.hash = 'validate'; }
    computeRole(); schedule();
  }, err => { console.error(c, err); setSync('資料連線中斷，請重新整理頁面', 'warn'); }));
})();
new MutationObserver(() => { for (const c of document.querySelectorAll('.stack td:not([data-l])')) { let i = 0, p = c; while (p = p.previousElementSibling) i += p.colSpan; c.dataset.l = c.closest('table').rows[0].cells[i]?.textContent || ''; } }).observe(document.documentElement, { childList: true, subtree: true });
