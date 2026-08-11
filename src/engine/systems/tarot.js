// ไพ่ยิปซี/ทาโรต์ — ไม่ต้องใช้ข้อมูลส่วนตัวผู้ใช้เลย เป็นการสุ่ม+เนื้อหาที่เตรียมไว้ล่วงหน้า
// (กลุ่ม D ในผลสำรวจ: ง่ายที่สุดในบรรดาศาสตร์ที่เลือกไว้ทั้งหมด)
//
// สถานะ (2026-08-07): stub — สุ่มใบไพ่ได้แล้ว แต่ยังไม่มีเนื้อหาคำทำนาย 78 ใบ x หงาย/กลับหัว
// (156 ช่อง) ต้องรอ เขียนเก่ง เขียน แล้วผ่าน ตรวจทาน ก่อนจะใช้งานจริงได้

import { registerSystem } from "../registry.js";

const DECK_SIZE = 78; // ไพ่ทาโรต์มาตรฐาน: 22 Major Arcana + 56 Minor Arcana

registerSystem({
  id: "tarot",
  nameTh: "ไพ่ยิปซี",
  requiredInputs: [], // จงใจไม่ขอข้อมูลอะไรเลย — จุดเด่นของศาสตร์นี้คือเปิดใช้ได้ทันที
  status: "stub — engine สุ่มใบไพ่พร้อมแล้ว รอเนื้อหา 78 ใบ x หงาย/กลับหัว จากเขียนเก่ง+ตรวจทาน",

  /**
   * @param {object} _userData ไม่ใช้ในศาสตร์นี้
   * @param {object} ctx
   * @param {number} ctx.seed  ตัวเลขสุ่ม/กึ่งสุ่ม (เช่นอิงวันที่+เวลาที่เปิดไพ่) เพื่อให้ผลทำซ้ำได้ถ้าต้องการ
   */
  compute(_userData, { seed }) {
    const cardIndex = seed % DECK_SIZE;
    const reversed = Math.floor(seed / DECK_SIZE) % 2 === 1;
    return { cardIndex, reversed };
    // เนื้อหาจริง (ชื่อไพ่ + คำทำนายหงาย/กลับหัว) จะอยู่ที่ content/tarot.js (ยังไม่มีไฟล์นี้)
    // และหน้าที่ของ UI คือเอา { cardIndex, reversed } ไป lookup ต่อ ไม่ใช่ compute() คืนข้อความเอง
  },
});
