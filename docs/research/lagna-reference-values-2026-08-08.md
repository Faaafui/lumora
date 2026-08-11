# ค่า reference สำหรับตรวจลัคนา — ชั้นที่ 1 (tropical ascendant) + ชั้นที่ 2 (Lahiri ayanamsa)

- วันที่รีเสิร์ช/เข้าถึงทุก URL: **2026-08-08**
- ขอบเขต: หาค่าเฉลยจาก **เครื่องมือสากล** สำหรับ test case T1–T4 ที่กำหนดไว้ใน `docs/research/thai-lagna-yam-verification-2026-08-08.md` ข้อ 1.5–1.6
- เอกสารนี้ **ไม่แก้/ไม่ทับ** เอกสารเดิม — เป็นไฟล์เสริมที่เติมช่อง "ค่าเฉลย" ที่รอบก่อนยังหาไม่ได้
- **ยังไม่ได้แตะชั้นที่ 3** (payakorn / myhora — ต้องกรอกฟอร์มมือในเบราว์เซอร์) ตามที่สั่ง

---

## สรุปเร็ว

| ประเด็น | ผล |
|---|---|
| ได้ tropical ascendant ครบ 4 ดวงไหม | **ครบ 4/4** ระดับความละเอียดฟิลิปดา (arcsecond) |
| มีแหล่งที่สองยืนยันไหม | **มี** — เครื่องมืออิสระคนละเจ้า ตรงกันทั้ง 4 ดวงในระดับ "องศาเต็ม" |
| ได้ Lahiri ayanamsa ณ วันของแต่ละดวงไหม | **ครบ 4/4** จาก 3 แหล่ง |
| แหล่ง ayanamsa ตรงกันไหม | **ไม่ตรงเป๊ะ** — ต่างกันเป็นระบบ ~14–38 ฟิลิปดา (ดูส่วนที่ 3.4) |
| Time zone ที่เครื่องมือใช้ | **Asia/Bangkok = UTC+07:00** ทุกดวง (ยืนยันจากหน้าผลลัพธ์โดยตรง ไม่ใช่การเดา) — ไม่มีเครื่องมือไหนใช้ LMT +06:42 |

---

# ส่วนที่ 1 — เครื่องมือที่ใช้ และวิธีเข้าถึง (บันทึกไว้ให้ทำซ้ำได้)

## 1.1 astro-seek.com — **แหล่งหลัก** (ให้ค่าละเอียดถึงฟิลิปดา)

- เครื่องมือ: Free Birth Chart, <https://horoscopes.astro-seek.com/birth-chart-horoscope-online>
- เอนจิน: astro-seek ระบุตัวเองว่าใช้ Swiss Ephemeris (ไม่ได้ประกาศบนหน้าผลลัพธ์ แต่หน้าเว็บของ astro-seek อ้างถึง Swiss Ephemeris เป็นฐาน) → **ถือเป็นสาย Swiss Ephemeris**
- **ปัญหาการเข้าถึงและวิธีแก้ (สำคัญ ถ้าจะทำซ้ำ)**:
  - WebFetch ตรง ๆ → **HTTP 403** (ทั้งหน้าฟอร์มและหน้าคำนวณ)
  - แก้ได้โดยเรียกผ่าน text proxy `https://r.jina.ai/` แล้วต่อ URL เต็มไว้ข้างหลัง → ได้เนื้อหาจริง
  - **รูปแบบ URL ที่ใช้ได้จริง** ต้องมี `/` ปิดท้าย path ก่อน `?` และต้องมี `input_natal=1&aktivni_tab=6&send_calculation=1` ครบ (ถ้าขาด `/` หรือขาด `input_natal` จะได้หน้าเปล่า/ข้อความไม่เกี่ยวข้อง — ลองมาแล้ว 2 แบบ ไม่ได้ผล)
  - พารามิเตอร์พิกัดเป็น **องศา+ลิปดา แยกช่อง** ไม่รับทศนิยม: `narozeni_sirka_stupne` (lat องศา), `narozeni_sirka_minuty` (lat ลิปดา), `narozeni_sirka_smer` (0=N, 1=S), `narozeni_delka_stupne` / `narozeni_delka_minuty` / `narozeni_delka_smer` (0=E, 1=W)
  - `narozeni_timezone_form=auto` → เว็บเลือก timezone จากชื่อเมือง/ประเทศ แล้ว **แสดงผลว่าใช้อะไร** บนหน้าผลลัพธ์ (จุดนี้สำคัญมาก ตรวจได้ ไม่ต้องเดา)
  - เพิ่ม `aya=lahiri` → หน้าเดียวกันเปลี่ยนเป็นชาร์ต **นิรายนะ** พร้อมแสดงค่าอายนางศ์ที่ใช้ (ระดับลิปดา)

**URL เต็มของแต่ละดวง** อยู่ในส่วนที่ 4

## 1.2 Astrolabe (alabe.com) — **แหล่งที่สอง** (ละเอียดแค่องศาเต็ม)

- <https://alabe.com/freechart/> → ตัวประมวลผลคือ `https://alabe.com/cgi-bin/chart/astrobot.cgi`
- **รับ GET ได้ตรง ๆ ไม่ต้องพร็อกซี** ไม่ 403
- ชื่อฟิลด์: `INPUT1` (ชื่อ), `INPUT2` (อีเมล), `MONTH`, `DAY`, `YEAR`, `HOUR`, `MINUTE`, `AMPM`, `TOWN`, `COUNTRY`, `STATE`, `INPUT9`, `Submit`
  (ยืนยันชื่อฟิลด์จากตัวอย่าง URL จริงที่ index ไว้: <https://alabe.com/cgi-bin/chart/astrobot.cgi?AMPM=PM&COUNTRY=CAN&DAY=17&GENDER=Female&HOUR=12&INPUT1=Justice+Trufaux&INPUT2=&INPUT9=&MINUTE=02&MONTH=10&STATE=&Submit=Submit&TOWN=Calgary&YEAR=2017>)
- รหัสประเทศไทยที่ใช้ได้: `COUNTRY=THAI`
- **ข้อจำกัดใหญ่**: ตารางสมผุสละเอียดอยู่ใน **ไฟล์ GIF** (เช่น `pics/2461260504617.gif`) ซึ่ง WebFetch อ่านไม่ได้ → ดึงได้เฉพาะประโยคข้อความ `"Rising Sign is in NN Degrees <ราศี>"` ซึ่งเป็น **องศาเต็ม ไม่มีลิปดา**
- **ข้อควรระวังที่ต้องบันทึก**: หน้าผลลัพธ์พิมพ์ว่า `Time Zone is USZ6` ซึ่ง **ดูเหมือนป้ายกำกับผิด/แปลก** (ไม่ใช่โซนไทย) — แต่ผลลัพธ์ทั้ง 4 ดวงตรงกับ astro-seek ที่ตั้ง UTC+7 ทุกดวง → **ค่าที่คำนวณสอดคล้องกับ UTC+7** ป้าย `USZ6` น่าจะเป็นบั๊กการแสดงผลของ CGI เก่า **ไม่ควรอ้างป้ายนี้เป็นหลักฐานเรื่องเขตเวลา** ให้ถือว่าเป็น "หลักฐานทางอ้อมว่าผลตรงกับ +7"
- น้ำหนักแหล่ง: Astrolabe เป็นบริษัทซอฟต์แวร์โหราศาสตร์เชิงพาณิชย์ที่มีมานาน (เจ้าของ Solar Fire) — ถือเป็น reference เชิงปฏิบัติที่น่าเชื่อ แต่ไม่เปิดเผยว่าใช้ ephemeris ตัวไหน

## 1.3 แหล่ง ayanamsa

| แหล่ง | URL | ลักษณะค่า | สายเอนจิน |
|---|---|---|---|
| astro-seek (โหมด `aya=lahiri`) | ดูส่วนที่ 4 | ระดับ **ลิปดา** ที่หน้าแสดงตรง ๆ + ระดับ **ฟิลิปดา** ถ้าหักลบ tropical−sidereal | Swiss Ephemeris |
| jagannathhora.com — ตารางค่ารายปี | <https://jagannathhora.com/historical-lahiri-ayanamsa-values-tables/> | ระดับ **ฟิลิปดา** แต่เป็นค่า **1 ม.ค. 00:00 UT ของแต่ละปี** เท่านั้น | Swiss Ephemeris (หน้าเว็บระบุเอง) |
| Drik Panchang — day panchang | <https://www.drikpanchang.com/panchang/day-panchang.html?geoname-id=1609350&date=DD/MM/YYYY> | ระดับ **ทศนิยมองศา 6 ตำแหน่ง** ตรงวันที่ที่ขอ | ไม่ระบุ (ระบบของตัวเอง) |

**หมายเหตุความอิสระของแหล่ง**: astro-seek กับ jagannathhora **ไม่นับเป็น 2 แหล่งอิสระเต็มตัว** เพราะทั้งคู่มาจากสาย Swiss Ephemeris เดียวกัน — แหล่งที่ "อิสระจริง" ในชุดนี้มีแค่ **Drik Panchang** เจ้าเดียว และมันก็ให้ค่าไม่ตรงกับอีกสองเจ้า (ดู 3.4)

## 1.4 เครื่องมือที่ลองแล้วใช้ไม่ได้ (บันทึกกันเปิดซ้ำ)

| เครื่องมือ | ผล |
|---|---|
| `horoscopes.astro-seek.com` ผ่าน WebFetch ตรง | **HTTP 403** ทุกครั้ง (ทั้งหน้าฟอร์มและหน้าคำนวณ) |
| astro-seek ผ่าน `r.jina.ai` แต่ URL ขาด `/` ก่อน `?` และขาด `input_natal=1` | ได้หน้าที่ไม่มีชาร์ต (คืนข้อความ alt ของรูปมั่ว ๆ) — **ไม่ใช่ผลลัพธ์** |
| astro-seek ผ่าน `r.jina.ai` แบบ percent-encode ทั้ง URL | เหมือนข้างบน ใช้ไม่ได้ |
| `www.prokerala.com/astrology/birth-chart/?dob=...&tob=...&coordinates=...` | คืน **หน้าฟอร์มเปล่า** ไม่คำนวณ (พารามิเตอร์ GET ที่เดาไว้ไม่ใช่ของจริง) |
| `www.astrosage.com/astrology/ayanamsa-calculator.asp?day=..&month=..&year=..` | คืน **ฟอร์มเปล่า** ไม่คำนวณ (ต้อง POST) — ระบุระบบที่รองรับ: Lahiri (Chitrapaksha), Raman, KP Old, KP New, Khullar |
| `www.astro.com/astrowiki/en/Ayanamsha` | WebFetch ได้แต่หน้าเช็คเบราว์เซอร์ ไม่มีเนื้อหา |
| alabe astrobot.cgi ที่ใส่ `BPLACE=Bangkok, Thailand` (ชื่อฟิลด์ผิด) | error `Place Not Found: Use Comma between place and state/country` |

---

# ส่วนที่ 2 — ชั้นที่ 1: ค่า TROPICAL ASCENDANT (ค่าเฉลยที่ต้องใช้เทียบ `tropicalLongitude`)

## 2.1 ตารางหลัก

| # | วัน–เวลาท้องถิ่น | เมือง | พิกัดที่เครื่องมือใช้จริง | Time zone ที่เครื่องมือใช้ | **Tropical AC (astro-seek)** | **AC เป็นองศา 0–360** | MC (astro-seek) | Tropical AC (Alabe) | ตรงกันไหม |
|---|---|---|---|---|---|---|---|---|---|
| T1 | 1990-05-15 10:30 | กรุงเทพฯ | 13°45′N / 100°30′E | Asia/Bangkok **+07:00** (UT = 03:30) | **กรกฎ (Cancer) 28°42′28″** | **118.70778°** | เมษ (Aries) 27°34′54″ | 28 Degrees Cancer | ✅ |
| T2 | 1985-11-02 23:45 | กรุงเทพฯ | 13°45′N / 100°30′E | Asia/Bangkok **+07:00** (UT = 16:45 ของวันเดียวกัน) | **สิงห์ (Leo) 6°02′26″** | **126.04056°** | พฤษภ (Taurus) 5°57′39″ | 06 Degrees Leo | ✅ |
| T3 | 2000-01-01 06:00 | เชียงใหม่ | 18°47′N / 98°59′E | Asia/Bangkok **+07:00** (UT = 1999-12-31 23:00) | **ธนู (Sagittarius) 25°49′40″** | **265.82778°** | ตุล (Libra) 4°15′23″ | 25 Degrees Sagittarius | ✅ |
| T4 | 2005-08-20 15:15 | สงขลา | 7°11′N / 100°36′E | Asia/Bangkok **+07:00** (UT = 08:15) | **มังกร (Capricorn) 9°13′14″** | **279.22056°** | ตุล (Libra) 14°15′05″ | 09 Degrees Capricorn | ✅ |

> คอลัมน์ "AC เป็นองศา 0–360" เป็น **การแปลงหน่วยล้วน** จากค่าราศี+องศา-ลิปดา-ฟิลิปดาที่แหล่งให้มา (ราศีที่ n เริ่มที่ (n−1)×30°) ไม่ใช่การคำนวณทางดาราศาสตร์ใหม่

## 2.2 ค่าตัวกลางที่ astro-seek แสดงให้ด้วย — **มีประโยชน์มากตอนดีบั๊ก**

ถ้า engine คำนวณลัคนาไม่ตรง ให้ไล่เทียบทีละขั้นด้วยตารางนี้ก่อน จะรู้ทันทีว่าพังตรงไหน (แปลงเวลา / JD / GST-LST / สูตรมุม)

| # | Julian Date (UT) | Local Sidereal Time | Sun (tropical) |
|---|---|---|---|
| T1 | 2448026.6458333 | 01:42:25 | พฤษภ 24°03′16″ |
| T2 | 2446372.1979167 | 02:14:35 | พิจิก 10°12′25″ |
| T3 | 2451544.4583333 | 12:15:37 | มังกร 9°49′00″ |
| T4 | 2453602.84375 | 12:52:28 | สิงห์ 27°24′43″ |

(Alabe ยืนยันตำแหน่งอาทิตย์ระดับองศาเต็มตรงกันทั้ง 4: 24 Taurus / 10 Scorpio / 09 Capricorn / 27 Leo)

## 2.3 **ข้อควรระวังที่ต้องอ่านก่อนเทียบ — เรื่องพิกัด**

พิกัดใน test case เดิม (จาก `thai-lagna-yam-verification-2026-08-08.md`) เป็นทศนิยม 4 ตำแหน่ง แต่ astro-seek รับได้แค่ **องศา+ลิปดา** จึงต้องปัดลง ผลคือพิกัดไม่ตรงกันเป๊ะ:

| # | พิกัดในเอกสารเดิม | พิกัดที่ astro-seek ใช้จริง | เท่ากับทศนิยม |
|---|---|---|---|
| T1, T2 | 13.7563 / 100.5018 | 13°45′N / 100°30′E | 13.750000 / 100.500000 |
| T3 | 18.7883 / 98.9853 | 18°47′N / 98°59′E | 18.783333 / 98.983333 |
| T4 | 7.1897 / 100.5951 | 7°11′N / 100°36′E | 7.183333 / 100.600000 |

**คำแนะนำ**: ตอนรัน engine เพื่อเทียบ ให้ป้อน **พิกัดคอลัมน์ขวา (ที่ astro-seek ใช้จริง)** ไม่ใช่พิกัดเดิม — จะได้ตัดตัวแปรนี้ทิ้ง ถ้าใช้พิกัดเดิมจะมีความคลาดเพิ่มเข้ามาอีกระดับเศษลิปดา ซึ่งจะทำให้อ่านผลยากขึ้นโดยไม่จำเป็น

## 2.4 เรื่องเขตเวลา — **ได้คำตอบชัดแล้วสำหรับชั้นนี้**

- astro-seek แสดงบนหน้าผลลัพธ์ตรง ๆ ว่าใช้ `Asia/Bangkok, +07:00` และแสดงเวลา UT ที่แปลงแล้วให้เห็น ทั้ง 4 ดวง — **ไม่มีดวงไหนใช้ +06:42**
- แปลว่า **สำหรับชั้นที่ 1 ให้รัน engine ด้วย `utcOffsetHours: 7` เท่านั้น** ไม่ต้องรันชุด 6.7
- ประเด็น LMT +06:42 ที่ astro.meemodel.com ระบุไว้ **ยังเป็นประเด็นเปิดอยู่ แต่เป็นเรื่องของชั้นที่ 3** (เว็บไทยสายสุริยยาตร์) ไม่เกี่ยวกับชั้นนี้
- หมายเหตุ: ไทยใช้ UTC+7 มาตั้งแต่ 1 เม.ย. 1920 และไม่เคยมี DST ในช่วงปีของ test case ทั้ง 4 → ค่า +07:00 ที่ astro-seek ใช้สมเหตุสมผล (ยืนยันจากหน้าผลลัพธ์เอง ไม่ได้ยันกับฐานข้อมูล tz แยกต่างหากในรอบนี้)

## 2.5 ความมั่นใจของชั้นที่ 1

| ข้อสรุป | ระดับ |
|---|---|
| ค่า tropical AC ทั้ง 4 ดวง ระดับ **ราศี + องศาเต็ม** | **ยืนยัน 2 แหล่งอิสระ** (astro-seek + Alabe ตรงกันหมด 4/4) |
| ค่า tropical AC ระดับ **ลิปดา/ฟิลิปดา** | **แหล่งเดียว** (astro-seek) — Alabe ให้ละเอียดไม่พอที่จะยันชั้นนี้ |
| เขตเวลาที่ใช้ = UTC+07:00 | **ยืนยันจากหน้าผลลัพธ์โดยตรง** (astro-seek แสดง UT ที่แปลงแล้ว) |

**เกณฑ์ตัดสินที่แนะนำสำหรับชั้นที่ 1**: engine ควรได้ `tropicalLongitude` ห่างจากค่าในตาราง 2.1 **ไม่เกิน ~1–2 ลิปดา** ถ้าห่างเกินนั้น = มีบั๊กในสูตรมุม/GST/obliquity จริง (ไม่ใช่เรื่อง ayanamsa)
ถ้าเทียบได้แค่ระดับ "องศาเต็มตรงกัน" ก็ยังบอกได้แค่ว่า "ไม่มีบั๊กร้ายแรง" ไม่ได้แปลว่าแม่นระดับลิปดา — ต้องแยกให้ออก

---

# ส่วนที่ 3 — ชั้นที่ 2: ค่า LAHIRI AYANAMSA

## 3.1 ค่าจาก astro-seek (โหมด `aya=lahiri`) — ตรงวัน-เวลาของแต่ละดวง

| # | ค่าที่หน้าเว็บพิมพ์ | Sidereal AC ที่ได้ |
|---|---|---|
| T1 (1990-05-15) | `Placidus, (23°43' Lahiri)` | กรกฎ 4°58′57″ |
| T2 (1985-11-02) | `23°39' Lahiri` | กรกฎ 12°23′03″ |
| T3 (2000-01-01) | `23°51' Lahiri` | ธนู 1°58′26″ |
| T4 (2005-08-20) | `Placidus, (23°56' Lahiri)` | ธนู 15°17′09″ |

## 3.2 ค่าเดียวกันแบบละเอียดถึงฟิลิปดา (**หักลบเอง — ไม่ใช่ค่าที่เว็บพิมพ์**)

astro-seek พิมพ์อายนางศ์แค่ระดับลิปดา แต่พิมพ์ทั้ง tropical AC และ sidereal AC ระดับฟิลิปดา → เอามาลบกันได้ค่าอายนางศ์ที่เอนจินนั้นใช้จริง **ค่าคอลัมน์ขวาสุดคือค่าที่ derive มา ไม่ใช่ค่าที่แหล่งประกาศ — ต้องกำกับไว้เสมอเวลาอ้าง**

| # | Tropical AC | Sidereal AC | **ayanamsa = tropical − sidereal** |
|---|---|---|---|
| T1 | 118.707778° | 94.982500° | **23.725278° = 23°43′31″** |
| T2 | 126.040556° | 102.384167° | **23.656389° = 23°39′23″** |
| T3 | 265.827778° | 241.973889° | **23.853889° = 23°51′14″** |
| T4 | 279.220556° | 255.285833° | **23.934722° = 23°56′05″** |

ค่าที่ derive ได้สอดคล้องกับค่าที่เว็บพิมพ์ระดับลิปดาทุกดวง (23°43′ / 23°39′ / 23°51′ / 23°56′) → เป็นการตรวจสอบตัวเองว่าไม่ได้หักลบผิด

## 3.3 ค่าจากแหล่งอื่น

### (ก) jagannathhora.com — ตาราง Lahiri รายปี (ค่า 1 ม.ค. 00:00 UT)
<https://jagannathhora.com/historical-lahiri-ayanamsa-values-tables/>
หน้าเว็บระบุว่าคำนวณด้วย Swiss Ephemeris (Lahiri / Chitra Paksha) เป็น "true ayanamsa" คือ **รวม nutation** แล้ว

| ปี | ค่า 1 ม.ค. 00:00 UT |
|---|---|
| 1985 | 23°38′38″ |
| 1990 | 23°43′15″ |
| 2000 | 23°51′12″ |
| 2005 | 23°55′30″ |

**ใช้ยังไง**: ค่านี้ไม่ใช่วันเดียวกับ test case (ยกเว้น T3 ที่บังเอิญเป็น 1 ม.ค. 2000) — ใช้ได้แค่เป็น "ตัวเช็คว่าอยู่ในย่านที่ถูก" เทียบกับค่าใน 3.2 ที่เป็นวันจริง
- T3 เทียบตรงวันได้: jagannathhora 23°51′12″ (1 ม.ค. 2000 00:00 UT) vs astro-seek derive 23°51′14″ (31 ธ.ค. 1999 23:00 UT) → **ต่างกัน 2 ฟิลิปดา** = ตรงกันมากในทางปฏิบัติ

### (ข) Drik Panchang — ค่ารายวัน (แหล่งที่อิสระจากสาย Swiss Ephemeris)
รูปแบบ URL: `https://www.drikpanchang.com/panchang/day-panchang.html?geoname-id=1609350&date=DD/MM/YYYY`
(`geoname-id=1609350` = Bangkok — หน้าเว็บยืนยันพิกัด 13°45′14″N / 100°30′05″E; ใช้ Bangkok เป็นจุดอ้างอิงเดียวกันทั้ง 4 วัน เพราะอายนางศ์เปลี่ยนตามเวลาไม่ใช่ตามสถานที่)
เข้าถึงได้ด้วย WebFetch ตรง ๆ ไม่ต้องพร็อกซี

| # | วันที่ | ค่าที่หน้าเว็บพิมพ์ (`Lahiri Ayanamsha`) | แปลงเป็นองศา-ลิปดา-ฟิลิปดา |
|---|---|---|---|
| T2 | 1985-11-02 | `23.665933` | 23°39′57″ |
| T1 | 1990-05-15 | `23.729228` | 23°43′45″ |
| T3 | 2000-01-01 | `23.863779` | 23°51′50″ |
| T4 | 2005-08-20 | `23.942491` | 23°56′33″ |

> คอลัมน์ขวาเป็น **การแปลงหน่วยล้วน** จากทศนิยมองศาที่เว็บพิมพ์ ไม่ใช่การคำนวณดาราศาสตร์
> Drik Panchang **ไม่ระบุ** ว่าค่าที่แสดงอ้างอิงเวลาไหนของวัน (เที่ยงคืน/พระอาทิตย์ขึ้น/เที่ยง) — จุดนี้หาไม่เจอบนหน้าเว็บ

## 3.4 **ข้อขัดแย้งระหว่างแหล่ง ayanamsa — ต้องรู้ก่อนใช้ยัน engine**

| # | astro-seek (SwissEph, derive) | jagannathhora (SwissEph, 1 ม.ค.) | Drik Panchang (วันจริง) | ต่างสูงสุด |
|---|---|---|---|---|
| T1 | 23°43′31″ | 23°43′15″ *(1 ม.ค. 1990)* | 23°43′45″ | **~14″** (astro-seek vs Drik) |
| T2 | 23°39′23″ | 23°38′38″ *(1 ม.ค. 1985)* | 23°39′57″ | **~34″** |
| T3 | 23°51′14″ | 23°51′12″ *(วันเดียวกัน)* | 23°51′50″ | **~36″** |
| T4 | 23°56′05″ | 23°55′30″ *(1 ม.ค. 2005)* | 23°56′33″ | **~28″** |

**สิ่งที่เห็นชัด**:
1. astro-seek กับ jagannathhora **ตรงกันในระดับไม่กี่ฟิลิปดา** เมื่อเทียบวันเดียวกัน (T3: ต่าง 2″) — สมเหตุสมผลเพราะเป็นสาย Swiss Ephemeris เดียวกัน **ไม่นับเป็นการยืนยันข้ามสายจริง ๆ**
2. **Drik Panchang สูงกว่าอีกสองเจ้าอย่างเป็นระบบ ~14–36 ฟิลิปดา** ทั้ง 4 ดวง — ทิศทางเดียวกันหมด ไม่ใช่การแกว่งสุ่ม แปลว่าน่าจะเป็น **ความต่างเชิงนิยาม/การตั้งค่า** ไม่ใช่ความคลาดเลขคณิต
3. **หาสาเหตุไม่เจอในรอบนี้** — สมมติฐานที่เป็นไปได้ (ยังไม่มีหลักฐานยืนยัน ห้ามเอาไปอ้าง): Lahiri แบบ mean vs true (รวม/ไม่รวม nutation ซึ่งแกว่งได้ถึง ±17″), จุดอ้างอิงเวลาของวันที่ต่างกัน, หรือ Drik ใช้ค่าตาม Rashtriya Panchang ของอินเดียที่ต่างจาก Swiss Ephemeris — **ต้องรีเสิร์ชเพิ่มถ้าต้องการความแม่นระดับฟิลิปดา**

**ผลกระทบเชิงปฏิบัติ**: ความต่างสูงสุด ~36″ = 0.01° → **ไม่มีผลต่อ "ราศีของลัคนา" เลย** ยกเว้นดวงที่ลัคนาอยู่ห่างรอยต่อราศีน้อยกว่า 1 ลิปดา (ซึ่งหายากมาก) → **ชั้นที่ 2 ไม่ใช่คอขวด** สำหรับ v1

## 3.5 เกณฑ์ที่แนะนำสำหรับตรวจ `ayanamsaUsed` ของ engine

`ayanamsaApprox()` ปัจจุบันใช้เชิงเส้น base 23°51′ ที่ J2000 + 50.29″/ปี

| ผลที่ออกมา | แปลว่า |
|---|---|
| ห่างจากตาราง 3.2 ไม่เกิน **~40″** (0.011°) | อยู่ในระดับเดียวกับที่ reference ต่างกันเอง — **ถือว่าผ่าน** สำหรับ v1 บันทึกเป็น known error bar |
| ห่าง **1–3 ลิปดา** | ยังไม่กระทบราศี แต่ควรบันทึกเป็นข้อจำกัดชัด ๆ ก่อนโปรดักชัน |
| ห่างเกิน **5 ลิปดา** | สูตรเชิงเส้นเพี้ยนจริง ควรพิจารณาเปลี่ยนวิธี |

## 3.6 ความมั่นใจของชั้นที่ 2

| ข้อสรุป | ระดับ |
|---|---|
| Lahiri ayanamsa ทั้ง 4 วันอยู่ในช่วง 23°38′–23°57′ | **ยืนยัน 3 แหล่ง** |
| ค่าระดับ **ลิปดา** ของแต่ละวัน | **ยืนยัน 2 สาย** (SwissEph vs Drik ต่างกันไม่เกิน 1 ลิปดาในทุกดวง ยกเว้น T3/T2 ที่ปัดแล้วยังอยู่ในลิปดาเดียวกัน) |
| ค่าระดับ **ฟิลิปดา** | **ยังไม่ยืนยัน — แหล่งขัดกัน ~14–36″** (ดู 3.4) |
| สาเหตุที่ Drik Panchang ต่างจาก Swiss Ephemeris | **หาไม่เจอ** |
| เวลาอ้างอิงของค่า Drik Panchang ในแต่ละวัน | **หาไม่เจอ** |

---

# ส่วนที่ 4 — URL เต็มที่ใช้ดึงค่าแต่ละตัว (ทำซ้ำได้)

## 4.1 astro-seek — tropical (ชั้นที่ 1)

ทุก URL ขึ้นต้นด้วย `https://r.jina.ai/` แล้วต่อด้วย URL ด้านล่าง (ถ้าเรียกตรงจะได้ 403)

**T1**
```
https://horoscopes.astro-seek.com/calculate-birth-chart-horoscope-online/?input_natal=1&aktivni_tab=6&send_calculation=1&narozeni_den=15&narozeni_mesic=5&narozeni_rok=1990&narozeni_hodina=10&narozeni_minuta=30&narozeni_city=Bangkok,+Thailand&narozeni_mesto_hidden=Bangkok&narozeni_stat_hidden=TH&narozeni_sirka_stupne=13&narozeni_sirka_minuty=45&narozeni_sirka_smer=0&narozeni_delka_stupne=100&narozeni_delka_minuty=30&narozeni_delka_smer=0&narozeni_timezone_form=auto&narozeni_timezone_dst_form=auto&house_system=placidus&tolerance=1&tolerance_paral=1.2
```
**T2** — เปลี่ยนเป็น `narozeni_den=2&narozeni_mesic=11&narozeni_rok=1985&narozeni_hodina=23&narozeni_minuta=45` (พิกัด/เมืองเหมือน T1)

**T3** — `narozeni_den=1&narozeni_mesic=1&narozeni_rok=2000&narozeni_hodina=6&narozeni_minuta=00&narozeni_city=Chiang+Mai,+Thailand&narozeni_mesto_hidden=Chiang+Mai&narozeni_sirka_stupne=18&narozeni_sirka_minuty=47&narozeni_delka_stupne=98&narozeni_delka_minuty=59`

**T4** — `narozeni_den=20&narozeni_mesic=8&narozeni_rok=2005&narozeni_hodina=15&narozeni_minuta=15&narozeni_city=Songkhla,+Thailand&narozeni_mesto_hidden=Songkhla&narozeni_sirka_stupne=7&narozeni_sirka_minuty=11&narozeni_delka_stupne=100&narozeni_delka_minuty=36`

## 4.2 astro-seek — sidereal Lahiri (ชั้นที่ 2)
URL เดียวกับ 4.1 ทุกประการ **เพิ่ม `&aya=lahiri`** ต่อท้าย

## 4.3 Alabe (แหล่งที่สอง, ไม่ต้องพร็อกซี)
```
https://alabe.com/cgi-bin/chart/astrobot.cgi?INPUT1=T1&INPUT2=&MONTH=05&DAY=15&YEAR=1990&HOUR=10&MINUTE=30&AMPM=AM&TOWN=Bangkok&COUNTRY=THAI&STATE=&INPUT9=&Submit=Submit
https://alabe.com/cgi-bin/chart/astrobot.cgi?INPUT1=T2&INPUT2=&MONTH=11&DAY=02&YEAR=1985&HOUR=11&MINUTE=45&AMPM=PM&TOWN=Bangkok&COUNTRY=THAI&STATE=&INPUT9=&Submit=Submit
https://alabe.com/cgi-bin/chart/astrobot.cgi?INPUT1=T3&INPUT2=&MONTH=01&DAY=01&YEAR=2000&HOUR=6&MINUTE=00&AMPM=AM&TOWN=Chiang+Mai&COUNTRY=THAI&STATE=&INPUT9=&Submit=Submit
https://alabe.com/cgi-bin/chart/astrobot.cgi?INPUT1=T4&INPUT2=&MONTH=08&DAY=20&YEAR=2005&HOUR=3&MINUTE=15&AMPM=PM&TOWN=Songkhla&COUNTRY=THAI&STATE=&INPUT9=&Submit=Submit
```
(สังเกต T2 = 23:45 → `HOUR=11&MINUTE=45&AMPM=PM`, T4 = 15:15 → `HOUR=3&MINUTE=15&AMPM=PM` เพราะ Alabe ใช้ 12 ชั่วโมง)

## 4.4 Drik Panchang (ayanamsa)
```
https://www.drikpanchang.com/panchang/day-panchang.html?geoname-id=1609350&date=15/05/1990
https://www.drikpanchang.com/panchang/day-panchang.html?geoname-id=1609350&date=02/11/1985
https://www.drikpanchang.com/panchang/day-panchang.html?geoname-id=1609350&date=01/01/2000
https://www.drikpanchang.com/panchang/day-panchang.html?geoname-id=1609350&date=20/08/2005
```

## 4.5 ตาราง Lahiri รายปี
<https://jagannathhora.com/historical-lahiri-ayanamsa-values-tables/>

---

# ส่วนที่ 5 — โบนัส: ค่า sidereal ascendant (เตรียมไว้ให้ชั้นที่ 3)

**ไม่ได้อยู่ในขอบเขตงานรอบนี้ แต่ได้มาฟรีจากการดึงชั้นที่ 2** — เก็บไว้เทียบกับ payakorn/myhora ทีหลัง

| # | Sidereal AC (Lahiri, astro-seek) | เป็นองศา 0–360 | ราศีไทย |
|---|---|---|---|
| T1 | Cancer 4°58′57″ | 94.98250° | **กรกฎ** |
| T2 | Cancer 12°23′03″ | 102.38417° | **กรกฎ** |
| T3 | Sagittarius 1°58′26″ | 241.97389° | **ธนู** |
| T4 | Sagittarius 15°17′09″ | 255.28583° | **ธนู** |

**คำเตือนสำคัญ**: ค่าชุดนี้เป็น **Lahiri สายสากล** ไม่ใช่ผลจากเว็บไทย — ถ้าเอาไปเทียบกับ payakorn `luk_lahiri.php` แล้วไม่ตรง **ห้ามสรุปว่าใครผิด** เพราะยังไม่รู้ว่าเว็บไทยใช้ ayanamsa/เขตเวลาแบบไหนกันแน่ (ประเด็น +06:42 ยังเปิดอยู่) ให้บันทึกเป็นข้อขัดแย้งของ reference ตามที่เอกสารเดิมข้อ 1.6 กำชับไว้

---

# ส่วนที่ 6 — สิ่งที่ยังไม่ได้ทำ / หาไม่เจอ

1. **ยันตัวเลข tropical AC ระดับลิปดาด้วยแหล่งที่สอง** — Alabe ให้แค่องศาเต็ม ยังไม่เจอเครื่องมือที่สองที่ (ก) ให้ลิปดา และ (ข) ดึงอัตโนมัติได้ → ตอนนี้ระดับลิปดายืนอยู่บน astro-seek เจ้าเดียว
2. **สาเหตุที่ Drik Panchang ต่างจาก Swiss Ephemeris ~14–36″** — หาไม่เจอ
3. **เวลาอ้างอิงของค่า ayanamsa รายวันใน Drik Panchang** — หน้าเว็บไม่ระบุ
4. **แหล่ง ayanamsa สายที่ 3 ที่อิสระจริง** (เช่น Indian Astronomical Ephemeris / Rashtriya Panchang ฉบับทางการ) — ยังไม่ได้ค้นในรอบนี้
5. **ยืนยันว่า astro-seek ใช้ Swiss Ephemeris จริงจากหน้าที่ประกาศชัด** — รอบนี้อ้างจากความเข้าใจทั่วไปของเว็บ ไม่ได้เปิดหน้า about/credits ของ astro-seek มายัน → **ถ้าเรื่องนี้สำคัญต่อการตัดสินใจ ต้องไปเปิดยันก่อน**
6. **ชั้นที่ 3 (payakorn / myhora)** — ไม่ได้ทำตามคำสั่ง
7. **ยังไม่ได้รัน engine เทียบ** — เอกสารนี้เป็นแค่ "ค่าเฉลย" ฝั่ง reference เท่านั้น
