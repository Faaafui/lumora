// เช็คเชิงกลไกเนื้อหากริด ZWDS ตาม docs/zwds-content-spec.md หัวข้อ 5
// (คลื่น 1a: leaders 36 + guardians 24 + shapo 36 / คลื่น 1b: yang 36 + yin 36 = 168 ช่อง = กริด Z1 ครบ
//  — ขยาย WAVES ตามคลื่นที่ผูกเพิ่ม / คู่ร่วมวัง 9 คู่ของคลื่น 1b เริ่มทำงานจริงตั้งแต่ผูก yang+yin เข้ามา)
// เช็ค: นับช่องครบ / label ประกอบจากชื่อไทย FREEZE / line ไม่ซ้ำทั่วโปรเจกต์ /
//       แม่แบบเปิด ≤3 ต่อไฟล์ + ≤3 ต่อคอลัมน์วังข้ามไฟล์ / คำต้องห้าม + ห้ามอักษรละติน /
//       ความยาว body / forMale-forFemale ผ่านเกณฑ์เดียวกัน / sourceGap = 0 /
//       fuzz compute(): ทุก key ที่ engine คืนต้อง lookup เจอ + ทุกช่องถูกใช้จริง

import test from "node:test";
import assert from "node:assert/strict";
import "../src/engine/systems/zwds.js";
import { getSystem } from "../src/engine/registry.js";
import { ZWDS_PALACE_KEYS } from "../src/engine/systems/zwds.js";
import { ZWDS_STAR_NAMES, ZWDS_PALACE_NAMES } from "../content/zwds-names.js";
import { zwdsGridLeaders } from "../content/zwds-grid-leaders.js";
import { zwdsGridGuardians } from "../content/zwds-grid-guardians.js";
import { zwdsGridShapo } from "../content/zwds-grid-shapo.js";
import { zwdsGridYang } from "../content/zwds-grid-yang.js";
import { zwdsGridYin } from "../content/zwds-grid-yin.js";
import { thaiNatalContent } from "../content/thai-natal.js";
import { thaiThaksaContent } from "../content/thai-thaksa.js";
import { thaiDailyRuekContent } from "../content/thai-daily-ruek.js";
import { thaiDailyLunarContent } from "../content/thai-daily-lunar.js";
import { thaiBridgeDayContent, thaiKalakiniAlertContent } from "../content/thai-bridge-day.js";
import { thaiBridgeWatchContent } from "../content/thai-bridge-watch.js";
import { thaiUiContent } from "../content/thai-ui.js";
import { tarotContent } from "../content/tarot.js";
import { numerologyContent } from "../content/numerology.js";

const WAVES = [
  { file: "leaders", stars: ["emperor", "general", "judge"], grid: zwdsGridLeaders },
  { file: "guardians", stars: ["empress", "minister"], grid: zwdsGridGuardians },
  { file: "shapo", stars: ["wolf", "marshal", "rebel"], grid: zwdsGridShapo },
  { file: "yang", stars: ["sun", "advisor", "fortunate"], grid: zwdsGridYang },
  { file: "yin", stars: ["moon", "advocator", "sage"], grid: zwdsGridYin },
];
const GRID = Object.assign({}, ...WAVES.map((w) => w.grid));
const GRID_STARS = new Set(WAVES.flatMap((w) => w.stars));

/** คู่ดาวร่วมวังที่เกิดจริง — ยันด้วย engine 3,360 ดวง (docs/research/zwds-engine-survey-2026-08-10.md ข้อ 3)
 *  15 คู่แรกอยู่คลื่น 1a / 9 คู่หลังอยู่คลื่น 1b — ผูกครบทั้ง 24 คู่แล้ว (2026-08-11) */
const COPALACE_PAIRS = [
  ["emperor", "empress"], ["emperor", "marshal"], ["emperor", "minister"], ["emperor", "rebel"], ["emperor", "wolf"],
  ["empress", "general"], ["empress", "judge"], ["general", "marshal"], ["general", "minister"], ["general", "rebel"],
  ["general", "wolf"], ["judge", "marshal"], ["judge", "minister"], ["judge", "rebel"], ["judge", "wolf"],
  ["advisor", "advocator"], ["advisor", "moon"], ["advisor", "sage"], ["advocator", "fortunate"], ["advocator", "sun"],
  ["fortunate", "moon"], ["fortunate", "sage"], ["moon", "sun"], ["sage", "sun"],
];

/** คำเรียกหัวข้อของวังที่ไม่มีคำอื่นแทนได้ — ยกเว้นจากเช็คการ์ดซ้อนเชิงข้อความ (สเปก §5.7)
 *  เพิ่มรายการได้เฉพาะเมื่อพิสูจน์ได้ว่าไม่มีคำแทน ห้ามใช้เป็นทางลัดแก้ test ให้ผ่าน */
const COPALACE_EXEMPT = [
  "พี่น้องและคนรุ่นเดียวกัน",
  "ทั้งลูกลูกศิษย์และ",
  "ลูกลูกศิษย์หรือ",
  "พ่อแม่และผู้ใหญ่",
];

/** ทุกช่องแบน ๆ + ก้อนแยกเพศนับเป็นช่องย่อยของช่องเดิม */
function allCells() {
  const cells = [];
  for (const w of WAVES)
    for (const [key, c] of Object.entries(w.grid)) {
      cells.push({ file: w.file, key, ...c });
      for (const g of ["forMale", "forFemale"])
        if (c[g]) cells.push({ file: w.file, key: `${key}.${g}`, sub: true, label: c.label, line: c[g].line, body: c[g].body });
    }
  return cells;
}

/** line ของเนื้อหาที่ผ่านตรวจแล้วทั้งโปรเจกต์ (ไว้เช็ค line ใหม่ไม่ซ้ำของเก่า) */
function existingProjectLines() {
  const lines = [];
  for (const m of Object.values(thaiNatalContent)) for (const c of Object.values(m)) lines.push(c.line);
  for (const c of Object.values(thaiThaksaContent)) lines.push(c.line);
  for (const r of Object.values(thaiDailyRuekContent))
    for (const d of ["overview", "work", "love", "rhythm"]) lines.push(r[d].line);
  for (const m of Object.values(thaiDailyLunarContent)) for (const c of Object.values(m)) lines.push(c.line);
  for (const c of Object.values(thaiBridgeDayContent)) lines.push(c.line);
  for (const c of Object.values(thaiKalakiniAlertContent)) lines.push(c.line);
  for (const c of Object.values(thaiBridgeWatchContent)) lines.push(c.line);
  for (const m of Object.values(thaiUiContent)) for (const c of Object.values(m)) lines.push(c.line);
  for (const t of tarotContent) lines.push(t.upright.line, t.reversed.line);
  for (const v of Object.values(numerologyContent)) for (const d of ["lifePath", "expression"]) lines.push(v[d].line);
  return lines.filter(Boolean);
}

test("zwds คลื่น 1a+1b: ครบ 168 ช่อง key ตรง engine contract + label ประกอบจากชื่อไทย FREEZE", () => {
  for (const w of WAVES) {
    const expect = w.stars.flatMap((s) => ZWDS_PALACE_KEYS.map((p) => `${s}|${p}`));
    assert.deepEqual(Object.keys(w.grid).sort(), expect.sort(), `key ไฟล์ ${w.file} ไม่ตรง contract`);
    for (const [key, c] of Object.entries(w.grid)) {
      const [s, p] = key.split("|");
      assert.equal(c.label, `${ZWDS_STAR_NAMES[s].th}ใน${ZWDS_PALACE_NAMES[p].th}`,
        `label ${w.file}:${key} ไม่ตรงชื่อไทย FREEZE`);
    }
  }
  assert.equal(Object.keys(GRID).length, 168);
});

test("zwds คลื่น 1a+1b: line ไม่ซ้ำทั่วโปรเจกต์ + แม่แบบเปิด ≤3/ไฟล์ และ ≤3/คอลัมน์วังข้ามไฟล์", () => {
  const cells = allCells();
  // line ของก้อนแยกเพศเป็น optional ตาม contract §2 — ถ้ามีต้องเข้าชุดเช็คซ้ำเหมือนกัน
  for (const c of cells) if (!c.sub) assert.ok(c.line && c.line.length > 0, `line ว่างที่ ${c.file}:${c.key}`);
  const newLines = cells.map((c) => c.line).filter(Boolean);
  const all = [...existingProjectLines(), ...newLines];
  const seen = new Map();
  for (const l of all) {
    assert.ok(!seen.has(l), `line ซ้ำ: "${l}"`);
    seen.set(l, true);
  }
  // แม่แบบเปิด 12 อักษรแรก ≤3 ต่อไฟล์
  for (const w of WAVES) {
    const count = {};
    for (const c of cells.filter((c) => c.file === w.file && !c.sub)) {
      const p = c.line.slice(0, 12);
      count[p] = (count[p] ?? 0) + 1;
    }
    for (const [p, n] of Object.entries(count))
      assert.ok(n <= 3, `แม่แบบเปิด "${p}" ซ้ำ ${n} ครั้งในไฟล์ ${w.file}`);
  }
  // ≤3 ต่อคอลัมน์วังข้ามไฟล์ (จุดเสี่ยงเฉพาะกริดนี้ — สเปก 5.2)
  for (const palace of ZWDS_PALACE_KEYS) {
    const count = {};
    for (const [key, c] of Object.entries(GRID)) {
      if (key.split("|")[1] !== palace) continue;
      const p = c.line.slice(0, 12);
      count[p] = (count[p] ?? 0) + 1;
    }
    for (const [p, n] of Object.entries(count))
      assert.ok(n <= 3, `แม่แบบเปิด "${p}" ซ้ำ ${n} ครั้งในคอลัมน์วัง ${palace} (ข้ามไฟล์)`);
  }
});

test("zwds คลื่น 1a+1b: คำต้องห้าม + ห้ามอักษรละติน + ความยาว body + sourceGap = 0", () => {
  const cells = allCells();
  // คำต้องห้ามทั่วกริด (สเปก 3.5 + 3.10 + ชุดเดิมของโปรเจกต์)
  const BANNED = [
    "ฟันธง", "ศุภเคราะห์", "บาปเคราะห์", "ดาวมาร", "ราศีมาร",
    "ดาวร้าย", "ดาวคุก", "ดาวสังหาร", "เคราะห์ร้าย",
    "เหมาะกับผู้หญิง", "เหมาะกับผู้ชาย", "หนุนสามี",
    "ติดคุก", "เข้าคุก", "เสียชีวิต", "ถึงแก่กรรม",
    "ตำราว่า", "ตามตำรา", "ตามหลักจื่อเวย", "โหราศาสตร์จีนว่า",
  ];
  // คอลัมน์ health: ห้ามชื่อโรค/คำชี้ขาดทางการแพทย์ (สเปก 3.2 + ตาราง 11.1)
  const BANNED_HEALTH = [
    "มะเร็ง", "เนื้องอก", "พิการ", "เสียโฉม", "กามโรค", "โรคติดต่อ",
    "ผ่าตัด", "อัมพาต", "เบาหวาน", "วัณโรค", "โรคหัวใจ", "โรคไต", "โรคตับ",
  ];
  for (const c of cells) {
    assert.ok(typeof c.label === "string" && c.label.length > 0, `ขาด label ที่ ${c.file}:${c.key}`);
    const txt = [c.line, c.body].filter(Boolean).join(" ");
    // ชื่อ en-US ของ iztro หลุด = มีอักษรละติน — เนื้อหาไทยล้วนต้องไม่มีเลย
    assert.ok(!/[A-Za-z]/.test(`${c.label} ${txt}`), `พบอักษรละตินที่ ${c.file}:${c.key}`);
    for (const b of BANNED) assert.ok(!txt.includes(b), `คำต้องห้าม "${b}" ที่ ${c.file}:${c.key}`);
    assert.ok(!/หนู/.test(txt), `พบ "หนู" ที่ ${c.file}:${c.key}`);
    assert.ok(!/พี่(?!น้อง)/.test(txt), `พบสรรพนาม "พี่" ที่ ${c.file}:${c.key}`);
    if (c.key.includes("|health"))
      for (const b of BANNED_HEALTH) assert.ok(!txt.includes(b), `คำชี้ขาดโรค "${b}" ที่ ${c.file}:${c.key}`);
    assert.ok(c.body.length >= 60 && c.body.length <= 700, `body ${c.file}:${c.key} ยาว ${c.body.length}`);
    assert.ok(!("sourceGap" in c), `sourceGap ค้างที่ ${c.file}:${c.key} — ต้องเคลียร์ก่อนส่งตรวจ`);
  }
});

/** §7.6.3 FREEZE (มติผู้ใช้ 2026-08-11) — ทั้งกริด 168 ช่องใช้สรรพนาม "คุณ" สม่ำเสมอทุกประโยครวม line
 *  เหตุผล: ผู้ใช้เห็นการ์ดสองใบของวังเดียวกันพร้อมกันจริง ใบหนึ่งพูด "คนดวงนี้…" คู่กับอีกใบพูด "…ของคุณ"
 *  แล้วอ่านเหมือนมาจากคนละเว็บ / แบบ (ก) บรรยายเป็นบุคคลที่สาม = ยกเลิกแล้ว ห้ามใช้ทุกไฟล์
 *  "เจ้าของดวง" เป็นศัพท์ในบ้าน ห้ามโผล่ในเนื้อหา / "เรา/ของเรา" ห้ามตาม §7.6.11 */
test("zwds สรรพนาม: ทั้งกริดใช้ 'คุณ' แบบเดียว ห้ามบุคคลที่สาม/เรา (สเปก §7.6.3 FREEZE + §7.6.11)", () => {
  // เรียงจากยาวไปสั้น แล้วรายงานเฉพาะคำที่ไม่ใช่ส่วนย่อยของคำที่เจอไปแล้วในช่องเดียวกัน (กันรายงานซ้ำซ้อน)
  const THIRD_PERSON = ["คนดวงนี้", "ดวงชุดนี้", "พลังชุดนี้", "เจ้าของดวง", "ดวงนี้"];
  const hits = [];
  for (const c of allCells()) {
    const txt = [c.line, c.body].filter(Boolean).join(" ");
    const found = [];
    for (const w of THIRD_PERSON)
      if (txt.includes(w) && !found.some((f) => f.includes(w))) found.push(w);
    // "เรา" ต้องใช้ regex ไม่ใช่ includes — "หัวเราะ" มี "เรา" เป็นส่วนย่อย (เจอจริงที่ shapo)
    if (/เรา(?!ะ)/.test(txt)) found.push("เรา");
    for (const w of found) hits.push(`${c.file}:${c.key} :: "${w}"`);
  }
  assert.deepEqual(hits, [], `สรรพนามที่ไม่ใช่ "คุณ" ค้างอยู่:\n  ${hits.join("\n  ")}`);
});

test("zwds การ์ดซ้อน: body ของคู่ร่วมวังจริงในวังเดียวกันห้ามมีข้อความตรงกัน ≥18 อักษร (สเปก §5.7)", () => {
  const N = 18;
  const norm = (s) => s.replace(/\s+/g, "");
  const grams = (s) => {
    const g = new Set();
    for (let i = 0; i + N <= s.length; i++) g.add(s.slice(i, i + N));
    return g;
  };
  const exempt = (g) => COPALACE_EXEMPT.some((e) => norm(e).includes(g) || g.includes(norm(e)));
  const hits = [];
  for (const [a, b] of COPALACE_PAIRS)
    for (const p of ZWDS_PALACE_KEYS) {
      const A = GRID[`${a}|${p}`], B = GRID[`${b}|${p}`];
      if (!A || !B) continue; // กันไว้เผื่อคลื่นถัดไปที่ยังไม่ผูกไฟล์
      const ga = grams(norm(A.body));
      for (const g of grams(norm(B.body)))
        if (ga.has(g) && !exempt(g)) { hits.push(`${a}|${p} × ${b}|${p} :: "${g}"`); break; }
    }
  assert.deepEqual(hits, [], `เนื้อทับกันในวังเดียวกันของคู่ร่วมวังจริง:\n  ${hits.join("\n  ")}`);
});

test("zwds สูตรปิดท้าย: 'ลอง' ≤1 ใน 3 ของช่องต่อไฟล์ + ห้ามทั้งสองใบของคู่ร่วมวังจริง (สเปก §7.6.10)", () => {
  for (const w of WAVES) {
    const cells = Object.values(w.grid);
    const n = cells.filter((c) => c.body.match(/(^|\s)ลอง/)).length;
    const cap = Math.floor(cells.length / 3);
    assert.ok(n <= cap, `ไฟล์ ${w.file} ใช้สูตรปิด "ลอง" ${n} ช่อง เกินโควตา ${cap}`);
  }
  const clash = [];
  for (const [a, b] of COPALACE_PAIRS)
    for (const p of ZWDS_PALACE_KEYS) {
      const A = GRID[`${a}|${p}`], B = GRID[`${b}|${p}`];
      if (A?.body.match(/(^|\s)ลอง/) && B?.body.match(/(^|\s)ลอง/)) clash.push(`${a}|${p} × ${b}|${p}`);
    }
  assert.deepEqual(clash, [], `คู่ร่วมวังที่ปิดท้ายด้วย "ลอง" ทั้งสองใบ:\n  ${clash.join("\n  ")}`);
});

test("zwds คลื่น 1a+1b fuzz: ทุก key ที่ engine คืนต้อง lookup เจอ + ทั้ง 168 ช่องถูกใช้จริง", () => {
  const sys = getSystem("zi-wei-dou-shu");
  const used = new Set();
  // กวาด 112 ดวง (ทุก 4 ปี x 4 วัน x 2 เวลา) — วัดแล้วครอบครบทั้ง 168 ช่องโดยไม่ต้องขยายชุดกวาด (2026-08-11)
  for (let y = 1950; y <= 2005; y += 4)
    for (const md of ["01-05", "05-20", "09-15", "11-30"])
      for (const bt of ["05:00", "22:30"]) {
        const r = sys.compute({ birthDate: `${y}-${md}`, birthTime: bt, gender: "female" });
        for (const p of r.palaces)
          for (const s of p.majorStars) {
            if (!GRID_STARS.has(s)) continue; // กันดาวนอกกริด Z1 (ครบ 14 ดวงแล้ว — เหลือไว้กันรีเกรสชัน)
            const key = `${s}|${p.name}`;
            assert.ok(GRID[key], `engine คืน ${key} แต่ lookup ไม่เจอ`);
            used.add(key);
          }
      }
  assert.equal(used.size, 168, `ช่องถูกใช้จริง ${used.size}/168`);
});
