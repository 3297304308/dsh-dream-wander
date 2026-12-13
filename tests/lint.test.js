// 产出硬缺陷 lint 测试（0.1.4，2026-12-08 四位讨论员合作成果）
import { test } from "node:test";
import assert from "node:assert/strict";
import { lintDreamText, lintWanderText, dreamLintLine, wanderLintLine } from "../lib/lint.js";

const goodDream = "带扣硌着肩胛骨，我把它从背上扯下来放下，锁骨凹窝里印出一道红痕。窗外的光斜着落进来，我捏着虎口，觉得这麻顺着手腕往肘弯爬。\n\n【收尾】\n中性\n【最深】我手心里全是它的";
const goodWander = "刚才瞥见桌角那杯凉茶，我忽然惦记起一个人，想着碰面就问最近睡得咋样。";

test("lint：好梦全文 0 命中（12-07 验收场同款）", () => {
  const r = lintDreamText(goodDream, { reason: "natural" });
  assert.equal(r.codes.selfref, 0);
  assert.equal(r.codes.dup, 0);
  assert.equal(r.codes.endmid, 0);
  assert.equal(r.codes.marker, 0);
  assert.ok(dreamLintLine("2026-12-07-2", "natural", r).includes("codes=selfref:0"));
});

test("lint：坏梦命中自指/元词（我在做梦/AI/提示词）", () => {
  const r = lintDreamText("我在做梦，这是梦。梦里我变成了AI模型，提示词在我眼前飞。", { reason: "natural" });
  assert.ok(r.codes.selfref >= 3, "selfref=" + r.codes.selfref);
});

test("lint：自然收尾断句（末字非句末标点）与协议泄漏", () => {
  const r = lintDreamText("门开了一条缝，我伸手去够那点光", { reason: "natural" });
  assert.equal(r.codes.endmid, 1);
  const r2 = lintDreamText("门开了，井里飘着□。\n\n【收尾】\n好\n【最深】井里飘着", { reason: "natural" });
  assert.equal(r2.codes.marker, 1, "正文里的方块应算泄漏");
  const r3 = lintDreamText(goodDream, { reason: "natural" });
  assert.equal(r3.codes.marker, 0, "正常协议结构不应误报");
});

test("lint：同场重复句计数", () => {
  const s = "窗台落了一层灰，太阳晒着。窗台落了一层灰，太阳晒着。";
  const r = lintDreamText(s + "\n\n【收尾】\n好\n【最深】太阳晒着", { reason: "natural" });
  assert.ok(r.codes.dup >= 1, "dup=" + r.codes.dup);
});

test("lint：好走神 0 命中；坏走神命中称呼/对话/复述", () => {
  const good = lintWanderText(goodWander, { names: ["主人"], recent: "" });
  assert.equal(good.codes.you, 0);
  assert.equal(good.codes.dialog, 0);
  assert.equal(good.stats.verbatim, 0);
  const bad = lintWanderText("你笑什么，主人，沙发冷。刚才那句胆子不小：一边教一边玩。", { names: ["主人"], recent: "一边教一边玩，胆子不小，去睡觉吧" });
  assert.ok(bad.codes.you >= 1);
  assert.equal(bad.codes.dialog, 1);
  assert.ok(bad.stats.verbatim >= 5, "verbatim=" + bad.stats.verbatim);
});

test('lint：称呼走配置（names 不含主人时不因「主人」字样报 you；含「你」仍报）', () => {
  const r = lintWanderText("主人今天好像很累。", { names: [], recent: "" });
  assert.equal(r.codes.you, 0, "names 为空时不应把主人算称呼（配置驱动）");
  const r2 = lintWanderText("你来了。", { names: [], recent: "" });
  assert.equal(r2.codes.you, 1);
});

test("lint：日志行不含原文（脱敏）", () => {
  const r = lintWanderText("你笑什么，主人。", { names: ["主人"], recent: "你笑什么" });
  const line = wanderLintLine("12-08#1", r);
  assert.ok(!line.includes("你笑什么") && !line.includes("主人"), "日志不得含原文: " + line);
  assert.ok(line.includes("codes="));
});

test("lint：不抛错（畸形输入）", () => {
  assert.ok(lintDreamText(null).codes);
  assert.ok(lintWanderText(undefined, null).codes);
  assert.ok(lintWanderText(12345).chars >= 0);
});
