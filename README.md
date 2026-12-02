# KlinikaNavbat

Kichik klinika uchun shifokor qabuliga onlayn navbat olish va registratura boshqaruvi mini-ilovasi.

- **Jonli demo (Vercel):** https://klinika-navbat.vercel.app
- **Admin panel:** https://klinika-navbat.vercel.app/admin
- **Texnologiyalar:** Next.js 15 (App Router) · TypeScript · Tailwind CSS · PostgreSQL (Neon / Supabase) · Prisma · Zod

---

## Imkoniyatlar

- **Bemor uchun:**
  - 4 nafar seed qilingan shifokordan birini tanlash (xona raqami va tajribasi bilan)
  - Toshkent vaqti (`Asia/Tashkent`, UTC+5) bo'yicha 09:00–16:30 oralig'ida 30 daqiqalik bo'sh slotlar (yakshanba dam olish, o'tib ketgan vaqtlar bloklangan)
  - O'zbekiston telefon formati (`+998XXXXXXXXX`) bo'yicha real-vaqt maska va server validatsiyasi
  - Tasdiqlangach unikal navbat kodi (`NV-4821`), alohida chek sahifasi (`/ticket/NV-4821`), chop etish va telefon raqami orqali o'z navbatini bekor qilish
  - Kod bo'yicha navbat holatini tekshirish (`/check`)
  - Bir telefonga kunlik anti-spam cheklovi (bir shifokorga kuniga 1 ta, jami 2 ta faol navbat)
- **Admin uchun (`/admin`):**
  - `.env` orqali login va parol bilan himoyalangan sessiya (HMAC-SHA256 `httpOnly` cookie)
  - Sana (Bugun / Ertaga / Barcha sanalar / kalendar), shifokor, holat va kod/ism/telefon bo'yicha filtrlar
  - Statusni o'zgartirish: `Kutilmoqda` → `Keldi` → `Bekor qilindi` (bekor qilingan slot avtomatik bo'shaydi)
- **Bonuslar va Xavfsizlik:**
  - O'zbek (lotin) / Rus tilini bir tugma bilan almashtirish (`UZ | RU`)
  - Ixtiyoriy Telegram bot (`/api/telegram/webhook`): bot ichida navbat olish (`/start`), chekni tekshirish (`/check NV-4821`) va adminga bildirishnoma
  - **Xavfsizlik choralari:** admin login, navbat yaratish, tekshirish va bekor qilish endpointlarida IP rate-limiting (`429`); ommaviy chekda (`GET /api/appointments/[code]` va `/ticket/[code]`) tibbiy izoh (`note`) yashirilgan hamda ism/telefon maskalangan; HTTP xavfsizlik sarlavhalari (`X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `CSP frame-ancestors 'none'`, `Referrer-Policy`) yoqilgan

---

## Admin kirish ma'lumotlari

`.env` faylida belgilangan standart test ma'lumotlari (`.env.example` bilan mos):

- **Admin sahifasi:** `/admin/login`
- **Login:** `admin`
- **Parol:** `Klinika2026!`

---

## Ishga tushirish yo'riqnomasi

### 1. Bog'liqliklarni o'rnatish

```bash
npm install
```

### 2. `.env` faylini sozlash

`.env.example` faylidan nusxa olib `.env` yarating va PostgreSQL (Neon yoki Supabase) ulanish satrini kiriting:

```bash
cp .env.example .env
```

`.env` ichidagi asosiy o'zgaruvchilar:

```env
DATABASE_URL="postgresql://user:password@host:5432/klinika_navbat?sslmode=require"
ADMIN_LOGIN="admin"
ADMIN_PASSWORD="Klinika2026!"
ADMIN_SESSION_SECRET="kamida-16-belgilik-maxfiy-satr"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

### 3. Ma'lumotlar bazasini tayyorlash va seed qilish

```bash
npx prisma generate
npx prisma db push
npm run db:seed
```

> Yoki migratsiya orqali: `npx prisma migrate deploy && npm run db:seed`

### 4. Lokal ishga tushirish

```bash
npm run dev
```

Ilova `http://localhost:3000` manzilida ochiladi.

### 5. Vercel'ga deploy qilish

1. Loyihani GitHub repository'ga yuklang.
2. Vercel'da yangi loyiha ochib, **Environment Variables** bo'limiga `DATABASE_URL`, `ADMIN_LOGIN`, `ADMIN_PASSWORD`, `ADMIN_SESSION_SECRET`, `NEXT_PUBLIC_APP_URL` qiymatlarini kiriting.
3. Build buyrug'i avtomatik `npm run build` (`prisma generate && next build`) ni ishga tushiradi.
4. Birinchi deploydan so'ng bazaga jadvallar va shifokorlar `seed`ini yuboring:
   ```bash
   npx prisma db push && npm run db:seed
   ```
5. *(Ixtiyoriy Telegram bot uchun)* `.env` ga `TELEGRAM_BOT_TOKEN` va `TELEGRAM_WEBHOOK_SECRET` qo'shing, so'ng webhook o'rnating:
   ```bash
   curl "https://api.telegram.org/bot<TOKEN>/setWebhook?url=https://<VERCEL-DOMAIN>/api/telegram/webhook&secret_token=<TELEGRAM_WEBHOOK_SECRET>"
   ```

---

## Qaysi qarorlarni nega qabul qildim?

1. **Ikki qavatli PostgreSQL concurrency himoyasi:** Bir vaqtning o'zida ikki bemor bitta slotga bosganda faqat `SELECT + INSERT` yetarli bo'lmagani uchun, tranzaksiya ichida `pg_advisory_xact_lock` hamda bazada `WHERE status <> 'CANCELLED'` shartli **Partial Unique Index** qo'lladim; natijada ikki parallel so'rovdan faqat bittasi o'tadi va bekor qilingan slot darhol qayta bo'shaydi.
2. **Vaqt zonasini qat'iy `Asia/Tashkent`ga bog'lash:** Vercel serverlari UTC vaqtida ishlagani uchun sana va o'tib ketgan slotlarni `Intl.DateTimeFormat(..., { timeZone: 'Asia/Tashkent' })` orqali hisoblab, sanalarni `YYYY-MM-DD` ko'rinishida saqlash vaqti-vaqti bilan uchraydigan UTC siljish xatolarini bartaraf etadi.
3. **Stateless HMAC admin sessiyasi va xavfsizlik:** Oddiy `.env` login-parol talabini saqlagan holda parolni cookie'ga ochiq yozmasdan, HMAC-SHA256 bilan imzolangan `httpOnly` cookie, SHA-256 `timingSafeEqual` tekshiruvi, IP rate-limiting va ommaviy cheklarda tibbiy izohni faqat admin panelga cheklashni qo'lladim.
4. **Prisma + raw SQL muvozanati:** Prisma tiplari va migratsiya qulayligini saqlab qolgan holda, Prisma sxemasi qo'llab-quvvatlamaydigan shartli unikal indeksni ham migratsiya, ham `ensurePartialUniqueIndex()` orqali kafolatladim.
5. **Yagona domen servisi (`createAppointment`):** Veb-forma ham, Telegram bot webhook'i ham bitta tranzaksiyali servisdan foydalanadi, shuning uchun validatsiya, anti-spam cheklovi va race-condition himoyasi ikkala kanalda bir xil ishlaydi.
6. **Xotirjam, registratura taloni uslubidagi interfeys:** Keraksiz bezaklar o'rniga iliq oq fon, zumrad-yashil aksent, mobil ekranda bosh barmoq uchun qulay slot panjarasi va chop etishga tayyor perforatsiyali chek dizaynini tanladim.
