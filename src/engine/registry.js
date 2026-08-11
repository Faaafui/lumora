// LUMORA — ทะเบียนศาสตร์ทำนาย (plug-in pattern)
//
// เหตุผลที่ทำแบบนี้: ผู้ใช้ตั้งใจรวมหลายศาสตร์ตั้งแต่ v1 (ไทย, ไพ่ยิปซี, เลขศาสตร์+เบอร์มงคล,
// และรอผลรีเสิร์ชอีก 2 ตัว) และจะทยอยเพิ่มศาสตร์ใหม่ในอนาคต ระบบหลัก (app.js) จึงต้องไม่รู้จัก
// รายละเอียดของศาสตร์ใดศาสตร์หนึ่งเป็นการเฉพาะ — เพิ่ม/ถอดศาสตร์ = เพิ่ม/ลบไฟล์ใน systems/ แล้ว
// import เข้ามา register ที่นี่ ไม่ต้องแก้ app.js หรือ registry.js เอง
//
// สถานะ (2026-08-07): โครงเปล่า ยังไม่มีศาสตร์ไหน compute() จริง — ทุกตัวที่ import เข้ามาตอนนี้
// เป็น stub รอสเปกเนื้อหาที่ผ่านเขียนเก่ง+ตรวจทานก่อน

const systems = new Map();

/**
 * ลงทะเบียนศาสตร์หนึ่งตัว
 * @param {object} system
 * @param {string} system.id            คีย์ไม่ซ้ำ เช่น "tarot", "thai-lakhana"
 * @param {string} system.nameTh        ชื่อที่โชว์ในหน้าเว็บ
 * @param {string[]} system.requiredInputs  ข้อมูลที่ต้องขอจากผู้ใช้ เช่น ["birthDate","birthTime","birthPlace"]
 *   ค่าที่ตกลงกันไว้ (ขยายได้): birthDate, birthTime, birthPlace, fullName, phoneNumber
 * @param {(userData: object, ctx: object) => object} system.compute
 *   คืนค่าเป็น "ผลดิบ" (ตัวเลข/คีย์) เท่านั้น — การแปลงเป็นข้อความคำทำนายเป็นหน้าที่ของ content
 *   lookup แยกต่างหาก (ตามแนวทาง Ferryman: engine คำนวณ, เนื้อหาเป็น matrix ที่เขียนไว้ล่วงหน้า)
 * @param {string} [system.status]      สถานะการพัฒนา เช่น "stub", "engine ready — รอเนื้อหา", "ready"
 */
export function registerSystem(system) {
  const required = ["id", "nameTh", "requiredInputs", "compute"];
  for (const key of required) {
    if (!(key in system)) throw new Error(`registerSystem: ขาดฟิลด์ "${key}" (id ที่ให้มา: ${system.id ?? "ไม่ทราบ"})`);
  }
  if (systems.has(system.id)) throw new Error(`registerSystem: id ซ้ำ "${system.id}"`);
  systems.set(system.id, system);
}

export function getSystem(id) {
  return systems.get(id);
}

export function listSystems() {
  return [...systems.values()];
}
