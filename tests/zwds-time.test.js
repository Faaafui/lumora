// ยันฐานเวลา ZWDS ตามมติผู้ใช้ 2026-08-10 (docs/research/zwds-time-basis-2026-08-10.md ข้อ 2.5)
// — คนเกิด 23:00-24:00 นับเป็นวันถัดไปเสมอ รวมเคสขอบวันสิ้นเดือนจันทรคติ/อธิกมาสที่ iztro ดิบให้ "ดวงใบที่สาม"
import test from "node:test";
import assert from "node:assert/strict";
import "../src/engine/systems/zwds.js";
import { getSystem } from "../src/engine/registry.js";

const layout = (r) => JSON.stringify(r.palaces.map((p) => [p.name, p.majorStars]));
const zwds = () => getSystem("zi-wei-dou-shu");

test("zwds: 23:30 = 00:30 ของวันถัดไป (วันปกติ)", () => {
  const a = zwds().compute({ birthDate: "2000-11-11", birthTime: "23:30", gender: "male" });
  const b = zwds().compute({ birthDate: "2000-11-12", birthTime: "00:30", gender: "male" });
  assert.equal(layout(a), layout(b));
});

test("zwds: 23:30 = 00:30 ของวันถัดไป แม้เป็นวันสิ้นเดือนจันทรคติ/อธิกมาส (เคสขอบที่ normalize แก้)", () => {
  // สามวันนี้คือเคสที่ iztro ดิบ (ส่ง index 12 ตรง ๆ) ให้ดวงไม่ตรงทั้งวันเดิมและวันถัดไป — ยันไว้ใน log 2026-08-10 รอบ 4
  for (const [d1, d2] of [
    ["2020-01-24", "2020-01-25"], // 腊月三十
    ["2021-04-11", "2021-04-12"], // 二月三十
    ["2020-06-10", "2020-06-11"], // 闰四月 ครึ่งหลัง
  ]) {
    const a = zwds().compute({ birthDate: d1, birthTime: "23:30", gender: "female" });
    const b = zwds().compute({ birthDate: d2, birthTime: "00:30", gender: "female" });
    assert.equal(layout(a), layout(b), `เคส ${d1} 23:30 ต้องเท่ากับ ${d2} 00:30`);
  }
});

test("zwds: 早子 (00:xx) กับ 晚子 (23:xx) คืนเดียวกันได้คนละดวง", () => {
  const a = zwds().compute({ birthDate: "2000-11-11", birthTime: "00:30", gender: "male" });
  const b = zwds().compute({ birthDate: "2000-11-11", birthTime: "23:30", gender: "male" });
  assert.notEqual(layout(a), layout(b));
});

test("zwds: ขอบยามข้ามวันสุริยคติ 22:59 vs 23:00 ให้คนละดวง / 23:59 กับ 00:00 วันถัดไปให้ดวงเดียวกัน", () => {
  const a = zwds().compute({ birthDate: "1995-03-07", birthTime: "22:59", gender: "male" });
  const b = zwds().compute({ birthDate: "1995-03-07", birthTime: "23:00", gender: "male" });
  assert.notEqual(layout(a), layout(b));
  const c = zwds().compute({ birthDate: "1995-03-07", birthTime: "23:59", gender: "male" });
  const d = zwds().compute({ birthDate: "1995-03-08", birthTime: "00:00", gender: "male" });
  assert.equal(layout(c), layout(d));
});
