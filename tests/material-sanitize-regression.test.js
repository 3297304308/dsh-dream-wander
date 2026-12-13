// 素材卡清洗回归（总审 A2/B2 P1/P2）
import { test } from "node:test";
import assert from "node:assert/strict";
import { sanitizeCard } from "../lib/material.js";

test("structured=false 回退保留旧脱敏（去引号/第三人称行）", () => {
  const raw = "最近在忙的事：在弄一个插件，她说先别急；最近定下的事：「下次一起去看海」；卡住的地方：对方那边还没回";
  const card = sanitizeCard(raw, { structured: false });
  assert.ok(!card.includes("她说"), "第三人称行应剔除: " + card);
  assert.ok(!card.includes("对方"), "对方行应剔除: " + card);
});

test("structured=true 时间词替换片段、保留段落", () => {
  const raw = "最近在忙的事：上周去看了个展；最近定下的事：上次说的那件事定了；卡住的地方：那天没弄完";
  const card = sanitizeCard(raw, { structured: true });
  assert.ok(card.includes("最近在忙的事"), "标题段保留");
  assert.ok(card.includes("…"), "时间词替换为省略号");
  assert.ok(!card.includes("上周") && !card.includes("上次") && !card.includes("那天"), "时间词应被替换: " + card);
});

test("structured=true 空壳行丢弃（只有标题+引号）", () => {
  const card = sanitizeCard("最近定下的事：“”\n其他印象：窗边有点冷", { structured: true });
  assert.ok(!card.includes("最近定下的事"), "空壳行应丢弃: " + card);
  assert.ok(card.includes("窗边有点冷"), "正常行保留");
});
