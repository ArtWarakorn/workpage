# Security

มาตรการอ้างอิง OWASP Top 10:2025 เอกสารนี้บอกสิ่งที่ทำไว้ในโค้ด ไม่ใช่ใบรับรอง

| หัวข้อ | มาตรการ | อยู่ที่ |
|---|---|---|
| A01 Broken Access Control | userId มาจาก session เสมอ, `/admin` ตรวจ role จากฐานข้อมูลทุกหน้าและทุก API (`requirePageAdmin`, `adminRoute`), ทุก query ผูกเจ้าของ (แก้งาน, ปิดแจ้งเตือนได้เฉพาะของตัวเอง), ตรวจ Origin กัน CSRF, RLS และปิดสิทธิ์ anon/authenticated | `lib/http.ts`, `lib/session.ts`, migration |
| A02 Security Misconfiguration | CSP แบบ nonce (`worker-src 'self'` สำหรับ service worker), HSTS, nosniff, กัน iframe, ปิด X-Powered-By, จำกัดชนิดไฟล์ใน bucket | `proxy.ts`, `next.config.ts` |
| A03 Software Supply Chain Failures | lockfile + `npm ci`, `npm audit`, ตรวจลายเซ็น package, Actions ตรึง SHA, Dependabot | `.github/` |
| A04 Cryptographic Failures | session token สุ่ม 256 บิต เก็บเฉพาะ SHA-256, bcrypt, cookie `__Host-` HttpOnly Secure, ไม่มีความลับใน URL, ข้อความ push เข้ารหัสถึง browser (RFC 8291) และแสดงแค่จำนวนงาน ไม่แสดงชื่องานบนหน้าจอล็อก | `lib/crypto.ts`, `lib/password.ts` |
| A05 Injection | ตรวจ input ทุกตัวด้วย Zod แบบ strict, query ผ่าน PostgREST client, React escape, CSP | `lib/validation.ts` |
| A06 Insecure Design | rate limit ร่วมทุก instance, ตรวจเวลาทับที่ server และ trigger ในฐานข้อมูล (กันส่งพร้อมกัน), อัปโหลดได้หลังสร้างบัญชีเท่านั้น, จำกัดขนาด body, แจ้งเตือนไม่เกิน 10 เครื่องต่อบัญชี (trigger), ส่งแจ้งเตือนประจำวันครั้งเดียวต่อวัน (`push_reminder_log`), ส่งทดสอบ 5 ครั้งต่อ 15 นาที | `lib/rateLimit.ts`, `app/api/` |
| A07 Authentication Failures | จำกัดการลอง login ต่อ IP และต่อบัญชี (นับก่อนตรวจรหัสแบบ atomic แล้วคืนโควตาเมื่อสำเร็จ จึงเหลือแต่ครั้งที่ผิด และมีตัวนับต่อ IP ที่นับทุกครั้งโดยไม่คืน 600 ครั้งต่อ 15 นาที กัน password spraying), รหัสผ่านขั้นต่ำ 8 ตัวและกันรหัสยอดนิยม, session หมดอายุและเพิกถอนได้, เปลี่ยนรหัสผ่านแล้วออกทุกเครื่องและตัดการแจ้งเตือนทุกเครื่อง, ออกจากระบบแล้วปิดแจ้งเตือนเครื่องนั้น, cron ต้องมี `CRON_SECRET` (เทียบแบบ timing-safe, ไม่ตั้ง = ปฏิเสธ) | `app/api/login`, `app/api/me/password` |
| A08 Software or Data Integrity Failures | ตรวจชนิดรูปจากเนื้อไฟล์, constraint ในฐานข้อมูล, migration อยู่ใน git, service worker เปิดได้เฉพาะหน้าในเว็บนี้ ไม่เชื่อ URL ที่มากับข้อความ | `lib/image.ts`, migration |
| A09 Security Logging and Alerting Failures | audit log ที่แอปแก้หรือลบไม่ได้, IP ถูก HMAC, แจ้งเตือนผ่าน webhook, จำกัดเหตุการณ์ที่คนนอกยิงรัวได้ | `lib/audit.ts` |
| A10 Mishandling of Exceptional Conditions | จับ error ที่เดียว, ไม่ส่งรายละเอียดภายในให้ผู้ใช้, ตรวจสิทธิ์ไม่ได้ = ปฏิเสธ, push service ตอบ 404/410 = ลบเครื่องนั้น, timeout 10 วินาที | `lib/http.ts`, `app/error.tsx` |

## SSRF ของการแจ้งเตือน

server ส่ง request ไปที่ `endpoint` ที่ browser ให้มา จึงรับเฉพาะ https ของ push service จริง (FCM, Mozilla, Apple, WNS) ไม่รับ port อื่นหรือ user:pass ตรวจทั้งตอนสมัครและตอนส่ง (`lib/push.ts`) และฐานข้อมูลบังคับ `https://` อีกชั้น endpoint เป็น URL ลับของเครื่องจึงไม่บันทึกลง log

## ตั้งค่า

1. รันทุกไฟล์ใน `supabase/migrations/` ตามลำดับชื่อ ใน Supabase SQL Editor **ก่อน** deploy (ไฟล์ `20261202010000_rate_limit_refund.sql` ทำให้ login ที่สำเร็จไม่ถูกนับรวม) แล้วตั้ง admin คนแรกตามคำสั่งท้ายไฟล์ `20261130010000_admin.sql`
2. ตั้ง `ENCRYPT_SECRET` (อย่างน้อย 32 ตัวอักษร) `SUPABASE_URL` และ `SUPABASE_SERVICE_ROLE_KEY` บน Vercel
3. `ALERT_WEBHOOK_URL` (Slack หรือ Discord) ถ้าไม่ตั้ง จะมี log แต่ไม่มีการแจ้งเตือน

## สิทธิ์ admin

- `users.role = 'admin'` และ `is_active` เท่านั้นที่เข้า `/admin` ได้ คนอื่นเห็น 404 และ API ตอบ 403 พร้อมบันทึก
- เปลี่ยนสิทธิ์ต้องยืนยันรหัสผ่านตัวเอง แก้สิทธิ์หรือสถานะของตัวเองไม่ได้
- ระงับหรือเลิกระงับ admin ต้องถอดสิทธิ์ก่อน จะได้ไม่ข้ามการยืนยันรหัสผ่าน
- ฐานข้อมูลบังคับให้มี admin ที่ใช้งานได้อย่างน้อยหนึ่งคน
- เปลี่ยนสิทธิ์หรือระงับบัญชีจะตัด session ของบัญชีนั้นทันที

## ข้อจำกัดที่ยังมี

- ไม่มี MFA และไม่มีระบบลืมรหัสผ่าน เพราะบัญชีไม่ได้ผูกอีเมล
- ไม่มีการยืนยันว่าผู้สมัครเป็นเจ้าของรหัสนักศึกษา
- แอปใช้ service role key ฝั่ง server การแยกข้อมูลผู้ใช้จึงพึ่งโค้ดใน `app/api` ส่วน RLS กันการเข้าจาก key อื่น
- รูปโปรไฟล์เป็น public URL (ชื่อไฟล์สุ่ม)
- ตัวนับ login ที่ผิดแยกตามบัญชีและ IP คนอื่นจึงล็อกบัญชีเราจากเครื่องของเขาไม่ได้ แต่ผู้โจมตีที่มีหลาย IP ยังล็อกบัญชีหนึ่งชั่วคราวได้ (เพดานรวม 100 ครั้งที่ผิดต่อ 15 นาที) ตัวนับต่อบัญชีผูกกับผู้ใช้ที่ค้นเจอ ไม่ใช่ข้อความที่พิมพ์ และชื่อที่มี `*` ถือว่าไม่พบ
- git history เก่ายังมี password hash จึงต้องเปลี่ยนรหัสผ่านของบัญชีเดิม

## ตรวจเวลาเรียนที่ทับกันอยู่แล้ว

trigger ใน `20261202000000_enroll_no_overlap.sql` กันเฉพาะแถวที่เพิ่มหรือแก้หลังจากนั้น แถวที่ทับกันอยู่ก่อนจะยังอยู่ ค้นหาได้ด้วย

```sql
select a.users_id, a.subject_id, b.subject_id as other_subject_id, a.enroll_day
from workpage.enroll a
join workpage.enroll b
  on a.users_id = b.users_id and a.enroll_day = b.enroll_day and a.subject_id < b.subject_id
 and a.start_time < b.end_time and a.end_time > b.start_time;
```
