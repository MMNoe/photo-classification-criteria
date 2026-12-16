'use strict';
const VIEWS = {};
const lead = () => ROLE === 'lead';

/* ================= Research Overview ================= */
VIEWS.overview = () => {
  const pr = project(), ps = photos(), scs = scenes().filter(s => s.predefined);
  const allSc = scenes();
  if (!allSc.length) return `<section class="hero"><h1>Moment-based Photo Research Toolkit</h1><p class="lead">日照中心照片用途分類研究的工作空間。專案尚未初始化。</p>
    ${lead() ? `<div class="row"><button class="btn pri" data-act="initProject">建立 6 類 Moments 與 50 個預定義 Visual Scenes</button><button class="btn" data-act="loadDemo">同時載入虛構示範資料</button></div>` : '<p class="mute">請研究主持人到「專案設定」初始化專案。</p>'}</section>`;
  const collected = scs.filter(s => sceneStatus(s) !== 'none').length;
  const classified = ps.filter(p => classOf(p.id).some(hasClass)).length;
  const waiting = ps.filter(isQueued).length;
  const ag = ps.map(p => agreement(p.id)).filter(Boolean);
  const cnt = k => ag.filter(a => a === k).length;
  const unknowns = [...S.insights.values()].filter(i => INS_KIND[i.kind]?.side === 'unknown' && i.status !== 'resolved');
  const stage = pr.stage || 1;
  const untagged = [...S.validations.values()].filter(v => ['partial', 'disagree'].includes(agreement(v.photoId)) && !arr(S.disagreements.get(v.photoId)?.cats).length).length;
  const byMoment = MOMENTS.map(m => ({ m, n: ps.filter(p => momentsOf(p).includes(m.k)).length, sc: allSc.filter(s => s.moment === m.k), done: allSc.filter(s => s.moment === m.k && sceneStatus(s) !== 'none').length })).filter(x => x.sc.length || x.n);
  const maxN = Math.max(1, ...byMoment.map(x => x.n));
  const missing = scs.filter(s => sceneStatus(s) === 'none');
  const tasks = [
    missing.length && [`${missing.length} 個預定義畫面尚未收集`, 'checklist'],
    ps.length - classified > 0 && [`${ps.length - classified} 張照片尚未完成研究者分類`, 'classify'],
    waiting && [`${waiting} 張照片等待執行長驗證`, 'validate'],
    untagged && [`${untagged} 個分類差異尚未標記原因`, 'disagree'],
    unknowns.length && [`${unknowns.length} 個 Unknowns 待探索`, 'questions'],
    ps.filter(p => !p.obs?.subject).length && [`${ps.filter(p => !p.obs?.subject).length} 張照片尚未記錄 Observation Dimensions`, 'library']
  ].filter(Boolean);
  const flow = [
    { n: 1, t: 'Stage 1', s: 'Moment-based Photo Collection', k: `${ps.length} 張照片 · ${collected}/${scs.length} 畫面`, v: 'checklist' },
    { n: 2, t: 'Stage 2', s: 'Researcher-led Classification', k: `${classified} 張已分類`, v: 'classify' },
    { n: 3, t: 'Stage 3', s: 'Expert Validation', k: `${S.validations.size} 張已驗證 · ${waiting} 待驗證`, v: 'validate' },
    { n: 4, t: 'Findings', s: 'Findings & Insights', k: `${S.criteria.size} 條標準 · ${unknowns.length} 個 Unknowns`, v: 'findings' }
  ];
  return `
  <section class="hero">
    <div class="eyebrow">Research Target</div>
    <h1>${esc(pr.target || '探索日照中心照片的 Moment、畫面特徵與用途之間的關係')}</h1>
    <p class="lead">${esc(pr.scope || '以執行長的照片選擇標準為主要探索範圍，透過三階段研究逐步建立、驗證及修正分類標準。')}</p>
    <div class="stagebar">${STAGES.map(s => `<button class="stg${s.n === stage ? ' on' : ''}${s.n < stage ? ' past' : ''}" ${lead() ? `data-act="setStage" data-n="${s.n}"` : 'disabled'}><b>Stage ${s.n}</b><span>${esc(s.zh)}</span></button>`).join('')}</div>
  </section>
  <section class="flow" aria-label="研究流程">
    ${flow.map((f, i) => `<a class="fnode${f.n === stage ? ' cur' : ''}" href="#${f.v}"><small>${f.t}</small><b>${f.s}</b><span>${esc(f.k)}</span></a>${i < 3 ? '<i class="farr" aria-hidden="true"></i>' : ''}`).join('')}
    <div class="floop"><span>Observation → Hypothesis → Classification → Validation → Reflection → <b>New Research Questions</b></span><a href="#questions">回到 Stage 1 補充素材 ↺</a></div>
  </section>
  <section class="kpis">
    ${[['照片', ps.length, '已收集'], ['畫面覆蓋', collected + '/' + scs.length, '預定義畫面已收集'], ['已分類', classified, '完成初步分類'], ['待驗證', waiting, '等待執行長驗證'], ['一致', cnt('agree'), '分類一致'], ['不一致', cnt('disagree') + cnt('partial'), `不一致 ${cnt('disagree')} · 部分 ${cnt('partial')}`], ['Unknowns', unknowns.length, '尚未解答']].map(k => `<div class="kpi"><small>${k[0]}</small><b>${k[1]}</b><span>${k[2]}</span></div>`).join('')}
  </section>
  <div class="cols2">
    <section class="card">
      <h2>各 Moment 收集進度</h2>
      <p class="note">一張照片可屬於多個 Moments，因此加總會大於照片總數。</p>
      ${byMoment.map(x => `<div class="bar"><span class="bl">${mTag(x.m.k)}</span><span class="bt"><i style="width:${x.n / maxN * 100}%;background:${x.m.c}"></i></span><span class="bn">${x.n} 張 · ${x.done}/${x.sc.length} 畫面</span></div>`).join('')}
    </section>
    <section class="card">
      <h2>下一步研究任務</h2>
      ${tasks.length ? `<ul class="tasks">${tasks.map(t => `<li><a href="#${t[1]}">${esc(t[0])}</a></li>`).join('')}</ul>` : '<p class="mute">目前沒有待辦事項。</p>'}
      <h3>尚未解答的 Unknowns</h3>
      ${unknowns.slice(0, 5).map(u => `<div class="mini"><span class="k">${esc(INS_KIND[u.kind].zh)}</span>${esc(u.title)}</div>`).join('') || '<p class="mute">尚無。</p>'}
      ${unknowns.length > 5 ? `<a href="#questions" class="more">查看全部 ${unknowns.length} 個</a>` : ''}
    </section>
  </div>
  <section class="card">
    <h2>尚未收集的預定義畫面 <span class="mute">${missing.length}</span></h2>
    ${MOMENTS.map(m => { const ms = missing.filter(s => s.moment === m.k); return ms.length ? `<div class="miss"><div>${mTag(m.k)}</div><div class="chips">${ms.map(s => `<a class="chip ghost" href="#checklist" data-act="gotoScene" data-id="${esc(s.id)}">${esc(s.code)} ${esc(s.name)}</a>`).join('')}</div></div>` : ''; }).join('') || '<p class="mute">所有預定義畫面都已有照片。</p>'}
  </section>`;
};
ACT.setStage = el => { patch('config', 'project', 'stage', Number(el.dataset.n)); };
ACT.gotoScene = el => { UI.chk.open[el.dataset.id] = true; UI.chk.moment = ''; location.hash = 'checklist'; setTimeout(() => document.getElementById('sc-' + el.dataset.id)?.scrollIntoView({ block: 'center' }), 120); };

async function initProject(withDemo) {
  if (!canWrite()) return;
  setSync('建立中…');
  const have = new Set(S.scenes.keys());
  for (const s of seedScenes()) if (!have.has(s.id)) { await put('scenes', s.id, s); }
  if (!S.config.get('project')) await put('config', 'project', { target: '探索日照中心照片的 Moment、畫面特徵與用途之間的關係', scope: '以執行長的照片選擇標準為主要探索範圍，透過三階段研究逐步建立、驗證及修正分類標準。', stage: 1, targetPerScene: 3, createdAt: Date.now() });
  if (withDemo) {
    const D = demoData();
    await put('scenes', D.unexpected.id, D.unexpected);
    for (const p of D.photos) await put('photos', p.id, p);
    for (const c of D.cls) await put('classifications', c.id, c);
    for (const v of D.vals) await put('validations', v.id, v);
    for (const x of D.dis) await put('disagreements', x.id, x);
    for (const x of D.crit) await put('criteria', x.id, x);
    for (const x of D.ins) await put('insights', x.id, x);
    for (const x of D.sets) await put('sets', x.id, x);
    for (const x of D.comps) await put('comparisons', x.id, x);
    await patch('photos', 'P-DEMO-09', 'queue', 'standard'); await patch('photos', 'P-DEMO-04', 'queue', 'independent'); await patch('photos', 'P-DEMO-02', 'queue', 'standard');
  }
  toast(withDemo ? '已建立預定義畫面並載入虛構示範資料' : '已建立預定義畫面');
}
ACT.initProject = () => initProject(false);
ACT.loadDemo = () => confirmBox('將寫入 16 張虛構示範照片（插圖）及對應的分類、驗證與研究發現。所有示範資料都標示「示範」，可在專案設定一鍵移除。', () => initProject(true));

/* ================= Checklist ================= */
VIEWS.checklist = () => {
  const all = scenes(); const f = UI.chk.moment;
  const groups = MOMENTS.filter(m => !f || m.k === f).map(m => ({ m, list: all.filter(s => s.moment === m.k) })).filter(g => g.list.length || g.m.k === 'unexpected');
  const unassigned = photos().filter(p => !arr(p.sceneIds).length);
  return `
  <header class="vh"><div><h1>Photo Collection Checklist</h1><p class="lead">依 Moment 與 Visual Scene 追蹤收集進度。照片可同時連結多個畫面與 Moments。</p></div>
    <div class="row">${canWrite() ? `<label class="btn pri cam">拍照 / 上傳<input type="file" accept="image/*" multiple data-up="" hidden></label><button class="btn" data-act="sceneForm">＋ 新增 Scene</button><button class="btn" data-act="sceneForm" data-moment="unexpected">＋ Unexpected Moment</button>` : ''}</div></header>
  <div class="filters">${[{ k: '', zh: '全部' }, ...MOMENTS].map(m => `<button class="chip${f === m.k ? ' on' : ''}" ${m.c ? `style="--c:${m.c}"` : ''} data-act="ui" data-k="chk.moment" data-v="${m.k}">${esc(m.zh)}</button>`).join('')}</div>
  ${unassigned.length ? `<div class="card warnbox"><b>${unassigned.length} 張照片尚未連結 Visual Scene</b><div class="thumbs">${unassigned.slice(0, 12).map(p => `<button class="th" data-act="openPhoto" data-id="${esc(p.id)}">${img(p)}</button>`).join('')}</div></div>` : ''}
  ${groups.map(({ m, list }) => { const done = list.filter(s => sceneStatus(s) !== 'none').length;
    return `<section class="grp"><h2 style="--c:${m.c}"><i class="dot"></i>${esc(m.zh)} <small>${esc(m.en)}</small><span class="mute">${done}/${list.length} 畫面已有照片</span></h2>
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
      <label class="fl">Research Notes<textarea rows="2" data-bind="scenes|${esc(s.id)}|notes" placeholder="場域觀察、拍攝困難、值得注意的差異…" ${canWrite() ? '' : 'disabled'}>${esc(s.notes)}</textarea></label>
      ${canWrite() ? `<div class="row"><button class="btn sm" data-act="sceneForm" data-id="${esc(s.id)}">編輯畫面</button>${!s.predefined ? `<button class="btn sm danger" data-act="delScene" data-id="${esc(s.id)}">刪除</button>` : ''}</div>` : ''}
    </div>` : ''}
  </article>`;
}
ACT.toggleScene = el => { UI.chk.open[el.dataset.id] = !UI.chk.open[el.dataset.id]; schedule(); };
ACT.cycleScene = el => { const s = S.scenes.get(el.dataset.id); const order = ['none', 'partial', 'done']; const cur = sceneStatus(s); patch('scenes', s.id, 'status', order[(order.indexOf(cur) + 1) % 3]); };
ACT.delScene = el => confirmBox('刪除這個 Scene？已連結的照片不會被刪除。', () => { photos().filter(p => arr(p.sceneIds).includes(el.dataset.id)).forEach(p => patch('photos', p.id, 'sceneIds', arr(p.sceneIds).filter(x => x !== el.dataset.id))); del('scenes', el.dataset.id); });
ACT.sceneForm = el => {
  const s = el.dataset.id ? S.scenes.get(el.dataset.id) : null; const mk = s?.moment || el.dataset.moment || UI.chk.moment || 'care';
  modal(`<h3>${s ? '編輯 Visual Scene' : mk === 'unexpected' ? '新增 Unexpected Moment' : '新增 Visual Scene'}</h3>
  <label class="fl">Moment Category<select id="sfM">${MOMENTS.map(m => `<option value="${m.k}" ${m.k === mk ? 'selected' : ''}>${m.zh} ${m.en}</option>`).join('')}</select></label>
  <label class="fl">Scene Name<input id="sfN" value="${esc(s?.name || '')}" autofocus placeholder="例如：長者教導其他長者"></label>
  <label class="fl">Scene Description<textarea id="sfD" rows="3">${esc(s?.desc || '')}</textarea></label>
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
  <details open><summary>Basic Information</summary>
    <div class="g2"><label class="fl">Collection Date<input type="date" value="${esc(p.date)}" data-bind="${B('date')}" ${w ? '' : 'disabled'}></label>
    <label class="fl">Researcher<input value="${esc(nameOf(p.researcher))}" disabled></label></div>
    <div class="fl"><span>Visual Scenes（可多選）</span>${sceneChips(p)}</div>
    <div class="fl"><span>額外 Moment Categories</span>${chips(B('extraMoments'), MOMENTS, p.extraMoments, true, mcolor)}</div>
  </details>
  <details open><summary>Observation Dimensions <small class="mute">可直接觀察</small></summary>
    ${OBS.map(o => `<div class="fl"><span>${esc(o.zh)}</span>${chips(B('obs.' + o.k), o.o, p.obs?.[o.k], false)}</div>`).join('')}
    <div class="fl"><span>Visual Characteristics 畫面特徵</span><div class="g3">${VISUAL.map(x => `<label class="fl sm">${esc(x.zh)}<select data-bind="${B('visual.' + x.k)}" ${w ? '' : 'disabled'}><option value="">—</option>${x.o.map(o => `<option ${p.visual?.[x.k] === o ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select></label>`).join('')}</div></div>
    <label class="fl"><span>可觀察的行為（事實）<em class="fact">Observed</em></span><textarea rows="2" data-bind="${B('obsNote')}" placeholder="只描述畫面中看得到的：誰、在做什麼、位置、物件" ${w ? '' : 'disabled'}>${esc(p.obsNote)}</textarea></label>
  </details>
  <details open><summary>Researcher Interpretation <small class="mute">推測，不等於事實</small></summary>
    <div class="fl"><span>Potential Values 潛在價值<em class="interp">Interpretation</em></span>${chips(B('values'), VALUES, p.values)}</div>
    <label class="fl"><span>研究者解讀</span><textarea rows="2" data-bind="${B('interpNote')}" placeholder="為什麼可能具有這些價值？哪些是推測？" ${w ? '' : 'disabled'}>${esc(p.interpNote)}</textarea></label>
  </details>
  <details open><summary>Consent & Privacy Status</summary>
    <p class="note">分類用途的適合程度不等於實際使用授權。未取得授權的用途不得對外公開或分享。</p>
    <div class="consent">${CONSENT_KEYS.map(c => `<div><span>${c.zh}</span>${chips(B('consent.' + c.k), Object.entries(CONSENT_ST).map(([k, zh]) => ({ k, zh })), p.consent?.[c.k], false, k => ({ granted: '#3a8556', pending: '#b8862f', denied: '#b4483a' })[k])}</div>`).join('')}</div>
    <label class="fl">授權備註<input data-bind="${B('consentNote')}" value="${esc(p.consentNote)}" placeholder="授權來源、日期、限制條件" ${w ? '' : 'disabled'}></label>
  </details>
  <details ${cs.length || v ? 'open' : ''}><summary>Classification & Validation</summary>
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
  ${canWrite() ? `<select class="addsel" data-act-change="addScene" data-id="${esc(p.id)}"><option value="">＋ 連結 Visual Scene…</option>${MOMENTS.map(m => `<optgroup label="${esc(m.zh)}">${opts.filter(s => s.moment === m.k && !sel.includes(s.id)).map(s => `<option value="${esc(s.id)}">${esc(s.code)} ${esc(s.name)}</option>`).join('')}</optgroup>`).join('')}</select>` : ''}`;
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
  return `<header class="vh"><div><h1>Photo Library</h1><p class="lead">所有照片與研究紀錄。點選照片記錄 Observation Dimensions 與授權狀態。</p></div>
    <div class="row">${canWrite() ? `<label class="btn pri cam">上傳照片<input type="file" accept="image/*" multiple data-up="" hidden></label>` : ''}</div></header>
  <div class="toolbar">
    ${sel('lib.moment', [['', '全部 Moments'], ...MOMENTS.map(m => [m.k, m.zh])], L.moment)}
    ${sel('lib.usage', [['', '全部預判用途'], ...USAGES.map(u => [u.k, u.zh])], L.usage)}
    ${sel('lib.status', [['', '全部狀態'], ['noobs', '未記錄觀察'], ['todo', '未分類'], ['classified', '已分類'], ['queued', '待驗證'], ['validated', '已驗證'], ['diff', '分類不一致']], L.status)}
    ${sel('lib.consent', [['', '全部授權'], ['public', '已授權公開'], ['family', '已授權家屬分享'], ['pending', '有待確認授權']], L.consent)}
    ${sel('lib.sort', [['new', '最新上傳'], ['old', '最早上傳'], ['date', '收集日期'], ['id', 'Photo ID']], L.sort)}
    <div class="seg"><button class="${L.mode === 'grid' ? 'on' : ''}" data-act="ui" data-k="lib.mode" data-v="grid">Grid</button><button class="${L.mode === 'table' ? 'on' : ''}" data-act="ui" data-k="lib.mode" data-v="table">Table</button></div>
  </div>
  <div class="selbar" ${L.sel.length ? '' : 'hidden'}>已選 ${L.sel.length} 張 <button class="btn sm" data-act="compareSel">並排比較（2–4）</button><button class="btn sm" data-act="setFromSel">組成 Photo Set</button><button class="btn sm" data-act="queueSel" data-v="independent">設為獨立判斷</button><button class="btn sm ghost" data-act="clearSel">清除</button></div>
  <div id="libRes">${libResults()}</div>`;
};
function libResults() {
  const ps = libFiltered(), L = UI.lib;
  if (!ps.length) return `<div class="empty"><p class="mute">${S.photos.size ? '沒有符合條件的照片。' : '尚無照片。到 Checklist 依畫面拍攝或上傳。'}</p></div>`;
  const warnC = p => arr(teamUsages(p.id)).some(u => !consentOk(p, u));
  if (L.mode === 'table') return `<div class="scroll"><table class="tbl stack"><thead><tr><th></th><th>Photo</th><th>日期</th><th>Moments</th><th>Scenes</th><th>觀察</th><th>預判用途</th><th>驗證</th><th>授權</th></tr></thead><tbody>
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
  return `<header class="vh"><div><h1>Photo Diversity</h1><p class="lead">檢視研究素材是否過度集中於某類畫面，並並排比較同一 Moment 下的差異。</p></div></header>
  <div class="tabs">${[['matrix', 'Diversity Matrix'], ['compare', 'Comparison View'], ['records', `比較紀錄 (${S.comparisons.size})`]].map(x => `<button class="${t === x[0] ? 'on' : ''}" data-act="ui" data-k="div.tab" data-v="${x[0]}">${x[1]}</button>`).join('')}</div>
  ${t === 'matrix' ? divMatrix() : t === 'compare' ? divCompare() : divRecords()}`;
};
function divMatrix() {
  const dims = [...OBS.map(o => ({ k: o.k, zh: o.zh, o: o.o, get: p => p.obs?.[o.k] })), ...VISUAL.map(v => ({ k: 'v_' + v.k, zh: v.zh, o: v.o, get: p => p.visual?.[v.k] })), { k: 'values', zh: 'Potential Values 潛在價值', o: VALUES, get: p => arr(p.values) }];
  const dim = dims.find(d => d.k === UI.div.dim) || dims[0];
  const ps = photos();
  const rows = MOMENTS.filter(m => ps.some(p => momentsOf(p).includes(m.k)) || m.k !== 'unexpected');
  const cnt = (m, o) => ps.filter(p => momentsOf(p).includes(m) && [].concat(dim.get(p) ?? []).includes(o)).length;
  const unrec = m => ps.filter(p => momentsOf(p).includes(m) && ![].concat(dim.get(p) ?? []).length).length;
  const max = Math.max(1, ...rows.flatMap(m => dim.o.map(o => cnt(m.k, o))));
  return `<div class="toolbar"><label class="fl inline">維度 ${`<select data-ui="div.dim">${dims.map(d => `<option value="${d.k}" ${d.k === dim.k ? 'selected' : ''}>${esc(d.zh)}</option>`).join('')}</select>`}</label></div>
  <p class="note">格內為照片數（一張照片可同時計入多個 Moments）。<b class="gap">缺</b> 表示尚未收集到該特徵的畫面；當某一列超過 60% 集中於單一特徵時標示「集中」。</p>
  <div class="scroll"><table class="mx"><thead><tr><th>Moment</th>${dim.o.map(o => `<th>${esc(o)}</th>`).join('')}<th>未記錄</th><th>分布</th></tr></thead><tbody>
  ${rows.map(m => { const vals = dim.o.map(o => cnt(m.k, o)), tot = vals.reduce((a, b) => a + b, 0), top = Math.max(...vals);
    return `<tr><th>${mTag(m.k)}</th>${vals.map(v => `<td class="${v ? '' : 'gapc'}" style="--a:${v / max}">${v || '<b class="gap">缺</b>'}</td>`).join('')}<td class="mute">${unrec(m.k)}</td><td>${tot >= 3 && top / tot > .6 ? tag('集中', '#b4483a') : tot ? tag('分散', '#3a8556') : '<span class="mute">—</span>'}</td></tr>`; }).join('')}
  </tbody></table></div>`;
}
function divCompare() {
  const D = UI.div, ps = photos().filter(p => !D.moment || momentsOf(p).includes(D.moment));
  const picked = D.pick.map(id => S.photos.get(id)).filter(Boolean);
  const diffRow = (label, get) => { const vals = picked.map(get); const same = vals.every(v => v === vals[0]); return `<tr class="${same ? '' : 'df'}"><th>${esc(label)}</th>${vals.map(v => `<td>${esc(v || '—')}</td>`).join('')}</tr>`; };
  return `<div class="toolbar"><label class="fl inline">Moment ${sel('div.moment', [['', '全部'], ...MOMENTS.map(m => [m.k, m.zh])], D.moment)}</label><span class="mute">選擇 2–4 張照片（已選 ${picked.length}）</span>${picked.length ? '<button class="btn sm ghost" data-act="clearPick">清除</button>' : ''}</div>
  <div class="strip">${ps.map(p => `<button class="th${D.pick.includes(p.id) ? ' on' : ''}" data-act="pickCmp" data-id="${esc(p.id)}" title="${esc(p.id)}">${img(p)}</button>`).join('') || '<p class="mute">此 Moment 尚無照片。</p>'}</div>
  ${picked.length >= 2 ? `<div class="cmp" style="--n:${picked.length}">${picked.map(p => `<figure><button data-act="openPhoto" data-id="${esc(p.id)}">${img(p)}</button><figcaption>${esc(p.id)} ${demoBadge(p)}</figcaption></figure>`).join('')}</div>
  <div class="scroll"><table class="tbl cmpt"><tbody>
    ${diffRow('Scenes', p => arr(p.sceneIds).join(', '))}${OBS.map(o => diffRow(o.zh, p => p.obs?.[o.k])).join('')}${VISUAL.map(v => diffRow(v.zh, p => p.visual?.[v.k])).join('')}${diffRow('潛在價值（解讀）', p => arr(p.values).join('、'))}${diffRow('預判用途', p => arr(teamUsages(p.id)).map(u => USE[u].zh).join('、'))}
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
