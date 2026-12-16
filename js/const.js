'use strict';
/* ---------- 研究架構常數（可擴充） ---------- */
const MOMENTS = [
  { k: 'care', zh: '照護時刻', pre: 'CA', c: '#3d7f8a' },
  { k: 'daily', zh: '日常生活時刻', pre: 'DL', c: '#6f8a34' },
  { k: 'social', zh: '人際互動時刻', pre: 'SI', c: '#b8742f' },
  { k: 'activity', zh: '活動參與時刻', pre: 'AP', c: '#5468ad' },
  { k: 'achieve', zh: '個人成就時刻', pre: 'AC', c: '#a8506b' },
  { k: 'celebrate', zh: '節慶與特殊事件', pre: 'CE', c: '#8257a6' },
  { k: 'unexpected', zh: '意外發現時刻', pre: 'UX', c: '#6d6a63' }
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
  { k: 'public', zh: '公開宣傳', c: '#2f68a8' },
  { k: 'family', zh: '家屬分享', c: '#bb5a36' },
  { k: 'internal', zh: '機構內部存檔', c: '#66707d' },
  { k: 'wall', zh: '中心牆面展示', c: '#3a8556' }
];
const USE = Object.fromEntries(USAGES.map(u => [u.k, u]));
const REVIEW = { reject: '不選用', unsure: '不確定，需要進一步確認' };

const OBS = [
  { k: 'subject', zh: '主體', o: ['個人', '雙人', '小團體', '大團體', '無明確人物主體'] },
  { k: 'interaction', zh: '互動對象', o: ['獨自進行', '長者與長者', '長者與照服員', '長者與帶課老師', '長者與家屬'] },
  { k: 'assistance', zh: '協助程度', o: ['自主完成', '口頭引導', '部分協助', '較多協助', '無法從照片判斷'] },
  { k: 'phase', zh: '行為階段', o: ['開始或準備', '教學或引導', '活動過程', '完成瞬間', '成果展示'] },
  { k: 'emotion', zh: '情緒表達', o: ['平常', '專注', '愉悅', '驚喜', '成就感相關表現', '其他', '無法判斷'] }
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
const FACTORS = ['時刻類型', '自主性', '生活自理', '個人能力', '人際互動', '主體清晰', '臉部清楚', '個人辨識度', '活動參與程度', '畫面敘事性', '情緒表達', '紀念價值', '隱私與敏感性', '照片重複性', '其他'];
const CONF = { high: '高', medium: '中', low: '低' };

const VERDICT = {
  agree: { zh: '同意', c: '#3a8556' },
  partial: { zh: '部分同意', c: '#b8862f' },
  disagree: { zh: '不同意', c: '#b4483a' },
  unsure: { zh: '不確定', c: '#6d6a63' }
};
const AGREE = {
  agree: { zh: '一致', c: '#3a8556' }, partial: { zh: '部分一致', c: '#b8862f' },
  disagree: { zh: '不一致', c: '#b4483a' }, unsure: { zh: '待釐清', c: '#6d6a63' }
};
const DIS_CAT = [
  { k: 'moment', zh: '時刻理解', d: '對時刻的理解不同' },
  { k: 'usage', zh: '用途理解', d: '對用途的理解不同' },
  { k: 'quality', zh: '畫面品質', d: '畫面品質的判斷不同' },
  { k: 'value', zh: '價值理解', d: '對照片傳達價值的理解不同' },
  { k: 'subject', zh: '主體偏好', d: '人物主體偏好不同' },
  { k: 'context', zh: '脈絡依賴', d: '缺少場域或活動脈絡' },
  { k: 'privacy', zh: '隱私與敏感性', d: '隱私或敏感性考量' },
  { k: 'missing', zh: '缺少的標準', d: '存在原本沒有掌握的分類標準' },
  { k: 'other', zh: '其他', d: '其他原因' },
  { k: 'unknown', zh: '未知', d: '原因尚未釐清' }
];
const CONSENT_KEYS = [
  { k: 'research', zh: '研究使用' }, { k: 'internal', zh: '內部使用' },
  { k: 'family', zh: '家屬分享' }, { k: 'public', zh: '公開使用' }
];
const CONSENT_ST = { granted: '已授權', pending: '待確認', denied: '未授權' };
/* 用途 → 需要的授權 */
const USAGE_CONSENT = { public: 'public', family: 'family', internal: 'internal', wall: 'internal' };

const CRIT_ST = {
  hypothesis: { zh: '假設', c: '#6d6a63' },
  preliminary: { zh: '初步支持', c: '#3a8556' },
  explore: { zh: '待探索', c: '#b8862f' }
};
const INS_KIND = {
  finding: { zh: '已獲研究支持的發現', side: 'known' },
  factor: { zh: '初步確認的分類因素', side: 'known' },
  relation: { zh: '時刻與用途的關係', side: 'known' },
  hypothesis: { zh: '尚未確認的分類假設', side: 'unknown' },
  unexplained: { zh: '無法解釋的分類差異', side: 'unknown' },
  missing: { zh: '缺少的研究素材', side: 'unknown' },
  question: { zh: '新的研究問題', side: 'unknown' },
  activity: { zh: '下一步研究活動', side: 'unknown' }
};
const Q_ST = { open: '待探索', exploring: '探索中', resolved: '已釐清' };
const ROLES = { lead: '研究主持人', researcher: '研究者', expert: '執行長（專家）', observer: '觀察者（唯讀）' };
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

/* ---------- 既有示範資料的人物名稱（不含任何真實人物） ---------- */
const DEMO_PEOPLE = { 'demo-r1': '研究員 林（示範）', 'demo-r2': '研究員 陳（示範）', 'demo-ceo': '執行長（示範）' };
