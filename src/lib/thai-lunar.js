// ปฏิทินจันทรคติไทย (ขึ้น/แรม-เดือน-ปีนักษัตร-จ.ศ. + ระบบปักขคณนาที่พระใช้กำหนดวันพระ)
//
// พอร์ตมาจากไลบรารี Python `pythaidate` (https://github.com/hmmbug/pythaidate, MIT License,
// โดย hmmbug) — สูตรเป็นเลขคณิตจำนวนเต็มล้วน (หาร/มอด) ไม่มีดาราศาสตร์ภายนอก จึงพอร์ตข้ามภาษาได้
// ตรงไปตรงมา ที่มาของสูตร (ตามที่ผู้เขียนไลบรารีต้นฉบับระบุ): หลวงวิศาลดรุณกร (อั้น สาริกบุตร)
// คัมภีร์โหราศาสตร์ไทย มาตรฐาน ฉบับสมบูรณ์ (1997); F.G. Faraut, Astronomie cambodgienne (1910);
// J.C. Eade, The Calendrical Systems of Mainland South-East Asia (Brill, 2018)
// รายละเอียดการรีเสิร์ช+ที่มาสูตรฉบับเต็ม: docs/research/thai-lunar-calendar-2026-08-07.md
//
// ตรวจสอบความแม่นยำแล้ว: 2026-08-02 → ให้ "วันอาทิตย์ เดือน 88 แรม 4 ค่ำ ปีมะเมีย จ.ศ.1388"
// (leapMonth: true) ตรงกับ myhora.com ทุกตัวอักษร (เทียบตอนทำวิจัย) และ PakDate ให้ "จุลปักข์
// แรม 4 ค่ำ (ปักข์ขาด)" สอดคล้องกัน — ดูสคริปต์ทดสอบใน docs/research/ เดียวกัน
//
// **ข้อจำกัดที่ต้องรู้ก่อนใช้จริง** (ระบุไว้ตรง ๆ ในเอกสารวิจัยต้นฉบับ อย่ากลบ):
// 1. CsDate (สุริยยาตร์) กับ PakDate (ปักขคณนา) เป็นคนละระบบ ปกติตรงกันแต่ในปีที่วางอธิกมาส/
//    อธิกวารต่างช่วงกันอาจคลาดเคลื่อนกันได้เป็นวันหรือเป็นเดือน
// 2. ปฏิทินหลวง/ปฏิทินวัดที่ประกาศจริงอาจมีการปรับนอกเหนือคณิตศาสตร์ล้วนบางปี — ควร spot-check
//    เทียบปฏิทินทางการเป็นระยะ โดยเฉพาะปีที่มีอธิกมาส
// 3. PakDate ใช้ได้ตั้งแต่ 28 ม.ค. ค.ศ. 1736 เป็นต้นไปเท่านั้น (throw ถ้าก่อนหน้านั้น) — CsDate
//    ใช้ได้ตั้งแต่ 22 มี.ค. ค.ศ. 638
// 4. รองรับเฉพาะการนับเดือนแบบสุโขทัย (เดือน 5 = เดือนแรกของปี) ไม่ใช่แบบเชียงใหม่/เชียงตุง

// ── ค่าคงที่ (ตรงกับ pythaidate/constants.py) ──────────────────────────────
const DAYS_IN_800_YEARS = 292207;
const TIME_UNITS_IN_1_DAY = 800;
const EPOCH_OFFSET = 373;
const UCCAPON_CONSTANT = 2611;
const APOGEE_ROTATION_DAYS = 3232;
const CS_JULIAN_DAY_OFFSET = 1954167;
const PAK_JULIAN_DAY_OFFSET = 2355147;
const PAK_DAYS_IN_CYCLE = 289577;
const CAL_TYPE_DAY_COUNTS = { A: 354, B: 355, C: 384, c: 384 };

const WEEKDAYS_TH = ["วันเสาร์", "วันอาทิตย์", "วันจันทร์", "วันอังคาร", "วันพุธ", "วันพฤหัสบดี", "วันศุกร์"];
const YEAR_NAKSATR = [null, "ชวด", "ฉลู", "ขาล", "เถาะ", "มะโรง", "มะเส็ง",
  "มะเมีย", "มะแม", "วอก", "ระกา", "จอ", "กุน"];

const MONTH_CUMULATIVE_DAYS = {
  A: [0, 29, 59, 88, 118, 147, 177, 206, 236, 265, 295, 324, 354, 383],
  B: [0, 29, 59, 89, 119, 148, 178, 207, 237, 266, 296, 325, 355, 384],
  C: [0, 29, 59, 88, 118, 148, 177, 207, 236, 266, 295, 325, 354, 384],
};
const LUNAR_MONTHS = [0, 5, 6, 7, 8, 9, 10, 11, 12, 1, 2, 3, 4, 8, 88, 15, 16];
const MONTH_POSITION_AB = [null, 5, 6, 7, 8, 9, 10, 11, 12, 1, 2, 3, 4, 15, 16];
const MONTH_POSITION_C = [null, 5, 6, 7, 8, 88, 9, 10, 11, 12, 1, 2, 3, 4, 15, 16];

const FIND_DATE_TABLE = {
  A: [[383, 16], [354, 15], [324, 12], [295, 11], [265, 10], [236, 9], [206, 8], [177, 7], [147, 6], [118, 5], [88, 4], [59, 3], [29, 2]],
  B: [[384, 16], [355, 15], [325, 12], [296, 11], [266, 10], [237, 9], [207, 8], [178, 7], [148, 6], [119, 5], [89, 4], [59, 3], [29, 2]],
  C: [[384, 15], [354, 12], [325, 11], [295, 10], [266, 9], [236, 8], [207, 7], [177, 6], [148, 5], [118, 14], [88, 13], [59, 3], [29, 2]],
};

// วงกระดานปักขคณนา (ตรงกับ pythaidate/pakdate.py: layout) — ค่าในตาราง 0=จุล(ช่องพร่อง), 1=มหา(ช่องเต็ม)
const PAK_LAYOUT = [
  [[1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0]], // ปักขคณนา (18 ช่อง)
  [[0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1], [0, 0, 0, 0, 0, 0, 0, 0, 0, 1]], // สัมพยุหะ มหา(11)/จุล(10)
  [[1, 1, 1, 1, 1, 1, 0], [1, 1, 1, 1, 1, 0]], // พยุหะ มหา(7)/จุล(6)
  [[0, 0, 0, 1], [0, 0, 1]], // สมุหะ มหา(4)/จุล(3)
  [[1, 1, 1, 1, 0], [1, 1, 1, 0]], // วรรค มหา(5)/จุล(4)
];

// ── Julian Day (ปฏิทินสากล -> เลขวันจูเลียน) ────────────────────────────────
export function toJulianDay(year, month, day) {
  let yearp, monthp;
  if (month === 1 || month === 2) { yearp = year - 1; monthp = month + 12; }
  else { yearp = year; monthp = month; }

  let B;
  if (year < 1582 || (year === 1582 && month < 10) || (year === 1582 && month === 10 && day < 15)) {
    B = 0; // ก่อนเริ่มปฏิทินเกรกอเรียน
  } else {
    const A = Math.trunc(yearp / 100);
    B = 2 - A + Math.trunc(A / 4);
  }
  const C = yearp < 0 ? Math.trunc(365.25 * yearp - 0.75) : Math.trunc(365.25 * yearp);
  const D = Math.trunc(30.6001 * (monthp + 1));
  return Math.trunc(B + C + D + day + 1720994.5 + 0.5);
}

// ── LSYear: สถานะปีจันทรคติ ณ วันขึ้นปีใหม่ (ตรงกับ pythaidate/lsyear.py) ────
function makeLSYear(year) {
  const horakhun = Math.floor((year * DAYS_IN_800_YEARS + EPOCH_OFFSET) / TIME_UNITS_IN_1_DAY) + 1;
  const kammacapon = TIME_UNITS_IN_1_DAY - ((year * DAYS_IN_800_YEARS + EPOCH_OFFSET) % TIME_UNITS_IN_1_DAY);
  const avoQuot = Math.floor((horakhun * 11 + 650) / 692);
  let avoman = (horakhun * 11 + 650) % 692;
  if (avoman === 0) avoman = 692;
  let tithi = (avoQuot + horakhun) % 30;
  if (avoman === 692) tithi -= 1;
  const weekday = horakhun % 7;

  const horakhun1 = Math.floor(((year + 1) * DAYS_IN_800_YEARS + EPOCH_OFFSET) / TIME_UNITS_IN_1_DAY) + 1;
  const quot1 = Math.floor((horakhun1 * 11 + 650) / 692);
  const tithi1 = (quot1 + horakhun1) % 30;

  const langsak = Math.max(1, tithi);
  let nyd = langsak;
  if (nyd < 6) nyd += 29;
  nyd = (weekday - nyd + 1 + 35) % 7;

  const leapday = kammacapon <= 207; // อธิกสุรทิน (solar leap day)

  let calType = "A"; // ปกติ 354 วัน
  if (tithi > 24 || tithi < 6) calType = "C"; // อธิกมาส 384 วัน
  if (tithi === 25 && tithi1 === 5) calType = "A"; // ข้อยกเว้น ยกเลิกอธิกมาส
  if ((leapday && avoman <= 126) || (!leapday && avoman <= 137)) {
    calType = calType !== "C" ? "B" : "c"; // อธิกวาร 355 วัน (หรือ "c" ถ้าชนกับอธิกมาส รอแก้ทีหลัง)
  }

  let nextNyd;
  if (calType === "A") nextNyd = (nyd + 4) % 7;
  else if (calType === "B") nextNyd = (nyd + 5) % 7;
  else nextNyd = (nyd + 6) % 7; // C หรือ c

  return { year, horakhun, kammacapon, avoman, tithi, weekday, langsak, nyd, leapday, calType, nextNyd, offset: false };
}

/** แก้ปัญหากรณีอธิกมาส/อธิกวารชนกันในปีเดียว โดยตรวจ 5 ปีรอบข้าง (Faraut 1910, หน้า 28) */
function calculateYear0(year) {
  const y = [makeLSYear(year - 2), makeLSYear(year - 1), makeLSYear(year), makeLSYear(year + 1), makeLSYear(year + 2)];

  for (let i = 0; i <= 4; i++) {
    if (y[2].tithi === 24 && y[3].tithi === 6) {
      y[i].calType = "C";
      y[i].nextNyd = (y[i].nextNyd + 2) % 7;
    }
  }

  for (const i of [1, 2, 3]) {
    if (y[i].calType === "c") {
      const j = y[i].nyd === y[i - 1].nextNyd ? 1 : -1;
      y[i + j].calType = "B";
      y[i + j].nextNyd = (y[i + j].nextNyd + 1) % 7;
    }
  }

  for (const i of [1, 2, 3]) {
    if (y[i - 1].nextNyd !== y[i].nyd && y[i].nextNyd !== y[i + 1].nyd) {
      y[i].offset = true;
      y[i].langsak += 1;
      y[i].nyd = (y[i].nyd + 6) % 7;
      y[i].nextNyd = (y[i].nextNyd + 6) % 7;
    }
  }

  for (let i = 0; i <= 4; i++) {
    if (y[i].calType === "c") y[i].calType = "C";
    y[i].caldays = CAL_TYPE_DAY_COUNTS[y[i].calType];
  }

  y[2].firstMonth = "C";
  y[2].firstDay = y[2].langsak;
  y[2].offsetDays = y[2].langsak;
  if (y[2].offsetDays < 6 + (y[2].offset ? 1 : 0)) {
    y[2].firstMonth = "V";
    y[2].firstDay = y[2].offsetDays;
    y[2].offsetDays += 29;
  }
  return y[2];
}

function findDate(calType, days) {
  const table = FIND_DATE_TABLE[calType];
  let month = LUNAR_MONTHS[1];
  let remaining = days;
  for (const [a, b] of table) {
    if (remaining > a) {
      remaining -= a;
      return { month: LUNAR_MONTHS[b], day: remaining };
    }
    month = LUNAR_MONTHS[1];
  }
  return { month, day: remaining };
}

function csDateFromYMD(year, month, day) {
  const year0 = calculateYear0(year);
  let monthRaw = month;
  let dateOffset = null;
  if (month === 5) dateOffset = day;
  else if (month === 6) dateOffset = 29 + day;

  const MP = year0.calType === "C" ? MONTH_POSITION_C : MONTH_POSITION_AB;
  let tmonth = MP.indexOf(month);
  if (dateOffset && dateOffset < year0.offsetDays) {
    tmonth += year0.calType === "C" ? 13 : 12;
    monthRaw += 10;
  }
  const days = MONTH_CUMULATIVE_DAYS[year0.calType][tmonth - 1] + day - year0.offsetDays;

  const horakhun = Math.floor((year * DAYS_IN_800_YEARS + EPOCH_OFFSET) / TIME_UNITS_IN_1_DAY) + 1 + days;
  const avoQuot = Math.floor((horakhun * 11 + 650) / 692);
  const tithi = (avoQuot + horakhun) % 30;

  const displayMonth = (monthRaw === 15 || monthRaw === 16) ? monthRaw - 10 : monthRaw;

  return {
    year, month: displayMonth, monthRaw, day, days, horakhun, tithi, year0,
    leapDay: year0.calType === "B",
    leapMonth: year0.calType === "C",
    julianday: horakhun + CS_JULIAN_DAY_OFFSET,
  };
}

function csDateFromYD(startYear, startDays) {
  let year = startYear;
  let days = startDays;
  let year0 = calculateYear0(year);
  let daysInYear = 365 + (year0.leapday ? 1 : 0);
  while (days > daysInYear) {
    year += 1;
    days -= daysInYear;
    year0 = calculateYear0(year);
    daysInYear = 365 + (year0.leapday ? 1 : 0);
  }
  const { month, day } = findDate(year0.calType, year0.offsetDays + days);
  return csDateFromYMD(year, month, day);
}

function csDateFromJulianDay(jd) {
  const hk = jd - CS_JULIAN_DAY_OFFSET;
  const year = Math.floor((hk * 800 - 373) / 292207);
  let days;
  if (hk % 292207 === 95333) {
    // ทุก 800 ปี วันสุดท้ายของปีอธิกสุรทินที่ตรงกับปีอธิกมาสพอดี สูตร jd->year จะเพี้ยนไป 1 วัน
    days = 365;
    return csDateFromYD(year - 1, days);
  }
  const year0 = calculateYear0(year);
  days = hk - year0.horakhun;
  return csDateFromYD(year, days);
}

function csWeekday(cs) { return cs.horakhun % 7; }

function yearNaksatr(cs) {
  let idx = (cs.year + 11) % 12;
  if (idx === 0) idx = 12;
  return "ปี" + YEAR_NAKSATR[idx];
}

// ── PakDate: ระบบปักขคณนา (กระดานที่พระใช้กำหนดวันพระจริง) ─────────────────
function div(a, b) {
  const c = Math.ceil(a / b);
  return [c, a - (c - 1) * b];
}

function adjustLayout(row, prefix, col) {
  const arr = PAK_LAYOUT[row][1 - prefix];
  if (col > arr.length) return null;
  return arr[col - 1];
}

function pakDateFromJulianDay(jd) {
  const horakhun = jd - PAK_JULIAN_DAY_OFFSET;
  if (horakhun <= 0) {
    throw new Error("PakDate ใช้ได้ตั้งแต่ 28 ม.ค. ค.ศ. 1736 เป็นต้นไปเท่านั้น");
  }

  let days = horakhun % PAK_DAYS_IN_CYCLE;
  if (days === 0) days = PAK_DAYS_IN_CYCLE;
  const cycle = Math.ceil(horakhun / PAK_DAYS_IN_CYCLE);

  const data = [0, 0, 0, 0, 0, 0];
  const pos = [null, null, null, null, null, null];

  const [d0, rem0] = div(days, 16168);
  data[0] = d0;
  pos[0] = [0, d0 - 1];
  let mahachula = PAK_LAYOUT[0][0][d0 - 1];
  let rem = rem0;

  for (const [row, divisor] of [[1, 1447], [2, 251], [3, 59], [4, 15]]) {
    const [dr, r2] = div(rem, divisor);
    rem = r2;
    data[row] = dr;
    let mahachula1 = adjustLayout(row, mahachula, data[row]);
    if (mahachula1 === null) {
      data[row] -= 1;
      rem += divisor;
      mahachula1 = adjustLayout(row, mahachula, data[row]);
    }
    pos[row] = [1 - mahachula, data[row] - 1];
    mahachula = mahachula1;
  }

  data[5] = rem;
  pos[5] = [mahachula, data[5] - 1];

  const pakkhagen = (cycle - 1) * 19612 + (data[0] - 1) * 1095 + (data[1] - 1) * 98 +
    (data[2] - 1) * 17 + (data[3] - 1) * 4 + data[4];
  const isWaxing = pakkhagen % 2 === 0;
  const fortnightDays = pos[5][0] ? 15 : 14; // มหา=ถ้วน(15) / จุล=ขาด(14)
  const dayInFortnight = data[5];
  const val = dayInFortnight / fortnightDays;
  const isWanPhra = val === 4 / 7 || val === 8 / 15 || val === 1; // ขึ้น/แรม 8 ค่ำ และวันสุดปักข์

  return {
    julianday: jd, horakhun, cycle, pakkhagen,
    isWaxing, dayInFortnight,
    fortnightKind: pos[5][0] ? "ถ้วน" : "ขาด", // ปักข์ถ้วน (15 วัน) / ปักข์ขาด (14 วัน)
    isWanPhra,
  };
}

/**
 * ปฏิทินจันทรคติไทยของวันที่ระบุ (ปฏิทินสากล) — ทั้งสองระบบ
 * @param {number} year   ปี ค.ศ.
 * @param {number} month  เดือน 1-12
 * @param {number} day    วันที่ 1-31
 */
export function thaiLunarDate(year, month, day) {
  const jd = toJulianDay(year, month, day);
  const cs = csDateFromJulianDay(jd);
  const pak = pakDateFromJulianDay(jd);

  return {
    julianday: jd,
    chulasakarat: {
      // ระบบสุริยยาตร์/เกณฑ์เดิม — ให้ "เดือนอะไร ปีอะไร จ.ศ.เท่าไร" ครบ
      year: cs.year,
      month: cs.month, // 88 = เดือนแปดหลัง (เดือน 8 ที่สองของปีอธิกมาส)
      phase: cs.day <= 15 ? "ขึ้น" : "แรม",
      dayInPhase: cs.day <= 15 ? cs.day : cs.day - 15,
      weekday: WEEKDAYS_TH[csWeekday(cs)],
      yearAnimal: yearNaksatr(cs),
      leapMonth: cs.leapMonth, // อธิกมาส (ปี 384 วัน)
      leapDay: cs.leapDay, // อธิกวาร (ปี 355 วัน)
    },
    pakkhaganana: {
      // ระบบปักขคณนา — ระบบที่คณะสงฆ์ใช้กำหนดวันพระจริง (ไม่มี "เดือนอะไร" เพราะนับเป็นปักข์ต่อเนื่อง)
      phase: pak.isWaxing ? "ขึ้น" : "แรม",
      dayInPhase: pak.dayInFortnight,
      fortnightKind: pak.fortnightKind,
      isWanPhra: pak.isWanPhra,
    },
  };
}
