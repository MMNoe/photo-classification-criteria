'use strict';
/* ================= Stage 2 — Researcher-led Classification ================= */
VIEWS.classify = () => {
  const C = UI.cls;
  const head = `<header class="vh"><div><h1>Photo Classification</h1><p class="lead">每位研究者獨立記錄預判用途與理由。不強制單一用途，也不會覆蓋他人的判斷。</p></div></header>
  <div class="tabs"><button class="${C.tab === 'batch' ? 'on' : ''}" data-act="ui" data-k="cls.tab" data-v="batch">批次分類</button><button class="${C.tab === 'single' ? 'on' : ''}" data-act="ui" data-k="cls.tab" data-v="single">單張詳細分類</button><button class="${C.tab === 'sets' ? 'on' : ''}" data-act="ui" data-k="cls.tab" data-v="sets">Photo Sets (${S.sets.size})</button></div>`;
  if (C.tab === 'sets') return head + setsView();
  if (C.tab === 'batch') return head + batchView();
  const mine = pid => hasClass(S.classifications.get(pid + '__' + ME));
  const list = photos().filter(p => (!C.moment || momentsOf(p).includes(C.moment)) && (C.filter === 'all' || (C.filter === 'todo' ? !mine(p.id) : mine(p.id))));
  if (!C.pid || !S.photos.has(C.pid)) C.pid = list[0]?.id || photos()[0]?.id || null;
  const p = S.photos.get(C.pid);
  return head + `<div class="ws">
    <aside class="wsg">
      <div class="seg full">${[['todo', '我未分類'], ['mine', '我已分類'], ['all', '全部']].map(x => `<button class="${C.filter === x[0] ? 'on' : ''}" data-act="ui" data-k="cls.filter" data-v="${x[0]}">${x[1]}</button>`).join('')}</div>
      ${sel('cls.moment', [['', '全部 Moments'], ...MOMENTS.map(m => [m.k, m.zh])], C.moment)}
      <div class="gl">${list.map(x => `<button class="gi${x.id === C.pid ? ' on' : ''}" data-act="pickCls" data-id="${esc(x.id)}">${img(x)}<span><b>${esc(x.id)}</b><small>${classOf(x.id).filter(hasClass).length} 位已分類${S.validations.get(x.id)?.verdict ? ' · 已驗證' : isQueued(x) ? ' · 待驗證' : ''}</small></span></button>`).join('') || '<p class="mute pad">沒有照片。</p>'}</div>
    </aside>
    ${p ? clsCenter(p) + clsForm(p) : '<div class="empty"><p class="mute">尚無照片可分類。</p></div>'}
  </div>`;
};
ACT.pickCls = el => { UI.cls.pid = el.dataset.id; HIST_DONE.clear(); UI.cls.showOthers = false; schedule(); window.innerWidth < 900 && setTimeout(() => $('.wsc')?.scrollIntoView({ block: 'start' }), 60); };
function clsCenter(p) {
  const o = p.obs || {};
  return `<section class="wsc">
    <div class="big">${img(p)}</div>
    <div class="row between"><h2>${esc(p.id)} ${demoBadge(p)}</h2><button class="btn sm" data-act="openPhoto" data-id="${esc(p.id)}">編輯觀察紀錄</button></div>
    <dl class="dl"><dt>Collection Date</dt><dd>${esc(p.date)}</dd><dt>Researcher</dt><dd>${esc(nameOf(p.researcher))}</dd>
    <dt>Moments</dt><dd>${momentsOf(p).map(mTag).join('') || '—'}</dd>
    <dt>Visual Scenes</dt><dd>${arr(p.sceneIds).map(i => S.scenes.get(i)).filter(Boolean).map(s => esc(s.code + ' ' + s.name)).join('<br>') || '—'}</dd>
    <dt>Observation</dt><dd>${OBS.map(x => o[x.k] ? `<span class="pill">${esc(o[x.k])}</span>` : '').join('') || '<span class="mute">未記錄</span>'}</dd>
    <dt>Visual</dt><dd>${VISUAL.map(x => p.visual?.[x.k] ? `<span class="pill">${esc(x.zh)}：${esc(p.visual[x.k])}</span>` : '').join('') || '—'}</dd>
    <dt>可觀察行為 <em class="fact">Observed</em></dt><dd>${esc(p.obsNote) || '—'}</dd>
    <dt>研究者解讀 <em class="interp">Interpretation</em></dt><dd>${arr(p.values).map(v => `<span class="pill i">${esc(v)}</span>`).join('')} ${esc(p.interpNote)}</dd>
    <dt>授權</dt><dd>${CONSENT_KEYS.map(c => `<span class="cs ${p.consent?.[c.k] || 'pending'}">${c.zh}：${CONSENT_ST[p.consent?.[c.k] || 'pending']}</span>`).join(' ')}</dd></dl>
  </section>`;
}
function clsForm(p) {
  const cid = p.id + '__' + ME, c = S.classifications.get(cid) || {}, B = f => `classifications|${cid}|${f}`, w = canWrite() && ROLE !== 'expert';
  const others = classOf(p.id).filter(x => x.researcher !== ME && hasClass(x));
  const dis = w ? '' : 'disabled';
  return `<section class="wsf">
    <h2>我的分類 <small class="mute">${esc(nameOf(ME))}</small></h2>
    ${w ? '' : '<p class="note">目前角色無法新增研究者分類。</p>'}
    <div class="fl"><span>Predicted Usage 預判用途（可多選）</span>${chips(B('usages'), USAGES, c.usages, true, ucolor)}</div>
    <div class="fl"><span>Review Status</span>${chips(B('review'), Object.entries(REVIEW).map(([k, zh]) => ({ k, zh })), c.review, false)}</div>
    ${arr(c.usages).map(u => `<div class="ureason" style="--c:${USE[u].c}"><h4>${esc(USE[u].zh)} — 分類理由</h4>
      ${chips(B('reasons.' + u + '.factors'), FACTORS, c.reasons?.[u]?.factors)}
      <label class="fl">Why this usage? 為什麼適合這個用途？<textarea rows="2" data-bind="${B('reasons.' + u + '.text')}" ${dis}>${esc(c.reasons?.[u]?.text)}</textarea></label>
      ${!consentOk(p, u) ? `<p class="warn">⚠ 此照片尚未取得「${CONSENT_KEYS.find(x => x.k === USAGE_CONSENT[u]).zh}」授權。適合程度不等於使用授權。</p>` : ''}</div>`).join('')}
    <label class="fl">Research Hypothesis 分類假設<textarea rows="2" data-bind="${B('hypothesis')}" placeholder="例如：自主完成日常行為 → 家屬分享" ${dis}>${esc(c.hypothesis)}</textarea></label>
    <p class="note">${c.updatedAt ? '已自動儲存 ' + fmtTime(c.updatedAt) : '輸入後自動儲存'}${arr(c.history).length ? ` · 保留 ${arr(c.history).length} 個先前版本` : ''}</p>
    ${arr(c.history).length ? `<details><summary>修正歷史</summary>${arr(c.history).slice().reverse().map(h => `<div class="mini"><small class="mute">${fmtTime(h.savedAt)}</small> ${arr(h.usages).map(uTag).join('')} ${h.review ? uTag(h.review) : ''} ${esc(h.hypothesis || '')}</div>`).join('')}</details>` : ''}
    <div class="divider"></div>
    <h3>Stage 3 執行長驗證</h3>
    ${S.validations.get(p.id)?.verdict ? `<p>已驗證：${vTag(S.validations.get(p.id).verdict)} ${aTag(agreement(p.id))}</p>`
      : classOf(p.id).some(hasClass) ? `<p class="note">已自動進入執行長驗證${p.queue === 'independent' ? '（獨立判斷模式）' : ''}。</p>` : '<p class="note">完成分類後會自動進入執行長驗證。</p>'}
    ${S.validations.get(p.id)?.verdict ? '' : `<label class="ck2"><input type="checkbox" data-act="indepToggle" data-id="${esc(p.id)}" ${p.queue === 'independent' ? 'checked' : ''} ${canWrite() ? '' : 'disabled'}> 使用獨立判斷模式（先讓執行長判斷，再顯示研究團隊分類，降低 Anchoring Bias）</label>`}
    <div class="divider"></div>
    <button class="btn sm ghost" data-act="ui" data-k="cls.showOthers" data-v="${UI.cls.showOthers ? '' : '1'}">${UI.cls.showOthers ? '隱藏' : '顯示'}其他研究者的判斷（${others.length}）</button>
    ${UI.cls.showOthers ? others.map(o => `<div class="other"><b>${esc(nameOf(o.researcher))}</b> ${arr(o.usages).map(uTag).join('')} ${o.review ? uTag(o.review) : ''} <small class="mute">${o.confidence ? CONF[o.confidence] : ''}</small>
      ${arr(o.usages).map(u => o.reasons?.[u] ? `<p><small>${esc(USE[u].zh)}：</small>${esc(o.reasons[u].text)} <span class="mute">${arr(o.reasons[u].factors).map(esc).join('、')}</span></p>` : '').join('')}
      ${o.hypothesis ? `<p><small>假設：</small>${esc(o.hypothesis)}</p>` : ''}${o.uncertain ? `<p><small>不確定：</small>${esc(o.uncertain)}</p>` : ''}</div>`).join('') : '<p class="note">預設隱藏，以維持研究者判斷的獨立性。</p>'}
  </section>`;
}
ACT.indepToggle = el => { const p = S.photos.get(el.dataset.id); patch('photos', p.id, 'queue', p.queue === 'independent' ? '' : 'independent'); };

/* ---------- Photo Sets ---------- */
function setsView() {
  const list = [...S.sets.values()].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  return `<div class="row between"><p class="lead">將多張照片組成有敘事的 Photo Set（例如：教學 → 活動過程 → 成品合照），分別記錄整組的用途與敘事價值。</p>${canWrite() ? '<button class="btn pri" data-act="newSet">＋ 新增 Photo Set</button>' : ''}</div>
  ${list.map(s => `<article class="card"><div class="row between"><h3>${esc(s.name)}</h3><div class="row">${canWrite() ? `<button class="btn sm" data-act="editSet" data-id="${esc(s.id)}">編輯</button><button class="btn sm ghost" data-act="delSet" data-id="${esc(s.id)}">刪除</button>` : ''}</div></div>
    <div class="seq">${arr(s.photoIds).map(id => S.photos.get(id)).filter(Boolean).map((p, i) => `${i ? '<i class="sarr">→</i>' : ''}<figure><button data-act="openPhoto" data-id="${esc(p.id)}">${img(p)}</button><figcaption>${esc(p.id)}<br>${arr(p.obs?.phase ? [p.obs.phase] : []).map(esc).join('')}<br>${arr(teamUsages(p.id)).map(uTag).join('')}</figcaption></figure>`).join('')}</div>
    <dl class="dl"><dt>整組用途</dt><dd>${arr(s.usages).map(uTag).join('') || '—'}</dd><dt>敘事價值</dt><dd>${esc(s.narrative) || '—'}</dd><dt>研究筆記</dt><dd>${esc(s.note) || '—'}</dd></dl>
    <small class="mute">${esc(nameOf(s.createdBy))} · ${fmtTime(s.createdAt)}</small></article>`).join('') || '<div class="empty"><p class="mute">尚無 Photo Set。也可以在照片庫勾選多張後「組成 Photo Set」。</p></div>'}`;
}
ACT.newSet = () => setForm(null, []);
ACT.editSet = el => setForm(el.dataset.id);
ACT.delSet = el => confirmBox('刪除此 Photo Set？照片本身不會被刪除。', () => del('sets', el.dataset.id));
function setForm(id, pre) {
  const s = id ? S.sets.get(id) : null;
  LOCAL.set = s ? clone(s) : { name: '', photoIds: arr(pre).slice(), usages: [], narrative: '', note: '' };
  const draw = () => { const L = LOCAL.set; const b = $('#modalBody');
    b.innerHTML = `<h3>${s ? '編輯' : '新增'} Photo Set</h3>
    <label class="fl">名稱<input id="stN" value="${esc(L.name)}" placeholder="例如：燈籠課：教學 → 製作 → 成品"></label>
    <div class="fl"><span>順序（點選下方照片加入）</span><div class="seq sm">${L.photoIds.map((pid, i) => { const p = S.photos.get(pid); return p ? `<figure>${img(p)}<figcaption>${i + 1}. ${esc(pid)}<br><button class="btn xs" data-act="setMv" data-i="${i}" data-d="-1" aria-label="往前">←</button><button class="btn xs" data-act="setMv" data-i="${i}" data-d="1" aria-label="往後">→</button><button class="btn xs" data-act="setRm" data-i="${i}" aria-label="移除">×</button></figcaption></figure>` : ''; }).join('') || '<span class="mute">尚未加入照片</span>'}</div></div>
    <div class="strip">${photos().map(p => `<button class="th${L.photoIds.includes(p.id) ? ' on' : ''}" data-act="setAdd" data-id="${esc(p.id)}" title="${esc(p.id)}">${img(p)}</button>`).join('')}</div>
    <div class="fl"><span>整組適合的用途</span>${lchips('set.usages', USAGES, L.usages, true, ucolor)}</div>
    <label class="fl">敘事價值 Narrative Value<textarea id="stR" rows="3">${esc(L.narrative)}</textarea></label>
    <label class="fl">研究筆記<textarea id="stO" rows="2">${esc(L.note)}</textarea></label>
    <div class="row end"><button class="btn" data-act="closeModal">取消</button><button class="btn pri" data-act="setSave">儲存</button></div>`; };
  const keep = () => { const L = LOCAL.set; if ($('#stN')) { L.name = $('#stN').value; L.narrative = $('#stR').value; L.note = $('#stO').value; } };
  ACT.setAdd = el => { keep(); const L = LOCAL.set; L.photoIds = L.photoIds.includes(el.dataset.id) ? L.photoIds.filter(x => x !== el.dataset.id) : [...L.photoIds, el.dataset.id]; draw(); };
  ACT.setMv = el => { keep(); const a = LOCAL.set.photoIds, i = +el.dataset.i, j = i + +el.dataset.d; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; draw(); };
  ACT.setRm = el => { keep(); LOCAL.set.photoIds.splice(+el.dataset.i, 1); draw(); };
  ACT.setSave = () => { keep(); const L = LOCAL.set; if (!L.name.trim()) return $('#stN').focus(); const sid = s?.id || 'SET-' + rid(6);
    put('sets', sid, { ...L, id: undefined, createdBy: s?.createdBy || ME, createdAt: s?.createdAt || Date.now() }); closeModal(); UI.cls.tab = 'sets'; if (UI.view !== 'classify') location.hash = 'classify'; toast('已儲存 Photo Set'); };
  $('#modal').hidden = false; draw();
}

/* ================= Stage 3 — Expert Validation ================= */
const PAGE = 10;
function valQueue() { return photos().filter(isQueued).sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0)); }
function valFiltered(list) { const V = UI.val; return list.filter(p => (!V.usage || (V.usage === 'none' ? !arr(teamUsages(p.id)).length : arr(teamUsages(p.id)).includes(V.usage))) && (!V.moment || momentsOf(p).includes(V.moment))); }
VIEWS.validate = () => {
  const V = UI.val, all = valQueue(), done = photos().filter(p => S.validations.get(p.id)?.verdict);
  const base = V.list === 'done' ? done : all;
  const cnt = k => base.filter(p => k === 'none' ? !arr(teamUsages(p.id)).length : arr(teamUsages(p.id)).includes(k)).length;
  const head = `<header class="vh val"><div><h1>Expert Validation</h1><p class="lead">研究者分類後的照片會自動出現在這裡。每次顯示 ${PAGE} 張：選擇「同意」或「不同意」，需要時在 Comment 補充說明；不同意時再填修正後的用途與原因。</p></div>
    <div class="seg"><button class="${V.list === 'queue' ? 'on' : ''}" data-act="ui" data-k="val.list" data-v="queue">待驗證 ${all.length}</button><button class="${V.list === 'done' ? 'on' : ''}" data-act="ui" data-k="val.list" data-v="done">已完成 ${done.length}</button></div></header>
  <div class="filters"><button class="chip${!V.usage ? ' on' : ''}" data-act="vFilter" data-v="">全部用途 ${base.length}</button>${USAGES.map(u => `<button class="chip${V.usage === u.k ? ' on' : ''}" style="--c:${u.c}" data-act="vFilter" data-v="${u.k}">${esc(u.zh)} ${cnt(u.k)}</button>`).join('')}<button class="chip${V.usage === 'none' ? ' on' : ''}" data-act="vFilter" data-v="none">預判不選用／不確定 ${cnt('none')}</button>
    ${sel('val.moment', [['', '全部 Moments'], ...MOMENTS.map(m => [m.k, m.zh])], V.moment || '')}</div>`;
  const list = valFiltered(base);
  if (V.list === 'done') return head + (list.length ? `<div class="scroll"><table class="tbl stack"><thead><tr><th>照片</th><th>模式</th><th>研究團隊（驗證時）</th><th>執行長</th><th>結果</th><th></th></tr></thead><tbody>${list.map(p => { const v = S.validations.get(p.id); return `<tr><td><button class="tth" data-act="openPhoto" data-id="${esc(p.id)}">${img(p)}<span>${esc(p.id)}</span></button></td><td>${v.mode === 'independent' ? '獨立判斷' : '標準'}</td><td>${arr(v.teamSnapshot).map(uTag).join('')}</td><td>${vTag(v.verdict)} ${arr(v.final).map(uTag).join('')}</td><td>${aTag(agreement(p.id))}</td><td>${canWrite() ? `<button class="btn sm" data-act="revalidate" data-id="${esc(p.id)}">重新驗證</button>` : ''}</td></tr>`; }).join('')}</tbody></table></div>` : '<div class="empty"><p class="mute">沒有符合條件的照片。</p></div>');
  if (!all.length) return head + `<div class="empty"><h2>目前沒有待驗證的照片</h2><p class="mute">研究者在 Stage 2 完成分類後，照片會自動出現在這裡。</p></div>`;
  if (!list.length) return head + '<div class="empty"><p class="mute">這個用途下沒有待驗證的照片。</p></div>';
  const pages = Math.ceil(list.length / PAGE); V.page = Math.min(V.page || 0, pages - 1);
  const shown = list.slice(V.page * PAGE, V.page * PAGE + PAGE);
  const std = shown.filter(p => p.queue !== 'independent');
  return head + `<div class="vbar"><span>第 ${V.page * PAGE + 1}–${V.page * PAGE + shown.length} 張，共 ${list.length} 張</span>
    <span class="row">${std.length > 1 && canWrite() ? `<button class="btn sm" data-act="vAgreeAll">本頁 ${std.length} 張全部同意</button>` : ''}<button class="btn sm ghost" data-act="vPage" data-d="-1" ${V.page ? '' : 'disabled'}>← 上一批</button><button class="btn sm ghost" data-act="vPage" data-d="1" ${V.page < pages - 1 ? '' : 'disabled'}>下一批 →</button></span></div>
  <div class="vgrid">${shown.map(vCard).join('')}</div>`;
};
function vCard(p) {
  const team = teamUsages(p.id) || [], indep = p.queue === 'independent', st = (LOCAL.vind ||= {})[p.id] || { sel: [], shown: false }, w = canWrite();
  const blind = indep && !st.shown;
  return `<article class="vc" id="vc-${esc(p.id)}">
    <button class="vcimg" data-act="openPhoto" data-id="${esc(p.id)}" aria-label="放大 ${esc(p.id)}">${img(p)}</button>
    <div class="vcb"><div class="row between"><b>${esc(p.id)}</b>${indep ? tag('獨立判斷', '#5468ad') : ''}</div>
    ${blind ? `<p class="small">請先判斷：適合哪些用途？</p>${lchips('vind.' + p.id + '.sel', [...USAGES, { k: 'reject', zh: '不選用' }], st.sel, true, k => USE[k]?.c || '#77736b')}
      <button class="btn sm full" data-act="vReveal" data-id="${esc(p.id)}">查看研究團隊判斷</button>`
    : `<div class="vteam">${team.map(uTag).join('') || '<span class="mute small">團隊未選用途</span>'}</div>
      <p class="small vbrief">${esc(teamBrief(p.id)) || '<span class="mute">（無理由）</span>'}</p>
      ${indep ? `<p class="small mute">執行長獨立判斷：${arr(st.sel).map(u => USE[u]?.zh || '不選用').join('、') || '—'}</p>` : ''}
      <textarea class="vnote" rows="2" data-pid="${esc(p.id)}" placeholder="Comment（選填）" aria-label="${esc(p.id)} 的留言" ${w ? '' : 'disabled'}>${esc(LOCAL.vnote?.[p.id] || '')}</textarea>
      <div class="vbs">${['agree', 'disagree'].map(k => `<button class="vb2" style="--c:${VERDICT[k].c}" data-act="vVerdict" data-id="${esc(p.id)}" data-v="${k}" ${w ? '' : 'disabled'}>${VERDICT[k].zh}</button>`).join('')}</div>`}
    </div></article>`;
}
ACT.vFilter = el => { UI.val.usage = el.dataset.v; UI.val.page = 0; schedule(); };
ACT.vPage = el => { UI.val.page = Math.max(0, (UI.val.page || 0) + +el.dataset.d); schedule(); window.scrollTo(0, 0); };
ACT.vReveal = el => { const st = (LOCAL.vind ||= {})[el.dataset.id] || { sel: [] }; if (!arr(st.sel).length) return toast('請至少選擇一個用途或「不選用」'); LOCAL.vind[el.dataset.id] = { ...st, shown: true }; schedule(); };
ACT.vVerdict = el => {
  const pid = el.dataset.id, v = el.dataset.v, st = LOCAL.vind?.[pid] || {}, team = teamUsages(pid) || [];
  const note = LOCAL.vnote?.[pid] || '';
  if (v === 'agree') return saveValFor(pid, 'agree', { independent: st.sel, note });
  vCorrect(pid, v, st.sel?.length ? st.sel.slice() : team.slice());
};
ACT.vAgreeAll = () => { const ids = $$('.vgrid .vc').map(e => e.id.slice(3)).filter(id => S.photos.get(id)?.queue !== 'independent'); confirmBox(`將本頁 ${ids.length} 張（標準驗證）全部記為「同意」研究團隊的判斷？`, () => ids.forEach(id => saveValFor(id, 'agree', { note: LOCAL.vnote?.[id] || '' }, true))); };
function vCorrect(pid, verdict, pre) {
  const p = S.photos.get(pid), team = teamUsages(pid) || [];
  LOCAL.vc = { final: pre, keyFactors: [] };
  modal(`<div class="vmod"><div class="vmimg">${img(p)}</div><div>
    <h3>${esc(pid)} · ${VERDICT[verdict].zh}</h3>
    <div class="mini">研究團隊：${team.map(uTag).join('') || '—'}</div>
    <div class="fl"><span>修正後的照片用途</span>${lchips('vc.final', [...USAGES, { k: 'reject', zh: '不選用' }], LOCAL.vc.final, true, k => USE[k]?.c || '#77736b')}</div>
    <p id="vDiff" class="diff">${diffText(team, LOCAL.vc.final)}</p>
    <label class="fl">修正原因<textarea id="vReason" rows="2" autofocus></textarea></label>
    <div class="fl"><span>最關鍵的判斷因素</span>${lchips('vc.keyFactors', FACTORS, [])}</div>
    <label class="fl">Comment 補充說明<textarea id="vNote" rows="2">${esc(LOCAL.vnote?.[pid] || '')}</textarea></label>
    <label class="ck2"><input type="checkbox" id="vOral" ${ROLE !== 'expert' ? 'checked' : ''}> 由研究團隊代為記錄執行長的口頭說明</label>
    <div class="row end"><button class="btn" data-act="closeModal">取消</button><button class="btn pri" id="vOk">儲存</button></div></div></div>`, b => {
    $('#vOk', b).onclick = () => { const reason = $('#vReason', b).value.trim(); if (!reason) { toast('請簡短記錄修正原因'); return $('#vReason', b).focus(); }
      saveValFor(pid, verdict, { final: LOCAL.vc.final, keyFactors: LOCAL.vc.keyFactors, reason, note: $('#vNote', b).value, oral: $('#vOral', b).checked, independent: LOCAL.vind?.[pid]?.sel }); closeModal(); };
  });
}
function diffText(team, fin) { const add = arr(fin).filter(u => !team.includes(u)), rm = team.filter(u => !arr(fin).includes(u)); return (add.length ? '新增：' + add.map(u => USE[u]?.zh || '不選用').join('、') : '') + (add.length && rm.length ? '　' : '') + (rm.length ? '移除：' + rm.map(u => USE[u].zh).join('、') : '') || '與研究團隊相同'; }
document.addEventListener('lt', e => { if (e.target.dataset.k === 'vc.final') { const d = $('#vDiff'); const pid = $('.vmod h3')?.textContent.split(' · ')[0]; if (d && pid) d.textContent = diffText(teamUsages(pid) || [], LOCAL.vc.final); } });
ACT.revalidate = el => { const p = S.photos.get(el.dataset.id); patch('validations', p.id, 'verdict', '', { history: [...arr(S.validations.get(p.id)?.history), snapshotOf(S.validations.get(p.id))] }); UI.val.list = 'queue'; };
function saveValFor(pid, verdict, L, quiet) {
  if (!canWrite()) return toast('目前角色為唯讀');
  const p = S.photos.get(pid), team = teamUsages(pid) || [], prev = S.validations.get(pid), indep = p.queue === 'independent';
  const final = verdict === 'agree' ? team.slice() : verdict === 'unsure' ? [] : arr(L.final).filter(u => u !== 'reject');
  put('validations', pid, { photoId: pid, verdict, final, rejected: verdict !== 'agree' && arr(L.final).includes('reject'), teamSnapshot: team, teamBrief: teamBrief(pid), mode: indep ? 'independent' : 'standard', independent: indep ? arr(L.independent) : [], reason: L.reason || '', keyFactors: arr(L.keyFactors), note: L.note || '', oral: L.oral ?? ROLE !== 'expert', recordedBy: ME, expert: ROLE === 'expert' ? ME : 'recorded-for-ceo', at: Date.now(), history: prev ? [...arr(prev.history), ...(prev.verdict ? [snapshotOf(prev)] : [])].slice(-10) : [] });
  if (LOCAL.vind) delete LOCAL.vind[pid]; if (LOCAL.vnote) delete LOCAL.vnote[pid];
  if (!quiet) toast(VERDICT[verdict].zh + ' · 已記錄 ' + pid);
}

/* ================= Disagreement Analysis ================= */
VIEWS.disagree = () => {
  const D = UI.dis;
  const all = photos().filter(p => ['partial', 'disagree', 'unsure'].includes(agreement(p.id)));
  const catsOf = id => arr(S.disagreements.get(id)?.cats);
  const list = all.filter(p => (D.show === 'all' || (D.show === 'open' ? !catsOf(p.id).length && agreement(p.id) !== 'unsure' : D.show === 'unsure' ? agreement(p.id) === 'unsure' : catsOf(p.id).length)) && (!D.cat || catsOf(p.id).includes(D.cat)));
  const counts = DIS_CAT.map(c => [c, all.filter(p => catsOf(p.id).includes(c.k)).length]);
  return `<header class="vh"><div><h1>Disagreement Analysis</h1><p class="lead">並排比較研究團隊與執行長的判斷，標記差異原因，並將差異轉化為新的研究問題。</p></div></header>
  <div class="tabs">${[['open', '未標記原因'], ['tagged', '已標記'], ['unsure', '執行長不確定'], ['all', '全部']].map(x => `<button class="${D.show === x[0] ? 'on' : ''}" data-act="ui" data-k="dis.show" data-v="${x[0]}">${x[1]}</button>`).join('')}</div>
  <div class="filters"><button class="chip${!D.cat ? ' on' : ''}" data-act="ui" data-k="dis.cat" data-v="">全部原因</button>${counts.map(([c, n]) => `<button class="chip${D.cat === c.k ? ' on' : ''}" data-act="ui" data-k="dis.cat" data-v="${c.k}" title="${esc(c.d)}">${esc(c.zh)} <b>${n}</b></button>`).join('')}</div>
  ${list.map(disCard).join('') || '<div class="empty"><p class="mute">沒有符合條件的分類差異。</p></div>'}`;
};
function disCard(p) {
  const v = S.validations.get(p.id), d = S.disagreements.get(p.id) || {}, team = arr(v.teamSnapshot), fin = arr(v.final), B = f => `disagreements|${p.id}|${f}`, w = canWrite();
  const add = fin.filter(u => !team.includes(u)), rm = team.filter(u => !fin.includes(u));
  const q = d.questionId && S.insights.get(d.questionId);
  return `<article class="dis">
    <div class="dcol"><button class="dimgb" data-act="openPhoto" data-id="${esc(p.id)}">${img(p)}</button><b>${esc(p.id)}</b> ${demoBadge(p)}<div>${momentsOf(p).map(mTag).join('')}</div><div class="mute small">${esc([p.obs?.subject, p.obs?.assistance, p.obs?.phase].filter(Boolean).join(' · '))}</div></div>
    <div class="dcol"><h4>研究團隊預判</h4><div>${team.map(uTag).join('') || '—'}</div>
      ${classOf(p.id).filter(hasClass).map(c => `<div class="mini"><b>${esc(nameOf(c.researcher))}</b> ${arr(c.usages).map(u => `<div><small>${esc(USE[u].zh)}：</small>${esc(c.reasons?.[u]?.text || '')} <span class="mute">${arr(c.reasons?.[u]?.factors).map(esc).join('、')}</span></div>`).join('')}${c.hypothesis ? `<div><small>假設：</small>${esc(c.hypothesis)}</div>` : ''}</div>`).join('')}</div>
    <div class="dcol"><h4>執行長確認 ${vTag(v.verdict)}</h4><div>${fin.map(uTag).join('') || (v.rejected ? uTag('reject') : '—')}</div>
      ${v.mode === 'independent' ? `<div class="mini"><small>獨立判斷：</small>${arr(v.independent).map(u => uTag(u)).join('')}</div>` : ''}
      ${v.reason ? `<p>${esc(v.reason)}</p>` : ''}${arr(v.keyFactors).length ? `<div class="mini"><small>關鍵因素：</small>${arr(v.keyFactors).map(esc).join('、')}</div>` : ''}${v.note ? `<p class="mute">${esc(v.note)}</p>` : ''}
      <small class="mute">${v.oral ? '研究團隊代為記錄 · ' : ''}${fmtTime(v.at)}</small></div>
    <div class="dcol"><h4>差異</h4><p>${add.length ? '執行長新增：' + add.map(u => USE[u].zh).join('、') + '<br>' : ''}${rm.length ? '執行長移除：' + rm.map(u => USE[u].zh).join('、') : ''}${!add.length && !rm.length ? '用途相同，理由或信心不同' : ''}</p>
      <div class="fl"><span>差異原因（可多選）</span>${chips(B('cats'), DIS_CAT.map(c => ({ k: c.k, zh: c.zh })), d.cats)}</div>
      <label class="fl">新發現的判斷因素<input data-bind="${B('newFactors')}" value="${esc(d.newFactors)}" ${w ? '' : 'disabled'}></label>
      <label class="fl">分析筆記<textarea rows="2" data-bind="${B('note')}" ${w ? '' : 'disabled'}>${esc(d.note)}</textarea></label>
      ${q ? `<p>已連結研究問題：<a href="#questions">${esc(q.title)}</a></p>` : w ? `<button class="btn sm" data-act="disToQ" data-id="${esc(p.id)}">轉為 Research Question / Unknown</button>` : ''}
    </div></article>`;
}
ACT.disToQ = el => { const p = S.photos.get(el.dataset.id), d = S.disagreements.get(p.id) || {}, v = S.validations.get(p.id);
  insightForm(null, { kind: arr(d.cats).includes('unknown') ? 'unexplained' : 'question', title: d.newFactors ? `「${d.newFactors}」是否為穩定的分類標準？` : '', body: `來自 ${p.id} 的分類差異。執行長：${v.reason || ''}`, photoIds: [p.id], source: 'disagreement:' + p.id }, qid => patch('disagreements', p.id, 'questionId', qid)); };

/* ================= Findings & Insights ================= */
VIEWS.findings = () => {
  const ps = photos();
  const cell = (m, u) => { const inM = ps.filter(p => momentsOf(p).includes(m));
    const pred = inM.filter(p => arr(teamUsages(p.id)).includes(u)), conf = inM.filter(p => { const v = S.validations.get(p.id); return v?.verdict && v.verdict !== 'unsure' && arr(v.final).includes(u); });
    const both = uniq([...pred, ...conf].map(p => p.id)); const ag = both.filter(id => agreement(id) === 'agree').length, dg = both.filter(id => ['partial', 'disagree'].includes(agreement(id))).length;
    return { pred, conf, both, ag, dg }; };
  const rows = MOMENTS.filter(m => ps.some(p => momentsOf(p).includes(m.k)));
  const maxP = Math.max(1, ...rows.flatMap(m => USAGES.map(u => cell(m.k, u.k).pred.length)));
  const sel = UI.fnd.cell?.split('|');
  const known = [...S.insights.values()].filter(i => INS_KIND[i.kind]?.side === 'known'), unknown = [...S.insights.values()].filter(i => INS_KIND[i.kind]?.side === 'unknown');
  return `<header class="vh"><div><h1>Findings & Insights</h1><p class="lead">持續累積研究知識：Moment 與用途的關係、已知與未知。所有發現都可追溯到原始照片。</p></div></header>
  <section class="card"><h2>Moment–Usage Matrix</h2>
    <p class="note"><b>多重分類：</b>一張照片可同時屬於多個 Moments 與多個用途，格內為照片「次數」，不是互斥比例，各格不可相加為總數。「預判」為研究團隊多數意見；「確認」為執行長驗證後的用途。</p>
    <div class="scroll"><table class="mx mu"><thead><tr><th>Moment</th>${USAGES.map(u => `<th>${uTag(u.k)}</th>`).join('')}</tr></thead><tbody>
    ${rows.map(m => `<tr><th>${mTag(m.k)}</th>${USAGES.map(u => { const c = cell(m.k, u.k); const on = sel && sel[0] === m.k && sel[1] === u.k;
      return `<td class="mc${on ? ' on' : ''}" style="--a:${c.pred.length / maxP};--c:${u.c}"><button data-act="fCell" data-v="${m.k}|${u.k}" ${c.both.length ? '' : 'disabled'}><span class="p">預判 <b>${c.pred.length}</b></span><span class="p">確認 <b>${c.conf.length}</b></span><span class="a">${c.ag ? `<i class="ok">一致 ${c.ag}</i>` : ''}${c.dg ? `<i class="no">不一致 ${c.dg}</i>` : ''}</span></button></td>`; }).join('')}</tr>`).join('') || `<tr><td colspan="5" class="mute">尚無資料</td></tr>`}
    </tbody></table></div>
    ${sel ? (() => { const c = cell(sel[0], sel[1]); return `<div class="cellp"><div class="row between"><h3>${mTag(sel[0])} × ${uTag(sel[1])}</h3><button class="btn sm ghost" data-act="ui" data-k="fnd.cell" data-v="">關閉</button></div>
      ${c.both.map(id => S.photos.get(id)).map(p => { const v = S.validations.get(p.id); const rs = classOf(p.id).map(x => x.reasons?.[sel[1]]?.text).filter(Boolean);
        return `<div class="crow"><button class="th" data-act="openPhoto" data-id="${esc(p.id)}">${img(p)}</button><div><b>${esc(p.id)}</b> ${arr(teamUsages(p.id)).includes(sel[1]) ? tag('團隊預判', '#77736b') : ''} ${arr(v?.final).includes(sel[1]) ? tag('執行長確認', '#3a8556') : ''} ${aTag(agreement(p.id))}
          ${rs.map(r => `<p><small>研究者理由：</small>${esc(r)}</p>`).join('')}${v?.reason ? `<p><small>執行長：</small>${esc(v.reason)}</p>` : ''}</div></div>`; }).join('')}</div>`; })() : ''}
  </section>
  <div class="cols2">
    <section class="card kn"><div class="row between"><h2>Knowns</h2>${canWrite() ? '<button class="btn sm" data-act="newIns" data-side="known">＋ 新增</button>' : ''}</div>
      ${Object.entries(INS_KIND).filter(([, k]) => k.side === 'known').map(([k, def]) => `<h3>${esc(def.zh)}</h3>${known.filter(i => i.kind === k).map(insCard).join('') || '<p class="mute small">—</p>'}`).join('')}
      <h3>Criteria Library 中初步支持的標準</h3>${[...S.criteria.values()].filter(c => c.status === 'preliminary').map(c => `<div class="mini"><a href="#criteria">${esc(c.name)}</a></div>`).join('') || '<p class="mute small">—</p>'}
    </section>
    <section class="card unk"><div class="row between"><h2>Unknowns</h2>${canWrite() ? '<button class="btn sm" data-act="newIns" data-side="unknown">＋ 新增</button>' : ''}</div>
      ${Object.entries(INS_KIND).filter(([, k]) => k.side === 'unknown').map(([k, def]) => `<h3>${esc(def.zh)}</h3>${unknown.filter(i => i.kind === k).map(insCard).join('') || '<p class="mute small">—</p>'}`).join('')}
    </section>
  </div>`;
};
ACT.fCell = el => { UI.fnd.cell = UI.fnd.cell === el.dataset.v ? null : el.dataset.v; schedule(); };
function insCard(i) {
  return `<div class="ins"><div class="row between"><b>${esc(i.title)}</b>${INS_KIND[i.kind].side === 'unknown' ? tag(Q_ST[i.status || 'open'], i.status === 'resolved' ? '#3a8556' : i.status === 'exploring' ? '#b8862f' : '#77736b') : ''}</div>
    ${i.body ? `<p>${esc(i.body)}</p>` : ''}${i.next ? `<p><small>下一步：</small>${esc(i.next)}</p>` : ''}
    <div class="row between"><div class="thumbs xs">${arr(i.photoIds).map(id => S.photos.get(id)).filter(Boolean).map(p => `<button class="th" data-act="openPhoto" data-id="${esc(p.id)}" title="${esc(p.id)}">${img(p)}</button>`).join('')}</div>
    ${canWrite() ? `<button class="btn xs" data-act="editIns" data-id="${esc(i.id)}">編輯</button>` : ''}</div>
    ${i.source ? `<small class="mute">來源：${esc(i.source)}</small>` : ''}</div>`;
}
ACT.newIns = el => insightForm(null, { kind: el.dataset.side === 'known' ? 'finding' : 'question' });
ACT.editIns = el => insightForm(el.dataset.id);
function insightForm(id, preset, after) {
  const i = id ? S.insights.get(id) : null, d = { kind: 'question', title: '', body: '', status: 'open', photoIds: [], next: '', ...(i || preset || {}) };
  modal(`<h3>${i ? '編輯' : '新增'} Finding / Unknown</h3>
  <label class="fl">類型<select id="inK">${Object.entries(INS_KIND).map(([k, v]) => `<option value="${k}" ${d.kind === k ? 'selected' : ''}>${v.side === 'known' ? 'Known' : 'Unknown'} · ${esc(v.zh)}</option>`).join('')}</select></label>
  <label class="fl">標題<input id="inT" value="${esc(d.title)}" autofocus></label>
  <label class="fl">說明 / 證據<textarea id="inB" rows="3">${esc(d.body)}</textarea></label>
  <label class="fl">下一步研究活動<input id="inN" value="${esc(d.next)}"></label>
  <label class="fl">狀態<select id="inS">${Object.entries(Q_ST).map(([k, v]) => `<option value="${k}" ${d.status === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
  <label class="fl">Source Photo IDs（逗號分隔）<input id="inP" value="${esc(arr(d.photoIds).join(', '))}"></label>
  ${d.source ? `<p class="note">來源：${esc(d.source)}</p>` : ''}
  <div class="row between">${i && canWrite() ? '<button class="btn danger" id="inDel">刪除</button>' : '<span></span>'}<div class="row"><button class="btn" data-act="closeModal">取消</button><button class="btn pri" id="inOk">儲存</button></div></div>`, b => {
    $('#inOk', b).onclick = () => { const title = $('#inT', b).value.trim(); if (!title) return $('#inT', b).focus();
      const ids = $('#inP', b).value.split(/[,\s，]+/).map(s => s.trim()).filter(Boolean); const bad = ids.filter(x => !S.photos.has(x)); if (bad.length) return toast('找不到照片：' + bad.join(', '));
      const nid = i?.id || (INS_KIND[$('#inK', b).value].side === 'known' ? 'K-' : 'Q-') + rid(6);
      put('insights', nid, { ...d, id: undefined, kind: $('#inK', b).value, title, body: $('#inB', b).value, next: $('#inN', b).value, status: $('#inS', b).value, photoIds: ids, createdBy: d.createdBy || ME, createdAt: d.createdAt || Date.now(), history: i ? [...arr(i.history), { title: i.title, body: i.body, status: i.status, at: i.updatedAt }].slice(-10) : [] });
      closeModal(); after?.(nid); toast('已儲存'); };
    $('#inDel', b) && ($('#inDel', b).onclick = () => { closeModal(); confirmBox('刪除此項目？', () => del('insights', i.id)); });
  });
}

/* ================= Criteria Library ================= */
VIEWS.criteria = () => {
  const st = UI.crit.st, list = [...S.criteria.values()].filter(c => !st || c.status === st).sort((a, b) => String(a.name).localeCompare(String(b.name)));
  return `<header class="vh"><div><h1>Criteria Library</h1><p class="lead">可持續更新的分類標準資料庫。每條標準都需要支持證據與反例，並標示驗證狀態。</p></div>${canWrite() ? '<button class="btn pri" data-act="critForm">＋ 新增 Criterion</button>' : ''}</header>
  <div class="filters"><button class="chip${!st ? ' on' : ''}" data-act="ui" data-k="crit.st" data-v="">全部 ${S.criteria.size}</button>${Object.entries(CRIT_ST).map(([k, v]) => `<button class="chip${st === k ? ' on' : ''}" style="--c:${v.c}" data-act="ui" data-k="crit.st" data-v="${k}">${esc(v.zh)}</button>`).join('')}</div>
  <div class="crits">${list.map(c => `<article class="card crit"><div class="row between"><h3>${esc(c.name)}</h3>${tag(CRIT_ST[c.status]?.zh || '', CRIT_ST[c.status]?.c || '#777')}</div>
    <p>${esc(c.desc)}</p>
    <dl class="dl"><dt>Applicable Moments</dt><dd>${arr(c.moments).map(mTag).join('') || '—'}</dd><dt>Applicable Usage</dt><dd>${arr(c.usages).map(uTag).join('') || '—'}</dd>
    <dt>Supporting Evidence</dt><dd>${esc(c.evidence) || '—'}</dd><dt>Counterexamples</dt><dd>${esc(c.counter) || '—'}</dd>
    <dt>Source Photos</dt><dd><div class="thumbs xs">${arr(c.photoIds).map(id => S.photos.get(id)).filter(Boolean).map(p => `<button class="th" data-act="openPhoto" data-id="${esc(p.id)}" title="${esc(p.id)}">${img(p)}</button>`).join('') || '—'}</div></dd>
    <dt>Research Notes</dt><dd>${esc(c.notes) || '—'}</dd></dl>
    <div class="row between"><small class="mute">${arr(c.history).length ? `修訂 ${arr(c.history).length} 次 · ` : ''}${fmtTime(c.updatedAt)}</small>${canWrite() ? `<button class="btn sm" data-act="critForm" data-id="${esc(c.id)}">編輯</button>` : ''}</div></article>`).join('') || '<div class="empty"><p class="mute">尚無分類標準。從差異分析或比較紀錄中歸納出第一條假設。</p></div>'}</div>`;
};
ACT.critForm = el => {
  const c = el.dataset.id ? S.criteria.get(el.dataset.id) : null;
  LOCAL.crit = { moments: arr(c?.moments).slice(), usages: arr(c?.usages).slice() };
  modal(`<h3>${c ? '編輯' : '新增'} Criterion</h3>
  <label class="fl">Criterion Name<input id="crN" value="${esc(c?.name || '')}" autofocus></label>
  <label class="fl">Description<textarea id="crD" rows="2">${esc(c?.desc || '')}</textarea></label>
  <div class="fl"><span>Applicable Moments</span>${lchips('crit.moments', MOMENTS, LOCAL.crit.moments, true, mcolor)}</div>
  <div class="fl"><span>Applicable Usage</span>${lchips('crit.usages', USAGES, LOCAL.crit.usages, true, ucolor)}</div>
  <label class="fl">Supporting Evidence<textarea id="crE" rows="2">${esc(c?.evidence || '')}</textarea></label>
  <label class="fl">Counterexamples<textarea id="crC" rows="2">${esc(c?.counter || '')}</textarea></label>
  <label class="fl">Source Photo IDs（逗號分隔）<input id="crP" value="${esc(arr(c?.photoIds).join(', '))}"></label>
  <label class="fl">Validation Status<select id="crS">${Object.entries(CRIT_ST).map(([k, v]) => `<option value="${k}" ${(c?.status || 'hypothesis') === k ? 'selected' : ''}>${esc(v.zh)}</option>`).join('')}</select></label>
  <label class="fl">Research Notes<textarea id="crO" rows="2">${esc(c?.notes || '')}</textarea></label>
  <div class="row between">${c ? '<button class="btn danger" id="crDel">刪除</button>' : '<span></span>'}<div class="row"><button class="btn" data-act="closeModal">取消</button><button class="btn pri" id="crOk">儲存</button></div></div>`, b => {
    $('#crOk', b).onclick = () => { const name = $('#crN', b).value.trim(); if (!name) return $('#crN', b).focus();
      const ids = $('#crP', b).value.split(/[,\s，]+/).map(s => s.trim()).filter(Boolean); const bad = ids.filter(x => !S.photos.has(x)); if (bad.length) return toast('找不到照片：' + bad.join(', '));
      const id = c?.id || 'CR-' + rid(6); const prev = c ? (({ history, id, ...r }) => r)(c) : null;
      put('criteria', id, { name, desc: $('#crD', b).value, moments: LOCAL.crit.moments, usages: LOCAL.crit.usages, evidence: $('#crE', b).value, counter: $('#crC', b).value, photoIds: ids, status: $('#crS', b).value, notes: $('#crO', b).value, createdBy: c?.createdBy || ME, createdAt: c?.createdAt || Date.now(), history: prev ? [...arr(c.history), { ...prev, savedAt: c.updatedAt }].slice(-15) : [] });
      closeModal(); toast('已儲存 Criterion'); };
    $('#crDel', b) && ($('#crDel', b).onclick = () => { closeModal(); confirmBox('刪除此 Criterion？', () => del('criteria', c.id)); });
  });
};

/* ================= Research Questions ================= */
VIEWS.questions = () => {
  const k = UI.rq.kind, list = [...S.insights.values()].filter(i => INS_KIND[i.kind]?.side === 'unknown' && (!k || i.kind === k));
  return `<header class="vh"><div><h1>Research Questions</h1><p class="lead">從分類差異、比較與反思中產生的問題，以及下一步的研究活動。</p></div>${canWrite() ? '<button class="btn pri" data-act="newIns" data-side="unknown">＋ 新增問題</button>' : ''}</header>
  <div class="filters"><button class="chip${!k ? ' on' : ''}" data-act="ui" data-k="rq.kind" data-v="">全部</button>${Object.entries(INS_KIND).filter(([, v]) => v.side === 'unknown').map(([kk, v]) => `<button class="chip${k === kk ? ' on' : ''}" data-act="ui" data-k="rq.kind" data-v="${kk}">${esc(v.zh)}</button>`).join('')}</div>
  <div class="kanban">${Object.entries(Q_ST).map(([st, zh]) => { const col = list.filter(i => (i.status || 'open') === st); return `<section class="kcol"><h3>${zh} <span class="mute">${col.length}</span></h3>
    ${col.map(i => `<div class="kc"><small class="mute">${esc(INS_KIND[i.kind].zh)}</small>${insCard(i)}${canWrite() ? `<div class="row">${st !== 'open' ? `<button class="btn xs" data-act="mvQ" data-id="${esc(i.id)}" data-d="-1">← 退回</button>` : ''}${st !== 'resolved' ? `<button class="btn xs" data-act="mvQ" data-id="${esc(i.id)}" data-d="1">推進 →</button>` : ''}</div>` : ''}</div>`).join('') || '<p class="mute small">—</p>'}</section>`; }).join('')}</div>`;
};
ACT.mvQ = el => { const ks = Object.keys(Q_ST), i = S.insights.get(el.dataset.id); patch('insights', i.id, 'status', ks[Math.max(0, Math.min(2, ks.indexOf(i.status || 'open') + +el.dataset.d))]); };

/* ================= Settings ================= */
VIEWS.settings = () => {
  const pr = project(), roles = S.config.get('roles')?.map || {}, adm = CAN_EDIT;
  const people = uniq([ME, ...Object.keys(roles), ...photos().map(p => p.researcher), ...[...S.classifications.values()].map(c => c.researcher), ...[...S.validations.values()].map(v => v.recordedBy)]).filter(u => u && !DEMO_PEOPLE[u] && u !== 'anon' && !u.startsWith('recorded'));
  const demoN = [...S.photos.values()].filter(p => p.demo).length;
  return `<header class="vh"><div><h1>Project Settings</h1><p class="lead">研究目標、角色權限、資料匯出與隱私設定。</p></div></header>
  <section class="card"><h2>Research Target</h2>
    <label class="fl">研究目標<input data-bind="config|project|target" value="${esc(pr.target)}" ${adm ? '' : 'disabled'}></label>
    <label class="fl">研究範圍說明<textarea rows="2" data-bind="config|project|scope" ${adm ? '' : 'disabled'}>${esc(pr.scope)}</textarea></label>
    <div class="g2"><label class="fl">Current Research Stage<select data-bind="config|project|stage" ${adm ? '' : 'disabled'}>${STAGES.map(s => `<option value="${s.n}" ${(pr.stage || 1) == s.n ? 'selected' : ''}>Stage ${s.n} — ${esc(s.zh)}</option>`).join('')}</select></label>
    <label class="fl">每個畫面的目標照片數<input type="number" min="1" max="20" data-bind="config|project|targetPerScene" value="${esc(pr.targetPerScene || 3)}" ${adm ? '' : 'disabled'}></label></div>
  </section>
  ${window.STANDALONE ? standaloneCard() : roleCard(people, roles, adm)}
  <section class="card"><h2>匯出研究資料</h2><p class="note">匯出檔保留 Photo ID 與所有研究紀錄的對應關係。照片檔案本身不包含在匯出中。</p>
    <div class="row"><button class="btn" data-act="expPhotos">Photos CSV</button><button class="btn" data-act="expCls">Classifications CSV</button><button class="btn" data-act="expJson">完整 JSON</button></div></section>
  <section class="card"><h2>專案資料</h2>
    <div class="row">${adm ? `<button class="btn" data-act="initProject">補齊預定義 Visual Scenes</button><button class="btn" data-act="loadDemo" ${demoN ? 'disabled' : ''}>載入虛構示範資料</button><button class="btn danger" data-act="clearDemo" ${demoN ? '' : 'disabled'}>移除示範資料（${demoN} 張）</button>` : '<span class="mute">僅 Owner / Editor 可管理專案資料。</span>'}</div>
    <p class="note">示範資料使用插圖與虛構人物，不含任何真實長者照片，並在介面上標示「示範」。</p></section>
  <section class="card"><h2>隱私與授權原則</h2><ul class="plain">
    <li>${window.STANDALONE ? '本機版：照片與紀錄只存在這台電腦的瀏覽器中，不會上傳；請勿在公用電腦上使用，並妥善保管備份檔。' : '照片存放於此工具的私有儲存空間，只有被分享此工具的組織成員能檢視'}；本工具不提供公開分享照片的功能。</li>
    <li>每張照片需記錄研究使用、內部使用、家屬分享、公開使用四種授權狀態。分類用途的適合程度不等於實際使用授權。</li>
    <li>預判用途缺少對應授權時，照片庫與分類介面會顯示警示。未取得授權的照片不得對外公開或分享。</li>
    <li>本系統不使用 AI 自動分類，所有分類與標準都來自研究者與執行長的判斷。</li></ul></section>`;
};
document.addEventListener('change', e => { const el = e.target; if (el.dataset?.actChange === 'setRole') { const map = { ...(S.config.get('roles')?.map || {}), [el.dataset.id]: el.value }; S.config.get('roles') ? patch('config', 'roles', null, null, { map }) : put('config', 'roles', { map }); } });
ACT.expPhotos = () => exportPhotosCSV(); ACT.expCls = () => exportClassCSV(); ACT.expJson = () => exportJSON();
ACT.clearDemo = () => confirmBox('移除所有示範照片與相關的示範分類、驗證、標準與問題？你自己新增的資料不受影響。', async () => {
  const D = demoData();
  for (const p of D.photos) if (S.photos.has(p.id)) await del('photos', p.id);
  for (const c of D.cls) if (S.classifications.has(c.id)) await del('classifications', c.id);
  for (const c of [...S.classifications.values()]) if (c.photoId?.startsWith('P-DEMO')) await del('classifications', c.id);
  for (const v of D.vals) if (S.validations.has(v.id)) await del('validations', v.id);
  for (const x of D.dis) if (S.disagreements.has(x.id)) await del('disagreements', x.id);
  for (const x of D.crit) if (S.criteria.has(x.id)) await del('criteria', x.id);
  for (const x of D.ins) if (S.insights.has(x.id)) await del('insights', x.id);
  for (const x of D.sets) if (S.sets.has(x.id)) await del('sets', x.id);
  for (const x of D.comps) if (S.comparisons.has(x.id)) await del('comparisons', x.id);
  if (S.scenes.has('UX-01') && S.scenes.get('UX-01').demo) await del('scenes', 'UX-01');
  toast('已移除示範資料');
});

/* ---------- 批次分類 ---------- */
function batchView() {
  const C = UI.cls, w = canWrite() && ROLE !== 'expert';
  const mineC = pid => S.classifications.get(pid + '__' + ME);
  const list = photos().filter(p => (!C.moment || momentsOf(p).includes(C.moment)) && (C.filter === 'all' || (C.filter === 'todo' ? !hasClass(mineC(p.id)) : hasClass(mineC(p.id)))));
  C.bsel = arr(C.bsel).filter(id => S.photos.has(id));
  LOCAL.batch = LOCAL.batch || { usages: [], review: '', factors: [], text: '', mode: 'add' };
  const B = LOCAL.batch;
  return `<p class="lead">勾選多張照片，一次指定用途；需要詳細記錄時，點照片進入單張詳細分類。批次結果記在你自己的分類紀錄中，不影響其他研究者。</p>
  <div class="toolbar">
    <div class="seg">${[['todo', '我未分類'], ['mine', '我已分類'], ['all', '全部']].map(x => `<button class="${C.filter === x[0] ? 'on' : ''}" data-act="ui" data-k="cls.filter" data-v="${x[0]}">${x[1]}</button>`).join('')}</div>
    ${sel('cls.moment', [['', '全部 Moments'], ...MOMENTS.map(m => [m.k, m.zh])], C.moment)}
    <button class="btn sm" data-act="bAll">全選（${list.length}）</button><button class="btn sm ghost" data-act="bNone" ${C.bsel.length ? '' : 'disabled'}>清除選取</button>
  </div>
  <div class="bwrap">
    <div class="grid">${list.map(p => { const c = mineC(p.id), on = C.bsel.includes(p.id);
      return `<article class="pc${on ? ' sel' : ''}">
        <button class="pimg" data-act="bPick" data-id="${esc(p.id)}" aria-pressed="${on}">${img(p)}</button>
        <label class="pck"><input type="checkbox" aria-label="選取 ${esc(p.id)}" data-act="bPick" data-id="${esc(p.id)}" ${on ? 'checked' : ''}></label>
        <div class="pm"><div class="row between"><b>${esc(p.id)}</b><button class="btn xs" data-act="bDetail" data-id="${esc(p.id)}">詳細記錄 →</button></div>
          <div class="tags">${momentsOf(p).map(mTag).join('')}</div>
          <div class="tags">${c ? arr(c.usages).map(uTag).join('') + (c.review ? uTag(c.review) : '') : ''}${hasClass(c) ? '' : '<span class="mute small">我尚未分類</span>'}</div></div>
      </article>`; }).join('') || '<div class="empty"><p class="mute">沒有符合條件的照片。</p></div>'}</div>
    <aside class="bpanel">
      <h2>套用到 ${C.bsel.length} 張照片</h2>
      ${C.bsel.length ? `<div class="thumbs xs">${C.bsel.slice(0, 18).map(id => `<span class="th">${img(S.photos.get(id))}</span>`).join('')}${C.bsel.length > 18 ? `<span class="more">+${C.bsel.length - 18}</span>` : ''}</div>` : '<p class="note">點選左側照片加入選取。</p>'}
      <div class="fl"><span>Predicted Usage 用途（可多選）</span>${lchips('batch.usages', USAGES, B.usages, true, ucolor)}</div>
      <div class="fl"><span>或標記 Review Status</span>${lchips('batch.review', Object.entries(REVIEW).map(([k, zh]) => ({ k, zh })), B.review, false)}</div>
      <div class="fl"><span>套用方式</span>${lchips('batch.mode', [{ k: 'add', zh: '加入（保留原有用途）' }, { k: 'replace', zh: '取代原有用途' }], B.mode, false)}</div>
      <details><summary class="small">共同的分類理由（選填）</summary>
        <div class="fl"><span>判斷因素</span>${lchips('batch.factors', FACTORS, B.factors)}</div>
        <label class="fl">Why this usage?<textarea id="bText" rows="2" placeholder="會寫入每張照片尚未填寫理由的用途">${esc(B.text)}</textarea></label>
      </details>
      <button class="btn pri full" data-act="bApply" ${w && C.bsel.length ? '' : 'disabled'}>套用到 ${C.bsel.length} 張</button>
      ${w ? '' : '<p class="note">目前角色無法新增研究者分類。</p>'}
    </aside>
  </div>`;
}
ACT.bPick = el => { const id = el.dataset.id, C = UI.cls; C.bsel = arr(C.bsel).includes(id) ? C.bsel.filter(x => x !== id) : [...arr(C.bsel), id]; keepBatch(); schedule(); };
ACT.bAll = () => { const C = UI.cls; const ids = $$('.bwrap .pc .pimg').map(b => b.dataset.id); C.bsel = uniq([...arr(C.bsel), ...ids]); keepBatch(); schedule(); };
ACT.bNone = () => { UI.cls.bsel = []; keepBatch(); schedule(); };
ACT.bDetail = el => { keepBatch(); UI.cls.pid = el.dataset.id; UI.cls.tab = 'single'; HIST_DONE.clear(); schedule(); window.scrollTo(0, 0); };
function keepBatch() { if ($('#bText') && LOCAL.batch) LOCAL.batch.text = $('#bText').value; }
ACT.bApply = () => {
  keepBatch(); const B = LOCAL.batch, ids = arr(UI.cls.bsel);
  if (!ids.length) return toast('請先選擇照片');
  if (!B.usages.length && !B.review) return toast('請選擇至少一個用途或 Review Status');
  ids.forEach(pid => {
    const cid = pid + '__' + ME, cur = S.classifications.get(cid) || {};
    const usages = B.mode === 'replace' ? B.usages.slice() : uniq([...arr(cur.usages), ...B.usages]);
    const reasons = {};
    B.usages.forEach(u => { const r = cur.reasons?.[u] || {}; reasons[u] = { factors: uniq([...arr(r.factors), ...B.factors]), text: r.text || B.text || '' }; });
    patch('classifications', cid, null, null, { usages, reasons, review: B.review || (B.usages.length ? '' : cur.review || ''), batch: true });
  });
  toast(`已套用到 ${ids.length} 張照片`); UI.cls.bsel = []; LOCAL.batch = { ...B, text: B.text }; schedule();
};
document.addEventListener('input', e => { const t = e.target; if (t.classList?.contains('vnote')) (LOCAL.vnote ||= {})[t.dataset.pid] = t.value; });
function roleCard(people, roles, adm) { return `  <section class="card"><h2>角色權限</h2>
    <p class="note">登入與存取由 claude.ai 帳號控制：只有被分享此工具的人可以開啟。Contributor 以上可寫入研究資料並上傳照片；Viewer 只能閱讀。下方的研究角色決定每個人看到的操作介面，由 Owner / Editor 指派。</p>
    <table class="tbl"><thead><tr><th>成員</th><th>研究角色</th></tr></thead><tbody>${people.map(u => `<tr><td>${esc(nameOf(u))}${u === ME ? '（你）' : ''}</td><td>${adm ? `<select data-act-change="setRole" data-id="${esc(u)}">${Object.entries(ROLES).map(([k, v]) => `<option value="${k}" ${(roles[u] || (u === ME && IS_OWNER ? 'lead' : 'researcher')) === k ? 'selected' : ''}>${v}</option>`).join('')}</select>` : esc(ROLES[roles[u] || 'researcher'])}</td></tr>`).join('')}</tbody></table>
    <p class="note">成員第一次開啟並寫入資料後，就會出現在列表中。</p>
  </section>
`; }
function standaloneCard() {
  return `<section class="card"><h2>本機版資料</h2>
    <p class="note">這個版本的所有資料與照片只存在這台電腦的瀏覽器中，不會上傳到任何伺服器。換電腦、換瀏覽器或清除瀏覽資料都會看不到，請定期下載完整備份。</p>
    <label class="fl">我的名字（顯示在研究紀錄上）<input id="myName" value="${esc(localStorage.getItem('prt-name') || '')}" placeholder="例如：研究員 林"></label>
    <div class="row"><button class="btn sm" data-act="saveName">儲存名字</button></div>
    <div class="divider"></div>
    <div class="row"><button class="btn pri" data-act="backup">下載完整備份（含照片）</button>
      <label class="btn">從備份還原<input type="file" accept=".json,application/json" id="restoreFile" hidden></label>
      <button class="btn danger" data-act="wipe">清除這台電腦上的所有資料</button></div>
    <p class="note">還原時，已存在的紀錄會保留，只加入備份中沒有的部分。備份檔包含照片，請妥善保管，不要公開分享。</p>
  </section>`;
}
ACT.saveName = () => { localStorage.setItem('prt-name', $('#myName').value.trim()); delete NAMES[ME]; ASKED.delete(ME); toast('已儲存'); schedule(); };
ACT.backup = async () => { setSync('準備備份…'); try { const t = await window.backupAll(); await save('photo-research-backup-' + todayStr() + '.json', t); setSync('已下載備份', 'ok'); } catch (e) { toast('備份失敗：' + e.message); } };
ACT.wipe = () => confirmBox('確定清除這台電腦上的所有研究資料與照片？此動作無法復原，建議先下載完整備份。', async () => { await window.wipeAll(); toast('已清除'); });
document.addEventListener('change', async e => { if (e.target.id !== 'restoreFile' || !e.target.files[0]) return; try { await window.restoreAll(await e.target.files[0].text(), 'merge'); toast('已從備份還原'); } catch (err) { toast('還原失敗：' + err.message); } e.target.value = ''; });
