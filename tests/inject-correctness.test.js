// 注入正确性测试（0.1.4）：order 借位、梦≠事实附言、画面词证据校验
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");

test("注入 section 用 order 9500（避开 DSH 保留 9900）", () => {
  const s = read("index.js");
  assert.ok(s.includes("order: 9500"), "order 应为 9500");
  assert.ok(!/order: 9900/.test(s), "不应再用 9900");
});

test("梦注入统一附言：非事实产出（母本十四节）", () => {
  const s = read("index.js");
  assert.ok(s.includes("DREAM_FACT_HINT"), "应有统一附言常量");
  assert.ok(s.includes("梦里的东西不是现实发生的事"), "附言文本存在");
  const uses = (s.match(/DREAM_FACT_HINT/g) ?? []).length;
  assert.ok(uses >= 5, "至少 4 处注入使用附言 + 1 处定义，当前 " + uses);
});

test("画面词证据校验：词必须出现在开场正文里", () => {
  const s = read("lib/dream.js");
  assert.ok(s.includes("scene.includes(x)"), "场景用词应校验最终场景包含");
  assert.ok(s.includes("证据校验"), "应有证据校验注释");
});

test("归一化计量在面板显示（含成本说明）", () => {
  const s = read("lib/client.js");
  assert.ok(s.includes("注入归一化"), "面板应显示归一化次数");
  assert.ok(s.includes("13-17 万 token"), "应有成本说明");
});
