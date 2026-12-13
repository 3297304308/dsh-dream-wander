// 走神发散程度档位测试（0.1.4 预设优化板块）：三档映射、池子集、mid=现状不覆盖
import { test } from "node:test";
import assert from "node:assert/strict";
import { WANDER_ANGLES, WANDER_DIVERGENCE, wanderDivergence } from "../lib/wander.js";

test("divergence 三档全部存在", () => {
  assert.ok(WANDER_DIVERGENCE.low && WANDER_DIVERGENCE.mid && WANDER_DIVERGENCE.high);
});

test("mid = 现状（不覆盖 angleP/max，用全部角度池）", () => {
  const d = wanderDivergence({ wander: { divergence: "mid" } });
  assert.equal(d.angleP, null);
  assert.equal(d.max, null);
  assert.equal(d.pool, null);
  assert.equal(d.line, "");
});

test("低档：angleP 0.6 / max 40 / 池是全集子集且不含远联想", () => {
  const d = wanderDivergence({ wander: { divergence: "low" } });
  assert.equal(d.angleP, 0.6);
  assert.equal(d.max, 40);
  assert.ok(d.pool.length >= 6 && d.pool.length < WANDER_ANGLES.length);
  for (const a of d.pool) assert.ok(WANDER_ANGLES.includes(a), "低档池超出全集: " + a);
  assert.ok(!d.pool.includes("一个很久没见的人"));
  assert.ok(!d.pool.includes("想起以前的一件小事"));
  assert.ok(d.line.length > 0);
});

test("高档：angleP 1 / max 70 / 池是全集子集且偏远", () => {
  const d = wanderDivergence({ wander: { divergence: "high" } });
  assert.equal(d.angleP, 1);
  assert.equal(d.max, 70);
  assert.ok(d.pool.length >= 6 && d.pool.length < WANDER_ANGLES.length);
  for (const a of d.pool) assert.ok(WANDER_ANGLES.includes(a), "高档池超出全集: " + a);
  assert.ok(d.pool.includes("一个很久没见的人"));
  assert.ok(d.pool.includes("想起以前的一件小事"));
  assert.ok(d.line.length > 0);
});

test("未知/缺省档位回落 mid（向后兼容）", () => {
  assert.equal(wanderDivergence({}).angleP, null);
  assert.equal(wanderDivergence({ wander: { divergence: "nope" } }).line, "");
  assert.equal(wanderDivergence(null).max, null);
});
