// ทดสอบ src/lib/thai-lunar.js (พอร์ตจาก pythaidate)
// เก็บการทดสอบที่เคยรันแบบ ad-hoc ตอนพอร์ต (ดู logs/2026-08-07.md รอบ 11) มาเป็น test ถาวร:
// 1. จุดยืนยันภายนอก: 2026-08-02 เทียบกับ myhora.com ตรงทุกตัวอักษร
// 2. internal consistency 800 วันติดต่อกัน
// 3. edge case ก่อน epoch ปักขคณนา (28 ม.ค. 1736) ต้อง throw ไม่ใช่คำนวณมั่ว

import { test } from "node:test";
import assert from "node:assert/strict";
import { thaiLunarDate } from "../src/lib/thai-lunar.js";

// JS getUTCDay() 0=อาทิตย์ -> ชื่อวันแบบเดียวกับที่ thai-lunar.js คืน
const JS_WEEKDAY_TH = ["วันอาทิตย์", "วันจันทร์", "วันอังคาร", "วันพุธ", "วันพฤหัสบดี", "วันศุกร์", "วันเสาร์"];

test("จุดยืนยันภายนอก: 2026-08-02 ตรงกับ myhora.com ทุกฟิลด์", () => {
  const d = thaiLunarDate(2026, 8, 2);
  assert.equal(d.chulasakarat.weekday, "วันอาทิตย์");
  assert.equal(d.chulasakarat.month, 88); // เดือนแปดหลัง (ปีอธิกมาส)
  assert.equal(d.chulasakarat.phase, "แรม");
  assert.equal(d.chulasakarat.dayInPhase, 4);
  assert.equal(d.chulasakarat.yearAnimal, "ปีมะเมีย");
  assert.equal(d.chulasakarat.year, 1388); // จ.ศ.
  assert.equal(d.chulasakarat.leapMonth, true);
});

test("internal consistency 800 วันติดต่อกัน (ม.ค. 2025 – มี.ค. 2027)", () => {
  let prevPakDay = null;
  let prevPakKind = null;
  for (let i = 0; i < 800; i++) {
    const dt = new Date(Date.UTC(2025, 0, 1) + i * 86400000);
    const y = dt.getUTCFullYear(), m = dt.getUTCMonth() + 1, day = dt.getUTCDate();
    const d = thaiLunarDate(y, m, day);
    const label = `${y}-${m}-${day}`;

    // วันในสัปดาห์ต้องตรงกับปฏิทินสากลทุกวัน
    assert.equal(d.chulasakarat.weekday, JS_WEEKDAY_TH[dt.getUTCDay()], `weekday ${label}`);

    // ขึ้น/แรม อยู่ในช่วงที่เป็นไปได้เสมอ
    assert.ok(["ขึ้น", "แรม"].includes(d.chulasakarat.phase), `phase ${label}`);
    assert.ok(d.chulasakarat.dayInPhase >= 1 && d.chulasakarat.dayInPhase <= 15, `dayInPhase ${label}`);

    // ตัวนับวันในปักข์ (ปักขคณนา) ต้องเดินทีละ 1 ไม่กระโดด และ reset ตรงขนาดปักข์ก่อนหน้า
    const pd = d.pakkhaganana.dayInPhase;
    assert.ok(pd >= 1 && pd <= 15, `pak dayInPhase ${label}`);
    if (prevPakDay !== null) {
      if (pd === 1) {
        const expectedEnd = prevPakKind === "ถ้วน" ? 15 : 14;
        assert.equal(prevPakDay, expectedEnd, `ปักข์ก่อนหน้าจบไม่ตรงขนาด (${label})`);
      } else {
        assert.equal(pd, prevPakDay + 1, `ตัวนับปักข์กระโดด (${label})`);
      }
    }
    prevPakDay = pd;
    prevPakKind = d.pakkhaganana.fortnightKind;
  }
});

test("ก่อน epoch ปักขคณนา (ค.ศ. 1700) ต้อง throw ไม่ใช่คำนวณมั่ว", () => {
  assert.throws(() => thaiLunarDate(1700, 1, 1));
});
