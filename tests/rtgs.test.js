// ทดสอบ src/lib/rtgs.js กับตัวอย่างทางการทั้งหมดจากเอกสารราชบัณฑิตยสภา
// (คัดจากตารางใน docs/research/rtgs-romanization-2026-08-07.md หัวข้อ 2.1 + 2.2)
// รันด้วย: npm test  (node --test tests/)

import { test } from "node:test";
import assert from "node:assert/strict";
import { romanizeWord, romanizeFullName } from "../src/lib/rtgs.js";

// ตัวอย่างทางการ — ทุกคู่ต้องผ่าน ถ้าตกแม้ข้อเดียวถือว่า engine ถดถอย ห้าม commit
const OFFICIAL_EXAMPLES = [
  // ตารางพยัญชนะ (2.1)
  ["กา", "ka"], ["นก", "nok"], ["ขอ", "kho"], ["สุข", "suk"], ["งาม", "ngam"], ["สงฆ์", "song"],
  ["จีน", "chin"], ["อำนาจ", "amnat"], ["ชิน", "chin"], ["คช", "khot"], ["ซา", "sa"], ["กาซ", "kat"],
  ["ทราย", "sai"], ["ศาล", "san"], ["ญาติ", "yat"], ["ชาญ", "chan"], ["ฎีกา", "dika"], ["กฎ", "kot"],
  ["ด้าย", "dai"], ["เป็ด", "pet"], ["ปฏิมา", "patima"], ["ตา", "ta"], ["จิต", "chit"], ["ฐาน", "than"],
  ["มณฑล", "monthon"], ["ถ่าน", "than"], ["ทอง", "thong"], ["ประณีต", "pranit"], ["น้อย", "noi"],
  ["ใบ", "bai"], ["กาบ", "kap"], ["ไป", "pai"], ["บาป", "bap"], ["ผา", "pha"], ["พงศ์", "phong"],
  ["สำเภา", "samphao"], ["ฝั่ง", "fang"], ["ฟ้า", "fa"], ["ม้าม", "mam"], ["ยาย", "yai"], ["ร้อน", "ron"],
  ["พร", "phon"], ["ลาน", "lan"], ["วาย", "wai"], ["หา", "ha"], ["ฮา", "ha"],
  ["ฤๅษี", "ruesi"], ["ฤษี", "ruesi"], ["ฤทธิ์", "rit"], ["ฤกษ์", "roek"],
  // ตารางสระ (2.2)
  ["ปะ", "pa"], ["วัน", "wan"], ["สรรพ", "sap"], ["มา", "ma"], ["สรรหา", "sanha"], ["สวรรค์", "sawan"],
  ["รำ", "ram"], ["มิ", "mi"], ["มีด", "mit"], ["นึก", "nuek"], ["หรือ", "rue"], ["ลุ", "lu"], ["หรู", "ru"],
  ["เละ", "le"], ["เล็ง", "leng"], ["เลน", "len"], ["และ", "lae"], ["แสง", "saeng"], ["โละ", "lo"],
  ["ลม", "lom"], ["โล", "lo"], ["เลาะ", "lo"], ["ลอม", "lom"], ["เลอะ", "loe"], ["เหลิง", "loeng"],
  ["เธอ", "thoe"], ["เผียะ", "phia"], ["เลียน", "lian"], ["เลือก", "lueak"], ["ผัวะ", "phua"],
  ["มัว", "mua"], ["รวม", "ruam"], ["ใย", "yai"], ["ไล", "lai"], ["วัย", "wai"], ["ไทย", "thai"],
  ["สาย", "sai"], ["เมา", "mao"], ["นาว", "nao"], ["ลุย", "lui"], ["โรย", "roi"], ["ลอย", "loi"],
  ["เลย", "loei"], ["เลื้อย", "lueai"], ["มวย", "muai"], ["ลิ่ว", "lio"], ["เร็ว", "reo"], ["เลว", "leo"],
  ["แผล็ว", "phlaeo"], ["แมว", "maeo"], ["เลี้ยว", "liao"],
];

// ชื่อคนไทยจริงที่เคยตรวจแล้วว่าออกถูก — กันการถดถอยจากการแก้ engine ภายหลัง
const NAME_REGRESSIONS = [
  ["สมชาย", "somchai"], ["วิชัย", "wichai"], ["จันทร์", "chan"], ["ฤทัย", "ruethai"],
  ["สุขสันต์", "suksan"], ["กรรม", "kam"], ["ธรรม", "tham"], ["วรรณ", "wan"],
  ["สุวรรณ", "suwan"], ["ทรงพล", "songphon"],
];

// ข้อจำกัดที่รู้อยู่แล้ว (ดูคอมเมนต์หัวไฟล์ rtgs.js) — ค่า current คือผลปัจจุบันที่ "ยังไม่ตรงกับ
// ที่คนอ่านจริง" (ค่า correct) — ทดสอบว่าค่า current ไม่เปลี่ยนเงียบ ๆ ถ้าวันไหนแก้ engine แล้ว
// test นี้ตก แปลว่า limitation เปลี่ยน ให้ย้ายคู่นั้นขึ้น NAME_REGRESSIONS พร้อมอัปเดตเอกสาร
const KNOWN_LIMITATIONS = [
  { word: "ธนพล", correct: "thanaphon", current: "thonphon" }, // แบ่งพยางค์บาลี-สันสกฤตไม่มีสระนำ
  { word: "พรทิพย์", correct: "phonthip", current: "phrathip" }, // พ+ร ถูกจับเป็นควบกล้ำข้ามขอบพยางค์
];

test("ตัวอย่างทางการ RTGS ผ่านครบทุกคู่", () => {
  for (const [th, expected] of OFFICIAL_EXAMPLES) {
    assert.equal(romanizeWord(th), expected, `ตัวอย่างทางการ: ${th}`);
  }
});

test("ชื่อจริง regression ไม่ถดถอย", () => {
  for (const [th, expected] of NAME_REGRESSIONS) {
    assert.equal(romanizeWord(th), expected, `ชื่อ regression: ${th}`);
  }
});

test("known limitation ยังคงพฤติกรรมเดิม (เปลี่ยนเมื่อไรต้องรู้ตัว)", () => {
  for (const { word, correct, current } of KNOWN_LIMITATIONS) {
    const got = romanizeWord(word);
    assert.notEqual(current, correct, `${word}: ถ้า current==correct ให้ย้ายขึ้น NAME_REGRESSIONS`);
    assert.equal(got, current, `${word}: พฤติกรรมเปลี่ยนจากที่บันทึกไว้ (คาดว่ายังเป็น ${current})`);
  }
});

test("romanizeFullName แยกคำ + ขึ้นต้นตัวใหญ่ตามกฎ 2.3", () => {
  assert.equal(romanizeFullName("สมชาย ใจดี"), "Somchai Chaidi");
  assert.equal(romanizeFullName("  สมชาย   ใจดี  "), "Somchai Chaidi"); // ช่องว่างเกินต้องไม่พัง
});
