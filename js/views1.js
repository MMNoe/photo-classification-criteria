'use strict';
const VIEWS = {};

/* 第一次開啟時自動建立預定義畫面 */
async function initProject() {
  if (!canWrite()) return;
  setSync('建立中…');
  const have = new Set(S.scenes.keys());
  for (const s of seedScenes()) if (!have.has(s.id)) { await put('scenes', s.id, s); }
  if (!S.config.get('project')) await put('config', 'project', { target: '探索日照中心照片的時刻、畫面特徵與用途之間的關係', scope: '以執行長的照片選擇標準為主要探索範圍，透過三階段研究逐步建立、驗證及修正分類標準。', stage: 1, targetPerScene: 3, createdAt: Date.now() });
  setSync('已建立預定義畫面', 'ok');
}
/* ================= Checklist ================= */
VIEWS.checklist = () => {
  const all = scenes(); const f = UI.chk.moment;
  const groups = MOMENTS.filter(m => !f || m.k === f).map(m => ({ m, list: all.filter(s => s.moment === m.k) })).filter(g => g.list.length || g.m.k === 'unexpected');
  const unassigned = photos().filter(p => !arr(p.sceneIds).length);
  return `
  <header class="vh"><div><h1>收集清單</h1><p class="lead">依時刻與畫面追蹤收集進度。照片可同時連結多個畫面與時刻。</p></div>
    <div class="row">${canWrite() ? `<label class="btn pri cam">拍照 / 上傳<input type="file" accept="image/*" multiple data-up="" hidden></label><button class="btn" data-act="sceneForm">＋ 新增畫面</button><button class="btn" data-act="sceneForm" data-moment="unexpected">＋ 意外發現時刻</button>` : ''}</div></header>
  <div class="filters">${[{ k: '', zh: '全部' }, ...MOMENTS].map(m => `<button class="chip${f === m.k ? ' on' : ''}" ${m.c ? `style="--c:${m.c}"` : ''} data-act="ui" data-k="chk.moment" data-v="${m.k}">${esc(m.zh)}</button>`).join('')}</div>
  ${unassigned.length ? `<div class="card warnbox"><b>${unassigned.length} 張照片尚未連結畫面</b><div class="thumbs">${unassigned.slice(0, 12).map(p => `<button class="th" data-act="openPhoto" data-id="${esc(p.id)}">${img(p)}</button>`).join('')}</div></div>` : ''}
  ${groups.map(({ m, list }) => { const done = list.filter(s => sceneStatus(s) !== 'none').length;
    return `<section class="grp"><h2 style="--c:${m.c}"><i class="dot"></i>${esc(m.zh)}<span class="mute">${done}/${list.length} 畫面已有照片</span></h2>
    <div class="prog"><i style="width:${list.length ? done / list.length * 100 : 0}%;background:${m.c}"></i></div>
    ${list.length ? list.map(sceneRow).join('') : `<p class="mute pad">記錄原本沒有預先定義、但在場域中發現具研究價值的畫面。</p>`}</section>`; }).join('')}`;
};
function sceneRow(s) {
  const ps = photosOfScene(s.id), st = sceneStatus(s), open = UI.chk.open[s.id];
  return `<article class="scene" id="sc-${esc(s.id)}">
    <div class="sh">
      <button class="ck ${st}" data-act="cycleScene" data-id="${esc(s.id)}" title="切換收集狀態" aria-label="收集狀態：${SC_ST[st]}">${st === 'done' ? '✓' : st === 'partial' ? '◐' : ''}</button>
      <div class="snm" data-act="toggleScene" data-id="${esc(s.id)}"><b>${esc(s.name)}</b><small>${esc(s.code)} · ${SC_ST[st]}${s.status && s.status !== 'auto' ? '（手動）' : ''} · ${ps.length} 張</small></div>
      ${canWrite() ? `<label class="btn sm cam" title="拍照或選擇多張照片">＋照片<input type="file" accept="image/*" multiple data-up="${esc(s.id)}" hidden></label>` : ''}
    </div>
    ${ps.length ? `<div class="thumbs">${ps.slice(0, 8).map(p => `<button class="th" data-act="openPhoto" data-id="${esc(p.id)}">${img(p)}</button>`).join('')}${ps.length > 8 ? `<span class="more">+${ps.length - 8}</span>` : ''}</div>` : ''}
    ${open ? `<div class="sx">
      <p>${esc(s.desc)}</p>
      <label class="fl">收集狀態<select data-bind="scenes|${esc(s.id)}|status" ${canWrite() ? '' : 'disabled'}>${[['auto', '自動（依照片數，目標 ' + (project().targetPerScene || 3) + ' 張）'], ['none', SC_ST.none], ['partial', SC_ST.partial], ['done', SC_ST.done]].map(o => `<option value="${o[0]}" ${(s.status || 'auto') === o[0] ? 'selected' : ''}>${o[1]}</option>`).join('')}</select></label>
      <label class="fl">研究筆記<textarea rows="2" data-bind="scenes|${esc(s.id)}|notes" placeholder="場域觀察、拍攝困難、值得注意的差異…" ${canWrite() ? '' : 'disabled'}>${esc(s.notes)}</textarea></label>
      ${canWrite() ? `<div class="row"><button class="btn sm" data-act="sceneForm" data-id="${esc(s.id)}">編輯畫面</button>${!s.predefined ? `<button class="btn sm danger" data-act="delScene" data-id="${esc(s.id)}">刪除</button>` : ''}</div>` : ''}
    </div>` : ''}
  </article>`;
}
ACT.toggleScene = el => { UI.chk.open[el.dataset.id] = !UI.chk.open[el.dataset.id]; schedule(); };
ACT.cycleScene = el => { const s = S.scenes.get(el.dataset.id); const order = ['none', 'partial', 'done']; const cur = sceneStatus(s); patch('scenes', s.id, 'status', order[(order.indexOf(cur) + 1) % 3]); };
ACT.delScene = el => confirmBox('刪除這個畫面？已連結的照片不會被刪除。', () => { photos().filter(p => arr(p.sceneIds).includes(el.dataset.id)).forEach(p => patch('photos', p.id, 'sceneIds', arr(p.sceneIds).filter(x => x !== el.dataset.id))); del('scenes', el.dataset.id); });
ACT.sceneForm = el => {
  const s = el.dataset.id ? S.scenes.get(el.dataset.id) : null; const mk = s?.moment || el.dataset.moment || UI.chk.moment || 'care';
  modal(`<h3>${s ? '編輯畫面' : mk === 'unexpected' ? '新增意外發現時刻' : '新增畫面'}</h3>
  <label class="fl">時刻類別<select id="sfM">${MOMENTS.map(m => `<option value="${m.k}" ${m.k === mk ? 'selected' : ''}>${m.zh}</option>`).join('')}</select></label>
  <label class="fl">畫面名稱<input id="sfN" value="${esc(s?.name || '')}" autofocus placeholder="例如：長者教導其他長者"></label>
  <label class="fl">畫面描述<textarea id="sfD" rows="3">${esc(s?.desc || '')}</textarea></label>
  <div class="row end"><button class="btn" data-act="closeModal">取消</button><button class="btn pri" id="sfOk">儲存</button></div>`, b => {
    $('#sfOk', b).onclick = () => { const name = $('#sfN', b).value.trim(); if (!name) return $('#sfN', b).focus(); const moment = $('#sfM', b).value;
      if (s) { patch('scenes', s.id, null, null, { name, moment, desc: $('#sfD', b).value }); }
      else { const pre = MOM[moment].pre; let i = scenes().filter(x => x.moment === moment).length + 1, code; do { code = pre + '-' + String(i++).padStart(2, '0'); } while (S.scenes.has(code));
        put('scenes', code, { code, name, moment, desc: $('#sfD', b).value, notes: '', status: 'auto', predefined: false, order: 100 + i, createdBy: ME, createdAt: Date.now() }); UI.chk.open[code] = true; }
      closeModal(); };
  });
};

/* ================= Photo Drawer（照片詳細紀錄） ================= */
function openPhoto(id) { UI.drawer = id; HIST_DONE.clear(); renderDrawer(); $('#drawer').hidden = false; document.body.classList.add('drawer'); }
ACT.openPhoto = el => openPhoto(el.dataset.id);
ACT.closeDrawer = () => { UI.drawer = null; $('#drawer').hidden = true; document.body.classList.remove('drawer'); };
function renderDrawer() {
  const p = S.photos.get(UI.drawer), d = $('#drawerBody');
  if (!p) { d.innerHTML = '<p class="mute">照片已刪除。</p>'; return; }
  if (typing()) { dirty = true; return; }
  const B = f => `photos|${p.id}|${f}`, w = canWrite();
  const cs = classOf(p.id).filter(hasClass), v = S.validations.get(p.id), t = teamUsages(p.id);
  const st = d.scrollTop;
  d.innerHTML = `
  <div class="dimg">${img(p)}</div>
  <div class="dh"><div><h2>${esc(p.id)} ${demoBadge(p)}</h2><small>${esc(p.date)} · ${esc(nameOf(p.researcher))}</small></div>
    <div class="row">${momentsOf(p).map(mTag).join('')}</div></div>
  <details open><summary>基本資料</summary>
    <div class="g2"><label class="fl">收集日期<input type="date" value="${esc(p.date)}" data-bind="${B('date')}" ${w ? '' : 'disabled'}></label>
    <label class="fl">研究者<input value="${esc(nameOf(p.researcher))}" disabled></label></div>
    <div class="fl"><span>畫面（可多選）</span>${sceneChips(p)}</div>
    <div class="fl"><span>額外時刻類別</span>${chips(B('extraMoments'), MOMENTS, p.extraMoments, true, mcolor)}</div>
  </details>
  <details open><summary>觀察維度 <small class="mute">可直接觀察</small></summary>
    ${OBS.map(o => `<div class="fl"><span>${esc(o.zh)}</span>${chips(B('obs.' + o.k), o.o, p.obs?.[o.k], false)}</div>`).join('')}
    <div class="fl"><span>畫面特徵</span><div class="g3">${VISUAL.map(x => `<label class="fl sm">${esc(x.zh)}<select data-bind="${B('visual.' + x.k)}" ${w ? '' : 'disabled'}><option value="">—</option>${x.o.map(o => `<option ${p.visual?.[x.k] === o ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select></label>`).join('')}</div></div>
    <label class="fl"><span>可觀察的行為（事實）<em class="fact">事實</em></span><textarea rows="2" data-bind="${B('obsNote')}" placeholder="只描述畫面中看得到的：誰、在做什麼、位置、物件" ${w ? '' : 'disabled'}>${esc(p.obsNote)}</textarea></label>
  </details>
  <details open><summary>研究者解讀 <small class="mute">推測，不等於事實</small></summary>
    <div class="fl"><span>潛在價值<em class="interp">解讀</em></span>${chips(B('values'), VALUES, p.values)}</div>
    <label class="fl"><span>研究者解讀</span><textarea rows="2" data-bind="${B('interpNote')}" placeholder="為什麼可能具有這些價值？哪些是推測？" ${w ? '' : 'disabled'}>${esc(p.interpNote)}</textarea></label>
  </details>
  <details open><summary>授權與隱私狀態</summary>
    <p class="note">分類用途的適合程度不等於實際使用授權。未取得授權的用途不得對外公開或分享。</p>
    <div class="consent">${CONSENT_KEYS.map(c => `<div><span>${c.zh}</span>${chips(B('consent.' + c.k), Object.entries(CONSENT_ST).map(([k, zh]) => ({ k, zh })), p.consent?.[c.k], false, k => ({ granted: '#3a8556', pending: '#b8862f', denied: '#b4483a' })[k])}</div>`).join('')}</div>
    <label class="fl">授權備註<input data-bind="${B('consentNote')}" value="${esc(p.consentNote)}" placeholder="授權來源、日期、限制條件" ${w ? '' : 'disabled'}></label>
  </details>
  <details ${cs.length || v ? 'open' : ''}><summary>分類與驗證</summary>
    ${cs.length ? cs.map(c => `<div class="mini"><b>${esc(nameOf(c.researcher))}</b> ${arr(c.usages).map(uTag).join('')} ${c.review ? uTag(c.review) : ''} <span class="mute">${c.confidence ? CONF[c.confidence] : ''}</span></div>`).join('') : '<p class="mute">尚未分類。</p>'}
    ${t ? `<div class="mini">團隊預判（多數）：${t.map(uTag).join('') || '—'}</div>` : ''}
    ${t ? t.filter(u => !consentOk(p, u)).map(u => `<div class="warn">⚠ 預判「${USE[u].zh}」，但「${CONSENT_KEYS.find(c => c.k === USAGE_CONSENT[u]).zh}」授權尚未取得</div>`).join('') : ''}
    ${v ? `<div class="mini">執行長：${vTag(v.verdict)} ${arr(v.final).map(uTag).join('')} ${aTag(agreement(p.id))}</div>` : ''}
    <div class="row"><a class="btn sm" href="#classify" data-act="goClassify" data-id="${esc(p.id)}">前往分類</a></div>
  </details>
  ${w ? `<div class="row between dfoot"><button class="btn sm danger" data-act="delPhoto" data-id="${esc(p.id)}">刪除照片紀錄</button>${p.assetId ? `<button class="btn sm" data-act="dlPhoto" data-id="${esc(p.id)}">下載原圖（研究用）</button>` : ''}</div>` : ''}`;
  d.scrollTop = st;
}
function sceneChips(p) {
  const sel = arr(p.sceneIds);
  const opts = scenes();
  return `<div class="chips">${sel.map(id => { const s = S.scenes.get(id); return s ? `<button class="chip on" style="--c:${MOM[s.moment]?.c}" data-act="toggle" data-bind="photos|${esc(p.id)}|sceneIds" data-v="${esc(id)}">${esc(s.code)} ${esc(s.name)} ×</button>` : ''; }).join('')}</div>
  ${canWrite() ? `<select class="addsel" data-act-change="addScene" data-id="${esc(p.id)}"><option value="">＋ 連結畫面…</option>${MOMENTS.map(m => `<optgroup label="${esc(m.zh)}">${opts.filter(s => s.moment === m.k && !sel.includes(s.id)).map(s => `<option value="${esc(s.id)}">${esc(s.code)} ${esc(s.name)}</option>`).join('')}</optgroup>`).join('')}</select>` : ''}`;
}
document.addEventListener('change', e => { const el = e.target; if (el.dataset?.actChange === 'addScene' && el.value) { const p = S.photos.get(el.dataset.id); patch('photos', p.id, 'sceneIds', uniq([...arr(p.sceneIds), el.value])); } });
ACT.delPhoto = el => confirmBox('刪除此照片紀錄、其分類與驗證？（此動作無法復原）', async () => {
  const id = el.dataset.id, p = S.photos.get(id); ACT.closeDrawer();
  classOf(id).forEach(c => del('classifications', c.id)); if (S.validations.has(id)) del('validations', id); if (S.disagreements.has(id)) del('disagreements', id);
  await del('photos', id); if (p?.assetId && ASSETS) { try { await ASSETS.delete(p.assetId); } catch { } }
  toast('已刪除 ' + id);
});
ACT.dlPhoto = async el => { const p = S.photos.get(el.dataset.id); try { const b = window.getBlob ? await window.getBlob(p.assetId) : await (await fetch(imgSrc(p))).blob(); await save(p.id + '.jpg', b); } catch { toast('無法下載'); } };
ACT.goClassify = el => { UI.cls.pid = el.dataset.id; ACT.closeDrawer(); location.hash = 'classify'; };

/* ================= Photo Library ================= */
function libFiltered() {
  const L = UI.lib, q = L.q.trim().toLowerCase();
  let ps = photos().filter(p => {
    if (L.moment && !momentsOf(p).includes(L.moment)) return false;
    if (L.usage && !arr(teamUsages(p.id)).includes(L.usage)) return false;
    if (L.consent === 'public' && p.consent?.public !== 'granted') return false;
    if (L.consent === 'family' && p.consent?.family !== 'granted') return false;
    if (L.consent === 'pending' && !CONSENT_KEYS.some(c => p.consent?.[c.k] === 'pending')) return false;
    if (L.status === 'todo' && classOf(p.id).some(hasClass)) return false;
    if (L.status === 'classified' && !classOf(p.id).some(hasClass)) return false;
    if (L.status === 'queued' && !isQueued(p)) return false;
    if (L.status === 'validated' && !S.validations.get(p.id)?.verdict) return false;
    if (L.status === 'diff' && !['partial', 'disagree'].includes(agreement(p.id))) return false;
    if (L.status === 'noobs' && p.obs?.subject) return false;
    if (q) { const hay = [p.id, p.obsNote, p.interpNote, ...arr(p.values), ...arr(p.sceneIds).map(i => S.scenes.get(i)?.name), ...momentsOf(p).map(k => MOM[k]?.zh)].join(' ').toLowerCase(); if (!hay.includes(q)) return false; }
    return true;
  });
  if (L.sort === 'old') ps.reverse(); if (L.sort === 'id') ps.sort((a, b) => a.id.localeCompare(b.id)); if (L.sort === 'date') ps.sort((a, b) => String(b.date).localeCompare(String(a.date)));
  return ps;
}
const sel = (key, opts, cur) => `<select data-ui="${key}">${opts.map(o => `<option value="${esc(o[0])}" ${cur === o[0] ? 'selected' : ''}>${esc(o[1])}</option>`).join('')}</select>`;
VIEWS.library = () => {
  const L = UI.lib;
  return `<header class="vh"><div><h1>照片庫</h1><p class="lead">所有照片與研究紀錄。點選照片記錄觀察維度與授權狀態。</p></div>
    <div class="row">${canWrite() ? `<label class="btn pri cam">上傳照片<input type="file" accept="image/*" multiple data-up="" hidden></label>` : ''}</div></header>
  <div class="toolbar">
    ${sel('lib.moment', [['', '全部時刻'], ...MOMENTS.map(m => [m.k, m.zh])], L.moment)}
    ${sel('lib.usage', [['', '全部預判用途'], ...USAGES.map(u => [u.k, u.zh])], L.usage)}
    ${sel('lib.status', [['', '全部狀態'], ['noobs', '未記錄觀察'], ['todo', '未分類'], ['classified', '已分類'], ['queued', '待驗證'], ['validated', '已驗證'], ['diff', '分類不一致']], L.status)}
    ${sel('lib.consent', [['', '全部授權'], ['public', '已授權公開'], ['family', '已授權家屬分享'], ['pending', '有待確認授權']], L.consent)}
    ${sel('lib.sort', [['new', '最新上傳'], ['old', '最早上傳'], ['date', '收集日期'], ['id', '照片編號']], L.sort)}
    <div class="seg"><button class="${L.mode === 'grid' ? 'on' : ''}" data-act="ui" data-k="lib.mode" data-v="grid">格狀</button><button class="${L.mode === 'table' ? 'on' : ''}" data-act="ui" data-k="lib.mode" data-v="table">表格</button></div>
  </div>
  <div class="selbar" ${L.sel.length ? '' : 'hidden'}>已選 ${L.sel.length} 張 <button class="btn sm" data-act="compareSel">並排比較（2–4）</button><button class="btn sm" data-act="setFromSel">組成照片組</button><button class="btn sm" data-act="queueSel" data-v="independent">設為獨立判斷</button><button class="btn sm ghost" data-act="clearSel">清除</button></div>
  <div id="libRes">${libResults()}</div>`;
};
function libResults() {
  const ps = libFiltered(), L = UI.lib;
  if (!ps.length) return `<div class="empty"><p class="mute">${S.photos.size ? '沒有符合條件的照片。' : '尚無照片。到收集清單依畫面拍攝或上傳。'}</p></div>`;
  const warnC = p => arr(teamUsages(p.id)).some(u => !consentOk(p, u));
  if (L.mode === 'table') return `<div class="scroll"><table class="tbl stack"><thead><tr><th></th><th>照片</th><th>日期</th><th>時刻</th><th>畫面</th><th>觀察</th><th>預判用途</th><th>驗證</th><th>授權</th></tr></thead><tbody>
    ${ps.map(p => `<tr><td><input type="checkbox" aria-label="選取" data-act="selPhoto" data-id="${esc(p.id)}" ${L.sel.includes(p.id) ? 'checked' : ''}></td><td><button class="tth" data-act="openPhoto" data-id="${esc(p.id)}">${img(p)}<span>${esc(p.id)}</span></button>${demoBadge(p)}</td><td>${esc(p.date)}</td><td>${momentsOf(p).map(mTag).join('')}</td><td>${arr(p.sceneIds).map(esc).join(', ')}</td><td>${esc([p.obs?.subject, p.obs?.assistance, p.obs?.phase].filter(Boolean).join(' / ')) || '<span class="mute">—</span>'}</td><td>${arr(teamUsages(p.id)).map(uTag).join('')}</td><td>${vTag(S.validations.get(p.id)?.verdict)}${aTag(agreement(p.id))}${isQueued(p) ? tag('待驗證', '#77736b') : ''}</td><td>${CONSENT_KEYS.map(c => `<span class="cs ${p.consent?.[c.k] || 'pending'}" title="${c.zh}：${CONSENT_ST[p.consent?.[c.k] || 'pending']}">${c.zh.slice(0, 2)}</span>`).join('')}${warnC(p) ? '<span class="wi" title="預判用途缺授權">⚠</span>' : ''}</td></tr>`).join('')}</tbody></table></div>`;
  return `<div class="grid">${ps.map(p => `<article class="pc${L.sel.includes(p.id) ? ' sel' : ''}">
    <button class="pimg" data-act="openPhoto" data-id="${esc(p.id)}">${img(p)}</button>
    <label class="pck"><input type="checkbox" aria-label="選取 ${esc(p.id)}" data-act="selPhoto" data-id="${esc(p.id)}" ${L.sel.includes(p.id) ? 'checked' : ''}></label>
    <div class="pm"><div class="row between"><b>${esc(p.id)}</b>${demoBadge(p)}</div>
      <div class="tags">${momentsOf(p).map(mTag).join('')}</div>
      <div class="tags">${arr(teamUsages(p.id)).map(uTag).join('')}${aTag(agreement(p.id))}${isQueued(p) ? tag('待驗證', '#77736b') : ''}${warnC(p) ? tag('⚠ 缺授權', '#b4483a') : ''}</div></div>
  </article>`).join('')}</div>`;
}
document.addEventListener('input', e => { const el = e.target; if (el.dataset?.live) { setPath(UI, el.dataset.live, el.value); const r = $('#libRes'); if (r) r.innerHTML = libResults(); } });
ACT.selPhoto = (el, e) => { const id = el.dataset.id, L = UI.lib; L.sel = L.sel.includes(id) ? L.sel.filter(x => x !== id) : [...L.sel, id]; setTimeout(schedule); };
ACT.clearSel = () => { UI.lib.sel = []; schedule(); };
ACT.compareSel = () => { const s = UI.lib.sel.slice(0, 4); if (s.length < 2) return toast('請選擇 2–4 張照片'); UI.div.pick = s; UI.div.tab = 'compare'; UI.div.moment = momentsOf(S.photos.get(s[0]))[0] || ''; location.hash = 'diversity'; };
ACT.setFromSel = () => { setForm(null, UI.lib.sel); };
ACT.queueSel = el => { UI.lib.sel.forEach(id => patch('photos', id, 'queue', el.dataset.v)); toast(`已將 ${UI.lib.sel.length} 張照片設為獨立判斷模式`); UI.lib.sel = []; };

/* ================= Photo Diversity ================= */
VIEWS.diversity = () => {
  const t = UI.div.tab;
  return `<header class="vh"><div><h1>畫面差異</h1><p class="lead">檢視研究素材是否過度集中於某類畫面，並並排比較同一時刻下的差異。</p></div></header>
  <div class="tabs">${[['matrix', '差異矩陣'], ['compare', '並排比較'], ['records', `比較紀錄 (${S.comparisons.size})`]].map(x => `<button class="${t === x[0] ? 'on' : ''}" data-act="ui" data-k="div.tab" data-v="${x[0]}">${x[1]}</button>`).join('')}</div>
  ${t === 'matrix' ? divMatrix() : t === 'compare' ? divCompare() : divRecords()}`;
};
function divMatrix() {
  const dims = [...OBS.map(o => ({ k: o.k, zh: o.zh, o: o.o, get: p => p.obs?.[o.k] })), ...VISUAL.map(v => ({ k: 'v_' + v.k, zh: v.zh, o: v.o, get: p => p.visual?.[v.k] })), { k: 'values', zh: '潛在價值', o: VALUES, get: p => arr(p.values) }];
  const dim = dims.find(d => d.k === UI.div.dim) || dims[0];
  const ps = photos();
  const rows = MOMENTS.filter(m => ps.some(p => momentsOf(p).includes(m.k)) || m.k !== 'unexpected');
  const cnt = (m, o) => ps.filter(p => momentsOf(p).includes(m) && [].concat(dim.get(p) ?? []).includes(o)).length;
  const unrec = m => ps.filter(p => momentsOf(p).includes(m) && ![].concat(dim.get(p) ?? []).length).length;
  const max = Math.max(1, ...rows.flatMap(m => dim.o.map(o => cnt(m.k, o))));
  return `<div class="toolbar"><label class="fl inline">維度 ${`<select data-ui="div.dim">${dims.map(d => `<option value="${d.k}" ${d.k === dim.k ? 'selected' : ''}>${esc(d.zh)}</option>`).join('')}</select>`}</label></div>
  <p class="note">格內為照片數（一張照片可同時計入多個時刻）。<b class="gap">缺</b> 表示尚未收集到該特徵的畫面；當某一列超過 60% 集中於單一特徵時標示「集中」。</p>
  <div class="scroll"><table class="mx"><thead><tr><th>時刻</th>${dim.o.map(o => `<th>${esc(o)}</th>`).join('')}<th>未記錄</th><th>分布</th></tr></thead><tbody>
  ${rows.map(m => { const vals = dim.o.map(o => cnt(m.k, o)), tot = vals.reduce((a, b) => a + b, 0), top = Math.max(...vals);
    return `<tr><th>${mTag(m.k)}</th>${vals.map(v => `<td class="${v ? '' : 'gapc'}" style="--a:${v / max}">${v || '<b class="gap">缺</b>'}</td>`).join('')}<td class="mute">${unrec(m.k)}</td><td>${tot >= 3 && top / tot > .6 ? tag('集中', '#b4483a') : tot ? tag('分散', '#3a8556') : '<span class="mute">—</span>'}</td></tr>`; }).join('')}
  </tbody></table></div>`;
}
function divCompare() {
  const D = UI.div, ps = photos().filter(p => !D.moment || momentsOf(p).includes(D.moment));
  const picked = D.pick.map(id => S.photos.get(id)).filter(Boolean);
  const diffRow = (label, get) => { const vals = picked.map(get); const same = vals.every(v => v === vals[0]); return `<tr class="${same ? '' : 'df'}"><th>${esc(label)}</th>${vals.map(v => `<td>${esc(v || '—')}</td>`).join('')}</tr>`; };
  return `<div class="toolbar"><label class="fl inline">時刻 ${sel('div.moment', [['', '全部'], ...MOMENTS.map(m => [m.k, m.zh])], D.moment)}</label><span class="mute">選擇 2–4 張照片（已選 ${picked.length}）</span>${picked.length ? '<button class="btn sm ghost" data-act="clearPick">清除</button>' : ''}</div>
  <div class="strip">${ps.map(p => `<button class="th${D.pick.includes(p.id) ? ' on' : ''}" data-act="pickCmp" data-id="${esc(p.id)}" title="${esc(p.id)}">${img(p)}</button>`).join('') || '<p class="mute">此時刻尚無照片。</p>'}</div>
  ${picked.length >= 2 ? `<div class="cmp" style="--n:${picked.length}">${picked.map(p => `<figure><button data-act="openPhoto" data-id="${esc(p.id)}">${img(p)}</button><figcaption>${esc(p.id)} ${demoBadge(p)}</figcaption></figure>`).join('')}</div>
  <div class="scroll"><table class="tbl cmpt"><tbody>
    ${diffRow('畫面', p => arr(p.sceneIds).join(', '))}${OBS.map(o => diffRow(o.zh, p => p.obs?.[o.k])).join('')}${VISUAL.map(v => diffRow(v.zh, p => p.visual?.[v.k])).join('')}${diffRow('潛在價值（解讀）', p => arr(p.values).join('、'))}${diffRow('預判用途', p => arr(teamUsages(p.id)).map(u => USE[u].zh).join('、'))}
  </tbody></table></div><p class="note">底色標示的列為照片之間有差異的維度。</p>
  ${canWrite() ? `<div class="card"><h3>比較紀錄</h3>
    <label class="fl">相同點<textarea id="cmpSame" rows="2"></textarea></label>
    <label class="fl">差異點<textarea id="cmpDiff" rows="2"></textarea></label>
    <label class="fl">可能值得探索的分類因素<textarea id="cmpFac" rows="2" placeholder="例如：協助程度是否影響家屬分享？"></textarea></label>
    <div class="row end"><button class="btn pri" data-act="saveCmp">儲存比較</button></div></div>` : ''}` : '<div class="empty"><p class="mute">從上方選擇至少兩張照片開始比較。</p></div>'}`;
}
ACT.pickCmp = el => { const id = el.dataset.id, D = UI.div; D.pick = D.pick.includes(id) ? D.pick.filter(x => x !== id) : D.pick.length >= 4 ? (toast('最多比較 4 張'), D.pick) : [...D.pick, id]; schedule(); };
ACT.clearPick = () => { UI.div.pick = []; schedule(); };
ACT.saveCmp = () => { const id = 'CMP-' + rid(6); put('comparisons', id, { moment: UI.div.moment, photoIds: UI.div.pick, same: $('#cmpSame').value, diff: $('#cmpDiff').value, factors: $('#cmpFac').value, createdBy: ME, createdAt: Date.now() }); UI.div.tab = 'records'; toast('已儲存比較紀錄'); };
function divRecords() {
  const list = [...S.comparisons.values()].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  if (!list.length) return '<div class="empty"><p class="mute">尚無比較紀錄。</p></div>';
  return list.map(c => `<article class="card"><div class="row between"><div>${mTag(c.moment)} <small class="mute">${esc(nameOf(c.createdBy))} · ${fmtTime(c.createdAt)}</small></div>${canWrite() ? `<button class="btn sm ghost" data-act="delCmp" data-id="${esc(c.id)}">刪除</button>` : ''}</div>
    <div class="thumbs">${arr(c.photoIds).map(id => S.photos.get(id)).filter(Boolean).map(p => `<button class="th" data-act="openPhoto" data-id="${esc(p.id)}">${img(p)}</button>`).join('')}</div>
    <dl class="dl"><dt>相同點</dt><dd>${esc(c.same) || '—'}</dd><dt>差異點</dt><dd>${esc(c.diff) || '—'}</dd><dt>可能的分類因素</dt><dd>${esc(c.factors) || '—'}</dd></dl>
    ${canWrite() ? `<button class="btn sm" data-act="cmpToQ" data-id="${esc(c.id)}">轉為研究問題</button>` : ''}</article>`).join('');
}
ACT.delCmp = el => confirmBox('刪除此比較紀錄？', () => del('comparisons', el.dataset.id));
ACT.cmpToQ = el => { const c = S.comparisons.get(el.dataset.id); insightForm(null, { kind: 'question', title: c.factors || '', body: '來自比較紀錄：' + (c.diff || ''), photoIds: c.photoIds, source: 'comparison:' + c.id }); };
VIEWS.diversityAfter = () => { };
