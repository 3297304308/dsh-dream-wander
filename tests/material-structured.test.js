// 素材卡四段结构化测试（0.1.4，参照 continuity handoff）
import { test } from "node:test";
import assert from "node:assert/strict";
import { sanitizeCard } from "../lib/material.js";
import { DEFAULTS, mergeConfig } from "../lib/config.js";

test("sanitizeCard 保留四段标题（无数字时间）", () => {
  const raw = "主人在忙什么：在弄一个插件\n最近定下的事：答应了出去走走\n卡住的地方：有个问题还没想清\n其他印象：窗边有点冷";
  const card = sanitizeCard(raw);
  assert.ok(card.includes("主人在忙什么"));
  assert.ok(card.includes("最近定下的事"));
  assert.ok(card.includes("卡住的地方"));
  assert.ok(card.includes("其他印象"));
});

test("sanitizeCard 仍剔除含具体时间/数字的行（结构不破坏脱敏）", () => {
  const raw = "主人在忙什么：3 天后要交东西\n最近定下的事：答应了\n卡住的地方：还没想清\n其他印象：有点累";
  const card = sanitizeCard(raw);
  assert.ok(!card.includes("3 天后要交东西"), "含数字的行应被剔除");
  assert.ok(card.includes("最近定下的事"), "正常行保留");
});

test("material.structured 默认 true，可显式关闭", () => {
  assert.equal(DEFAULTS.wander.material.structured, true);
  assert.equal(mergeConfig({}).wander.material.structured, true);
  assert.equal(mergeConfig({ wander: { material: { structured: false } } }).wander.material.structured, false);
});

test('四段清洗：编号/列表标记不导致整卡作废', () => {
  const raw = "1. 最近在忙的事：在弄插件\n2. 最近定下的事：答应了出去走走\n- 卡住的地方：有个问题没想清\n**其他印象**：窗边有点冷";
  const card = sanitizeCard(raw, { structured: true });
  assert.ok(card.includes("最近在忙的事"));
  assert.ok(card.includes("最近定下的事"));
  assert.ok(card.includes("卡住的地方"));
  assert.ok(card.includes("窗边有点冷"));
});

test('四段清洗：时间词/数字只替换片段，不整行删（保住段）', () => {
  const raw = "最近在忙的事：今天在弄插件\n最近定下的事：周末出去走走\n卡住的地方：没想清\n其他印象：有点累";
  const card = sanitizeCard(raw, { structured: true });
  assert.ok(card.includes("最近在忙的事"), "标题段应保留");
  assert.ok(card.includes("最近定下的事"), "含时间词的段应保留（词被替换）");
  assert.ok(card.includes("…"), "时间词应替换为省略号");
});

test('四段清洗：没提起行丢弃', () => {
  const raw = "最近在忙的事：没提起\n最近定下的事：没提起\n卡住的地方：有个问题没想清\n其他印象：没提起";
  const card = sanitizeCard(raw, { structured: true });
  assert.ok(!card.includes("没提起"), "没提起行不应进卡");
  assert.ok(card.includes("卡住的地方"));
});
