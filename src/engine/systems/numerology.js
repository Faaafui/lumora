// เลขศาสตร์ — สองศาสตร์ย่อยที่ต้องแยกกันชัดเจน อย่าปนกัน:
//   1. เลขศาสตร์ทั่วไป (วันเกิด + ชื่อเต็ม) — สูตรพีทาโกรัสมีมาตรฐานสาธารณะชัดเจน คำนวณได้เลย
//   2. เบอร์มงคล (วิเคราะห์เบอร์โทรศัพท์) — คนละระบบ คนละสูตร ยังไม่คำนวณจริงในไฟล์นี้
//      เพราะรอผลรีเสิร์ชเจาะลึกที่ docs/research/deep-dive-2026-08-07.md ก่อน (แต่ละสำนักไทย
//      อาจใช้ตารางค่าตัวเลขไม่ตรงกัน ต้องเลือกสำนักอ้างอิงก่อนเขียนโค้ด ห้ามเดาเอง)
//
// สถานะ (2026-08-07): stub ทั้งคู่ — birthNumerology มีสูตรให้คำนวณได้จริงแล้ว (คณิตศาสตร์ล้วน
// ไม่ต้องพึ่งไลบรารีภายนอก) แต่ยังไม่ผูกกับเนื้อหาคำทำนาย, phoneLuck ยังไม่ implement เลย

import { registerSystem } from "../registry.js";
import { PAIR_TO_CLASS, CLASSES, PAIR_TO_TAG, TAGS, UNCLASSIFIED_PAIRS } from "../../../content/phone-luck.js";
import { romanizeFullName } from "../../lib/rtgs.js";

const PYTHAGOREAN_MAP = {
  a: 1, b: 2, c: 3, d: 4, e: 5, f: 6, g: 7, h: 8, i: 9,
  j: 1, k: 2, l: 3, m: 4, n: 5, o: 6, p: 7, q: 8, r: 9,
  s: 1, t: 2, u: 3, v: 4, w: 5, x: 6, y: 7, z: 8,
};
const MASTER_NUMBERS = new Set([11, 22, 33]);

/** บวกเลขจนเหลือหลักเดียว เว้นแต่เจอ master number (11/22/33) ระหว่างทางให้หยุด */
function digitalRoot(n) {
  while (n > 9 && !MASTER_NUMBERS.has(n)) {
    n = String(n).split("").reduce((a, d) => a + Number(d), 0);
  }
  return n;
}

/** Life Path number จากวันเกิด (YYYY-MM-DD) — วิธี "แยกเดือน/วัน/ปีแล้วบวก" ตามแหล่งส่วนใหญ่
 *  (numerology.com/Decoz — ผู้ใช้เคาะ 2026-08-09 หลังผลรีเสิร์ชพบสองสำนักให้ผลต่างกันจริง
 *  ดู docs/research/numerology-meanings-2026-08-09.md หัวข้อ 4 — วิธีบวกทุกหลักรวดถูกสำนักหลัก
 *  วิจารณ์ว่าสร้าง master number ปลอม/ทำ master number หาย):
 *  ลดทอนเดือน วัน ปี แยกกันก่อน (คง master 11/22/33 ระหว่างทาง) แล้วบวกสามค่า ลดทอนรอบสุดท้าย */
function lifePathNumber(birthDateISO) {
  const [y, m, d] = birthDateISO.split("-").map(Number);
  // digitalRoot กับค่าดิบของแต่ละส่วนตรง ๆ — เดือน 11 และวันที่ 11/22 ต้องคงเป็น master ไว้
  return digitalRoot(digitalRoot(m) + digitalRoot(d) + digitalRoot(y));
}

/** Expression/Destiny number จากชื่อเต็ม (อักษรโรมัน) — สูตรพีทาโกรัสมาตรฐาน */
function expressionNumber(fullNameRomanized) {
  const sum = fullNameRomanized
    .toLowerCase()
    .replace(/[^a-z]/g, "") // ตัดช่องว่าง/อักขระอื่นทิ้ง เหลือแค่ตัวอักษรที่มีค่าในตาราง
    .split("")
    .reduce((a, ch) => a + (PYTHAGOREAN_MAP[ch] ?? 0), 0);
  return digitalRoot(sum);
}

registerSystem({
  id: "birth-numerology",
  nameTh: "เลขศาสตร์ (วันเกิด+ชื่อ)",
  requiredInputs: ["birthDate", "fullNameThai"],
  status: "engine พร้อมใช้ — romanize ชื่อไทยเป็น RTGS อัตโนมัติแล้ว (src/lib/rtgs.js ทดสอบผ่านตัวอย่างทางการ 101/101 ใน npm test) แล้วคำนวณ life path/expression number ต่อ **แต่ RTGS converter เองยังมี known limitation** (การันต์หลายตัวติดกัน, การแบ่งพยางค์คำยืมบาลี-สันสกฤตแบบ ธนพล) ที่อาจทำให้บางชื่อ romanize ไม่ตรงกับที่คนอ่านจริง ต้องแจ้งผู้ใช้ให้เห็นค่าที่ romanize ออกมาก่อนคำนวณจริง — เนื้อหาคำทำนายมีครบ 24 ช่องแล้วที่ content/numerology.js (เลข 1-9 + 11/22/33 × lifePath/expression) ผ่านตรวจทานรอบ 2 เมื่อ 2026-08-10 (อิง docs/research/numerology-meanings-2026-08-09.md) พร้อมผูก UI",

  /** @param {object} userData
   *  @param {string} userData.birthDate  YYYY-MM-DD
   *  @param {string} userData.fullNameThai  ชื่อเต็มภาษาไทย (จะ romanize เป็น RTGS ให้อัตโนมัติ) */
  compute(userData) {
    const romanized = romanizeFullName(userData.fullNameThai);
    if (!romanized || expressionNumber(romanized) === 0)
      throw new Error("birth-numerology: แปลงชื่อเป็นอักษรโรมันไม่ได้ — ตรวจว่าเป็นชื่อภาษาไทย");
    return {
      lifePath: lifePathNumber(userData.birthDate),
      expression: expressionNumber(romanized),
      romanizedName: romanized, // โชว์ให้ผู้ใช้เห็นว่า romanize ออกมาเป็นอะไร เผื่อไม่ตรงกับที่คุ้นเคย
    };
  },
});

registerSystem({
  id: "phone-luck",
  nameTh: "เบอร์มงคล",
  requiredInputs: ["phoneNumber"],
  status: "engine พร้อมใช้ — ยึดสำนัก berded.in.th สำนักเดียว (มติผู้ใช้ 2026-08-11) ทั้งวิธีจับคู่และตารางคู่เลข ครอบคลุมครบ 100/100 คู่ ไม่มี unclassified แล้ว (ดู docs/research/phone-luck-berded-2026-08-11.md) — คะแนน 0-100 เป็นสัดส่วนคู่มงคลที่ LUMORA แปลงเอง ต้นฉบับไม่มีระบบคะแนน / ยังไม่มีคำอธิบายรายคู่ครบทั้ง 100 คู่",

  /** @param {object} userData
   *  @param {string} userData.phoneNumber ตัวเลขเบอร์โทร (มี/ไม่มีขีดก็ได้ ฟังก์ชันตัด non-digit ออกเอง) */
  compute(userData) {
    const allDigits = userData.phoneNumber.replace(/\D/g, "");
    if (allDigits.length < 8) throw new Error("phone-luck: ต้องการเบอร์โทรอย่างน้อย 8 หลัก");

    // จับคู่ **แบบซ้อนกัน** ทุกคู่ที่ติดกัน ทั้งเบอร์ (0863571429 → 08,86,63,35,57,71,14,42,29 = 9 คู่)
    // แก้ 2026-08-11: เดิมจับคู่แบบไม่ซ้อนจากเลขท้าย 8 หลัก (→ 49,93,51,92) ซึ่งทำคู่เลขตกหล่นไป 5 คู่
    // จนคะแนนเพี้ยนจากทุกเว็บอ้างอิง — วิธีซ้อนกันคือวิธีที่เว็บทำนายเบอร์ใช้จริง
    // (ยืนยันจาก supernumber.co.th ที่แจกแจงคู่ 99/93/35/51/19/92 ของเบอร์ทดสอบเดียวกัน)
    const digits = allDigits;
    const pairs = [];
    for (let i = 0; i + 2 <= digits.length; i++) pairs.push(digits.slice(i, i + 2));

    const detailed = pairs.map((p) => ({
      pair: p,
      cls: PAIR_TO_CLASS[p] ?? null,          // "good" | "caution"
      clsInfo: PAIR_TO_CLASS[p] ? CLASSES[PAIR_TO_CLASS[p]] : null,
      tag: PAIR_TO_TAG[p] ?? null,            // ชั้นความหมายเสริม (คู่ทรัพย์/คู่เงินก้อนโต/คู่โกยทรัพย์)
      tagInfo: PAIR_TO_TAG[p] ? TAGS[PAIR_TO_TAG[p]] : null,
      unclassified: UNCLASSIFIED_PAIRS.includes(p),
    }));

    // คะแนนรวม 0-100 = สัดส่วนคู่มงคลต่อคู่ทั้งหมด — **การแปลงของ LUMORA เอง**
    // สำนัก berded ไม่มีระบบให้คะแนนเป็นตัวเลข มีแค่การแบ่งคู่ดี/คู่ควรระวัง
    // UI ต้องติดป้ายบอกเสมอว่าเป็นการแปลง ไม่ใช่เกณฑ์จากต้นฉบับ
    // ทุกคู่ถ่วงน้ำหนักเท่ากัน แม้ต้นฉบับจะบอกว่าเลขท้ายสำคัญกว่า เพราะไม่ได้ให้สูตรถ่วงน้ำหนักไว้
    const scored = detailed.filter((p) => p.cls);
    const goodCount = scored.filter((p) => p.cls === "good").length;
    const score = scored.length ? Math.round((100 * goodCount) / scored.length) : null;

    return {
      pairs: detailed,
      score,               // 0-100 หรือ null
      scoredPairs: scored.length,
      goodPairs: goodCount,
      cautionPairs: scored.length - goodCount,
      digitSum: [...allDigits].reduce((a, c) => a + Number(c), 0), // ผลรวมทั้งเบอร์ (แสดงเป็นข้อมูล — v1 ยังไม่มีตารางความหมายรายผลรวม)
      digits: allDigits,
    };
  },
});
