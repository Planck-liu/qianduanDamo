/**
 * 模拟数据：文案模板 + 违规词库
 */

// 各平台文案模板 —— 不同平台风格不同
export const platformTemplates = {
  亚马逊: {
    title: (name) => `【专业级】${name} — 品质之选`,
    intro: (name, ingredients, efficacy) =>
      `产品名称：${name}\n核心成分：${ingredients}\n主打功效：${efficacy}\n\n本产品采用先进配方工艺，严格遵循亚马逊平台品质标准。${ingredients}等核心成分协同作用，有效实现${efficacy}。经过多重质量检测，适合日常护理使用。`,
    bullets: (name, ingredients, efficacy) =>
      `• 蕴含${ingredients}，深层滋养肌肤\n• 专注${efficacy}，效果显著\n• 温和配方，适合各种肤质\n• 通过严格质检，安全可靠`,
    closing: () => '使用方法：每日早晚洁面后，取适量均匀涂抹于面部及颈部，轻轻按摩至吸收。\n注意事项：请置于阴凉干燥处，避免阳光直射。如有不适请立即停用。',
  },
  国际站: {
    title: (name) => `${name} | OEM/ODM Factory Direct Supply`,
    intro: (name, ingredients, efficacy) =>
      `Product: ${name}\nKey Ingredients: ${ingredients}\nMain Effect: ${efficacy}\n\nWe are a professional beauty manufacturer offering high-quality ${name}. Formulated with premium ${ingredients}, our product delivers outstanding ${efficacy} results. Bulk orders welcome with competitive pricing.`,
    bullets: (name, ingredients, efficacy) =>
      `• Premium ${ingredients} formula for optimal ${efficacy}\n• OEM/ODM service available with low MOQ\n• Fast delivery within 7-15 days\n• Free samples for quality evaluation`,
    closing: () => 'MOQ: 100 pcs | Delivery: 7-15 days | Payment: T/T, L/C, PayPal\nContact us for the best factory price!',
  },
  TikTok: {
    title: (name) => `${name} 也太好用了吧！`,
    intro: (name, ingredients, efficacy) =>
      `这款${name}我真的爱了！\n 成分党看过来：${ingredients}\n  功效：${efficacy}\n#美妆好物 #护肤推荐 #${name.replace(/\s+/g, '')}`,
    bullets: (name, ingredients, efficacy) =>
      `  ${ingredients}成分，效果绝绝子！\n  ${efficacy}，亲测有效！\n  颜值与实力并存\n  小黄车已上架，快去抢！`,
    closing: () => '喜欢记得点赞+收藏哦～有问题评论区滴滴我！',
  },
};

// 违规词库 —— 按目标市场区分
export const violationDict = {
  欧盟: [
    { word: '美白', suggestion: '建议替换为"提亮肤色"或"均匀肤色"' },
    { word: 'instant', suggestion: 'Replace with "fast-acting" or "rapid"' },
    { word: 'whitening', suggestion: 'Replace with "brightening" or "illuminating"' },
    { word: 'anti-aging', suggestion: 'Replace with "age-defying" or "revitalizing"' },
    { word: '抗衰老', suggestion: '建议替换为"延缓衰老"或"紧致肌肤"' },
    { word: 'treatment', suggestion: 'Replace with "care" or "solution"' },
    { word: '治疗', suggestion: '建议替换为"护理"或"改善"' },
    { word: '立即见效', suggestion: '建议替换为"持续使用可见改善"' },
  ],
  美国: [
    { word: 'treatment', suggestion: 'Replace with "care" or "formula"' },
    { word: 'cure', suggestion: 'Replace with "soothe" or "relieve"' },
    { word: '治疗', suggestion: '建议替换为"护理"' },
    { word: '根治', suggestion: '建议替换为"改善"' },
    { word: 'guaranteed', suggestion: 'Replace with "proven" or "tested"' },
    { word: '保证有效', suggestion: '建议替换为"经过验证"' },
    { word: 'FDA approved', suggestion: 'Do not claim unless certified; suggest removing' },
    { word: 'medical', suggestion: 'Replace with "dermatologist-tested" if applicable' },
  ],
  泰国: [
    { word: 'hydroquinone', suggestion: 'Replace with "arbutin" or "vitamin C"' },
    { word: '对苯二酚', suggestion: '建议替换为"熊果苷"或"维生素C"' },
    { word: 'steroid', suggestion: 'Replace with "peptide" or "amino acid"' },
    { word: '类固醇', suggestion: '建议替换为"多肽"或"氨基酸"' },
    { word: 'mercury', suggestion: 'Strictly prohibited; remove entirely' },
    { word: '汞', suggestion: '严禁使用，请删除' },
    { word: 'whitening', suggestion: 'Replace with "brightening" or "radiant"' },
  ],
};

/**
 * 检测文案中的违规词，返回带有违规词标记的结果数组
 * @param {string} text 原始文案
 * @param {Array} violations 对应市场的违规词列表
 * @returns {Array<{text: string, isViolation: boolean, suggestion: string}>}
 */
export function detectViolations(text, market) {
  const violations = violationDict[market] || [];
  if (!violations.length) return [{ text, isViolation: false, suggestion: '' }];

  // 按违规词长度降序排列，避免短词先匹配导致长词被截断
  const sorted = [...violations].sort((a, b) => b.word.length - a.word.length);

  const segments = [];
  let remaining = text;
  let lastIndex = 0;

  // 收集所有命中位置
  const hits = [];
  for (const v of sorted) {
    // 大小写不敏感匹配
    const regex = new RegExp(v.word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
    let match;
    while ((match = regex.exec(text)) !== null) {
      hits.push({ index: match.index, length: match[0].length, suggestion: v.suggestion });
    }
  }

  // 按位置排序并合并（不重叠取最早）
  hits.sort((a, b) => a.index - b.index);

  // 过滤重叠区间：保留先出现的
  const filtered = [];
  let coveredUntil = 0;
  for (const hit of hits) {
    if (hit.index >= coveredUntil) {
      filtered.push(hit);
      coveredUntil = hit.index + hit.length;
    }
  }

  // 拼接片段
  let cursor = 0;
  for (const hit of filtered) {
    if (hit.index > cursor) {
      segments.push({ text: text.slice(cursor, hit.index), isViolation: false, suggestion: '' });
    }
    segments.push({
      text: text.slice(hit.index, hit.index + hit.length),
      isViolation: true,
      suggestion: hit.suggestion,
    });
    cursor = hit.index + hit.length;
  }
  if (cursor < text.length) {
    segments.push({ text: text.slice(cursor), isViolation: false, suggestion: '' });
  }

  return segments.length ? segments : [{ text, isViolation: false, suggestion: '' }];
}

/**
 * 生成完整文案
 * @param {object} formData 表单数据
 * @param {string} platform 平台名称
 * @returns {string}
 */
export function generateContent(formData, platform) {
  const template = platformTemplates[platform];
  if (!template) return '';

  const { name, ingredients, efficacy } = formData;
  const sections = [
    template.title(name),
    template.intro(name, ingredients, efficacy),
    template.bullets(name, ingredients, efficacy),
    template.closing(),
  ];
  return sections.join('\n\n');
}
