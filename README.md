# LingoUZ — Ingliz tili o'rganish ilovasi (Telegram Mini App + Admin Panel)

O'zbek tilida so'zlashuvchilar uchun mo'ljallangan zamonaviy ingliz tili o'rganish ilovasi:
- **Bosh sahifa & 7 ta interaktiv o'yin** (`Juftini toping`, `Tezkor viktorina`, `Tinglab yozing`, `So'z jumboq`, `Gap tuzish`, `Talaffuz murabbiyi`, `To'g'ri / Noto'g'ri`)
- **Qishki rejim ❄️** (60fps qor yog'ishi, Yangi yil taymeri va feyerverki, Web Audio API sokin musiqalari, +10% qishki XP bonusi)
- **Telegram Mini App** (`initData` HMAC-SHA256 tekshiruvi, referal tizimi, jonli haftalik reyting `Asia/Tashkent` UTC+5)
- **O'zbekcha TTS (Kamronbek)** server keshlash va Admin paneldan boshqarish
- **Xotira Portali (`/xotira`)**: 10 ta xotirani rivojlantiruvchi o'yin (`Juftlik toping`, `Raqamlar xotirasi`, `Ketma-ketlik`, `Joylashuvni eslang`, `So'zlar xotirasi`, `Nima o'zgardi?`, `N-back`, `Tezkor ko'rish`, `Eshitish xotirasi`, `Xotira saroyi`), kunlik 3 ta mashq rejasi 📅, 0–1000 xotira ko'rsatkichi 🧠, 9 ta interaktiv xotira texnikasi darsi 📚 + mini-testlar.
- **10 sahifali Admin Panel (`/admin`)**: Dashboard, Haftalik reyting, Foydalanuvchilar, O'yinlar analitikasi, So'zlar boshqaruvi, E'lonlar, Ovoz sozlamalari, Topshiriqlar va tadbirlar, **Xotira portali** (o'yinlar, rasmlar, darslar, analitika), Sozlamalar/Audit log.

## Ishga tushirish

```bash
npm install
npm run dev
```
Server `http://localhost:3000` portida ishlaydi (`Admin Panel`: `http://localhost:3000/admin`).

## Qishki rejim va Royalty-Free musiqa

- Qishki rejim har yili **1-dekabr — 28-fevral** kunlari avtomatik yoqiladi (Admin panel yoki Profil sozlamalaridan qo'lda boshqarish mumkin).
- Ilova ichida 3 ta mualliflik huquqidan xoli Web Audio API trek mavjud: `Qishki tun 🌙`, `Qor yog'moqda ❄️`, `Yangi yil 🎄`.
- Qo'shimcha mahalliy musiqalarni `/public/music/*.mp3` papkasiga joylashtiring. **Eslatma**: faqat mualliflik huquqisiz (*royalty-free*) musiqalardan (masalan, Pixabay Music yoki Free Music Archive) yoki o'zingizga tegishli fayllardan foydalaning.

## Kamronbek O'zbekcha TTS sozlash

`.env` fayliga quyidagi server o'zgaruvchilarini qo'shing (hech qachon frontendga yozmang):

```env
TTS_API_KEY="sizning_api_kalitingiz"
TTS_BASE_URL="https://tts.example.uz/v1"
TTS_VOICE="kamronbek"
```

Kalit kiritilmagan holatda ham tizim uzluksiz Web Audio sintezi bilan ishlaydi va Admin Paneldagi **Ovoz sozlamalari** sahifasidan `.mp3`/`.wav` fayllar yuklash mumkin.

## Telegram Bot (@BotFather) va Admin sozlash

1. `@BotFather` da `/newbot` orqali bot yarating va `BOT_TOKEN` ni `.env` ga kiriting.
2. `/newapp` yoki `/setmenubutton` orqali Mini App URL (`https://sizning-domeningiz.uz`) ni ulang.
3. Bot server bilan birga long polling orqali ishlaydi, webhook sozlash shart emas. `/start` va `/stats` buyruqlari botga kirgan foydalanuvchilar sonini ko'rsatadi.
4. **Birinchi Admin**: `/admin` sahifasini oching va birinchi Bosh admin parolini kiriting (yoki `.env` ga `ADMIN_TELEGRAM_IDS` qo'shing).

## Production Deploy (Docker / VPS / Railway / Render)

```bash
docker compose up -d --build
```
Monorepo tuzilishi:
- `/packages/shared` — umumiy Zod sxemalar va XP logikasi
- `/apps/api` — PostgreSQL + Prisma sxemasi (`apps/api/prisma/schema.prisma`), migratsiya va `seed.ts`
- `/apps/web` & `/apps/admin` — mustaqil Docker build konfiguratsiyalari
