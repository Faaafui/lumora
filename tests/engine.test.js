// Smoke test ทั้ง 5 ศาสตร์ v1 — ทุก engine ลงทะเบียนครบ, compute() ทำงานจริง, โครงสร้าง content
// ตรง engine contract (การตรวจ "ความถูกต้องของสูตร" ลึก ๆ อยู่ใน test เฉพาะทางของแต่ละ lib)

import { test } from "node:test";
import assert from "node:assert/strict";
import * as AstronomyNS from "astronomy-engine";
import { getSystem, listSystems } from "../src/engine/registry.js";
import { RASI, yamPlanet, THAKSA_POSITIONS, wanPhraKind, lunarMonthLabel } from "../src/engine/systems/thai.js";
import { thaiLunarDate } from "../src/lib/thai-lunar.js";
import { GOOD_PAIRS, CAUTION_PAIRS, PAIR_TO_CLASS, UNCLASSIFIED_PAIRS } from "../content/phone-luck.js";
import "../src/engine/systems/tarot.js";
import "../src/engine/systems/numerology.js";
import "../src/engine/systems/zwds.js";
import { tarotContent } from "../content/tarot.js";

const Astronomy = AstronomyNS.default ?? AstronomyNS;

test("ทั้ง 5 ศาสตร์ v1 ลงทะเบียนครบ", () => {
  const ids = listSystems().map((s) => s.id).sort();
  assert.deepEqual(ids, ["birth-numerology", "phone-luck", "tarot", "thai-lakhana", "zi-wei-dou-shu"]);
});

test("tarot: compute deterministic ตาม seed และอยู่ในช่วง 0-77", () => {
  const r = getSystem("tarot").compute({}, { seed: 100 });
  assert.deepEqual(r, { cardIndex: 22, reversed: true }); // 100 % 78 = 22, floor(100/78) % 2 = 1
  for (const seed of [0, 77, 78, 155, 9999]) {
    const { cardIndex, reversed } = getSystem("tarot").compute({}, { seed });
    assert.ok(cardIndex >= 0 && cardIndex < 78);
    assert.equal(typeof reversed, "boolean");
  }
});

test("tarot content: 78 ใบ โครงสร้างครบ ลำดับ index ตรง contract", () => {
  assert.equal(tarotContent.length, 78);
  for (const [i, card] of tarotContent.entries()) {
    for (const field of [card.nameTh, card.nameEn, card.upright?.line, card.upright?.body, card.reversed?.line, card.reversed?.body]) {
      assert.ok(typeof field === "string" && field.length > 0, `ใบ index ${i} ฟิลด์ไม่ครบ`);
    }
  }
  // จุดยึดลำดับตาม contract ใน src/engine/systems/tarot.js
  assert.equal(tarotContent[0].nameEn, "The Fool");
  assert.equal(tarotContent[21].nameEn, "The World");
  assert.match(tarotContent[22].nameEn, /Ace of Wands/);
  assert.match(tarotContent[36].nameEn, /Ace of Cups/);
  assert.match(tarotContent[50].nameEn, /Ace of Swords/);
  assert.match(tarotContent[64].nameEn, /Ace of Pentacles/);
});

test("tarot content: ฟิลด์เสริม (arcana/suit/element/number/keywords) ถูกต้องครบ 78 ใบ", () => {
  const SUIT_BY_RANGE = [
    { from: 22, to: 35, suit: "wands", element: "ไฟ" },
    { from: 36, to: 49, suit: "cups", element: "น้ำ" },
    { from: 50, to: 63, suit: "swords", element: "อากาศ" },
    { from: 64, to: 77, suit: "pentacles", element: "ดิน" },
  ];
  for (const [i, card] of tarotContent.entries()) {
    if (i <= 21) {
      assert.equal(card.arcana, "major", `index ${i}`);
      assert.equal(card.suit, null, `index ${i}`);
      assert.equal(card.number, i, `index ${i}`);
    } else {
      const range = SUIT_BY_RANGE.find((r) => i >= r.from && i <= r.to);
      assert.equal(card.arcana, "minor", `index ${i}`);
      assert.equal(card.suit, range.suit, `index ${i}`);
      assert.equal(card.element, range.element, `index ${i}`);
      assert.equal(card.number, i - range.from + 1, `index ${i}`);
    }
    for (const side of ["upright", "reversed"]) {
      assert.ok(Array.isArray(card.keywords?.[side]) && card.keywords[side].length === 3,
        `index ${i} keywords.${side} ต้องเป็น array 3 คำ`);
    }
  }
});

test("tarot content: line ไม่ซ้ำกันเลยทั้ง 156 ช่อง (กัน mail-merge ถดถอย)", () => {
  const lines = tarotContent.flatMap((c) => [c.upright.line, c.reversed.line]);
  assert.equal(new Set(lines).size, 156);
});

test("birth-numerology: life path + expression + โชว์ชื่อ romanize", () => {
  const r = getSystem("birth-numerology").compute({ birthDate: "1990-05-15", fullNameThai: "สมชาย ใจดี" });
  assert.equal(r.lifePath, 3); // แยกส่วน: เดือน 5 + วัน 15→6 + ปี 1990→19→10→1 = 12 -> 3
  assert.equal(r.romanizedName, "Somchai Chaidi");
  assert.equal(r.expression, 3); // somchaichaidi ตามตารางพีทาโกรัส = 66 -> 12 -> 3

  // เคสที่สองสำนักให้ผลต่าง (docs/research/numerology-meanings-2026-08-09.md หัวข้อ 4 — ผู้ใช้เคาะวิธีแยกส่วน)
  const lp = (bd) => getSystem("birth-numerology").compute({ birthDate: bd, fullNameThai: "สมชาย ใจดี" }).lifePath;
  assert.equal(lp("1940-03-12"), 11); // 3 + (12→3) + (1940→14→5) = 11 คงเป็น master
  assert.equal(lp("1964-07-29"), 2);  // 7 + (29→11 คง master ระดับส่วน) + (1964→20→2) = 20 → 2
  assert.equal(lp("1961-08-04"), 2);  // 8 + 4 + (1961→17→8) = 20 → 2
  assert.equal(lp("1975-11-22"), 1); // เดือน 11 คง + วัน 22 คง + ปี (1975→22 คง) = 55 → 10 → 1
});

test("phone-luck: จับคู่แบบซ้อนกันทุกคู่ที่ติดกัน + จัดฝั่งตรงตาราง berded", () => {
  const r = getSystem("phone-luck").compute({ phoneNumber: "08-1234-5678" });
  assert.deepEqual(r.pairs.map((p) => p.pair), ["08", "81", "12", "23", "34", "45", "56", "67", "78"]);
  // 08/12/34/67 อยู่ในรายการ "เลขที่อาจจะส่งผลเสีย" ของ berded ที่เหลืออยู่ในรายการคู่มงคล
  assert.deepEqual(r.pairs.map((p) => p.cls),
    ["caution", "good", "caution", "good", "caution", "good", "good", "caution", "good"]);

  assert.throws(() => getSystem("phone-luck").compute({ phoneNumber: "12345" }));

  // คะแนน = สัดส่วนคู่มงคล — 5 คู่มงคลจาก 9 คู่ = 56
  assert.equal(r.score, 56);
  assert.equal(r.goodPairs, 5);
  assert.equal(r.cautionPairs, 4);
  assert.equal(r.scoredPairs, 9);
  assert.equal(r.digitSum, 44); // 0+8+1+2+3+4+5+6+7+8

  // ชั้นความหมายเสริมของสำนักเดียวกัน (คู่ทรัพย์/คู่เงินก้อนโต/คู่โกยทรัพย์) ต้องติดมากับคู่ที่เข้าข่าย
  assert.equal(r.pairs.find((p) => p.pair === "56").tag, "supSap");
  assert.equal(r.pairs.find((p) => p.pair === "78").tag, "ngoenKon");
  assert.equal(r.pairs.find((p) => p.pair === "23").tag, "koeiSap");
  assert.equal(r.pairs.find((p) => p.pair === "45").tag, null, "คู่ที่ไม่อยู่ในชั้นเสริมต้องไม่ถูกยัดป้ายให้");
});

// ตารางของสำนัก berded ต้องครบ 100 คู่พอดี ไม่ทับกัน ไม่มีช่องโหว่ — เดิมตาราง thedailymu ขาด 7 คู่
// ที่ขึ้นต้นด้วย 0 ซึ่งเบอร์มือถือไทยเจอแทบทุกเบอร์ (ที่มาของการย้ายสำนัก มติผู้ใช้ 2026-08-11)
test("phone-luck: ตารางคู่เลขครอบคลุมครบ 00-99 ไม่ทับซ้อน ไม่มีคู่ไร้ข้อมูล", () => {
  assert.equal(GOOD_PAIRS.length, 67);
  assert.equal(CAUTION_PAIRS.length, 33);
  const all = [...GOOD_PAIRS, ...CAUTION_PAIRS];
  assert.equal(new Set(all).size, 100, "ต้องไม่มีคู่ซ้ำและต้องครบ 100 คู่");
  for (let i = 0; i < 100; i++) {
    const pair = String(i).padStart(2, "0");
    assert.ok(PAIR_TO_CLASS[pair], `คู่ ${pair} ต้องมีในตาราง`);
  }
  assert.equal(UNCLASSIFIED_PAIRS.length, 0, "สำนักนี้จัดกลุ่มครบทุกคู่ ไม่ควรเหลือคู่ไร้ข้อมูล");
});

// regression: บั๊กจับคู่แบบไม่ซ้อน (แก้ 2026-08-11) — เดิมอ่านเฉพาะ 8 หลักท้ายแบบไม่ซ้อน
// ทำให้คู่เลขหายไปเกินครึ่ง คะแนนจึงไม่ตรงกับเว็บทำนายเบอร์ที่ไหนเลย
// (เบอร์ในเทสต์เป็นเลขสมมติ ห้ามใส่เบอร์จริงของใครลงรีโป — รีโปนี้เผยแพร่สาธารณะ)
test("phone-luck: ทุกคู่ที่ติดกันต้องถูกอ่านครบ ไม่ตกหล่นแบบบั๊กจับคู่ไม่ซ้อน", () => {
  const r = getSystem("phone-luck").compute({ phoneNumber: "0863571429" });
  assert.equal(r.pairs.length, 9, "เบอร์ 10 หลักต้องได้ 9 คู่");
  assert.deepEqual(r.pairs.map((p) => p.pair), ["08", "86", "63", "35", "57", "71", "14", "42", "29"]);
  assert.equal(r.score, 78);
  assert.equal(r.goodPairs, 7);
});

test("zi-wei-dou-shu: iztro คืนดวง 12 วังครบ", () => {
  const r = getSystem("zi-wei-dou-shu").compute({ birthDate: "2000-08-16", birthTime: "14:20", gender: "female" });
  assert.equal(r.palaces.length, 12);
  for (const p of r.palaces) {
    assert.ok(typeof p.name === "string" && p.name.length > 0);
    assert.ok(Array.isArray(p.majorStars));
  }
  assert.ok(r.fourPillars);
});

test("thai-lakhana: ดวงเกิดถาวร + ชั้นรายวัน (กรุงเทพฯ)", () => {
  const sys = getSystem("thai-lakhana");
  const userData = {
    birthDate: "1990-05-15",
    birthTime: "08:30",
    birthPlace: { lat: 13.7563, lon: 100.5018 },
    utcOffsetHours: 7,
  };

  const base = sys.compute(userData, { Astronomy });
  assert.ok(RASI.includes(base.lagna.rasi), "ลัคนาต้องเป็น 1 ใน 12 ราศี");
  assert.ok(base.lagna.siderealLongitude >= 0 && base.lagna.siderealLongitude < 360);
  assert.equal(Object.keys(base.thaksaRole).length, 8);
  assert.equal(base.thaksaRole[base.kalakiniPlanet], "กาลกิณี");
  assert.equal(base.dayLord, "อังคาร"); // 1990-05-15 เป็นวันอังคาร

  // ชั้นรายวัน — ใช้วันที่มีจุดยืนยันภายนอกของปฏิทินจันทรคติ (2026-08-02 = วันอาทิตย์, ดู thai-lunar.test.js)
  const now = new Date("2026-08-02T12:00:00+07:00");
  const withDaily = sys.compute(userData, { Astronomy, now });
  const daily = withDaily.daily;
  assert.ok(daily.ruek.nakshatraIndex >= 0 || daily.ruek, "ต้องมีฤกษ์");
  assert.equal(daily.lunar.chulasakarat.dayInPhase, 4);
  assert.equal(daily.watches.length, 16, "ยาม ๘ กลางวัน + กลางคืน = 16 ช่วง");
  assert.ok(daily.sunrise instanceof Date && daily.sunset instanceof Date);
  assert.ok(daily.sunrise < daily.sunset);

  // วันอาทิตย์: ลำดับยามต้องตรง "หัวใจยาม" จากตำรา และยามแรกเริ่ม 06:00 ท้องถิ่น ยาว 90 นาที
  assert.deepEqual(
    daily.watches.slice(0, 8).map((w) => w.planet),
    ["อาทิตย์", "ศุกร์", "พุธ", "จันทร์", "เสาร์", "พฤหัสบดี", "อังคาร", "อาทิตย์"]
  );
  assert.deepEqual(
    daily.watches.slice(8).map((w) => w.planet),
    ["อาทิตย์", "พฤหัสบดี", "จันทร์", "ศุกร์", "อังคาร", "เสาร์", "พุธ", "อาทิตย์"]
  );
  assert.equal(daily.watches[0].start.toISOString(), "2026-08-01T23:00:00.000Z"); // 06:00 UTC+7
  assert.equal(daily.watches[0].end.getTime() - daily.watches[0].start.getTime(), 90 * 60000);
  assert.equal(daily.watches[8].start.toISOString(), "2026-08-02T11:00:00.000Z"); // 18:00 UTC+7
});

test("ยาม ๘: ตรงแถวตารางที่ตำราระบุตรง ๆ (แถว ✔ ใน docs/research/thai-lagna-yam-verification-2026-08-08.md)", () => {
  // ยันกับแถวที่แหล่งยกตัวเลข/ชื่อยามมาให้ตรง ๆ เท่านั้น (แถวอื่นในเอกสารขยายจากสูตรเดียวกับ engine
  // จึงไม่ใช้เป็นหลักฐานอิสระ): กลางวัน อาทิตย์/จันทร์/อังคาร/ศุกร์, กลางคืน อาทิตย์/พฤหัสบดี
  const cases = [
    { day: 1, night: false, seq: ["อาทิตย์", "ศุกร์", "พุธ", "จันทร์", "เสาร์", "พฤหัสบดี", "อังคาร", "อาทิตย์"] },
    { day: 2, night: false, seq: ["จันทร์", "เสาร์", "พฤหัสบดี", "อังคาร", "อาทิตย์", "ศุกร์", "พุธ", "จันทร์"] },
    { day: 3, night: false, seq: ["อังคาร", "อาทิตย์", "ศุกร์", "พุธ", "จันทร์", "เสาร์", "พฤหัสบดี", "อังคาร"] },
    { day: 6, night: false, seq: ["ศุกร์", "พุธ", "จันทร์", "เสาร์", "พฤหัสบดี", "อังคาร", "อาทิตย์", "ศุกร์"] },
    { day: 1, night: true, seq: ["อาทิตย์", "พฤหัสบดี", "จันทร์", "ศุกร์", "อังคาร", "เสาร์", "พุธ", "อาทิตย์"] },
    { day: 5, night: true, seq: ["พฤหัสบดี", "จันทร์", "ศุกร์", "อังคาร", "เสาร์", "พุธ", "อาทิตย์", "พฤหัสบดี"] },
  ];
  for (const { day, night, seq } of cases) {
    const got = Array.from({ length: 8 }, (_, i) => yamPlanet(day, i, night));
    assert.deepEqual(got, seq, `เลขวัน ${day} ${night ? "กลางคืน" : "กลางวัน"}`);
  }
});

test("thai-lakhana: currentWatch + thaksaBridge (ชั้นเชื่อมทักษา — สเปก matrix C)", () => {
  const sys = getSystem("thai-lakhana");
  const userData = {
    birthDate: "1990-05-15", // วันอังคาร → กาลกิณีตามวงทักษาของคนอังคาร
    birthTime: "08:30",
    birthPlace: { lat: 13.7563, lon: 100.5018 },
    utcOffsetHours: 7,
  };

  // 10:00 ท้องถิ่น = ยามกลางวันช่วงที่ 3 (09:00-10:30) ของวันอาทิตย์ 2026-08-02 → ดาวพุธ
  const midMorning = sys.compute(userData, { Astronomy, now: new Date("2026-08-02T10:00:00+07:00") });
  const cw = midMorning.daily.currentWatch;
  assert.equal(cw.indexInPhase, 3);
  assert.equal(cw.phase, "day");
  assert.equal(cw.planet, yamPlanet(1, 2, false)); // เลขวัน 1 = อาทิตย์
  assert.ok(new Date("2026-08-02T10:00:00+07:00") >= cw.start);

  // 05:00 เช้ามืดวันอาทิตย์ = หางกลางคืนของวันเสาร์ (เลขวัน 7) ยามสุดท้าย (04:30-06:00)
  const beforeDawn = sys.compute(userData, { Astronomy, now: new Date("2026-08-02T05:00:00+07:00") });
  const cwNight = beforeDawn.daily.currentWatch;
  assert.equal(cwNight.phase, "night");
  assert.equal(cwNight.indexInPhase, 8);
  assert.equal(cwNight.planet, yamPlanet(7, 7, true));

  // thaksaBridge ต้อง consistent กับวงทักษาของผู้ใช้เสมอ
  const b = midMorning.daily.thaksaBridge;
  assert.equal(b.dayLordRole, midMorning.thaksaRole[midMorning.daily.dayLord]);
  assert.equal(b.currentWatchRole, midMorning.thaksaRole[cw.planet]);
  assert.equal(b.isKalakiniDay, midMorning.daily.dayLord === midMorning.kalakiniPlanet);
  assert.equal(b.isKalakiniWatch, cw.planet === midMorning.kalakiniPlanet);
  assert.ok(THAKSA_POSITIONS.includes(b.dayLordRole));
  assert.ok(THAKSA_POSITIONS.includes(b.currentWatchRole));
});

test("wanPhraKind + lunarMonthLabel: ครอบทุกชนิดในช่วง 120 วัน และ key อยู่ในชุดที่ content รองรับ", () => {
  const kinds = new Set();
  for (let i = 0; i < 120; i++) {
    const d = new Date(Date.UTC(2026, 0, 1) + i * 86400000);
    const lunar = thaiLunarDate(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
    const kind = wanPhraKind(lunar);
    assert.equal(kind !== null, lunar.pakkhaganana.isWanPhra, "kind ต้องไม่ null เฉพาะวันพระ");
    if (kind !== null) {
      assert.ok(["khuen8", "khuen14-15", "raem8", "raem14-15"].includes(kind), kind);
      kinds.add(kind);
    }
  }
  assert.equal(kinds.size, 4, "120 วันต้องเจอวันพระครบทั้ง 4 ชนิด");

  assert.equal(lunarMonthLabel(1), "เดือนอ้าย");
  assert.equal(lunarMonthLabel(2), "เดือนยี่");
  assert.equal(lunarMonthLabel(8), "เดือน 8");
  assert.equal(lunarMonthLabel(88), "เดือน 8 หลัง");
});

test("ฤกษ์บน: จุดยืนยันภายนอก 2026-08-08 กรุงเทพฯ — จันทร์ย้ายโรหิณี→มฤคศิระ ~18:21 (Drik Panchang + Prokerala, Lahiri — ดู docs/research/thai-ruek-2026-08-08.md)", () => {
  const sys = getSystem("thai-lakhana");
  const userData = {
    birthDate: "1990-05-15", birthTime: "08:30",
    birthPlace: { lat: 13.7563, lon: 100.5018 }, utcOffsetHours: 7,
  };
  const ruekAt = (t) => sys.compute(userData, { Astronomy, now: new Date(t) }).daily.ruek;
  const before = ruekAt("2026-08-08T18:10:00+07:00");
  assert.equal(before.nakshatra, "โรหิณี");
  assert.equal(before.ruekName, "ภูมิปาโลฤกษ์");
  const after = ruekAt("2026-08-08T18:30:00+07:00");
  assert.equal(after.nakshatra, "มฤคศิระ");
  assert.equal(after.ruekName, "เทศาตรีฤกษ์");
});

test("วันโหราศาสตร์ระบบอัฐเคราะห์: ตัด 06:00 + พุธกลางคืน = ราหู (R1+R3 ยืนยันอิสระ — docs/research/thai-thaksa-2026-08-08.md)", () => {
  const sys = getSystem("thai-lakhana");
  const base = { birthPlace: { lat: 13.7563, lon: 100.5018 }, utcOffsetHours: 7 };

  // 1990-05-16 เป็นวันพุธ: กลางวัน = พุธ, หลัง 18:00 = ราหู, เช้ามืดวันพฤหัส (ก่อน 06:00) = ราหู
  const wedDay = sys.compute({ ...base, birthDate: "1990-05-16", birthTime: "10:00" }, { Astronomy });
  assert.equal(wedDay.dayLord, "พุธ");
  const wedNight = sys.compute({ ...base, birthDate: "1990-05-16", birthTime: "20:00" }, { Astronomy });
  assert.equal(wedNight.dayLord, "ราหู");
  const thuPreDawn = sys.compute({ ...base, birthDate: "1990-05-17", birthTime: "03:00" }, { Astronomy });
  assert.equal(thuPreDawn.dayLord, "ราหู");

  // ตัวอย่างจากตำราที่ R1 ยก: คนวันราหู กาลกิณีต้องเป็นพฤหัสบดี (ไม่ใช่อังคารแบบวงพุธ)
  assert.equal(wedNight.kalakiniPlanet, "พฤหัสบดี");
  assert.equal(wedNight.thaksaRole["ราหู"], "บริวาร");
  const wedDayKalakini = sys.compute({ ...base, birthDate: "1990-05-16", birthTime: "10:00" }, { Astronomy });
  assert.notEqual(wedDayKalakini.kalakiniPlanet, wedNight.kalakiniPlanet, "วงพุธกับวงราหูต้องคนละวง");

  // เกิดเช้ามืดวันอื่น (ไม่ใช่พฤหัส) = เจ้าวันของวันก่อนหน้า: 1990-05-15 อังคาร 03:00 → จันทร์
  const tuePreDawn = sys.compute({ ...base, birthDate: "1990-05-15", birthTime: "03:00" }, { Astronomy });
  assert.equal(tuePreDawn.dayLord, "จันทร์");

  // ฝั่ง daily: 05:00 เช้ามืดวันอาทิตย์ 2026-08-02 → วันโหราศาสตร์ = เสาร์
  const user = { ...base, birthDate: "1990-05-15", birthTime: "08:30" };
  const preDawnDaily = sys.compute(user, { Astronomy, now: new Date("2026-08-02T05:00:00+07:00") }).daily;
  assert.equal(preDawnDaily.dayLord, "เสาร์");
  // แต่วันจันทรคติยังเป็นของวันปฏิทิน 2026-08-02 (ระบบวันพระตัดตามปฏิทิน — จงใจ)
  assert.equal(preDawnDaily.lunar.chulasakarat.dayInPhase, 4);
  // daily วันพุธ 20:00 → เจ้าวันวันนี้ = ราหู แต่ยามยังเป็นระบบ 7 ดาวของวันพุธ (เลขวัน 4)
  const wedNightDaily = sys.compute(user, { Astronomy, now: new Date("2026-08-05T20:00:00+07:00") }).daily;
  assert.equal(wedNightDaily.dayLord, "ราหู");
  assert.equal(wedNightDaily.currentWatch.planet, yamPlanet(4, 1, true)); // 19:30-21:00 = ยามคืนช่วงที่ 2
  assert.equal(wedNightDaily.thaksaBridge.dayLordRole, sys.compute(user, { Astronomy }).thaksaRole["ราหู"]);
});
