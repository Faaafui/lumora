// LUMORA — UI จริง v1 (2026-08-09) — เลขาเขียนเองตาม SOP (งานโค้ดทำในเซสชันหลัก)
// หลักการ: คำนวณบนเครื่องทั้งหมด เก็บข้อมูลเกิดที่ localStorage เท่านั้น ไม่มี backend/บัญชี
// เงื่อนไขก่อนผูก UI (log 2026-08-09 รอบ 4) ที่ปิดในไฟล์นี้:
//   (2) ปุ่มลบข้อมูลจริง → ส่วนตั้งค่า  (3) ชั้นรายวันแบบไม่มีเวลาเกิด → engine โหมด daily-only
//   (4) daylord-cutoff แสดงทั้ง line+body บนการ์ดเจ้าวัน  (1) D2 อภิธานขึ้นพร้อมกัน → แท็บอภิธาน

import { getSystem } from "./src/engine/registry.js";
import "./src/engine/systems/thai.js";
import "./src/engine/systems/tarot.js";
import "./src/engine/systems/numerology.js";
import "./src/engine/systems/zwds.js";
import { thaiNatalContent } from "./content/thai-natal.js";
import { thaiThaksaContent } from "./content/thai-thaksa.js";
import { thaiDailyRuekContent } from "./content/thai-daily-ruek.js";
import { thaiDailyLunarContent } from "./content/thai-daily-lunar.js";
import { thaiBridgeDayContent, thaiKalakiniAlertContent } from "./content/thai-bridge-day.js";
import { thaiBridgeWatchContent } from "./content/thai-bridge-watch.js";
import { thaiUiContent } from "./content/thai-ui.js";
import { tarotContent } from "./content/tarot.js";
import { numerologyContent } from "./content/numerology.js";
import { POSITION_NOTE } from "./content/phone-luck.js";
import { lunarMonthLabel } from "./src/engine/systems/thai.js";

const UI = thaiUiContent.ui, GLOSS = thaiUiContent.glossary, SYS = thaiUiContent.system;

// พิกัดครบ 77 จังหวัด (ระดับตัวเมือง/อำเภอเมือง — ความคลาดเคลื่อนระดับนี้ขยับลัคนาไม่เกินลิปดา)
// กรุงเทพฯ ขึ้นก่อน ที่เหลือเรียง ก-ฮ ให้หาง่ายใน dropdown
const PROVINCES = [
  ["กรุงเทพมหานคร", 13.7563, 100.5018],
  ["กระบี่", 8.0863, 98.9063], ["กาญจนบุรี", 14.0228, 99.5328], ["กาฬสินธุ์", 16.4315, 103.5059],
  ["กำแพงเพชร", 16.4828, 99.5227], ["ขอนแก่น", 16.4419, 102.836], ["จันทบุรี", 12.6113, 102.1039],
  ["ฉะเชิงเทรา", 13.6904, 101.0772], ["ชลบุรี", 13.3611, 100.9847], ["ชัยนาท", 15.1852, 100.1251],
  ["ชัยภูมิ", 15.8068, 102.0315], ["ชุมพร", 10.493, 99.18], ["เชียงราย", 19.9105, 99.8406],
  ["เชียงใหม่", 18.7883, 98.9853], ["ตรัง", 7.5563, 99.6114], ["ตราด", 12.2428, 102.5175],
  ["ตาก", 16.884, 99.1259], ["นครนายก", 14.2069, 101.213], ["นครปฐม", 13.8199, 100.0622],
  ["นครพนม", 17.3948, 104.7692], ["นครราชสีมา", 14.9799, 102.0977], ["นครศรีธรรมราช", 8.4304, 99.9631],
  ["นครสวรรค์", 15.7047, 100.1372], ["นนทบุรี", 13.8622, 100.514], ["นราธิวาส", 6.4254, 101.8253],
  ["น่าน", 18.7756, 100.773], ["บึงกาฬ", 18.3609, 103.6466], ["บุรีรัมย์", 14.993, 103.1029],
  ["ปทุมธานี", 14.0208, 100.525], ["ประจวบคีรีขันธ์", 11.8126, 99.7957], ["ปราจีนบุรี", 14.0509, 101.366],
  ["ปัตตานี", 6.8692, 101.255], ["พระนครศรีอยุธยา", 14.3532, 100.5684], ["พะเยา", 19.1664, 99.9003],
  ["พังงา", 8.451, 98.515], ["พัทลุง", 7.6167, 100.074], ["พิจิตร", 16.4429, 100.3487],
  ["พิษณุโลก", 16.8211, 100.2659], ["เพชรบุรี", 13.1119, 99.9399], ["เพชรบูรณ์", 16.419, 101.1591],
  ["แพร่", 18.1445, 100.1403], ["ภูเก็ต", 7.8804, 98.3923], ["มหาสารคาม", 16.1845, 103.3027],
  ["มุกดาหาร", 16.5453, 104.7235], ["แม่ฮ่องสอน", 19.2988, 97.9684], ["ยโสธร", 15.7921, 104.1452],
  ["ยะลา", 6.5411, 101.2803], ["ร้อยเอ็ด", 16.0538, 103.652], ["ระนอง", 9.9529, 98.6085],
  ["ระยอง", 12.6814, 101.2789], ["ราชบุรี", 13.5283, 99.8134], ["ลพบุรี", 14.7995, 100.6534],
  ["ลำปาง", 18.2888, 99.4909], ["ลำพูน", 18.5744, 99.0087], ["เลย", 17.486, 101.7223],
  ["ศรีสะเกษ", 15.1186, 104.322], ["สกลนคร", 17.1545, 104.1348], ["สงขลา", 7.1988, 100.5951],
  ["สตูล", 6.6238, 100.0674], ["สมุทรปราการ", 13.5991, 100.5998], ["สมุทรสงคราม", 13.4098, 100.0023],
  ["สมุทรสาคร", 13.5475, 100.2744], ["สระแก้ว", 13.824, 102.0645], ["สระบุรี", 14.5289, 100.9108],
  ["สิงห์บุรี", 14.8879, 100.4038], ["สุโขทัย", 17.0078, 99.8237], ["สุพรรณบุรี", 14.4745, 100.1177],
  ["สุรินทร์", 14.8818, 103.4936], ["สุราษฎร์ธานี", 9.1382, 99.3215], ["หนองคาย", 17.8783, 102.7413],
  ["หนองบัวลำภู", 17.2216, 102.426], ["อ่างทอง", 14.5896, 100.455], ["อำนาจเจริญ", 15.8656, 104.6265],
  ["อุดรธานี", 17.4138, 102.787], ["อุตรดิตถ์", 17.62, 100.0993], ["อุทัยธานี", 15.3835, 100.0246],
  ["อุบลราชธานี", 15.2287, 104.8564],
];
// โปรไฟล์รุ่นแรกเก็บเป็นลำดับ (provinceIdx) ของลิสต์ 15 จังหวัดเดิม — แปลงเป็นชื่อให้อัตโนมัติ
const LEGACY_PROVINCES = ["กรุงเทพมหานคร", "เชียงใหม่", "เชียงราย", "พิษณุโลก", "นครสวรรค์", "ขอนแก่น", "อุดรธานี", "นครราชสีมา", "อุบลราชธานี", "กาญจนบุรี", "ชลบุรี", "สุราษฎร์ธานี", "นครศรีธรรมราช", "ภูเก็ต", "สงขลา"];
const provinceEntry = (name) => PROVINCES.find((x) => x[0] === name) ?? PROVINCES[0];

const STORE_KEY = "lumora.profile.v1";
const loadProfile = () => {
  try {
    const p = JSON.parse(localStorage.getItem(STORE_KEY));
    if (p && p.province == null && p.provinceIdx != null) p.province = LEGACY_PROVINCES[p.provinceIdx] ?? "กรุงเทพมหานคร";
    return p;
  } catch { return null; }
};
// เบราว์เซอร์โหมดส่วนตัว/ตั้งค่าบล็อกคุกกี้ อาจโยน error ตอนเขียน localStorage
// ถ้าเขียนไม่ได้ต้องไม่ทำให้ทั้งหน้าพัง — แจ้งผู้ใช้ว่าจะไม่จำข้อมูลไว้รอบหน้าแทน
const saveProfile = (p) => {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(p)); return true; }
  catch { return false; }
};
const clearProfile = () => { try { localStorage.removeItem(STORE_KEY); } catch { /* ไม่มีอะไรให้ลบ */ } };

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const fill = (tpl, planet, role) => tpl.replaceAll("{planet}", planet).replaceAll("{role}", role);

function card({ tag, line, body, kw, note, alert }) {
  return `<div class="card${alert ? " alert" : ""}">
    ${tag ? `<div class="tag">${esc(tag)}</div>` : ""}
    <div class="line">${esc(line)}</div>
    ${body ? `<div class="body">${esc(body)}</div><div class="more">อ่านเต็ม</div>` : ""}
    ${kw ? `<div class="kw">${esc(kw)}</div>` : ""}
    ${note ? `<div class="note">${esc(note)}</div>` : ""}
  </div>`;
}
const secHead = (h, p) => `<div class="sec-head"><h2>${esc(h)}</h2>${p ? `<p>${esc(p)}</p>` : ""}</div>`;

// ── คำนวณ ──
function computeThai(profile) {
  const sys = getSystem("thai-lakhana");
  const [, lat, lon] = provinceEntry(profile?.province);
  const user = {
    birthDate: profile?.birthDate || undefined,
    birthTime: profile?.birthTime || undefined,
    birthPlace: { lat, lon }, utcOffsetHours: 7,
  };
  return sys.compute(user, { Astronomy: window.Astronomy, now: new Date() });
}

// ── ส่วนประกอบหน้า ──
function viewToday(r) {
  const d = r.daily, cs = d.lunar.chulasakarat;
  const rk = thaiDailyRuekContent[String(d.ruek.ruekId)];
  const di = thaiDailyLunarContent.dithi[`${cs.phase}|${cs.dayInPhase}`];
  const mo = thaiDailyLunarContent.month[String(cs.month)];
  const ya = thaiDailyLunarContent.yearAnimal[cs.yearAnimal];
  const b7 = thaiDailyLunarContent.dayLord[d.dayLord];
  let h = secHead(UI["header-daily"].line, UI["header-daily"].body);

  if (!r.thaksaRole) h += card({ tag: "หมายเหตุ", line: UI["missing-birth-time"].line, body: UI["missing-birth-time"].body });

  // เตือนกาลกิณี (C3) — โผล่เมื่อดาวกาลกิณีของผู้ใช้เป็นเจ้าวันหรือเจ้ายาม
  if (r.kalakiniPlanet && d.thaksaBridge && (d.thaksaBridge.isKalakiniDay || d.thaksaBridge.isKalakiniWatch)) {
    const c3 = thaiKalakiniAlertContent[r.kalakiniPlanet];
    const ctx = d.thaksaBridge.isKalakiniDay ? UI["c3-day"] : UI["c3-watch"];
    h += card({ tag: c3.label, line: c3.line, body: c3.body, note: ctx.line, alert: true });
  }

  // ชั้นเชื่อมของคนคนนี้ (C1 + C2)
  if (d.thaksaBridge) {
    const c1 = thaiBridgeDayContent[`${d.dayLord}|${d.thaksaBridge.dayLordRole}`];
    h += card({ tag: fill(UI["connector-c1"].line, d.dayLord, d.thaksaBridge.dayLordRole), line: c1.line, body: c1.body });
    const c2 = thaiBridgeWatchContent[`${d.currentWatch.planet}|${d.thaksaBridge.currentWatchRole}`];
    if (c2) h += card({ tag: fill(UI["connector-c2"].line, d.currentWatch.planet, d.thaksaBridge.currentWatchRole), line: c2.line, body: c2.body });
  }

  // ชั้นรายวันกลาง (ทุกคนเห็นเหมือนกัน)
  h += card({ tag: `เจ้าวันวันนี้ · ${d.dayLord}`, line: b7.line, body: b7.body, note: `${UI["daylord-cutoff"].line} — ${UI["daylord-cutoff"].body}` });
  h += card({ tag: `ฤกษ์บนตอนนี้ · ${rk.name}`, line: rk.overview.line, body: rk.overview.body, note: UI["ruek-midday"].line });
  h += `<div class="grid">`;
  for (const dd of ["work", "love", "rhythm"]) h += card({ tag: rk[dd].label, line: rk[dd].line, body: rk[dd].body });
  h += card({ tag: `ดิถี · ${cs.phase} ${cs.dayInPhase} ค่ำ`, line: di.line, body: di.body, kw: (di.keywords || []).join(" · ") });
  if (d.wanPhra) { const wp = thaiDailyLunarContent.wanPhra[d.wanPhra]; h += card({ tag: "วันพระ (ปักขคณนา)", line: wp.line, body: wp.body }); }
  h += card({ tag: lunarMonthLabel(cs.month), line: mo.line, body: mo.body });
  h += card({ tag: `ปีนักษัตรของวันนี้ · ${cs.yearAnimal}`, line: ya.line, body: ya.body, note: UI["year-animal-today"].line });
  h += `</div><p class="muted" style="margin-top:10px">${esc(UI["calendar-systems"].line)} · ${esc(SYS["nirayana-badge"].line)}</p>`;
  return h;
}

function viewNatal(r) {
  let h = secHead(UI["header-natal"].line, UI["header-natal"].body);
  if (!r.lagna) {
    h += card({ tag: "หมายเหตุ", line: UI["missing-birth-time"].line, body: UI["missing-birth-time"].body });
    return h;
  }
  const lg = thaiNatalContent.lagna[r.lagna.rasi];
  const dl = thaiNatalContent.dayLord[r.dayLord];
  const kk = thaiNatalContent.kalakini[r.kalakiniPlanet];
  h += card({ tag: `ลัคนาราศี${r.lagna.rasi} · นิรายนะ-ลาหิรี`, line: lg.line, body: lg.body });
  h += card({ tag: `เจ้าวันเกิด · ${r.dayLord}`, line: dl.line, body: dl.body, note: UI["daylord-cutoff"].line });
  h += card({ tag: `ดาวกาลกิณีประจำดวง · ${r.kalakiniPlanet}`, line: kk.line, body: kk.body });
  h += secHead("วงทักษาของคุณ", GLOSS["thaksa"].line);
  h += `<div class="grid">` + Object.entries(r.thaksaRole).map(([p, role]) => {
    const c = thaiThaksaContent[`${p}|${role}`];
    return card({ tag: `${p} → ภูมิ${role}`, line: c.line, body: c.body });
  }).join("") + `</div>`;
  return h;
}

function viewTarot(state) {
  let h = secHead("ไพ่ทาโรต์", "ตั้งคำถามในใจ แล้วเปิดหนึ่งใบ — สุ่มใหม่ได้ทุกครั้งที่กด");
  h += `<button class="btn" data-act="draw">เปิดไพ่หนึ่งใบ</button>`;
  if (state.tarot) {
    const tc = tarotContent[state.tarot.cardIndex];
    const side = state.tarot.reversed ? tc.reversed : tc.upright;
    const kws = state.tarot.reversed ? tc.keywords.reversed : tc.keywords.upright;
    h += card({ tag: `${tc.nameTh} (${tc.nameEn}) — ${state.tarot.reversed ? "กลับหัว" : "หงาย"}`, line: side.line, body: side.body, kw: kws.join(" · ") });
  }
  return h;
}

// เลขประจำดาวตามเลขวันมาตรฐาน (YAM_PLANETS ใน thai.js: index+1 = เลขวัน) + วันที่ 8 = ราหู
// (ระบบอัฐเคราะห์ มติ R1) — เลข 9 กับ 0 ไม่มีดาวในระบบนี้ จึงไม่ตีความ
const DIGIT_PLANET = { 1: "อาทิตย์", 2: "จันทร์", 3: "อังคาร", 4: "พุธ", 5: "พฤหัสบดี", 6: "ศุกร์", 7: "เสาร์", 8: "ราหู" };
// สำนัก berded แบ่งคู่เลขเป็นสองฝั่งเท่านั้น (คู่มงคล / คู่ที่อาจส่งผลเสีย) ไม่มีชั้นกลาง
const CLASS_BUCKET = { good: "good", caution: "bad" };

// คะแนน = สัดส่วนคู่มงคล เกณฑ์จึงอิงสัดส่วนตรง ๆ (เบอร์ 10 หลักมี 9 คู่ → 1 คู่ ≈ 11 คะแนน)
function scoreTier(s) {
  if (s === 100) return ["คู่มงคลล้วนทั้งเบอร์", "ทุกคู่เลขที่ติดกันในเบอร์นี้อยู่ในรายการคู่มงคลของสำนักนี้หมด"];
  if (s >= 78) return ["เกณฑ์ดี", "คู่เลขส่วนใหญ่เป็นคู่มงคล มีคู่ที่ควรรู้ทันอยู่บ้างเล็กน้อย"];
  if (s >= 56) return ["ค่อนไปทางดี", "คู่มงคลมากกว่าคู่ที่ควรระวัง ดูรายคู่ด้านล่างว่าจุดแข็งของเบอร์นี้อยู่ตรงไหน"];
  if (s >= 34) return ["ก้ำกึ่ง", "คู่มงคลกับคู่ที่ควรระวังมีพอ ๆ กัน ตำราของสำนักนี้เองก็บอกว่าการมีคู่ที่ดูเหมือนเสียไว้สักคู่ไม่ใช่เรื่องเสียหาย"];
  return ["คู่ที่ควรระวังเป็นส่วนใหญ่", "ถ้ากำลังคิดจะเปลี่ยนเบอร์อยู่แล้ว ใช้ข้อมูลรายคู่ด้านล่างประกอบการเลือกเบอร์ใหม่ได้ ส่วนถ้ายังใช้เบอร์นี้ต่อ ตัวเลขไม่ใช่คำตัดสินชีวิต เป็นเพียงชั้นหนึ่งของความเชื่อเท่านั้น"];
}

function viewNumbers(profile, thai) {
  let h = secHead("เลขศาสตร์", "เลขพลังชีวิตจากวันเกิด และเลขการแสดงออกจากชื่อ (สูตรพีทาโกรัส)");
  if (!profile?.birthDate || !profile?.name) {
    h += card({ tag: "ต้องการข้อมูลเพิ่ม", line: "กรอกวันเกิดและชื่อ-นามสกุลภาษาไทยในหน้าตั้งค่าก่อน" });
  } else {
    try {
      const n = getSystem("birth-numerology").compute({ birthDate: profile.birthDate, fullNameThai: profile.name });
      h += `<p class="muted">ชื่อของคุณถูกถอดเป็นอักษรโรมัน (RTGS) ว่า “${esc(n.romanizedName)}” — ถ้าไม่ตรงกับที่ใช้จริง ผลเลขชื่ออาจคลาดเคลื่อน ระบบนี้เป็นเลขศาสตร์ตะวันตกสมัยใหม่ คำนวณเลขพลังชีวิตแบบแยกเดือน วัน ปี เว็บอื่นที่ใช้สูตรต่างสำนักอาจให้เลขไม่ตรงกัน</p>`;
      const lp = numerologyContent[n.lifePath], ex = numerologyContent[n.expression];
      if (lp) h += card({ tag: `เลขพลังชีวิต · ${n.lifePath}`, line: lp.lifePath.line, body: lp.lifePath.body });
      if (ex) h += card({ tag: `เลขการแสดงออก · ${n.expression}`, line: ex.expression.line, body: ex.expression.body });
    } catch (e) { h += `<p class="err">${esc(e.message)}</p>`; }
  }

  h += secHead("วิเคราะห์เบอร์โทร", "คะแนนรวมทั้งเบอร์ + รายคู่เลข + ความเข้ากับดวงของคุณ");
  if (!profile?.phone) {
    h += card({ tag: "ต้องการข้อมูลเพิ่ม", line: "กรอกเบอร์โทรในหน้าตั้งค่าก่อน" });
    return h;
  }
  let p;
  try { p = getSystem("phone-luck").compute({ phoneNumber: profile.phone }); }
  catch (e) { return h + `<p class="err">${esc(e.message)}</p>`; }

  // ── คะแนนรวม ──
  if (p.score != null) {
    const [tier, tierBody] = scoreTier(p.score);
    h += `<div class="card score-hero">
      <div class="tag">คะแนนรวมของเบอร์ ${esc(p.digits)}</div>
      <div class="score-num">${p.score}<small>/100</small></div>
      <div class="line">${esc(tier)}</div>
      <div class="body" style="display:block">${esc(tierBody)}</div>
      <div class="kw">คู่มงคล ${p.goodPairs} · คู่ที่ควรระวัง ${p.cautionPairs} จากทั้งหมด ${p.pairs.length} คู่</div>
      <div class="note">อ่านคู่เลขแบบซ้อนกันทุกคู่ที่ติดกันทั้งเบอร์ (เช่น 084… อ่านเป็น 08, 84, 49 …) เบอร์ ${p.digits.length} หลักจึงได้ ${p.pairs.length} คู่ — คะแนนนี้คือสัดส่วนคู่มงคลที่ LUMORA แปลงให้อ่านง่ายขึ้น ต้นฉบับของสำนักนี้ไม่มีระบบให้คะแนนเป็นตัวเลข มีแต่การแบ่งคู่ดีกับคู่ที่ควรระวัง</div>
    </div>`;
  } else {
    h += card({ tag: `เบอร์ ${p.digits}`, line: "คู่เลขของเบอร์นี้ไม่มีข้อมูลในตารางอ้างอิงเลย", body: "ระบบไม่เดาคะแนนเมื่อไม่มีข้อมูลรองรับ" });
  }

  // ── โซ่คู่เลข ──
  h += `<div class="pairchain">` + p.pairs.map((pr) =>
    `<span class="pc ${CLASS_BUCKET[pr.cls] || "none"}">${esc(pr.pair)}</span>`
  ).join("") + `</div>`;
  h += `<p class="muted">${esc(POSITION_NOTE)}</p>`;
  // แยกรายคู่เป็นกลุ่ม มงคล / ควรระวัง แทนการไล่เรียงตามลำดับในเบอร์ (มติผู้ใช้ 2026-08-11)
  // คู่เลขซ้ำกันในเบอร์เดียวรวมเป็นใบเดียวแล้วบอกจำนวนครั้ง
  const SECTIONS = [
    ["good", "คู่มงคล", "คู่เลขที่สำนักนี้จัดว่าเป็นคู่ที่ดี"],
    ["bad", "คู่ที่ควรระวัง", "ต้นฉบับเตือนว่าอาจส่งผลเรื่องอารมณ์และอนาคต ไม่ใช่คำตัดสินว่าเบอร์ใช้ไม่ได้"],
    ["none", "ยังไม่มีข้อมูล", "แหล่งอ้างอิงไม่ได้จัดกลุ่มคู่นี้ไว้ ระบบจึงไม่เดาให้"],
  ];
  const byBucket = { good: new Map(), bad: new Map(), none: new Map() };
  for (const pr of p.pairs) {
    const b = CLASS_BUCKET[pr.cls] || "none";
    const e = byBucket[b].get(pr.pair);
    if (e) e.n++; else byBucket[b].set(pr.pair, { pr, n: 1 });
  }
  for (const [bucket, title, sub] of SECTIONS) {
    const items = [...byBucket[bucket].values()];
    if (!items.length) continue;
    h += `<h3 class="pairhead ${bucket}">${esc(title)} <span>${items.length} คู่ — ${esc(sub)}</span></h3>`;
    h += `<div class="grid">` + items.map(({ pr, n }) => {
      const times = n > 1 ? ` (พบ ${n} ครั้ง)` : "";
      if (!pr.clsInfo) return card({ tag: `คู่ ${pr.pair}${times}`, line: "ไม่มีข้อมูลในตาราง", body: "คู่เลขนี้แหล่งอ้างอิงไม่จัดกลุ่มไว้ ระบบจึงไม่เดา" });
      // คำอธิบายรายคู่: ต้นฉบับมีเฉพาะคู่ที่อยู่ในชั้น "คู่ทรัพย์/คู่โกยทรัพย์/คู่เงินก้อนโต"
      // คู่อื่นบอกได้แค่ว่าอยู่ฝั่งไหน — ไม่แต่งความหมายเพิ่มเอง
      return card({
        tag: `คู่ ${pr.pair}${times}${pr.tagInfo ? ` · ${pr.tagInfo.nameTh}` : ""}`,
        line: pr.tagInfo ? pr.tagInfo.meaning : pr.clsInfo.meaning,
        body: pr.tagInfo ? `สำนักนี้จัดคู่ ${pr.pair} ไว้ใน${pr.clsInfo.nameTh}ด้วย` : "",
      });
    }).join("") + `</div>`;
  }
  h += `<p class="muted">ผลรวมทุกหลักของเบอร์ = ${p.digitSum} — ความหมายรายผลรวมยังไม่อยู่ในเวอร์ชันนี้ ระบบวิเคราะห์จากคู่เลขเป็นหลัก</p>`;

  // ── เหมาะกับดวงคุณไหม (ต่อยอดจากวงทักษา — ต้องมีข้อมูลเกิด) ──
  if (thai?.thaksaRole) {
    const counts = {};
    for (const ch of p.digits) counts[ch] = (counts[ch] || 0) + 1;
    const kkDigit = Object.entries(DIGIT_PLANET).find(([, pl]) => pl === thai.kalakiniPlanet)?.[0];
    const kkCount = counts[kkDigit] || 0;
    const goodRoles = ["ศรี", "เดช", "มนตรี"];
    const goodDigits = Object.entries(DIGIT_PLANET).filter(([, pl]) => goodRoles.includes(thai.thaksaRole[pl]));
    const goodCount = goodDigits.reduce((a, [d]) => a + (counts[d] || 0), 0);
    h += secHead("เข้ากับดวงคุณแค่ไหน", "อ่านต่อยอดจากวงทักษาของคุณ — เลขแต่ละตัวแทนดาวตามเลขวัน (1 อาทิตย์ … 7 เสาร์ 8 ราหู)");
    h += card({
      tag: `เลขที่หนุนดวงคุณ · พบ ${goodCount} ตัวในเบอร์`,
      line: goodDigits.map(([d, pl]) => `เลข ${d} (${pl} — ภูมิ${thai.thaksaRole[pl]})`).join(" · "),
      body: `เลขของดาวที่ครองภูมิศรี เดช และมนตรีในวงของคุณ คือกลุ่มเลขที่ถือว่าเกื้อหนุนเจ้าของดวงที่สุดตามหลักทักษา เบอร์นี้มีอยู่ ${goodCount} ตัวจาก ${p.digits.length} หลัก`,
    });
    h += card({
      tag: `เลขของดาวกาลกิณีคุณ (เลข ${kkDigit} — ${thai.kalakiniPlanet})`,
      line: kkCount > 0 ? `พบในเบอร์ ${kkCount} ตัว` : "ไม่พบในเบอร์นี้เลย",
      body: kkCount > 0
        ? "การมีเลขของดาวกาลกิณีปนอยู่ไม่ใช่คำตัดสินว่าเบอร์ใช้ไม่ได้ เป็นจุดที่สายทักษาแนะให้รู้ไว้ ถ้าถึงรอบเปลี่ยนเบอร์อยู่แล้วค่อยเลือกเลี่ยง ส่วนคู่เลขในตารางข้างบนยังเป็นเกณฑ์หลักของการวิเคราะห์"
        : "ตามหลักทักษาถือเป็นข้อดีของเบอร์นี้กับดวงคุณโดยเฉพาะ เพราะไม่มีเลขของดาวที่เป็นด่านประจำดวงปนอยู่เลย",
      alert: kkCount > 0,
    });
    h += `<p class="muted">ชั้น "เข้ากับดวง" เป็นการอ่านต่อยอดของ LUMORA จากวงทักษา (เลขวันเป็นระบบมาตรฐาน แต่การนำมาทาบกับเบอร์เป็นการเชื่อมของระบบนี้เอง) — เลข 9 และ 0 ไม่มีดาวในระบบอัฐเคราะห์ จึงไม่ถูกตีความ</p>`;
  } else {
    h += card({ tag: "เข้ากับดวงคุณแค่ไหน", line: "ต้องมีวันเกิด (และเวลาเกิดถ้าเกิดเช้ามืด/คืนวันพุธ) ถึงจะทาบเบอร์กับวงทักษาได้", body: UI["missing-birth-time"].body });
  }
  return h;
}

function viewZwds(profile) {
  let h = secHead("จื่อเวยโต่วซู่", "ผังดาว 12 วังแบบจีน — ตอนนี้แสดงผังดิบ เนื้อหาคำทำนายกำลังจัดทำ");
  if (!profile?.birthDate || !profile?.birthTime || !profile?.gender) {
    h += card({ tag: "ต้องการข้อมูลเพิ่ม", line: "ศาสตร์นี้ต้องใช้วันเกิด เวลาเกิด และเพศ — กรอกในหน้าตั้งค่าก่อน" });
    return h;
  }
  try {
    const z = getSystem("zi-wei-dou-shu").compute(profile);
    h += `<p class="muted">ราศี ${esc(z.sign)} · นักษัตรจีน ${esc(z.zodiac)} · สี่เสา ${esc(z.fourPillars)} <span class="pill warn">ยังไม่มีเนื้อหาคำทำนาย</span></p>`;
    h += `<div class="grid">` + z.palaces.map((pal) => card({ tag: `วัง ${pal.name}`, line: pal.majorStars.join(" · ") || "(ไม่มีดาวหลัก)", kw: pal.minorStars.join(" · ") })).join("") + `</div>`;
  } catch (e) { h += `<p class="err">${esc(e.message)}</p>`; }
  return h;
}

function viewGlossary() {
  let h = secHead("อภิธานศัพท์", "ศัพท์โหราศาสตร์ไทยทุกคำที่เจอในการ์ด อธิบายแบบอ่านรู้เรื่องโดยไม่ต้องมีพื้น");
  h += card({ tag: SYS["nirayana-badge"].label, line: SYS["nirayana-badge"].line, body: SYS["nirayana-badge"].body });
  h += card({ tag: SYS["nirayana-note"].label, line: SYS["nirayana-note"].line, body: SYS["nirayana-note"].body });
  h += `<div class="grid">` + Object.values(GLOSS).map((g) => card({ tag: g.label, line: g.line, body: g.body })).join("") + `</div>`;
  return h;
}

function viewSettings(profile, { asOnboarding = false } = {}) {
  const p = profile || {};
  let h = asOnboarding
    ? secHead(UI["empty-state"].line, "")
    : secHead("ตั้งค่า", "ข้อมูลทั้งหมดเก็บในเครื่องนี้เครื่องเดียว");
  h += `<div class="panel"><h2>ข้อมูลของคุณ</h2>
    <p class="hint">${esc(UI["empty-state"].body)}</p>
    <div class="row2">
      <div class="field"><label>วันเกิด</label><input type="date" id="f-date" value="${esc(p.birthDate || "")}"></div>
      <div class="field"><label>เวลาเกิด (ไม่ทราบ เว้นว่างได้)</label><input type="time" id="f-time" value="${esc(p.birthTime || "")}"></div>
    </div>
    <div class="field"><label>จังหวัดที่เกิด (ครบ 77 จังหวัด)</label><select id="f-prov">${PROVINCES.map((x) => `<option value="${esc(x[0])}"${x[0] === (p.province ?? "กรุงเทพมหานคร") ? " selected" : ""}>${esc(x[0])}</option>`).join("")}</select></div>
    <div class="field"><label>ชื่อ-นามสกุล ภาษาไทย (สำหรับเลขศาสตร์ — ไม่บังคับ)</label><input type="text" id="f-name" value="${esc(p.name || "")}" placeholder="เช่น สมหญิง มีสุข"></div>
    <div class="row2">
      <div class="field"><label>เบอร์โทร (สำหรับเบอร์มงคล — ไม่บังคับ)</label><input type="tel" id="f-phone" value="${esc(p.phone || "")}"></div>
      ${SHOW_ZWDS ? `<div class="field"><label>เพศ (สำหรับจื่อเวยโต่วซู่)</label><select id="f-gender">
        <option value=""${!p.gender ? " selected" : ""}>— ไม่ระบุ —</option>
        <option value="female"${p.gender === "female" ? " selected" : ""}>หญิง</option>
        <option value="male"${p.gender === "male" ? " selected" : ""}>ชาย</option>
      </select></div>` : ""}
    </div>
    <button class="btn" data-act="save">บันทึกและดูดวง</button>
    ${profile ? `<button class="btn danger" data-act="delete">ลบข้อมูลทั้งหมดออกจากเครื่องนี้</button>` : ""}
    <div class="err" id="f-err"></div>
  </div>`;
  return h;
}

// ── โครงหน้า ──
// สวิตช์ซ่อนแท็บจื่อเวยระหว่างรอบทดสอบภายนอก (มติผู้ใช้ 2026-08-11)
// engine คำนวณผังดาวได้ครบแล้ว แต่ยังไม่มีคำทำนาย (คลื่น 2-3 ของ ZWDS ยังไม่ได้เขียน)
// จึงไม่อยากให้ผู้ทดสอบเจอแท็บที่ยังไม่เสร็จ — **เปิดคืนได้ด้วยการเปลี่ยนบรรทัดเดียวข้างล่าง**
const SHOW_ZWDS = false;

const TABS = [
  ["today", "วันนี้"], ["natal", "พื้นดวง"], ["tarot", "ไพ่"],
  ["numbers", "ตัวเลข"],
  ...(SHOW_ZWDS ? [["zwds", "จื่อเวย"]] : []),
  ["glossary", "อภิธาน"], ["settings", "ตั้งค่า"],
];
const initialTab = (typeof location !== "undefined" && location.hash?.slice(1)) || "today";
const state = { tab: TABS.some(([id]) => id === initialTab) ? initialTab : "today", tarot: null };

function render() {
  const app = document.getElementById("app");
  // เขียน localStorage ไม่ได้ (โหมดส่วนตัว) → ใช้ข้อมูลที่กรอกไว้ในรอบนี้แทน จะได้ไม่ตันตั้งแต่หน้าแรก
  const profile = loadProfile() ?? state.profileFallback ?? null;

  // ครั้งแรกสุด — ยังไม่มีข้อมูลและยังไม่ได้เลือกดูรายวัน: ใช้ฟอร์มตั้งค่าเป็นฟอร์มเริ่มต้น
  if (!profile && !state.browsing) {
    app.innerHTML = `
      <div class="brand"><h1>LUMORA</h1><p class="tagline">หลายศาสตร์การทำนาย ในที่เดียว</p>
        <span class="system-badge" title="${esc(SYS["nirayana-badge"].body)}">${esc(SYS["nirayana-badge"].line)}</span></div>
      ${viewSettings(null, { asOnboarding: true })}
      <button class="btn ghost" data-act="browse">ยังไม่กรอกตอนนี้ — ขอดูดวงรายวันก่อน</button>`;
    bind(app);
    return;
  }

  let thai;
  try { thai = computeThai(profile); } catch (e) { thai = { error: e.message }; }

  // เฉพาะแท็บที่ต้องใช้ผลคำนวณโหราศาสตร์ไทยเท่านั้นที่ควรตายตามกัน
  // (เดิมถ้าคำนวณไทยพลาด เช่น ผู้ใช้กรอกแค่เบอร์โทรไม่กรอกวันเกิด ทุกแท็บจะขึ้น error หมด
  //  ทั้งที่ไพ่/ตัวเลข/จื่อเวยไม่ได้พึ่งการคำนวณไทยเลย)
  const NEEDS_THAI = ["today", "natal"];
  let body = "";
  if (thai.error && NEEDS_THAI.includes(state.tab)) {
    body = `<p class="err">คำนวณไม่สำเร็จ: ${esc(thai.error)}</p>`
      + card({ tag: "ทำอย่างไรต่อ", line: "แท็บนี้ต้องใช้วันเกิด (และเวลาเกิดถ้าต้องการพื้นดวง)", body: "ไปที่แท็บตั้งค่าเพื่อกรอกเพิ่ม หรือใช้แท็บไพ่ ตัวเลข และจื่อเวย ที่ใช้งานได้อยู่แล้ว" });
  }
  else if (state.tab === "today") body = viewToday(thai);
  else if (state.tab === "natal") body = viewNatal(thai);
  else if (state.tab === "tarot") body = viewTarot(state);
  else if (state.tab === "numbers") body = viewNumbers(profile, thai.error ? null : thai);
  else if (state.tab === "zwds") body = viewZwds(profile);
  else if (state.tab === "glossary") body = viewGlossary();
  else body = viewSettings(profile);

  const storageWarn = state.storageBlocked
    ? `<p class="err">เบราว์เซอร์นี้ไม่อนุญาตให้บันทึกข้อมูลลงเครื่อง (เช่น โหมดส่วนตัว) — ใช้งานรอบนี้ได้ตามปกติ แต่จะต้องกรอกใหม่เมื่อปิดหน้านี้</p>`
    : "";

  app.innerHTML = `
    <div class="brand"><h1>LUMORA</h1><p class="tagline">หลายศาสตร์การทำนาย ในที่เดียว</p>
      <span class="system-badge" title="${esc(SYS["nirayana-badge"].body)}">${esc(SYS["nirayana-badge"].line)}</span></div>
    <nav class="nav">${TABS.map(([id, name]) => `<button data-tab="${id}"${id === state.tab ? ' class="active"' : ""}>${esc(name)}</button>`).join("")}</nav>
    ${storageWarn}
    <section class="active">${body}</section>
    <footer>คำนวณบนเครื่องของคุณทั้งหมด · ไม่มีบัญชี ไม่มีเซิร์ฟเวอร์ · LUMORA (งานทดลอง)</footer>`;
  bind(app);
}

function bind(root) {
  root.querySelectorAll("[data-tab]").forEach((b) => b.addEventListener("click", () => {
    state.tab = b.dataset.tab;
    if (typeof history !== "undefined") history.replaceState(null, "", "#" + state.tab);
    render(); window.scrollTo(0, 0);
  }));
  root.querySelectorAll(".card .more").forEach((m) => m.addEventListener("click", () => {
    const c = m.closest(".card"); c.classList.toggle("open");
    m.textContent = c.classList.contains("open") ? "ย่อ" : "อ่านเต็ม";
  }));
  root.querySelectorAll("[data-act]").forEach((b) => b.addEventListener("click", () => {
    const act = b.dataset.act;
    if (act === "draw") { state.tarot = getSystem("tarot").compute({}, { seed: Date.now() }); render(); }
    if (act === "browse") { state.browsing = true; state.tab = "today"; render(); }
    if (act === "save") {
      const v = (id) => document.getElementById(id)?.value?.trim() || "";
      const p = {
        birthDate: v("f-date"), birthTime: v("f-time"),
        province: v("f-prov") || "กรุงเทพมหานคร",
        name: v("f-name"), phone: v("f-phone"),
        // ช่องเพศถูกซ่อนตอน SHOW_ZWDS=false — อย่าล้างค่าที่ผู้ใช้เคยกรอกไว้ทิ้ง
        gender: v("f-gender") || loadProfile()?.gender || "",
      };
      if (!p.birthDate && !p.birthTime && !p.name && !p.phone) {
        document.getElementById("f-err").textContent = "กรอกอย่างน้อยวันเกิด หรือกด “ขอดูดวงรายวันก่อน”";
        return;
      }
      state.storageBlocked = !saveProfile(p);
      state.profileFallback = p; // เผื่อเขียนลงเครื่องไม่ได้ ยังใช้งานต่อในรอบนี้ได้
      state.browsing = false; state.tab = "today"; render(); window.scrollTo(0, 0);
    }
    if (act === "delete") {
      if (confirm("ลบข้อมูลเกิดและข้อมูลทั้งหมดออกจากเครื่องนี้?")) { clearProfile(); state.tab = "today"; state.browsing = false; render(); }
    }
  }));
}

render();
