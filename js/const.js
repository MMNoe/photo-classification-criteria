'use strict';
/* ---------- 研究架構常數（可擴充） ---------- */
const MOMENTS = [
  { k: 'care', zh: '照護時刻', en: 'Care Moments', pre: 'CA', c: '#3d7f8a' },
  { k: 'daily', zh: '日常生活時刻', en: 'Daily Living Moments', pre: 'DL', c: '#6f8a34' },
  { k: 'social', zh: '人際互動時刻', en: 'Social Interaction Moments', pre: 'SI', c: '#b8742f' },
  { k: 'activity', zh: '活動參與時刻', en: 'Activity Participation Moments', pre: 'AP', c: '#5468ad' },
  { k: 'achieve', zh: '個人成就時刻', en: 'Achievement Moments', pre: 'AC', c: '#a8506b' },
  { k: 'celebrate', zh: '節慶與特殊事件', en: 'Celebration & Special Events', pre: 'CE', c: '#8257a6' },
  { k: 'unexpected', zh: '意外發現時刻', en: 'Unexpected Moments', pre: 'UX', c: '#6d6a63' }
];
const MOM = Object.fromEntries(MOMENTS.map(m => [m.k, m]));

const SCENE_SEED = {
  care: ['照服員平視與長者交談', '照服員傾聽長者說話', '照服員協助長者行走', '照服員耐心引導長者完成動作', '照服員提供日常生活協助', '照服員關心或安慰長者', '長者主動表達需求', '照服員尊重長者的個人選擇'],
  daily: ['長者自主進食', '長者自行喝水', '長者自行移動', '長者整理個人物品', '長者自主選擇食物或物品', '長者閱讀報紙或書籍', '長者從事個人休閒活動', '長者在協助下完成日常生活行為'],
  social: ['長者與長者聊天', '長者共同歡笑', '長者分享食物或物品', '長者互相幫助', '長者共同完成一件事情', '長者與照服員聊天', '長者與照服員分享生活經驗', '長者與帶課老師互動'],
  activity: ['長者專注聆聽教學', '長者自主操作活動材料', '長者在協助下參與活動', '長者主動提問或回應', '長者參與團體運動', '長者參與音樂或舞蹈活動', '長者共同完成活動', '長者主動幫助其他參與者', '團體活動全景'],
  achieve: ['長者獨立完成作品', '長者成功完成任務的瞬間', '長者完成任務後的情緒表達', '長者主動展示作品', '長者與個人成品合照', '長者與集體成果合照', '長者獲得他人肯定', '長者完成具有挑戰性的動作'],
  celebrate: ['壽星與生日蛋糕合照', '吹蠟燭或許願', '共同唱生日歌', '長者參與節慶布置', '長者製作節慶作品', '長者參與節慶傳統活動', '節慶個人照片', '節慶團體合照', '家屬共同參與活動']
};

const USAGES = [
  { k: 'public', zh: '公開宣傳', en: 'Public Promotion', c: '#2f68a8' },
  { k: 'family', zh: '家屬分享', en: 'Family Sharing', c: '#bb5a36' },
  { k: 'internal', zh: '機構內部存檔', en: 'Internal Documentation', c: '#66707d' },
  { k: 'wall', zh: '中心牆面展示', en: 'Wall Display', c: '#3a8556' }
];
const USE = Object.fromEntries(USAGES.map(u => [u.k, u]));
const REVIEW = { reject: '不選用', unsure: '不確定，需要進一步確認' };

const OBS = [
  { k: 'subject', zh: 'Subject 主體', o: ['個人', '雙人', '小團體', '大團體', '無明確人物主體'] },
  { k: 'interaction', zh: 'Interaction 互動對象', o: ['獨自進行', '長者與長者', '長者與照服員', '長者與帶課老師', '長者與家屬'] },
  { k: 'assistance', zh: 'Level of Assistance 協助程度', o: ['自主完成', '口頭引導', '部分協助', '較多協助', '無法從照片判斷'] },
  { k: 'phase', zh: 'Activity Phase 行為階段', o: ['開始或準備', '教學或引導', '活動過程', '完成瞬間', '成果展示'] },
  { k: 'emotion', zh: 'Emotional Expression 情緒表達', o: ['平常', '專注', '愉悅', '驚喜', '成就感相關表現', '其他', '無法判斷'] }
];
const VISUAL = [
  { k: 'clarity', zh: '主體清晰度', o: ['高', '中', '低'] },
  { k: 'face', zh: '臉部可辨識程度', o: ['清楚可辨識', '部分可辨識', '不可辨識'] },
  { k: 'bg', zh: '背景複雜程度', o: ['簡單', '中等', '複雜'] },
  { k: 'distance', zh: '拍攝距離', o: ['近景', '中景', '遠景'] },
  { k: 'legible', zh: '行為是否容易理解', o: ['容易', '普通', '不易'] },
  { k: 'repeat', zh: '畫面是否具有重複性', o: ['低', '中', '高'] }
];
const VALUES = ['自主性', '生活自理', '個人能力', '人際連結', '社會參與', '照護支持', '尊嚴與尊重', '自我價值', '情感交流', '紀念價值'];
const FACTORS = ['Moment Type', '自主性', '生活自理', '個人能力', '人際互動', '主體清晰', '臉部清楚', '個人辨識度', '活動參與程度', '畫面敘事性', '情緒表達', '紀念價值', '隱私與敏感性', '照片重複性', '其他'];
const CONF = { high: 'High 高', medium: 'Medium 中', low: 'Low 低' };

const VERDICT = {
  agree: { zh: '同意', en: 'Agree', c: '#3a8556' },
  partial: { zh: '部分同意', en: 'Partially Agree', c: '#b8862f' },
  disagree: { zh: '不同意', en: 'Disagree', c: '#b4483a' },
  unsure: { zh: '不確定', en: 'Unsure', c: '#6d6a63' }
};
const AGREE = {
  agree: { zh: '一致', c: '#3a8556' }, partial: { zh: '部分一致', c: '#b8862f' },
  disagree: { zh: '不一致', c: '#b4483a' }, unsure: { zh: '待釐清', c: '#6d6a63' }
};
const DIS_CAT = [
  { k: 'moment', zh: 'Moment Interpretation', d: '對 Moment 的理解不同' },
  { k: 'usage', zh: 'Usage Interpretation', d: '對用途的理解不同' },
  { k: 'quality', zh: 'Visual Quality', d: '畫面品質的判斷不同' },
  { k: 'value', zh: 'Value Interpretation', d: '對照片傳達價值的理解不同' },
  { k: 'subject', zh: 'Subject Preference', d: '人物主體偏好不同' },
  { k: 'context', zh: 'Context Dependency', d: '缺少場域或活動脈絡' },
  { k: 'privacy', zh: 'Privacy & Sensitivity', d: '隱私或敏感性考量' },
  { k: 'missing', zh: 'Missing Criteria', d: '存在原本沒有掌握的分類標準' },
  { k: 'other', zh: 'Other', d: '其他原因' },
  { k: 'unknown', zh: 'Unknown', d: '原因尚未釐清' }
];
const CONSENT_KEYS = [
  { k: 'research', zh: '研究使用' }, { k: 'internal', zh: '內部使用' },
  { k: 'family', zh: '家屬分享' }, { k: 'public', zh: '公開使用' }
];
const CONSENT_ST = { granted: '已授權', pending: '待確認', denied: '未授權' };
/* 用途 → 需要的授權 */
const USAGE_CONSENT = { public: 'public', family: 'family', internal: 'internal', wall: 'internal' };

const CRIT_ST = {
  hypothesis: { zh: 'Hypothesis 假設', c: '#6d6a63' },
  preliminary: { zh: 'Preliminary Supported 初步支持', c: '#3a8556' },
  explore: { zh: 'Needs Further Exploration 待探索', c: '#b8862f' }
};
const INS_KIND = {
  finding: { zh: '已獲研究支持的發現', side: 'known' },
  factor: { zh: '初步確認的分類因素', side: 'known' },
  relation: { zh: 'Moment–Usage Relationship', side: 'known' },
  hypothesis: { zh: '尚未確認的分類假設', side: 'unknown' },
  unexplained: { zh: '無法解釋的分類差異', side: 'unknown' },
  missing: { zh: '缺少的研究素材', side: 'unknown' },
  question: { zh: '新的研究問題', side: 'unknown' },
  activity: { zh: '下一步 Research Activity', side: 'unknown' }
};
const Q_ST = { open: '待探索', exploring: '探索中', resolved: '已釐清' };
const ROLES = { lead: '研究主持人', researcher: '研究者', expert: '執行長（專家）', observer: '觀察者（唯讀）' };
const STAGES = [
  { n: 1, zh: 'Moment-based Photo Collection', d: '依 Moment 收集具差異性的照片' },
  { n: 2, zh: 'Researcher-led Classification', d: '研究者獨立預判用途與理由' },
  { n: 3, zh: 'Expert Validation', d: '執行長以低負擔方式驗證' }
];

function seedScenes() {
  const out = [];
  for (const m of MOMENTS) {
    (SCENE_SEED[m.k] || []).forEach((name, i) => {
      const code = m.pre + '-' + String(i + 1).padStart(2, '0');
      out.push({ id: code, code, name, moment: m.k, order: i,
        desc: '拍攝重點：「' + name + '」的完整情境。盡量收集主體人數、協助程度、行為階段不同的版本。',
        notes: '', status: 'auto', predefined: true });
    });
  }
  return out;
}

/* ---------- 虛構示範資料（不含任何真實人物） ---------- */
const DEMO_PEOPLE = { 'demo-r1': '研究員 林（示範）', 'demo-r2': '研究員 陳（示範）', 'demo-ceo': '執行長（示範）' };
function demoData() {
  const d = (n) => { const t = new Date(2026, 10, 3 + n); return t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0'); };
  const P = (id, n, scenes, obs, visual, values, obsNote, interpNote, consent, extra) => ({
    id, pid: id, demo: true, date: d(n), researcher: n % 2 ? 'demo-r1' : 'demo-r2', sceneIds: scenes, extraMoments: [],
    obs, visual, values, obsNote, interpNote,
    consent: Object.assign({ research: 'granted', internal: 'granted', family: 'pending', public: 'pending' }, consent || {}),
    createdAt: Date.now() - (40 - n) * 864e5, createdBy: 'demo-r1', ...(extra || {})
  });
  const photos = [
    P('P-DEMO-01', 1, ['DL-01'], { subject: '個人', interaction: '獨自進行', assistance: '自主完成', phase: '活動過程', emotion: '專注' }, { clarity: '高', face: '部分可辨識', bg: '簡單', distance: '中景', legible: '容易', repeat: '中' }, ['自主性', '生活自理'], '長者以右手持湯匙自行進食，餐盤置於桌面。', '可能展現自主生活能力；是否屬「尊嚴」仍需討論。', { family: 'granted' }),
    P('P-DEMO-02', 2, ['DL-08', 'CA-05'], { subject: '雙人', interaction: '長者與照服員', assistance: '部分協助', phase: '活動過程', emotion: '平常' }, { clarity: '中', face: '清楚可辨識', bg: '中等', distance: '中景', legible: '容易', repeat: '高' }, ['照護支持', '生活自理'], '照服員扶住碗，長者自行舀取食物。', '協助畫面可能被視為照護品質證據，也可能被視為能力受限。'),
    P('P-DEMO-03', 3, ['AP-02'], { subject: '個人', interaction: '獨自進行', assistance: '自主完成', phase: '活動過程', emotion: '專注' }, { clarity: '高', face: '不可辨識', bg: '簡單', distance: '近景', legible: '容易', repeat: '低' }, ['自主性', '個人能力'], '近拍雙手操作黏土，看不到臉部。', '手部特寫降低辨識度，可能較適合公開。', { public: 'granted', family: 'granted' }),
    P('P-DEMO-04', 4, ['AP-09'], { subject: '大團體', interaction: '長者與帶課老師', assistance: '口頭引導', phase: '教學或引導', emotion: '專注' }, { clarity: '中', face: '部分可辨識', bg: '複雜', distance: '遠景', legible: '普通', repeat: '高' }, ['社會參與'], '十餘位長者圍坐，老師站在前方示範。', '全景具「活動規模」資訊，但個人敘事弱。'),
    P('P-DEMO-05', 5, ['AC-05', 'AC-04'], { subject: '個人', interaction: '獨自進行', assistance: '自主完成', phase: '成果展示', emotion: '成就感相關表現' }, { clarity: '高', face: '清楚可辨識', bg: '簡單', distance: '中景', legible: '容易', repeat: '低' }, ['自我價值', '個人能力', '紀念價值'], '長者雙手舉起完成的燈籠作品，面向鏡頭微笑。', '推測具成就感；適合家屬分享的可能性高。', { family: 'granted', public: 'denied' }),
    P('P-DEMO-06', 6, ['SI-02'], { subject: '小團體', interaction: '長者與長者', assistance: '無法從照片判斷', phase: '活動過程', emotion: '愉悅' }, { clarity: '中', face: '清楚可辨識', bg: '中等', distance: '中景', legible: '容易', repeat: '低' }, ['人際連結', '情感交流'], '三位長者坐在桌邊同時大笑。', '笑容可能來自互動，但缺少脈絡。', { public: 'granted', family: 'granted' }),
    P('P-DEMO-07', 7, ['CA-01'], { subject: '雙人', interaction: '長者與照服員', assistance: '無法從照片判斷', phase: '活動過程', emotion: '平常' }, { clarity: '高', face: '部分可辨識', bg: '簡單', distance: '中景', legible: '容易', repeat: '中' }, ['尊嚴與尊重', '照護支持'], '照服員蹲低，視線與坐著的長者同高。', '平視姿態可能傳達尊重；執行長是否重視此點未知。', { public: 'granted' }),
    P('P-DEMO-08', 8, ['CE-01', 'CE-02'], { subject: '小團體', interaction: '長者與照服員', assistance: '無法從照片判斷', phase: '完成瞬間', emotion: '愉悅' }, { clarity: '中', face: '清楚可辨識', bg: '複雜', distance: '中景', legible: '容易', repeat: '中' }, ['紀念價值', '情感交流'], '壽星面前有蛋糕，周圍人拍手。', '紀念價值明顯，可能偏向家屬分享。', { family: 'granted' }),
    P('P-DEMO-09', 9, ['CE-08'], { subject: '大團體', interaction: '長者與長者', assistance: '無法從照片判斷', phase: '成果展示', emotion: '愉悅' }, { clarity: '中', face: '部分可辨識', bg: '中等', distance: '遠景', legible: '容易', repeat: '中' }, ['社會參與', '紀念價值'], '約二十人排列合照，後方有節慶布置。', '團體照可能適合牆面展示。', { public: 'granted', family: 'granted' }),
    P('P-DEMO-10', 10, ['DL-06'], { subject: '個人', interaction: '獨自進行', assistance: '自主完成', phase: '活動過程', emotion: '專注' }, { clarity: '高', face: '清楚可辨識', bg: '簡單', distance: '中景', legible: '容易', repeat: '高' }, ['自主性'], '長者坐在窗邊閱讀報紙。', '日常感強但可能過於平淡。'),
    P('P-DEMO-11', 11, ['AP-03', 'CA-04'], { subject: '雙人', interaction: '長者與照服員', assistance: '較多協助', phase: '活動過程', emotion: '專注' }, { clarity: '中', face: '部分可辨識', bg: '中等', distance: '近景', legible: '普通', repeat: '中' }, ['照護支持'], '照服員握著長者的手一同揮動彩帶。', '較多協助的畫面，用途歸屬可能有爭議。'),
    P('P-DEMO-12', 12, ['SI-04'], { subject: '雙人', interaction: '長者與長者', assistance: '無法從照片判斷', phase: '活動過程', emotion: '平常' }, { clarity: '高', face: '清楚可辨識', bg: '簡單', distance: '中景', legible: '容易', repeat: '低' }, ['人際連結', '尊嚴與尊重'], '一位長者替另一位長者扶正老花眼鏡。', '長者互助可能是較少被拍到但具價值的畫面。', { public: 'granted', family: 'granted' }),
    P('P-DEMO-13', 13, ['AP-05'], { subject: '小團體', interaction: '長者與帶課老師', assistance: '口頭引導', phase: '活動過程', emotion: '愉悅' }, { clarity: '低', face: '部分可辨識', bg: '複雜', distance: '中景', legible: '普通', repeat: '高' }, ['社會參與'], '數位長者坐姿抬手做操，畫面略模糊。', '品質因素可能主導判斷。'),
    P('P-DEMO-14', 14, ['AC-08'], { subject: '個人', interaction: '長者與照服員', assistance: '口頭引導', phase: '完成瞬間', emotion: '驚喜' }, { clarity: '高', face: '清楚可辨識', bg: '簡單', distance: '中景', legible: '容易', repeat: '低' }, ['個人能力', '自我價值'], '長者扶著平行桿站起，照服員在旁伸手但未碰觸。', '可能被解讀為復能成果；也涉及健康狀態隱私。', { family: 'granted' }),
    P('P-DEMO-15', 15, ['UX-01'], { subject: '雙人', interaction: '長者與長者', assistance: '自主完成', phase: '活動過程', emotion: '專注' }, { clarity: '高', face: '部分可辨識', bg: '簡單', distance: '近景', legible: '容易', repeat: '低' }, ['人際連結', '個人能力'], '一位長者教另一位長者摺紙。', '非預期畫面：長者扮演教學者角色。', { public: 'granted' }),
    P('P-DEMO-16', 16, ['AC-06'], { subject: '大團體', interaction: '長者與長者', assistance: '無法從照片判斷', phase: '成果展示', emotion: '愉悅' }, { clarity: '中', face: '清楚可辨識', bg: '中等', distance: '中景', legible: '容易', repeat: '中' }, ['社會參與', '紀念價值'], '長者們圍繞共同完成的拼貼牆合照。', '集體成果照可能同時適合多種用途。', { public: 'granted', family: 'granted' })
  ];
  const cls = [];
  const C = (pid, who, usages, reasons, o) => cls.push(Object.assign({ id: pid + '__' + who, photoId: pid, researcher: who, usages, review: '', reasons, whyNot: '', uncertain: '', hypothesis: '', brief: '', confidence: 'medium', createdAt: Date.now() - 20 * 864e5, history: [] }, o || {}));
  const R = (f, t) => ({ factors: f, text: t });
  C('P-DEMO-01', 'demo-r1', ['family', 'internal'], { family: R(['自主性', '生活自理'], '家屬可看見長者仍能自行進食'), internal: R(['生活自理'], '可作為生活能力紀錄') }, { brief: '自主進食，呈現生活能力', hypothesis: '自主完成日常行為 → 家屬分享', confidence: 'high', whyNot: '畫面平淡，不具宣傳吸引力' });
  C('P-DEMO-01', 'demo-r2', ['family'], { family: R(['自主性'], '展現自主') }, { confidence: 'medium' });
  C('P-DEMO-02', 'demo-r1', ['internal'], { internal: R(['照片重複性', '隱私與敏感性'], '協助進食屬照護紀錄') }, { brief: '協助進食，作照護紀錄', whyNot: '可能讓家屬或外界認為能力退化', uncertain: '執行長是否認為協助畫面能代表照護品質？', confidence: 'medium' });
  C('P-DEMO-02', 'demo-r2', ['internal', 'family'], { internal: R(['照片重複性'], '紀錄'), family: R(['人際互動'], '家屬可能想知道照顧情形') }, { confidence: 'low' });
  C('P-DEMO-03', 'demo-r1', ['public', 'wall'], { public: R(['臉部清楚', '畫面敘事性', '隱私與敏感性'], '臉部不可辨識、隱私風險低，動作具敘事性'), wall: R(['活動參與程度'], '展現課程內容') }, { brief: '手部特寫、無臉部，可公開', hypothesis: '無法辨識個人 → 較適合公開宣傳', confidence: 'high' });
  C('P-DEMO-04', 'demo-r1', ['public', 'internal'], { public: R(['活動參與程度'], '呈現活動規模'), internal: R(['活動參與程度'], '課程紀錄') }, { brief: '團體全景，呈現課程規模', confidence: 'medium' });
  C('P-DEMO-04', 'demo-r2', ['internal'], { internal: R(['照片重複性'], '每週都拍得到') }, { whyNot: '主體不明確', confidence: 'medium' });
  C('P-DEMO-05', 'demo-r1', ['family', 'wall', 'public'], { family: R(['紀念價值', '個人能力'], '作品可讓家屬感到驕傲'), wall: R(['畫面敘事性'], '作品與人同框'), public: R(['情緒表達'], '笑容具感染力') }, { brief: '展示自己的作品，表情愉快', hypothesis: '成果展示 + 正向情緒 → 多用途', confidence: 'high' });
  C('P-DEMO-05', 'demo-r2', ['family', 'wall'], { family: R(['紀念價值'], ''), wall: R(['個人能力'], '') }, { confidence: 'high' });
  C('P-DEMO-06', 'demo-r1', ['public'], { public: R(['情緒表達', '人際互動'], '歡笑畫面最能傳達氛圍') }, { brief: '多位長者一起歡笑', confidence: 'high' });
  C('P-DEMO-07', 'demo-r1', ['public', 'internal'], { public: R(['自主性', '畫面敘事性'], '平視姿態傳達尊重'), internal: R(['照片重複性'], '照護示範教材') }, { brief: '照服員平視交談，傳達尊重', uncertain: '平視的「尊重」是否被執行長視為重點？', confidence: 'low' });
  C('P-DEMO-08', 'demo-r2', ['family', 'wall'], { family: R(['紀念價值'], '生日屬家庭重要時刻'), wall: R(['紀念價值'], '') }, { brief: '壽星與蛋糕，有紀念價值', confidence: 'high' });
  C('P-DEMO-09', 'demo-r1', ['wall', 'public'], { wall: R(['紀念價值'], '節慶團體照'), public: R(['活動參與程度'], '節慶活動宣傳') }, { brief: '節慶團體合照', confidence: 'medium' });
  C('P-DEMO-10', 'demo-r2', ['internal'], { internal: R(['照片重複性'], '') }, { brief: '日常閱讀，畫面平淡', whyNot: '缺少故事', confidence: 'medium' });
  C('P-DEMO-11', 'demo-r1', ['internal'], { internal: R(['隱私與敏感性'], '較多協助，對外可能不適合') }, { review: '', brief: '照服員帶動長者參與', uncertain: '較多協助的畫面是否可給家屬？', confidence: 'low' });
  C('P-DEMO-12', 'demo-r1', ['public', 'wall'], { public: R(['人際互動', '畫面敘事性'], '長者互助少見且溫暖'), wall: R(['人際互動'], '') }, { brief: '長者互相幫忙', confidence: 'medium' });

  const V = (pid, verdict, final, team, o) => Object.assign({ id: pid, photoId: pid, verdict, final, teamSnapshot: team, mode: 'standard', reason: '', keyFactors: [], note: '', oral: true, recordedBy: 'demo-r1', expert: 'demo-ceo', at: Date.now() - 6 * 864e5, history: [] }, o || {});
  const vals = [
    V('P-DEMO-01', 'agree', ['family'], ['family']),
    V('P-DEMO-03', 'partial', ['public'], ['public', 'wall'], { reason: '牆面展示要能看到長者的臉，家屬來訪時才認得出', keyFactors: ['臉部清楚', '個人辨識度'], note: '口述：「牆上的照片是給長者自己和家屬看的」' }),
    V('P-DEMO-05', 'partial', ['family', 'wall', 'internal'], ['family', 'wall'], { reason: '作品照也要存檔，評鑑時可用', keyFactors: ['紀念價值'], note: '' }),
    V('P-DEMO-06', 'disagree', ['internal'], ['public'], { reason: '看不出在做什麼，外人會以為只是聊天，不代表我們的服務', keyFactors: ['畫面敘事性', 'Moment Type'], note: '口述：「宣傳照要看得出活動內容」' }),
    V('P-DEMO-07', 'disagree', ['internal', 'family'], ['public', 'internal'], { reason: '平視很好，但照服員是主角，宣傳要以長者為主', keyFactors: ['人際互動'], note: '新因素：宣傳照中「誰是主角」', mode: 'independent', independent: ['internal', 'family'] }),
    V('P-DEMO-08', 'agree', ['family', 'wall'], ['family', 'wall']),
    V('P-DEMO-10', 'unsure', [], ['internal'], { note: '要看長者本人是否喜歡這張' }),
    V('P-DEMO-12', 'agree', ['public', 'wall'], ['public', 'wall'], { mode: 'independent', independent: ['public', 'wall'] })
  ];
  const dis = [
    { id: 'P-DEMO-06', photoId: 'P-DEMO-06', cats: ['context', 'usage'], newFactors: '活動內容是否可從畫面理解', note: '研究團隊重視情緒，執行長重視「看得出服務內容」。' },
    { id: 'P-DEMO-07', photoId: 'P-DEMO-07', cats: ['subject'], newFactors: '主角是長者或照服員', note: '可能是宣傳照的隱性標準。', questionId: 'Q-DEMO-1' },
    { id: 'P-DEMO-03', photoId: 'P-DEMO-03', cats: ['missing', 'usage'], newFactors: '牆面展示的觀看者是長者本人與家屬', note: '' }
  ];
  const crit = [
    { id: 'CR-DEMO-1', name: '畫面敘事性：看得出正在做什麼', desc: '公開宣傳照片需要讓外部觀看者理解活動內容與服務價值。', moments: ['activity', 'social'], usages: ['public'], evidence: 'P-DEMO-06 被改為內部存檔，理由為看不出活動內容。', counter: '', photoIds: ['P-DEMO-06', 'P-DEMO-03'], status: 'preliminary', notes: '需要更多社交互動照片驗證。' },
    { id: 'CR-DEMO-2', name: '長者為畫面主角', desc: '宣傳照以長者為主角，照服員為配角。', moments: ['care'], usages: ['public'], evidence: 'P-DEMO-07 執行長口述。', counter: '尚無反例', photoIds: ['P-DEMO-07'], status: 'hypothesis', notes: '' },
    { id: 'CR-DEMO-3', name: '牆面展示需可辨識臉部', desc: '牆面照片的觀看者是長者與家屬，需認得出人。', moments: ['activity', 'achieve'], usages: ['wall'], evidence: 'P-DEMO-03 修正。', counter: 'P-DEMO-09 遠景團體照仍被同意用於牆面', photoIds: ['P-DEMO-03', 'P-DEMO-09'], status: 'explore', notes: '團體照是否例外？' },
    { id: 'CR-DEMO-4', name: '自主完成日常行為適合家屬分享', desc: '能自行完成日常行為的畫面，可讓家屬安心。', moments: ['daily'], usages: ['family'], evidence: 'P-DEMO-01 同意。', counter: '', photoIds: ['P-DEMO-01'], status: 'hypothesis', notes: '樣本只有一張。' }
  ];
  const ins = [
    { id: 'K-DEMO-1', kind: 'finding', title: '紀念性時刻（生日、作品）在家屬分享上判斷一致', body: '生日與作品照在研究團隊與執行長之間一致度最高。', photoIds: ['P-DEMO-08', 'P-DEMO-05', 'P-DEMO-01'], status: 'resolved' },
    { id: 'K-DEMO-2', kind: 'factor', title: '「看得出活動內容」是公開宣傳的關鍵因素', body: '詳見 Criteria：畫面敘事性。', photoIds: ['P-DEMO-06'], status: 'resolved' },
    { id: 'Q-DEMO-1', kind: 'question', title: '照服員在畫面中的角色如何影響用途？', body: '照護時刻的照片中，照服員常為視覺主角。執行長是否對所有用途都偏好長者為主角？', photoIds: ['P-DEMO-07', 'P-DEMO-02'], status: 'open', next: '收集 3–5 張照服員/長者主角比例不同的照護照片，進行獨立驗證。' },
    { id: 'Q-DEMO-2', kind: 'unexplained', title: '日常閱讀照片為何難以判斷？', body: '執行長表示要看長者本人意願——是否存在「長者自我呈現偏好」這個維度？', photoIds: ['P-DEMO-10'], status: 'exploring' },
    { id: 'Q-DEMO-3', kind: 'missing', title: '缺少「長者主動表達需求」的畫面', body: '照護時刻的長者主體性畫面幾乎沒有收集到。', photoIds: [], status: 'open' },
    { id: 'Q-DEMO-4', kind: 'activity', title: '下次場域：以獨立判斷模式驗證 5 張照護時刻照片', body: '降低 anchoring，檢驗「長者為主角」假設。', photoIds: [], status: 'open' },
    { id: 'Q-DEMO-5', kind: 'hypothesis', title: '較多協助的畫面只適合內部存檔', body: '尚未經執行長驗證。', photoIds: ['P-DEMO-11', 'P-DEMO-02'], status: 'open' }
  ];
  const sets = [{ id: 'SET-DEMO-1', name: '燈籠課：教學 → 製作 → 成品', photoIds: ['P-DEMO-04', 'P-DEMO-03', 'P-DEMO-05'], usages: ['family', 'wall'], narrative: '一組照片呈現從學習到完成的過程，比單張更能傳達長者的能力與投入。', note: '研究問題：整組的價值是否高於單張？', createdBy: 'demo-r1', createdAt: Date.now() - 10 * 864e5 }];
  const comps = [{ id: 'CMP-DEMO-1', moment: 'daily', photoIds: ['P-DEMO-01', 'P-DEMO-02'], same: '同為進食場景、中景、室內', diff: '協助程度不同（自主 vs 部分協助）；臉部辨識度不同', factors: '協助程度可能影響家屬分享的意願', createdBy: 'demo-r1', createdAt: Date.now() - 12 * 864e5 }];
  const unexpected = { id: 'UX-01', code: 'UX-01', name: '長者教導其他長者', moment: 'unexpected', order: 0, desc: '場域中觀察到長者自發扮演教學者的畫面（示範）。', notes: '可能與「自我價值」高度相關。', status: 'auto', predefined: false, demo: true };
  return { photos, cls, vals, dis, crit, ins, sets, comps, unexpected };
}
