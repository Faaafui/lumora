// ตัวแปลงข้อความไทย -> อักษรโรมันแบบ RTGส (ราชบัณฑิตยสภา, ประกาศ 11 ม.ค. 2542)
// เขียนขึ้นเองจากตารางกฎทางการ (ดู docs/research/rtgs-romanization-2026-08-07.md หัวข้อ 2 ซึ่ง
// คัดลอกมาจากเอกสารราชบัณฑิตยสถานโดยตรง) แนวทางจัดการพยัญชนะควบ/การันต์อ้างอิงโครงสร้างจาก
// PyThaiNLP `royin.py` (Apache-2.0 — https://github.com/PyThaiNLP/pythainlp/blob/dev/pythainlp/transliterate/royin.py)
// เป็นไกด์ ไม่ได้คัดลอกโค้ดบรรทัดต่อบรรทัด เขียนใหม่เป็น JS ทั้งหมด
//
// **ข้อจำกัดที่รู้อยู่แล้ว (อย่าลบคอมเมนต์นี้)**:
// 1. การแบ่งพยางค์ในคำที่ไม่มีสระนำ (เ/แ/โ/ไ/ใ) คั่นชัดเจน เช่น "ธนพล" (ธน+พล) ยังไม่รับประกัน
//    ถูกต้อง 100% — ใช้ heuristic แบบ greedy (ดูฟังก์ชัน splitSyllables) ซึ่งพลาดได้กับชื่อบางแบบ
// 2. ฤ ออกเสียงได้ 3 แบบ (rue/ri/roe) ไม่มีกฎ mechanical ตายตัว ใช้ EXCEPTION_WORDS แทน —
//    ชื่อที่มี ฤ และไม่อยู่ในลิสต์นี้จะได้ผลลัพธ์ที่อาจผิด
// 3. พยัญชนะควบกล้ำต้นคำ (กร-, ปล- ฯลฯ) จัดการแบบเบื้องต้นเท่านั้น ยังไม่ครบทุกเคส
// ก่อนใช้เป็นมาตรฐานเดียวของระบบเลขศาสตร์ ควรทดสอบกับชื่อจริงหลากหลายแบบเพิ่มเติม

const INITIAL = {
  "ก": "k", "ข": "kh", "ฃ": "kh", "ค": "kh", "ฅ": "kh", "ฆ": "kh",
  "ง": "ng", "จ": "ch", "ฉ": "ch", "ช": "ch", "ซ": "s", "ฌ": "ch",
  "ญ": "y", "ฎ": "d", "ฏ": "t", "ฐ": "th", "ฑ": "th", "ฒ": "th",
  "ณ": "n", "ด": "d", "ต": "t", "ถ": "th", "ท": "th", "ธ": "th",
  "น": "n", "บ": "b", "ป": "p", "ผ": "ph", "ฝ": "f", "พ": "ph",
  "ฟ": "f", "ภ": "ph", "ม": "m", "ย": "y", "ร": "r", "ล": "l",
  "ว": "w", "ศ": "s", "ษ": "s", "ส": "s", "ห": "h", "ฬ": "l",
  "อ": "", "ฮ": "h",
};

const FINAL = {
  "ก": "k", "ข": "k", "ค": "k", "ฆ": "k",
  "ง": "ng",
  "จ": "t", "ช": "t", "ซ": "t", "ฌ": "t", "ญ": "n", "ฎ": "t", "ฏ": "t",
  "ฐ": "t", "ฑ": "t", "ฒ": "t", "ด": "t", "ต": "t", "ถ": "t", "ท": "t", "ธ": "t",
  "ณ": "n", "น": "n", "ร": "n", "ล": "n", "ฬ": "n",
  "บ": "p", "ป": "p", "ผ": "p", "ฝ": "p", "พ": "p", "ฟ": "p", "ภ": "p",
  "ม": "m",
  "ย": "", "ว": "", "ห": "", "อ": "", "ฮ": "",
};

const TONE_MARKS = /[่้๊๋]/g;
const KARAN = "์"; // ์ ทัณฑฆาต

// คำที่มี ฤ/ฦ (ออกเสียงได้ 3 แบบ ไม่มีกฎตายตัว) + คำยืมบาลี-สันสกฤตสะกดผิดปกติที่กฎทั่วไปจับไม่ได้
// (ดูคำเตือนหัวไฟล์ข้อ 2 และ 5) — เพิ่มคำใหม่ที่เจอปัญหาระหว่างทดสอบได้ที่นี่ เขียนคีย์ตามตัวสะกด
// จริงได้เลย (มีวรรณยุกต์/การันต์ก็ได้) เพราะแปลงเป็นรูปตัดวรรณยุกต์แล้วก่อนใช้จริง (ดูด้านล่าง)
const EXCEPTION_WORDS_RAW = {
  "ฤทธิ์": "rit", "ฤทัย": "ruethai", "ฤกษ์": "roek", "ฤๅษี": "ruesi", "ฤษี": "ruesi",
  "ญาติ": "yat", // สะกดแบบบาลี-สันสกฤต (ติ ท้ายคำออกเสียงแค่ "t") กฎทั่วไปจับไม่ได้
  "จันทร์": "chan", // ตัวอย่างหลักจากเอกสาร RTGS เอง — ทร์ ท้ายคำถูกกลืนเสียงทั้งคู่ (multi-letter การันต์)
  // ทร ออกเสียง ซ — เฉพาะบางคำ (ไม่มีกฎ mechanical ตายตัว คำบาลี-สันสกฤตอย่าง "จันทรา" ยังเป็น
  // th+r ปกติ) จึงเก็บเป็นรายคำที่พบบ่อยในชื่อ/คำจริง ตามตัวอย่างเอกสารทางการ (ทราย=sai)
  "ทราย": "sai", "ทราบ": "sap", "ทรง": "song", "ทรัพย์": "sap", "ทรุด": "sut",
  "โทรม": "som", "แทรก": "saek", "ไทร": "sai", "ทรวง": "suang",
};

// พยัญชนะที่ขึ้นต้นคำแล้วตามด้วย ร/ล/ว เป็น "อักษรควบกล้ำจริง" ได้ (เช่น กร-, ปล-, ขว-)
// พยัญชนะอื่น (เช่น ร ก่อน ว ใน "รวม") ตามด้วย ว มักเป็นรูปสระ "อัวลดรูป" ไม่ใช่ควบกล้ำ
// จึงจำกัด cluster-detection ไว้เฉพาะกลุ่มนี้ (ยังไม่ครบทุกเคสจริง แต่ลดการเดาผิดเห็นชัด ๆ ลงได้มาก)
const CLUSTER_INITIALS = new Set(["ก", "ข", "ค", "ต", "ถ", "ท", "ป", "ผ", "พ", "ฝ", "ฟ"]);
// พยัญชนะกลุ่ม "อักษรนำ" — ถ้า ห หรือ อ ตามด้วยตัวใดตัวหนึ่งในนี้ ตัวนำจะไม่ออกเสียง (silent)
// เสียงจริงมาจากพยัญชนะตัวที่สอง เช่น หรือ=rue (ไม่ใช่ hrue), หนู=nu, อย่า=ya
const LEADING_SILENT_PARTNERS = new Set(["ง", "ญ", "น", "ม", "ย", "ร", "ล", "ว"]);

/** ตัดวรรณยุกต์ + จัดการการันต์แบบง่าย (ตัดตัวอักษรเดี่ยวที่มี ์ กำกับทิ้ง — ไม่ครอบคลุมการันต์
 *  ที่ครอบพยัญชนะควบหลายตัว เช่น "จันทร์" ซึ่งเป็น known limitation ข้อ 3 ของไฟล์นี้) */
function stripMarks(s) {
  s = s.replace(TONE_MARKS, "");
  s = s.replace(new RegExp(".?" + KARAN, "g"), "");
  return s;
}

// EXCEPTION_WORDS ใช้เทียบกับข้อความที่ตัดวรรณยุกต์/การันต์ไปแล้ว (เพราะ romanizeWord ตัดก่อนเสมอ)
// จึงต้อง normalize คีย์ให้ผ่าน stripMarks เหมือนกันตอนโหลดโมดูล ไม่งั้นคีย์ที่มี ์ เช่น "ฤทธิ์"
// จะไม่มีวันแมตช์กับข้อความจริงที่ถูกตัด ์ ออกไปแล้ว (เคยเป็นบั๊กจริงระหว่างพัฒนา แก้ไว้ตรงนี้)
const EXCEPTION_WORDS = Object.fromEntries(
  Object.entries(EXCEPTION_WORDS_RAW).map(([k, v]) => [stripMarks(k), v])
);

// รูปสระ — ทุก pattern ต้อง "จับทั้งสตริง" พอดี (จะ anchor ด้วย ^...$ ตอนใช้งานจริง) เรียงจาก
// ยาว/เฉพาะเจาะจงไปหาสั้น/ทั่วไป เพราะบางรูปสระ "ดูเหมือน" มีพยัญชนะท้ายปน (เช่น -าย, -ัว, -อย)
// แต่จริง ๆ ตัวท้ายเป็นส่วนของเสียงสระ/สระประสม ไม่ใช่ตัวสะกด — ต้องเช็ค pattern ยาวก่อนเสมอ
// C = ตำแหน่งพยัญชนะต้น (แทนด้วย "C" ชั่วคราวระหว่าง matching)
const VOWEL_PATTERNS = [
  [/^เCียะ$/, "", "ia"], // เผียะ (ไม่ค่อยพบ แต่ใส่ไว้ให้ครบ)
  [/^เCีย$/, "", "ia"], [/^เCือะ$/, "", "uea"], [/^เCือ$/, "", "uea"],
  [/^แC็ว$/, "", "aeo"], [/^แCว$/, "", "aeo"], [/^เC็ว$/, "", "eo"], [/^เCว$/, "", "eo"],
  [/^เCือย$/, "", "ueai"], [/^Cวย$/, "", "uai"], [/^เCอย$/, "", "oei"],
  [/^เCียว$/, "", "iao"],
  [/^เCาะ$/, "", "o"], [/^เCา$/, "", "ao"], [/^Cาว$/, "", "ao"],
  [/^เC็ก$/, "", "e"], // เ-ะ ที่มีตัวสะกด ลดรูปเป็น เ-็-
  [/^ใC$/, "", "ai"], [/^ไC$/, "", "ai"], [/^ไCย$/, "", "ai"], [/^Cัย$/, "", "ai"], [/^Cาย$/, "", "ai"],
  [/^Cิว$/, "", "io"], [/^Cุย$/, "", "ui"],
  [/^Cวะ$/, "", "ua"], [/^Cัวะ$/, "", "ua"], [/^Cัว$/, "", "ua"], [/^Cว$/, "", "ua"],
  [/^โCย$/, "", "oi"], [/^Cอย$/, "", "oi"], [/^เCย$/, "", "oei"],
  [/^เCอะ$/, "", "oe"],
  [/^เCะ$/, "", "e"], [/^เC็$/, "", "e"], [/^เC$/, "", "e"],
  [/^แCะ$/, "", "ae"], [/^แC$/, "", "ae"],
  [/^โCะ$/, "", "o"], [/^โC$/, "", "o"],
  [/^เCิ$/, "", "oe"], [/^เCอ$/, "", "oe"],
  [/^Cอ$/, "", "o"],
  [/^Cะ$/, "", "a"], [/^Cัน$/, "an", ""], [/^Cั$/, "", "a"],
  [/^Cาม$/, "am", ""], [/^Cา$/, "", "a"],
  [/^Cิ$/, "", "i"], [/^Cี$/, "", "i"],
  [/^Cึ$/, "", "ue"], [/^Cื$/, "", "ue"],
  [/^Cุ$/, "", "u"], [/^Cู$/, "", "u"],
  [/^Cำ$/, "", "am"],
];

/** ลองจับ vowelPart ทั้งสตริงกับ VOWEL_PATTERNS ทุกอัน คืน roman ของสระถ้าเจอ ไม่งั้นคืน null */
function matchVowel(vowelPart) {
  for (const [pattern, pre, post] of VOWEL_PATTERNS) {
    const m = vowelPart.match(pattern);
    if (m) return (pre === "$1" ? m[1] : pre) + post;
  }
  return null;
}

/** ลองแปลง "พยางค์แรก" ของ remaining ให้ยาวที่สุดเท่าที่ยัง match รูปสระที่รู้จัก (greedy longest
 *  match) แล้วคืน { roman, consumed } (consumed = จำนวนตัวอักษรไทยที่พยางค์นี้กินไป)
 *
 *  **ทำไมต้องเป็น greedy search แทนที่จะตัดพยางค์ล่วงหน้า**: คำไทยหลายพยางค์ที่ไม่มีสระนำ (เ/แ/โ/ไ/ใ)
 *  คั่นชัดเจน เช่น "สมชาย" ไม่มีจุดคั่นพยางค์ในตัวสะกดเลย ต้องลองความยาวหลาย ๆ แบบจนกว่าจะเจอ
 *  ความยาวที่ประกอบเป็นรูปสระที่ถูกต้องได้ — ถ้าเดาพยางค์ผิด (โดยเฉพาะคำยืมบาลี-สันสกฤตแบบ "ธนพล")
 *  ผลลัพธ์อาจไม่ตรงกับที่คนอ่านจริง แต่อย่างน้อย**ต้องกินตัวอักษรครบทุกตัว ไม่ทิ้งตัวท้าย ๆ ไปเงียบ ๆ**
 *  (นี่คือบั๊กที่แก้ไปแล้ว — เดิมคืนแค่พยางค์แรกแล้วเงียบทิ้งส่วนที่เหลือทั้งคำ) */
function consumeSyllable(remaining) {
  if (EXCEPTION_WORDS[remaining]) return { roman: EXCEPTION_WORDS[remaining], consumed: remaining.length };
  for (const [word, roman] of Object.entries(EXCEPTION_WORDS)) {
    if (remaining.startsWith(word)) return { roman, consumed: word.length };
  }

  const leadVowelMatch = remaining.match(/^[เแโไใ]/);
  const leadVowel = leadVowelMatch ? leadVowelMatch[0] : "";
  const rest = remaining.slice(leadVowel.length);

  // อักษรนำ: ห หรือ อ ตามด้วยพยัญชนะสะกวรรค (ง ญ น ม ย ร ล ว) — ตัวนำไม่ออกเสียง เสียงจริงมาจาก
  // ตัวที่สอง (เช่น หรือ=rue, หนู=nu) จึงข้ามตัวนำไปเลยแทนที่จะแปลเป็น "h"/"" ตามปกติ
  const leadConsumed = (rest[0] === "ห" || rest[0] === "อ") && LEADING_SILENT_PARTNERS.has(rest[1]) ? 1 : 0;
  const initialChar = rest[leadConsumed];
  if (!(initialChar in INITIAL)) {
    // เจอตัวอักษรที่ไม่รู้จัก (เลข/อังกฤษ/ช่องว่าง) — กินไป 1 ตัวเป็นค่าดิบ กันลูปค้าง
    return { roman: remaining[0] ?? "", consumed: 1 };
  }
  const initialRoman = INITIAL[initialChar];
  const afterInitial = rest.slice(leadConsumed + 1);

  // ต้องเช็คว่าส่วนที่ "เหลือ" หลังกินพยางค์นี้ไปแล้ว เริ่มต้นได้ถูกต้องไหม (ว่างเปล่า หรือขึ้นด้วย
  // พยัญชนะ/สระนำ) — ใช้ทั้งกฎ รร ด้านล่างและลูป greedy ท้ายฟังก์ชัน
  // เงื่อนไขเพิ่ม: พยางค์ใหม่ขึ้นต้นด้วย รร ไม่ได้ (รร ต้องเกาะพยัญชนะต้นของมันในพยางค์เดียวกัน
  // เสมอ — ไม่งั้น "สุวรรณ" จะถูกตัดเป็น สุว|รรณ แล้วอ่านเพี้ยนทั้งคำ)
  const canStartNext = (s) => s.length === 0 || (/^[เแโไใก-ฮ]/.test(s) && !/^รร/.test(s));

  // รร (ร หัน) — กฎทางการ RTGS: มีตัวสะกดตาม = สระ a (สรรพ=sap, กรรม=kam), ไม่มีตัวสะกด = an
  // (สวรรค์=sawan, สรรหา=sanha) — ต้องเช็คก่อน cluster detection ไม่งั้น ร ตัวแรกของ รร จะถูก
  // เข้าใจผิดเป็นควบกล้ำ (เช่น กรรม จะกลายเป็น กร-)
  if (afterInitial.startsWith("รร")) {
    const afterRR = afterInitial.slice(2);
    const fin = afterRR[0];
    const basePrefix = leadVowel.length + 1 + leadConsumed;
    if (fin && fin in FINAL && FINAL[fin] && canStartNext(afterRR.slice(1))) {
      return { roman: initialRoman + "a" + FINAL[fin], consumed: basePrefix + 3 };
    }
    return { roman: initialRoman + "an", consumed: basePrefix + 2 };
  }

  // พยัญชนะควบกล้ำต้นคำแบบง่าย — จำกัดเฉพาะพยัญชนะต้นที่ควบกล้ำได้จริง (ดู CLUSTER_INITIALS)
  // กัน "รวม" (ร+ว = สระอัวลดรูป) ไม่ให้ถูกเข้าใจผิดเป็นควบกล้ำ (known limitation: ยังไม่ครบทุกเคส)
  let clusterRoman = "";
  let tailStart = afterInitial;
  if (CLUSTER_INITIALS.has(initialChar) && /^[รลว]/.test(afterInitial) && afterInitial.length > 1) {
    const c2 = afterInitial[0];
    clusterRoman = c2 === "ร" ? "r" : c2 === "ล" ? "l" : "w";
    tailStart = afterInitial.slice(1);
  }

  const prefixLen = leadVowel.length + 1 + leadConsumed + (clusterRoman ? 1 : 0);
  const maxTail = Math.min(tailStart.length, 4); // pattern สระที่ยาวที่สุดที่มีอยู่กิน tail ~4 ตัว

  // หมายเหตุ canStartNext (ประกาศไว้ด้านบนก่อนกฎ รร): ถ้าเหลือแค่ "สระลอย" ที่ขึ้นต้นพยางค์ใหม่
  // ไม่ได้ (เช่น ั, ี, ึ ลอย ๆ) แปลว่าตัดพยางค์ผิดจุด ต้องลอง len อื่นต่อ ไม่ใช่รีบคืนค่าที่ทำให้
  // พยางค์ถัดไปพังทันที (เคยเป็นบั๊กจริงกับ "วิชัย" ที่ตัดผิดเป็น "wit"+เหลือ "ัย" ลอย ๆ)

  // ไล่ความยาว tail จากยาวสุดไปสั้นสุด (greedy longest match) ลองทั้งแบบเต็ม (สระอย่างเดียว)
  // และแบบตัดตัวท้ายสุดออกมาเป็นตัวสะกด ใครเจอก่อนที่ความยาวมากกว่าคือคำตอบ (ต้องผ่าน canStartNext ด้วย)
  for (let len = maxTail; len >= 0; len--) {
    const chunk = tailStart.slice(0, len);
    const rest = tailStart.slice(len);
    if (!canStartNext(rest)) continue;
    // ห้ามตัดพยางค์กลางคู่ รร (เช่น "สวรร" ตัดเป็น สวร|ร ไม่ได้ — รร เป็นหน่วยเดียวแยกไม่ได้)
    if (len > 0 && tailStart[len - 1] === "ร" && tailStart[len] === "ร") continue;
    const full = matchVowel(leadVowel + "C" + chunk);
    if (full !== null) {
      return { roman: initialRoman + clusterRoman + full, consumed: prefixLen + len };
    }
    if (len > 0) {
      const finalChar = chunk[len - 1];
      const withoutFinal = chunk.slice(0, -1);
      if (finalChar in FINAL) {
        const stripped = matchVowel(leadVowel + "C" + withoutFinal);
        if (stripped !== null) {
          return { roman: initialRoman + clusterRoman + stripped + FINAL[finalChar], consumed: prefixLen + len };
        }
        if (!withoutFinal && !leadVowel) {
          // พยางค์ปิดไม่มีรูปสระเลย (พยัญชนะต้น+ตัวสะกดล้วน เช่น "นก","พร") — สระโดยนัยเป็นเสียง "o"
          return { roman: initialRoman + clusterRoman + "o" + FINAL[finalChar], consumed: prefixLen + len };
        }
      }
    }
  }
  // ไม่มีตัวสะกด ไม่มีรูปสระเลย (พยัญชนะต้นเดี่ยว ๆ) — สระโดยนัยเป็นเสียง "a" กินแค่ตัวพยัญชนะต้น
  return { roman: initialRoman + clusterRoman + "a", consumed: prefixLen };
}

/** จุดเข้าใช้งานหลัก: ชื่อไทย (หนึ่งคำ ไม่มีช่องว่างภายใน) -> RTGS — กินทีละพยางค์จนหมดคำเสมอ
 *  (ไม่ทิ้งตัวอักษรท้าย ๆ แม้เดาพยางค์ผิดในคำยาก ดูคำเตือน consumeSyllable) สำหรับชื่อเต็มให้แยก
 *  ชื่อ/นามสกุลด้วยช่องว่างก่อนแล้วเรียกฟังก์ชันนี้ทีละคำ (ดู romanizeFullName) */
export function romanizeWord(word) {
  let remaining = stripMarks(word);
  let out = "";
  let guard = 0;
  while (remaining.length > 0 && guard++ < 50) {
    const { roman, consumed } = consumeSyllable(remaining);
    out += roman;
    remaining = remaining.slice(Math.max(consumed, 1)); // Math.max กันลูปค้างถ้า consumed หลุด 0
  }
  return out;
}

/** ชื่อเต็ม "ชื่อ นามสกุล" -> "Chue Namsakun" (ตัวพิมพ์ใหญ่ขึ้นต้นแต่ละคำตามกฎ RTGS ข้อ 2.3) */
export function romanizeFullName(fullNameThai) {
  return fullNameThai
    .trim()
    .split(/\s+/)
    .map((w) => {
      const r = romanizeWord(w);
      return r.charAt(0).toUpperCase() + r.slice(1);
    })
    .join(" ");
}
