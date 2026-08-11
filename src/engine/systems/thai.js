// โหราศาสตร์ไทย — ลัคนา (ascendant) + ทักษา (แนวทางเดียวกับที่แกะจากการวิเคราะห์เว็บ Ferryman
// แต่เขียนสูตรเองใหม่ทั้งหมด ไม่ได้คัดลอกโค้ดของเขา — สูตรดาราศาสตร์ที่ใช้ (oblique ascension,
// ayanamsa) เป็นสูตรมาตรฐานสากลที่มีอยู่ในตำราดาราศาสตร์ทั่วไป ไม่ใช่ของเฉพาะเว็บใดเว็บหนึ่ง)
//
// ระบบ: นิรายนะ (sidereal), Lahiri ayanamsa, ภพจักรแบบ whole-sign (ราศีที่ลัคนาอยู่ = ภพ 1)
//
// **สถานะการตรวจสอบความแม่นยำ (อัปเดต 2026-08-08)**: ตรวจผ่านครบทั้ง 3 ชั้น
// (ดู docs/research/lagna-engine-comparison-2026-08-08.md): (1) tropical ascendant ตรง astro-seek
// 0-1 ฟิลิปดาทั้ง 4 ดวงทดสอบ (2) ayanamsa (สูตรประมาณเชิงเส้น ไม่ใช่ตาราง Swiss Ephemeris เต็มรูป)
// คลาดจาก SwissEph Lahiri 14-36″ ซึ่งอยู่ในย่านเดียวกับที่ reference ต่างกันเอง, ราศีลัคนาตรง 4/4
// (3) payakorn.com หน้าลาหิรี ดวง T1 ตรงระดับลิปดา (กรกฎ 4°59′ vs engine 5.00°)
// — **ผู้ใช้เคาะแล้ว (2026-08-08): LUMORA ยึดนิรายนะ-ลาหิรีเป็นมาตรฐานเดียว ห้ามผสมสุริยยาตร์
// และ UI ต้องระบุบนเว็บชัดเจนว่าใช้ระบบนี้** (สองระบบต่างกันมาก — วัดจริงลัคนาต่าง 22°48′,
// จันทร์/เสาร์อยู่คนละราศี)

import { registerSystem } from "../registry.js";
import { thaiLunarDate } from "../../lib/thai-lunar.js";

const D = 180 / Math.PI;
const R = Math.PI / 180;
const norm360 = (x) => ((x % 360) + 360) % 360;

// 12 ราศี — ข้อเท็จจริงทางโหราศาสตร์มาตรฐาน (สากล/เวท) ไม่ใช่เนื้อหาที่ต้องเขียนเอง
export const RASI = ["เมษ", "พฤษภ", "เมถุน", "กรกฎ", "สิงห์", "กันย์",
  "ตุลย์", "พิจิก", "ธนู", "มังกร", "กุมภ์", "มีน"];

// เจ้าเรือน (เกษตร) แบบคลาสสิก — ราศี index -> ชื่อดาว (ใช้ชื่อดาวแบบไทย)
const RULER = ["อังคาร", "ศุกร์", "พุธ", "จันทร์", "อาทิตย์", "พุธ",
  "ศุกร์", "อังคาร", "พฤหัสบดี", "เสาร์", "เสาร์", "พฤหัสบดี"];

// ทักษา — ลำดับวงล้อตามแผนภูมิทักษา 8 ทิศ อ่านเวียนขวาจากทิศอีสาน (อีสาน→บูรพา→อาคเนย์→ทักษิณ→
// หรดี→ประจิม→พายัพ→อุดร) — ยืนยันหลายแหล่งอิสระ + ตรวจเชิงคณิตกับตารางอักษรกาลกิณี 8/8 วัน
// (ดู docs/research/thai-thaksa-2026-08-08.md — คอมเมนต์เดิมอ้าง "คาถา อา จ อ พ ส พฤ ร ศ" ซึ่งหาที่มาไม่เจอ)
// export เป็น key contract ของ content ไทย (docs/thai-content-spec.md หัวข้อ 2) — ตัวสะกดต้องตรงกันทุกไฟล์
export const THAKSA_WHEEL = ["อาทิตย์", "จันทร์", "อังคาร", "พุธ", "เสาร์", "พฤหัสบดี", "ราหู", "ศุกร์"];
export const THAKSA_POSITIONS = ["บริวาร", "อายุ", "เดช", "ศรี", "มูละ", "อุตสาหะ", "มนตรี", "กาลกิณี"];
const DAY_LORD_BY_WEEKDAY = ["อาทิตย์", "จันทร์", "อังคาร", "พุธ", "พฤหัสบดี", "ศุกร์", "เสาร์"]; // JS getDay(): 0=อาทิตย์

/** วันทางโหราศาสตร์ไทย (ระบบอัฐเคราะห์ 8 วัน) จากเวลาท้องถิ่น — กฎตามตำรา ยืนยัน R1+R3 อิสระตรงกัน
 *  (docs/research/thai-thaksa-2026-08-08.md + thai-yam-meanings-2026-08-08.md):
 *  - จุดตัดวัน 06:00 ไม่ใช่เที่ยงคืน: 00:00-05:59 นับเป็นวันก่อนหน้า (ไม่มีแหล่งไหนบอกเที่ยงคืนเลย)
 *  - เกิด/เวลาปัจจุบันตรงพุธภาคกลางคืน (18:00-05:59) = วันราหู
 *  - ยาม ๘ เป็นคนละระบบ (7 ดาวไม่มีราหู) จึงคืน dayNumber 1-7 ของวันโหราศาสตร์แยกไว้ให้ยามใช้
 *  @param {Date} local Date ที่บวก utc offset แล้ว (อ่านค่าด้วย getUTC*) */
function astroDay(local) {
  const h = local.getUTCHours();
  const shifted = h < 6 ? new Date(local.getTime() - 24 * 3600000) : local;
  const wd = shifted.getUTCDay();
  const isNightPart = h >= 18 || h < 6;
  return {
    weekday: wd, // 0=อาทิตย์ ... 6=เสาร์ (วันโหราศาสตร์ ไม่ใช่วันปฏิทิน)
    dayNumber: wd + 1, // เลขวัน 1-7 สำหรับสูตรยาม
    dayLord7: DAY_LORD_BY_WEEKDAY[wd],
    dayLord8: wd === 3 && isNightPart ? "ราหู" : DAY_LORD_BY_WEEKDAY[wd],
  };
}

/** เจ้าวันเกิด -> ตำแหน่งในวงทักษาของแต่ละดาว (สำหรับหาว่าดาวไหนคือ "กาลกิณี" ของคนคนนี้) */
function buildThaksaWheel(dayLord) {
  const start = THAKSA_WHEEL.indexOf(dayLord);
  const role = {};
  for (let i = 0; i < 8; i++) role[THAKSA_WHEEL[(start + i) % 8]] = THAKSA_POSITIONS[i];
  return role;
}

/** Lahiri ayanamsa แบบประมาณเชิงเส้น จาก precession constant มาตรฐาน (~50.29″/ปี)
 *  อิงค่าที่ยอมรับกันทั่วไปว่า ณ J2000.0 (1 ม.ค. 2000) ayanamsa ≈ 23°51′ — ไม่ใช่ตารางแม่นยำสูง
 *  จาก Swiss Ephemeris โดยตรง (ดูคำเตือนหัวไฟล์) */
function ayanamsaApprox(jd) {
  const T = (jd - 2451545.0) / 365.25; // ปีนับจาก J2000.0
  const baseDeg = 23 + 51 / 60;
  const rateDegPerYear = 50.29 / 3600;
  return baseDeg + rateDegPerYear * T;
}

const jdFromDate = (date) => date.getTime() / 86400000 + 2440587.5;

/** มุมเอียงเฉลี่ยของสุริยวิถี (mean obliquity), สูตรมาตรฐาน IAU */
function meanObliquity(jd) {
  const T = (jd - 2451545.0) / 36525;
  return 23.4392911 - 0.0130042 * T;
}

/**
 * ลัคนา (sidereal ascendant) ด้วยวิธี true oblique ascension
 * @param {object} Astronomy  instance ของ astronomy-engine (รับเข้ามาแทนที่จะ import ตรง เพราะ
 *   ฝั่งเบราว์เซอร์โหลดผ่าน <script> เป็น global, ฝั่งทดสอบ Node โหลดผ่าน vm sandbox)
 * @param {Date} utDate  เวลาเกิดแปลงเป็น UTC แล้ว
 * @param {number} lat   องศาละติจูด (เหนือ = บวก)
 * @param {number} lon   องศาลองจิจูด (ตะวันออก = บวก)
 */
export function ascendant(Astronomy, utDate, lat, lon) {
  const t = Astronomy.MakeTime(utDate);
  const jd = jdFromDate(utDate);
  const gst = Astronomy.SiderealTime(t); // ชั่วโมง
  const ramc = norm360((gst + lon / 15) * 15); // RAMC เป็นองศา
  const eps = meanObliquity(jd) * R;

  const y = Math.cos(ramc * R);
  const x = -(Math.sin(ramc * R) * Math.cos(eps) + Math.tan(lat * R) * Math.sin(eps));
  const tropicalAsc = norm360(Math.atan2(y, x) * D);

  const ayan = ayanamsaApprox(jd);
  const siderealAsc = norm360(tropicalAsc - ayan);
  const rasiIndex = Math.floor(siderealAsc / 30);

  return {
    tropicalLongitude: +tropicalAsc.toFixed(4),
    siderealLongitude: +siderealAsc.toFixed(4),
    ayanamsaUsed: +ayan.toFixed(4),
    rasiIndex,
    rasi: RASI[rasiIndex],
    lord: RULER[rasiIndex],
    degreesIntoSign: +(siderealAsc % 30).toFixed(4),
  };
}

// ── ฤกษ์ (จากนักษัตรของดวงจันทร์) ──────────────────────────────────────────
// 27 นักษัตร — ข้อเท็จจริงทางโหราศาสตร์เวท/ไทยมาตรฐาน (ไม่ใช่เนื้อหาที่ต้องเขียนเอง)
export const NAKSHATRA = [
  "อัศวินี", "ภรณี", "กฤติกา", "โรหิณี", "มฤคศิระ", "อารทรา", "ปุนัพสุ", "ปุษยะ", "อาศเลษา",
  "มฆา", "บุรพผลคุนี", "อุตรผลคุนี", "หัสตะ", "จิตรา", "สวาติ", "วิศาขา", "อนุราธา", "เชษฐา",
  "มูลา", "บุรพาษาฒ", "อุตราษาฒ", "ศรวณะ", "ธนิษฐา", "ศตภิษัช", "บุรพภัทรบท", "อุตรภัทรบท", "เรวดี",
];
// 9 ฤกษ์ — ชื่อดั้งเดิมของโหราศาสตร์ไทย (นักษัตร 27 หมู่ วนเป็น 9 ฤกษ์ x 3 รอบ: ฤกษ์ = นักษัตร mod 9)
export const RUEK_NAMES = [
  "ทลิทโทฤกษ์", "มหัทธโนฤกษ์", "โจโรฤกษ์", "ภูมิปาโลฤกษ์", "เทศาตรีฤกษ์",
  "เทวีฤกษ์", "เพชฌฆาตฤกษ์", "ราชาฤกษ์", "สมโณฤกษ์",
];

/** ฤกษ์ของดวงจันทร์ ณ ขณะหนึ่ง จากลองจิจูดสุริยวิถีแบบ sidereal ของดวงจันทร์ */
export function ruekFromMoonLongitude(moonSiderealLon) {
  const span = 360 / 27;
  const nakshatraIndex = Math.floor(norm360(moonSiderealLon) / span);
  return {
    nakshatraIndex,
    nakshatra: NAKSHATRA[nakshatraIndex],
    ruekId: (nakshatraIndex % 9) + 1,
    ruekName: RUEK_NAMES[nakshatraIndex % 9],
  };
}

/** ตำแหน่ง sidereal ของดวงจันทร์ ณ เวลาหนึ่ง (UT) */
function moonSiderealLongitude(Astronomy, utDate) {
  const t = Astronomy.MakeTime(utDate);
  const jd = jdFromDate(utDate);
  const tropicalLon = Astronomy.EclipticGeoMoon(t).lon;
  return norm360(tropicalLon - ayanamsaApprox(jd));
}

// ── ยาม ๘ (ยามอัฐกาล) — แปดยามกลางวัน แปดยามกลางคืน ───────────────────────
// กฎตามตำรา ยืนยัน 3 สายอิสระตรงกันหมด (สายเลข 7 ตัว / สำนักโหราศาสตร์ไทยพัฒนา / สายพรหมชาติ
// — ดู docs/research/thai-lagna-yam-verification-2026-08-08.md ส่วนที่ 2):
// - ใช้ดาว 7 ดวง **ไม่มีราหู** หมุนใน 8 ช่อง → ยามที่ 8 ซ้ำกับยามที่ 1 เสมอ
// - กลางวันและกลางคืน **เริ่มที่เจ้าวันเหมือนกันทั้งคู่** ต่างที่จังหวะก้าว: กลางวัน +5, กลางคืน +4
//   (บนเลขวัน 1-7: 1=อาทิตย์ ... 7=เสาร์, เกิน 7 ลบ 7)
// - ยามละ 1 ชม. 30 นาทีตายตัว: กลางวัน 06:00-18:00, กลางคืน 18:00-06:00 ของวันรุ่งขึ้น
//   (ผู้ใช้เคาะ 2026-08-08 ให้ยึดแบบตำราแทนการแบ่งช่วงอาทิตย์ขึ้น-ตกจริงซึ่งไม่มีแหล่งรองรับ)
export const YAM_PLANETS = ["อาทิตย์", "จันทร์", "อังคาร", "พุธ", "พฤหัสบดี", "ศุกร์", "เสาร์"]; // index+1 = เลขวัน
const YAM_STEP_DAY = 5;
const YAM_STEP_NIGHT = 4;
const YAM_MS = 90 * 60000; // 1 ชม. 30 นาที

/** ดาวประจำยามที่ i (0-7) ของภาคกลางวัน/กลางคืน เมื่อเจ้าวันคือเลขวัน dayNumber (1-7) */
export function yamPlanet(dayNumber, i, isNight) {
  const step = isNight ? YAM_STEP_NIGHT : YAM_STEP_DAY;
  return YAM_PLANETS[(dayNumber - 1 + step * i) % 7];
}

/** แปดยามของภาคหนึ่ง (กลางวันหรือกลางคืน) เริ่มที่เวลา from (UT) ยามละ 90 นาทีตายตัว */
function eightWatches(from, dayNumber, isNight) {
  return Array.from({ length: 8 }, (_, i) => ({
    indexInPhase: i + 1,
    phase: isNight ? "night" : "day",
    start: new Date(from.getTime() + i * YAM_MS),
    end: new Date(from.getTime() + (i + 1) * YAM_MS),
    planet: yamPlanet(dayNumber, i, isNight),
  }));
}

// ── helper ปฏิทินสำหรับ content (key contract — docs/thai-content-spec.md B4/B5) ──────────
/** ชนิดวันพระตามปักขคณนา — null ถ้าวันนั้นไม่ใช่วันพระ
 *  "khuen8" = ขึ้น 8 ค่ำ, "khuen14-15" = วันเพ็ญ/สุดปักข์ข้างขึ้น (ขึ้น 14 ค่ำปักข์ขาด / 15 ค่ำปักข์ถ้วน),
 *  "raem8" = แรม 8 ค่ำ, "raem14-15" = วันดับ/สุดปักข์ข้างแรม (แรม 14 ค่ำปักข์ขาด / 15 ค่ำปักข์ถ้วน)
 *  หมายเหตุ: ปักข์ขาดเกิดได้ทั้งข้างขึ้นและข้างแรม — fuzz 50 ปี (1990-2040) พบขึ้น 14 ค่ำเป็นวันพระ
 *  จริง ~3 ครั้ง/ปี (ดู docs/research/thai-lunar-meanings-2026-08-08.md ประเด็น B4) */
export function wanPhraKind(lunar) {
  const p = lunar.pakkhaganana;
  if (!p.isWanPhra) return null;
  if (p.dayInPhase === 8) return p.phase === "ขึ้น" ? "khuen8" : "raem8";
  return p.phase === "ขึ้น" ? "khuen14-15" : "raem14-15";
}

/** ป้ายเดือนจันทรคติ — เลขเดือนสุริยยาตร์ (88 = เดือน 8 ที่สองของปีอธิกมาส) */
export function lunarMonthLabel(month) {
  if (month === 88) return "เดือน 8 หลัง";
  if (month === 1) return "เดือนอ้าย";
  if (month === 2) return "เดือนยี่";
  return `เดือน ${month}`;
}

/**
 * ชั้นข้อมูลรายวัน (ฤกษ์ + ยาม ๘) ณ เวลาใดเวลาหนึ่ง — คนละส่วนกับดวงเกิดถาวร (lagna/ทักษา)
 * เพราะเปลี่ยนทุกวัน/ทุกชั่วโมง ไม่ใช่คงที่ตลอดชีวิตแบบลัคนา
 * @param {object} Astronomy
 * @param {Date} now  เวลาปัจจุบัน (UT)
 * @param {number} lat  ละติจูดสถานที่ที่ต้องการดูยาม (ใช้สถานที่เกิด หรือสถานที่ปัจจุบันก็ได้)
 * @param {number} lon
 * @param {number} utcOffsetHours
 */
export function dailyLayer(Astronomy, now, lat, lon, utcOffsetHours) {
  const moonLon = moonSiderealLongitude(Astronomy, now);
  const ruek = ruekFromMoonLongitude(moonLon);

  const local = new Date(now.getTime() + utcOffsetHours * 3600000);
  const ad = astroDay(local);
  const dayLord = ad.dayLord8; // ระบบ 8 วัน (พุธกลางคืน = ราหู) — ใช้กับทักษา/ชั้นเชื่อม
  const dayNumber = ad.dayNumber; // เลขวัน 1-7 ของวันโหราศาสตร์ — ใช้กับสูตรยาม (ยามไม่มีราหู)

  // ปฏิทินจันทรคติไทย (ขึ้น/แรม-เดือน-ปีนักษัตร + วันพระ) ของ "วันที่ปฏิทิน" ท้องถิ่น — จงใจไม่ใช้
  // จุดตัด 06:00: วันจันทรคติ/วันพระเป็นระบบนับวันปฏิทินเต็มวัน ไม่แบ่งตามเวลา (ดู src/lib/thai-lunar.js)
  const lunar = thaiLunarDate(local.getUTCFullYear(), local.getUTCMonth() + 1, local.getUTCDate());

  // ยามอิงนาฬิกาท้องถิ่นตายตัวตามตำรา: กลางวัน 06:00-18:00 กลางคืน 18:00-06:00 ของวันรุ่งขึ้น
  // ยึด "วันโหราศาสตร์" (ตัด 06:00) — ช่วงเช้ามืด watches จึงเป็นชุดของเมื่อวานโดยอัตโนมัติ
  // และ now อยู่ในช่วง watches ที่คืนเสมอ
  const effDate = local.getUTCHours() < 6 ? new Date(local.getTime() - 24 * 3600000) : local;
  const sixAmUT = new Date(Date.UTC(
    effDate.getUTCFullYear(), effDate.getUTCMonth(), effDate.getUTCDate(), 6, 0, 0
  ) - utcOffsetHours * 3600000);
  const sixPmUT = new Date(sixAmUT.getTime() + 12 * 3600000);
  const dayWatches = eightWatches(sixAmUT, dayNumber, false);
  const nightWatches = eightWatches(sixPmUT, dayNumber, true);

  const currentWatch =
    [...dayWatches, ...nightWatches].find((w) => now >= w.start && now < w.end) ?? null;

  // อาทิตย์ขึ้น-ตกจริง ยังคำนวณให้เป็นข้อมูลประกอบ (ไม่ได้ใช้กำหนดยามแล้ว) — null ได้ถ้าขั้วโลก
  const obs = new Astronomy.Observer(lat, lon, 0);
  const startUT = new Date(sixAmUT.getTime() - 6 * 3600000); // 00:00 ท้องถิ่น
  const sunrise = Astronomy.SearchRiseSet(Astronomy.Body.Sun, obs, +1, Astronomy.MakeTime(startUT), 2);
  const sunset = Astronomy.SearchRiseSet(Astronomy.Body.Sun, obs, -1, Astronomy.MakeTime(startUT), 2);

  return {
    ruek,
    dayLord,
    lunar,
    wanPhra: wanPhraKind(lunar), // "khuen8" | "khuen15" | "raem8" | "raem14-15" | null
    sunrise: sunrise?.date ?? null,
    sunset: sunset?.date ?? null,
    watches: [...dayWatches, ...nightWatches],
    currentWatch,
  };
}

registerSystem({
  id: "thai-lakhana",
  nameTh: "โหราศาสตร์ไทย (ลัคนา/ทักษา/ฤกษ์/ยาม)",
  requiredInputs: ["birthDate", "birthTime", "birthPlace", "utcOffsetHours"],
  status: "engine ครบทุกส่วนที่วางแผนไว้แล้ว — ลัคนา+ทักษา+ฤกษ์+ยาม๘+ปฏิทินจันทรคติไทย (ขึ้น/แรม+วันพระ) คำนวณได้หมด สถานะการตรวจสอบรายส่วน: ปฏิทินจันทรคติไทย (src/lib/thai-lunar.js) ตรวจกับ myhora.com 1 วัน + internal-consistency 800 วันผ่านหมด, ยาม๘ แก้ให้ตรงตำราแล้ว 2026-08-08 (ยืนยัน 3 สายอิสระ: ดาว 7 ดวงไม่มีราหู เริ่มเจ้าวันทั้งวัน-คืน ก้าว +5/+4 ยามละ 1.5 ชม. — ดู docs/research/thai-lagna-yam-verification-2026-08-08.md), ลัคนาตรวจผ่านครบ 3 ชั้น (tropical/ayanamsa/payakorn ลาหิรี — ดู docs/research/lagna-engine-comparison-2026-08-08.md) ผู้ใช้เคาะยึดนิรายนะ-ลาหิรีเป็นมาตรฐาน 2026-08-08 — ยังไม่มีคำทำนายรายวัน (เนื้อหา ยังไม่ได้เขียนเลยสักคำ)",

  /**
   * @param {object} userData
   * @param {string} userData.birthDate  YYYY-MM-DD (ปฏิทินสากล)
   * @param {string} userData.birthTime  HH:MM (เวลาท้องถิ่นตอนเกิด)
   * @param {number} userData.birthPlace.lat
   * @param {number} userData.birthPlace.lon
   * @param {number} userData.utcOffsetHours  เช่น 7 สำหรับไทย
   * @param {object} ctx
   * @param {object} ctx.Astronomy  instance ของ astronomy-engine ที่โหลดไว้แล้ว (window.Astronomy ในเบราว์เซอร์)
   * @param {Date} [ctx.now]  ถ้าใส่มา จะคำนวณชั้นรายวัน (ฤกษ์+ยาม ๘) ของเวลานี้เพิ่มด้วย —
   *   ไม่บังคับ เพราะดวงเกิดถาวร (lagna/ทักษา) ไม่ต้องพึ่งเวลาปัจจุบันเลย
   */
  compute(userData, ctx) {
    // โหมดรายวันล้วน — ผู้ใช้ยังไม่กรอกข้อมูลเกิด (ui.missing-birth-time ใน thai-ui.js สัญญาว่า
    // "ยังดูชั้นรายวันที่ไม่ผูกกับดวงเกิดได้ตามปกติ") คืนเฉพาะชั้นรายวัน ไม่มีวงทักษาให้เชื่อม
    if (!userData.birthDate || !userData.birthTime) {
      if (!ctx.now) throw new Error("thai-lakhana: ไม่มีข้อมูลเกิด ต้องส่ง ctx.now เพื่อคำนวณชั้นรายวัน");
      const daily = dailyLayer(ctx.Astronomy, ctx.now, userData.birthPlace.lat, userData.birthPlace.lon, userData.utcOffsetHours);
      daily.thaksaBridge = null;
      return { daily };
    }

    const [y, mo, d] = userData.birthDate.split("-").map(Number);
    const [hh, mm] = userData.birthTime.split(":").map(Number);
    const localMs = Date.UTC(y, mo - 1, d, hh, mm);
    const utDate = new Date(localMs - userData.utcOffsetHours * 3600000);

    const lagna = ascendant(ctx.Astronomy, utDate, userData.birthPlace.lat, userData.birthPlace.lon);

    // เจ้าวันเกิดตามวันโหราศาสตร์ (ตัด 06:00 + พุธกลางคืน = ราหู) — ดูคอมเมนต์ astroDay()
    const dayLord = astroDay(new Date(localMs)).dayLord8;
    const thaksaRole = buildThaksaWheel(dayLord);
    const kalakiniPlanet = Object.entries(thaksaRole).find(([, role]) => role === "กาลกิณี")[0];

    const result = {
      lagna,
      dayLord,
      thaksaRole, // { "อาทิตย์": "บริวาร", ... } — ตำแหน่งของทุกดาวในวงทักษาของคนนี้
      kalakiniPlanet, // ดาวที่ควรเลี่ยง ตามหลักทักษา
    };

    if (ctx.now) {
      const daily = dailyLayer(ctx.Astronomy, ctx.now, userData.birthPlace.lat, userData.birthPlace.lon, userData.utcOffsetHours);
      // ชั้นเชื่อมทักษา — สิ่งที่ทำให้คำทำนายรายวันเป็นของคนคนนี้จริง (docs/thai-content-spec.md ก้อน C):
      // เจ้าวันวันนี้/ดาวเจ้ายามปัจจุบัน อยู่ตำแหน่งไหนในวงทักษาของผู้ใช้ + เตือนเมื่อเป็นดาวกาลกิณี
      daily.thaksaBridge = {
        dayLordRole: thaksaRole[daily.dayLord],
        currentWatchRole: daily.currentWatch ? thaksaRole[daily.currentWatch.planet] : null,
        isKalakiniDay: daily.dayLord === kalakiniPlanet,
        isKalakiniWatch: daily.currentWatch ? daily.currentWatch.planet === kalakiniPlanet : false,
      };
      result.daily = daily;
    }

    return result;
  },
});
