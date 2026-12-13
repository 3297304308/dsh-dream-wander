// 产出硬缺陷 lint（0.1.4，参考 project_wiki_dreaming 的"确定性审计"思路，2026-12-08 四位讨论员合作成果）：
// 只读观测：纯函数、零 LLM 调用、不改变任何文本、不重试、不写 state；结果只进 plugin.log 一行（不含原文）。
// 母本边界：不校验幕拍/因果/心理活动；不把结果喂回提示词；不新增数据文件。
// 检查项：
//  梦：selfref（自指/元词）、dup（同场重复句）、endmid（自然收尾断句）、marker（协议/方块泄漏）
//  走神：you（称呼/第二人称）、dialog（对话腔）、digit（数字/日期/钟点）、verbatim（与最近聊天逐字复述长度）
const DREAM_SELFREF = /(我在做梦|这是梦|这场梦|梦里|梦境|做梦)/;
const DREAM_META = /(AI|模型|提示词|系统提示|语言模型)/;
const SENT_END = /[。！？…!?~～"』」\u201D\u2019）】》\u2026]$/; // 含中文右引号/右括号（B2 总审 P2-3）
const DREAM_MARKERS = /【(收尾|惊醒|最深)】|□/;

function norm(text) {
  return String(text ?? '').replace(/[^\u4e00-\u9fa5]/g, '');
}

// 梦文正文 lint（released=已放出全文；reason=natural/timeout/interrupt/internal/genfail）
export function lintDreamText(released, opts = {}) {
  const text = String(released ?? '');
  const out = { chars: [...text].length, codes: {}, stats: {} };
  try {
    // 自指/元词（只计数，不判失败；梦里允许"梦"字但不该点破/自指 AI）
    let selfref = 0;
    for (const m of text.matchAll(new RegExp(DREAM_SELFREF.source, 'g'))) selfref++;
    for (const m of text.matchAll(new RegExp(DREAM_META.source, 'g'))) selfref++;
    out.codes.selfref = selfref;
    // 同场重复句：归一化后 ≥8 字句子出现 ≥2 次
    const sents = String(text).split(/[。！？!?\n]+/).map(norm).filter((x) => x.length >= 8);
    const seen = new Map();
    let dup = 0;
    for (const s of sents) { if (seen.has(s)) dup++; else seen.set(s, 1); }
    out.codes.dup = dup;
    // 自然/超时收尾断句：正文最后非空白字符不是句末标点
    // 剥掉末尾协议块（【收尾】/【惊醒】之后到结尾）得到正文；注意不能从【最深】删起（会恒为空→恒真校验）
    const body = text.replace(/【(收尾|惊醒)】[\s\S]*$/, '').trim();
    const last = body.slice(-1);
    out.codes.endmid = (opts.reason === 'natural' || opts.reason === 'timeout') && last && !SENT_END.test(last) ? 1 : 0;
    // 协议标记/方块泄漏（去标记后仍出现）
    out.codes.marker = DREAM_MARKERS.test(body) ? 1 : 0; // 正文（协议块外）仍含【收尾/惊醒/最深】或 □ = 泄漏
    // 统计（指标，不判）
    out.stats.sentences = sents.length;
    out.stats.longest = sents.reduce((m, s) => Math.max(m, s.length), 0);
    const deep = (text.match(/【最深】\s*([^\n【]+)/) ?? [])[1] ?? '';
    out.stats.deepLen = [...deep.trim()].length;
    return out;
  } catch (e) {
    return { chars: 0, codes: {}, stats: {}, error: String(e?.message ?? e).slice(0, 80) };
  }
}

// 走神 lint（text=生成文本；ctx={names:[称呼列表], recent:最近聊天文本}）
export function lintWanderText(text, ctx = {}) {
  const raw = String(text ?? '');
  const out = { chars: [...raw].length, codes: {}, stats: {} };
  try {
    const names = Array.isArray(ctx.names) ? ctx.names.filter(Boolean) : [];
    // 称呼/第二人称：代词 + 配置里的称呼（不硬编码"主人"）
    let you = 0;
    if (/[你您]/.test(raw)) you++;
    for (const n of names) { if (n && raw.includes(n)) { you++; break; } }
    out.codes.you = you;
    // 对话腔：引号/「」/冒号对话结构
    out.codes.dialog = /[「」“”"]|[\u4e00-\u9fa5]{1,4}[:：]/.test(raw) ? 1 : 0;
    // 数字/日期/钟点
    out.codes.digit = /\d|[零一二三四五六七八九十]{2,}点|[零一二三四五六七八九十]{2,}分/.test(raw) ? 1 : 0;
    // 与最近聊天逐字复述：去标点后最长公共子串长度（只报长度，不报原文）
    const a = norm(raw);
    const b = norm(ctx.recent ?? '');
    let best = 0;
    if (a && b) {
      const setB = new Set();
      for (let i = 0; i < b.length; i++) for (let l = 5; i + l <= b.length; l++) setB.add(b.slice(i, i + l));
      for (let i = 0; i < a.length; i++) {
        for (let l = Math.min(24, a.length - i); l >= 5; l--) {
          if (setB.has(a.slice(i, i + l))) { best = Math.max(best, l); break; }
        }
        if (best >= 12) break;
      }
    }
    out.stats.verbatim = best;
    return out;
  } catch (e) {
    return { chars: 0, codes: {}, stats: {}, error: String(e?.message ?? e).slice(0, 80) };
  }
}

// 日志行（不含原文）
export function dreamLintLine(daySeq, reason, r) {
  const c = r.codes ?? {};
  return `[lint] dream ${daySeq} r=${reason} n=${r.chars} codes=selfref:${c.selfref ?? 0},dup:${c.dup ?? 0},endmid:${c.endmid ?? 0},marker:${c.marker ?? 0} sent=${r.stats?.sentences ?? 0} deep=${r.stats?.deepLen ?? 0}${r.error ? ' err=' + r.error : ''}`;
}
export function wanderLintLine(tag, r) {
  const c = r.codes ?? {};
  return `[lint] wander ${tag} n=${r.chars} codes=you:${c.you ?? 0},dialog:${c.dialog ?? 0},digit:${c.digit ?? 0} verbatim=${r.stats?.verbatim ?? 0}${r.error ? ' err=' + r.error : ''}`;
}
