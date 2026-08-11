// เช็คเชิงกลไกเนื้อหาไทยคลื่น 1+2 ตาม docs/thai-content-spec.md หัวข้อ 6
// (นับช่องครบ / line ไม่ซ้ำทั่วโปรเจกต์ / แม่แบบเปิด / คำต้องห้าม / ความยาว body /
//  fuzz: ทุก key ที่ engine คืนต้อง lookup เจอ + ช่องหายากเกิดจริงในหน้าต่างทดสอบ)

import { test } from "node:test";
import assert from "node:assert/strict";
import * as AstronomyNS from "astronomy-engine";
import { getSystem } from "../src/engine/registry.js";
import { RASI, THAKSA_WHEEL, THAKSA_POSITIONS, RUEK_NAMES, YAM_PLANETS } from "../src/engine/systems/thai.js";
import { thaiNatalContent } from "../content/thai-natal.js";
import { thaiThaksaContent } from "../content/thai-thaksa.js";
import { thaiDailyRuekContent } from "../content/thai-daily-ruek.js";
import { thaiDailyLunarContent } from "../content/thai-daily-lunar.js";
import { thaiBridgeDayContent, thaiKalakiniAlertContent } from "../content/thai-bridge-day.js";
import { thaiBridgeWatchContent } from "../content/thai-bridge-watch.js";
import { thaiUiContent } from "../content/thai-ui.js";
import { tarotContent } from "../content/tarot.js";
import { numerologyContent } from "../content/numerology.js";

const Astronomy = AstronomyNS.default ?? AstronomyNS;

/** ทุกช่องของคลื่น 1+2 แบน ๆ เป็น {file, key, line, body} */
function allCells() {
  const cells = [];
  for (const [g, m] of Object.entries(thaiNatalContent))
    for (const [k, c] of Object.entries(m)) cells.push({ file: "natal", key: `${g}.${k}`, ...c });
  for (const [k, c] of Object.entries(thaiThaksaContent)) cells.push({ file: "thaksa", key: k, ...c });
  for (const [k, r] of Object.entries(thaiDailyRuekContent))
    for (const d of ["overview", "work", "love", "rhythm"]) cells.push({ file: "ruek", key: `${k}.${d}`, ...r[d] });
  for (const [g, m] of Object.entries(thaiDailyLunarContent))
    for (const [k, c] of Object.entries(m)) cells.push({ file: "lunar", key: `${g}.${k}`, ...c });
  for (const [k, c] of Object.entries(thaiBridgeDayContent)) cells.push({ file: "bridge-day", key: k, ...c });
  for (const [k, c] of Object.entries(thaiKalakiniAlertContent)) cells.push({ file: "bridge-day", key: `alert.${k}`, ...c });
  for (const [k, c] of Object.entries(thaiBridgeWatchContent)) cells.push({ file: "bridge-watch", key: k, ...c });
  for (const [g, m] of Object.entries(thaiUiContent))
    for (const [k, c] of Object.entries(m)) cells.push({ file: "ui", key: `${g}.${k}`, ...c });
  return cells;
}

test("เนื้อหาไทยคลื่น 1+2: จำนวนช่องครบตามสเปก v2 และ key ตรง engine contract", () => {
  assert.deepEqual(Object.keys(thaiNatalContent.lagna).sort(), [...RASI].sort());
  assert.deepEqual(Object.keys(thaiNatalContent.dayLord).sort(), [...THAKSA_WHEEL].sort());
  assert.deepEqual(Object.keys(thaiNatalContent.kalakini).sort(), [...THAKSA_WHEEL].sort());
  // กริดทักษา 8x8 เต็ม
  for (const p of THAKSA_WHEEL) for (const r of THAKSA_POSITIONS)
    assert.ok(thaiThaksaContent[`${p}|${r}`], `ขาดช่อง ${p}|${r}`);
  assert.equal(Object.keys(thaiThaksaContent).length, 64);
  // ฤกษ์ 9 x 4 ด้าน ชื่อตรง RUEK_NAMES
  for (let i = 1; i <= 9; i++) {
    const r = thaiDailyRuekContent[String(i)];
    assert.ok(r, `ขาดฤกษ์ ${i}`);
    assert.equal(r.name, RUEK_NAMES[i - 1]);
    for (const d of ["overview", "work", "love", "rhythm"])
      assert.ok(r[d]?.label && r[d]?.line && r[d]?.body, `ฤกษ์ ${i} ขาดด้าน ${d}`);
  }
  // จันทรคติ 30+4+13+12+8
  assert.equal(Object.keys(thaiDailyLunarContent.dithi).length, 30);
  assert.deepEqual(Object.keys(thaiDailyLunarContent.wanPhra).sort(),
    ["khuen14-15", "khuen8", "raem14-15", "raem8"]);
  assert.equal(Object.keys(thaiDailyLunarContent.month).length, 13);
  assert.ok(thaiDailyLunarContent.month["88"]);
  assert.equal(Object.keys(thaiDailyLunarContent.yearAnimal).length, 12);
  assert.deepEqual(Object.keys(thaiDailyLunarContent.dayLord).sort(), [...THAKSA_WHEEL].sort());
  // คลื่น 2: C1 กริดเต็ม 8x8, C3 ครบ 8 ดาว, C2 กริดยาม 7x8 (ไม่มีแถวราหู)
  for (const p of THAKSA_WHEEL) for (const r of THAKSA_POSITIONS)
    assert.ok(thaiBridgeDayContent[`${p}|${r}`], `ขาดช่อง C1 ${p}|${r}`);
  assert.equal(Object.keys(thaiBridgeDayContent).length, 64);
  assert.deepEqual(Object.keys(thaiKalakiniAlertContent).sort(), [...THAKSA_WHEEL].sort());
  for (const p of YAM_PLANETS) for (const r of THAKSA_POSITIONS)
    assert.ok(thaiBridgeWatchContent[`${p}|${r}`], `ขาดช่อง C2 ${p}|${r}`);
  assert.equal(Object.keys(thaiBridgeWatchContent).length, 56);
  // ก้อน D: D1 2 + D2 12 + D3 13 = 27 → รวมทั้ง matrix 350 ตามสเปก v2
  assert.equal(Object.keys(thaiUiContent.system).length, 2);
  assert.equal(Object.keys(thaiUiContent.glossary).length, 12);
  assert.equal(Object.keys(thaiUiContent.ui).length, 13);
  assert.equal(allCells().length, 350);
});

test("เนื้อหาไทยคลื่น 1+2: line ไม่ซ้ำทั่วโปรเจกต์ (รวมทาโรต์ 156) + แม่แบบเปิด + คำต้องห้าม + ความยาว body", () => {
  const cells = allCells();
  const lines = cells.map((c) => `${c.line}`);
  for (const t of tarotContent) lines.push(t.upright.line, t.reversed.line);
  // เลขศาสตร์ 24 ช่อง (ไม่มี label ตาม contract ของไฟล์นั้น — เช็คเฉพาะ line/body/คำต้องห้าม)
  const numCells = Object.entries(numerologyContent).flatMap(([n, v]) =>
    ["lifePath", "expression"].map((d) => ({ key: `${n}.${d}`, ...v[d] })));
  assert.equal(numCells.length, 24, "เลขศาสตร์ต้องครบ 24 ช่อง");
  for (const c of numCells) {
    lines.push(c.line);
    assert.ok(c.body.length >= 60 && c.body.length <= 700, `body num:${c.key} ยาว ${c.body.length}`);
    for (const b of ["ฟันธง", "ศุภเคราะห์", "บาปเคราะห์", "หนู"]) assert.ok(!`${c.line} ${c.body}`.includes(b), `คำต้องห้าม "${b}" ที่ num:${c.key}`);
    assert.ok(!/พี่(?!น้อง)/.test(`${c.line} ${c.body}`), `พบสรรพนาม "พี่" ที่ num:${c.key}`);
  }
  assert.equal(new Set(lines).size, lines.length, "มี line ซ้ำ");

  for (const f of ["natal", "thaksa", "ruek", "lunar", "bridge-day", "bridge-watch", "ui"]) {
    const count = {};
    for (const c of cells.filter((c) => c.file === f)) {
      const p = c.line.slice(0, 12);
      count[p] = (count[p] ?? 0) + 1;
    }
    for (const [p, n] of Object.entries(count))
      assert.ok(n <= 3, `แม่แบบเปิด "${p}" ซ้ำ ${n} ครั้งใน ${f}`);
  }

  for (const c of cells) {
    assert.ok(typeof c.label === "string" && c.label.length > 0, `ขาด label ที่ ${c.file}:${c.key}`);
    const txt = `${c.line} ${c.body}`;
    for (const b of ["ฟันธง", "ศุภเคราะห์", "บาปเคราะห์", "ดาวมาร", "ราศีมาร"])
      assert.ok(!txt.includes(b), `คำต้องห้าม "${b}" ที่ ${c.file}:${c.key}`);
    // "หนู" อนุญาตเฉพาะช่องปีชวด (ชื่อสัตว์ ไม่ใช่สรรพนาม) / "พี่" อนุญาตเฉพาะคำว่า พี่น้อง
    if (!c.key.includes("ปีชวด")) assert.ok(!/หนู/.test(txt), `พบ "หนู" ที่ ${c.file}:${c.key}`);
    assert.ok(!/พี่(?!น้อง)/.test(txt), `พบสรรพนาม "พี่" ที่ ${c.file}:${c.key}`);
    assert.ok(c.body.length >= 60 && c.body.length <= 700, `body ${c.file}:${c.key} ยาว ${c.body.length}`);
  }

  // keywords (ช่องที่มี) ห้ามซ้ำยกชุดข้ามช่องในไฟล์เดียวกัน (ผลตรวจทาน lunar รอบ 1: ขึ้น|8 กับ แรม|8 เคยซ้ำ 3/3)
  const kwByFile = {};
  for (const c of cells) {
    if (!Array.isArray(c.keywords)) continue;
    const sig = c.keywords.join("|");
    kwByFile[c.file] ??= new Map();
    const prev = kwByFile[c.file].get(sig);
    assert.ok(!prev, `keywords ซ้ำยกชุด: ${c.file}:${prev} == ${c.key}`);
    kwByFile[c.file].set(sig, c.key);
  }
});

test("fuzz: ทุก key ที่ engine คืนต้อง lookup เจอ + ช่องหายากเกิดจริง (เดือน 8 หลัง/ปักข์ขาด/วันราหู)", () => {
  const sys = getSystem("thai-lakhana");
  const place = { birthPlace: { lat: 13.7563, lon: 100.5018 }, utcOffsetHours: 7 };

  // ดวงเกิด: ครบ 7 วันปฏิทิน x 3 เวลา (เช้ามืด/กลางวัน/กลางคืน) = ครอบทั้ง 8 เจ้าวันรวมราหู
  const lords = new Set();
  for (const bd of ["1990-05-13", "1990-05-14", "1990-05-15", "1990-05-16", "1990-05-17", "1990-05-18", "1990-05-19"])
    for (const bt of ["03:00", "10:00", "20:00"]) {
      const base = sys.compute({ ...place, birthDate: bd, birthTime: bt }, { Astronomy });
      lords.add(base.dayLord);
      assert.ok(thaiNatalContent.lagna[base.lagna.rasi], `lagna ${base.lagna.rasi}`);
      assert.ok(thaiNatalContent.dayLord[base.dayLord], `dayLord ${base.dayLord}`);
      assert.ok(thaiNatalContent.kalakini[base.kalakiniPlanet], `kalakini ${base.kalakiniPlanet}`);
      for (const [p, r] of Object.entries(base.thaksaRole))
        assert.ok(thaiThaksaContent[`${p}|${r}`], `thaksa ${p}|${r}`);
    }
  assert.equal(lords.size, 8, "ต้องเจอเจ้าวันครบ 8 รวมราหู");

  // รายวัน 540 วัน x 2 เวลา เริ่ม ก.ค. 2025 (ครอบเดือน 8 หลัง ก.ค. 2026)
  const user = { ...place, birthDate: "1990-05-16", birthTime: "20:00" };
  const seen = { months: new Set(), wanPhra: new Set(), dayLords: new Set() };
  for (let i = 0; i < 540; i++)
    for (const h of [3, 13]) {
      const now = new Date(Date.UTC(2025, 6, 1, h - 7) + i * 86400000);
      const d = sys.compute(user, { Astronomy, now }).daily;
      const cs = d.lunar.chulasakarat;
      assert.ok(thaiDailyRuekContent[String(d.ruek.ruekId)], `ruek ${d.ruek.ruekId}`);
      assert.ok(thaiDailyLunarContent.dithi[`${cs.phase}|${cs.dayInPhase}`], `dithi ${cs.phase}|${cs.dayInPhase}`);
      if (d.wanPhra) {
        assert.ok(thaiDailyLunarContent.wanPhra[d.wanPhra], `wanPhra ${d.wanPhra}`);
        seen.wanPhra.add(d.wanPhra);
      }
      assert.ok(thaiDailyLunarContent.month[String(cs.month)], `month ${cs.month}`);
      assert.ok(thaiDailyLunarContent.yearAnimal[cs.yearAnimal], `yearAnimal ${cs.yearAnimal}`);
      assert.ok(thaiDailyLunarContent.dayLord[d.dayLord], `daily dayLord ${d.dayLord}`);
      assert.ok(d.currentWatch, "currentWatch ต้องไม่ null");
      assert.ok(d.thaksaBridge.dayLordRole && d.thaksaBridge.currentWatchRole, "bridge role ครบ");
      assert.ok(thaiBridgeDayContent[`${d.dayLord}|${d.thaksaBridge.dayLordRole}`],
        `C1 ${d.dayLord}|${d.thaksaBridge.dayLordRole}`);
      assert.ok(thaiBridgeWatchContent[`${d.currentWatch.planet}|${d.thaksaBridge.currentWatchRole}`],
        `C2 ${d.currentWatch.planet}|${d.thaksaBridge.currentWatchRole}`);
      if (d.thaksaBridge.isKalakiniDay || d.thaksaBridge.isKalakiniWatch) seen.kalakiniAlert = true;
      seen.months.add(cs.month);
      seen.dayLords.add(d.dayLord);
    }
  assert.ok(seen.months.has(88), "หน้าต่างทดสอบต้องเจอเดือน 8 หลัง");
  assert.equal(seen.wanPhra.size, 4, "ต้องเจอวันพระครบ 4 ชนิด");
  assert.ok(seen.dayLords.has("ราหู"), "รายวันต้องเจอวันราหู (พุธกลางคืน)");
  assert.ok(seen.kalakiniAlert, "หน้าต่างทดสอบต้องเจอวัน/ยามกาลกิณี (C3 ถูกใช้จริง)");

  // โหมดรายวันล้วน (ไม่มีข้อมูลเกิด — ui.missing-birth-time สัญญาไว้): ต้องได้ชั้นรายวันครบ ไม่มี bridge
  const dailyOnly = sys.compute(place, { Astronomy, now: new Date(Date.UTC(2026, 7, 1, 5)) });
  assert.ok(!dailyOnly.lagna && !dailyOnly.thaksaRole, "โหมดรายวันล้วนต้องไม่มีดวงเกิด");
  assert.ok(thaiDailyRuekContent[String(dailyOnly.daily.ruek.ruekId)], "รายวันล้วน: ฤกษ์ lookup ได้");
  assert.ok(thaiDailyLunarContent.dayLord[dailyOnly.daily.dayLord], "รายวันล้วน: B7 lookup ได้");
  assert.equal(dailyOnly.daily.thaksaBridge, null, "รายวันล้วนต้องไม่มี thaksaBridge");
});
