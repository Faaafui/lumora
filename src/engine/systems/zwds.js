// จีน Zi Wei Dou Shu (紫微斗數) — ใช้ไลบรารี iztro (MIT license, SylarLong/iztro)
// วางไว้ที่ vendor/iztro.bundle.js (bundle ด้วย esbuild จาก node_modules/iztro ให้เป็นไฟล์เดียว
// ไม่ต้องพึ่ง CDN ตอนรัน — รัน `npm run build:vendor` ใหม่ทุกครั้งที่อัปเดตเวอร์ชัน iztro)
//
// สถานะ (2026-08-07): ทำ PoC จริงแล้วว่า import + เรียกใช้งานได้ (ดู docs/research/deep-dive-2026-08-07.md
// ข้อ 1) — engine ชั้นนี้ดึงข้อมูลดิบจาก iztro ได้แล้ว แต่**ยังไม่มีเนื้อหาคำทำนาย** สำหรับ 14 ดาวหลัก
// x 12 วัง x ระดับความสว่างของดาว (庙旺得利平不陷) ต้องรอเขียนเก่ง+ตรวจทานทำเป็นก้อนแยก งานเขียน
// ก้อนนี้ใหญ่กว่าตอนทำไทย/ทาโรต์มาก เพราะ combination เยอะกว่า

import iztroBundle from "../../../vendor/iztro.bundle.js";

const { astro } = iztroBundle;

// TIME_RANGE ของ iztro: 13 ช่วงเวลา (ชั่วยามจีน 12 ยาม แต่ยามชวดถูกแบ่งเป็นต้นคืน/ปลายคืน
// คร่อมเที่ยงคืน จึงนับเป็น 2 ช่อง index 0 และ 12) — ค่าขอบเขตหน่วยเป็นนาทีนับจาก 00:00
const TIME_INDEX_BOUNDARIES_MIN = [0, 60, 180, 300, 420, 540, 660, 780, 900, 1020, 1140, 1260, 1380, 1440];

/** แปลง "HH:MM" เป็น timeIndex 0-12 ที่ iztro ต้องการ */
function timeToShichenIndex(hhmm) {
  const [hh, mm] = hhmm.split(":").map(Number);
  const minutes = hh * 60 + mm;
  for (let i = 0; i < TIME_INDEX_BOUNDARIES_MIN.length - 1; i++) {
    if (minutes >= TIME_INDEX_BOUNDARIES_MIN[i] && minutes < TIME_INDEX_BOUNDARIES_MIN[i + 1]) return i;
  }
  return 12; // 23:00-24:00 กันพลาด
}

import { registerSystem } from "../registry.js";

// ── key contract สำหรับชั้นเนื้อหา (ยันกับ i18n ของ iztro โดยตรง + smoke test 2026-08-09
//    + สำรวจ 3,360 ดวง 2026-08-10 — ดู docs/research/zwds-stars-palaces-2026-08-09.md ตาราง 1.1-1.3
//    และ docs/research/zwds-engine-survey-2026-08-10.md) — lookup ต้อง exact match เท่านั้น
//    ห้ามใช้ includes() (ชื่อดาวรอง/ดวงจรต่างกันแค่ suffix และ 'general' ชนกันสองตาราง)
export const ZWDS_STAR_KEYS = [
  "emperor", "advisor", "sun", "general", "fortunate", "judge", "empress",
  "moon", "wolf", "advocator", "minister", "sage", "marshal", "rebel",
]; // 14 ดาวหลัก (紫微 天機 太陽 武曲 天同 廉貞 天府 太陰 貪狼 巨門 天相 天梁 七殺 破軍)
export const ZWDS_PALACE_KEYS = [
  "soul", "siblings", "spouse", "children", "wealth", "health",
  "surface", "friends", "career", "property", "spirit", "parents",
]; // 12 วัง (surface = 遷移 เดินทาง/โลกภายนอก ไม่ใช่รูปลักษณ์ / spirit = 福德 / health = 疾厄)
export const ZWDS_MINOR_KEYS = [
  "aide", "artist", "assistant", "driven", "fickle", "helper", "horse",
  "ideologue", "impulsive", "money", "officer", "scholar", "spark", "tangled",
]; // ดาวรอง 14 (ตาม minorStars ที่ engine ส่งออกจริง)

registerSystem({
  id: "zi-wei-dou-shu",
  nameTh: "จีน จื่อเวยโต่วซู่ (Zi Wei Dou Shu)",
  requiredInputs: ["birthDate", "birthTime", "gender"],
  status: "engine ready (PoC ผ่านจริงด้วย iztro) — รอเนื้อหาคำทำนาย 14 ดาว x 12 วัง จากเขียนเก่ง+ตรวจทาน (งานเขียนก้อนใหญ่)",

  /**
   * @param {object} userData
   * @param {string} userData.birthDate  YYYY-MM-DD (สุริยคติ/ปฏิทินสากล — iztro แปลงเป็นจันทรคติจีนเอง)
   * @param {string} userData.birthTime  HH:MM 24 ชม.
   * @param {"male"|"female"} userData.gender
   */
  compute(userData) {
    // ── ฐานเวลา: มติผู้ใช้ 2026-08-10 (หลังรีเสิร์ช R-ZW2 สองรอบ — docs/research/zwds-time-basis-2026-08-10.md) ──
    // 1) ใช้เวลานาฬิกาท้องถิ่นตรง ๆ ไม่แปลงเป็นเวลาสุริยะจริง — เป็นการเลือกโดยตั้งใจ (ค่ายที่มีสำนักหนุนจริง
    //    ตรงกับ iztro/เว็บตั้งดวงฟรีคลาสสิก) ไม่ใช่ default ที่ไม่มีใครพิจารณา / UI ต้องมีป้ายบอกระบบ (แบบป้ายลาหิรีของศาสตร์ไทย)
    // 2) คนเกิด 23:00-24:00 (晚子時) นับเป็นวันถัดไปเสมอ (ธรรมเนียม 子初換日) — normalize ฝั่งเราด้วยการส่ง
    //    (วันถัดไป, ยามแรก) แทน (วันเดิม, index 12): ผลเหมือน dayDivide:'forward' ของ iztro ทุกวันปกติ (ยัน 2,078/2,191 วัน)
    //    และตัดความลักลั่นวันสิ้นเดือนจันทรคติ/ครึ่งหลังอธิกมาสที่ iztro เลื่อนวันแต่ไม่ทดเดือน (เอกสารข้อ 2.5)
    let dateStr = userData.birthDate;
    let timeIndex = timeToShichenIndex(userData.birthTime);
    if (timeIndex === 12) {
      const d = new Date(dateStr + "T00:00:00Z");
      d.setUTCDate(d.getUTCDate() + 1);
      dateStr = d.toISOString().slice(0, 10);
      timeIndex = 0;
    }
    // ล็อกพฤติกรรมแบ่งวันของ iztro ให้ชัด กันไลบรารีเปลี่ยน default เงียบ ๆ ในเวอร์ชันหน้า
    // (หลัง normalize ข้างบน index 12 จะไม่ถูกส่งแล้ว แต่ล็อกไว้เป็นเข็มขัดนิรภัยอีกชั้น)
    astro.config({ dayDivide: "forward" });
    const astrolabe = astro.bySolar(dateStr, timeIndex, userData.gender, true, "en-US");
    return {
      sign: astrolabe.sign,
      zodiac: astrolabe.zodiac,
      fourPillars: astrolabe.chineseDate,
      soulPalaceIndex: astrolabe.earthlyBranchOfSoulPalace,
      palaces: astrolabe.palaces.map((p) => ({
        name: p.name,
        majorStars: p.majorStars.map((s) => s.name),
        minorStars: p.minorStars.map((s) => s.name),
        isEmpty: p.majorStars.length === 0, // วังว่าง (空宮) — เนื้อหามีช่องรองรับรายวัง (มติผู้ใช้: ไม่ใช้กฎยืมดาว)
        isBodyPalace: p.isBodyPalace === true, // 身宮ดิบ — v1 ยังไม่แสดง เก็บไว้กัน v1.5 รื้อ engine
        // ข้อมูลดิบเผื่ออนาคต (v1 ไม่ใช้ ไม่มีเนื้อหา): ระดับสว่าง 廟旺 + สี่ฮว่า 四化 รายดาวหลัก
        majorStarsRaw: p.majorStars.map((s) => ({ name: s.name, brightness: s.brightness ?? null, mutagen: s.mutagen ?? null })),
      })),
    };
    // หน้าที่ของชั้นเนื้อหา (ยังไม่มีไฟล์): เอา palaces[].name + majorStars มา lookup ข้อความ
    // คำทำนายที่เขียนเก่งเขียนไว้ล่วงหน้า — ห้าม compute() คืนข้อความเอง (กฎเดียวกับทุกศาสตร์ใน LUMORA)
  },
});
