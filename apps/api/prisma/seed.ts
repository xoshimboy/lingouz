import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const defaultSounds = [
    { key: 'correct', label: "To'g'ri javob", text: 'Barakalla!', voice: 'kamronbek', enabled: true, volume: 0.9 },
    { key: 'wrong', label: "Noto'g'ri javob", text: "Yana urinib ko'ring", voice: 'kamronbek', enabled: true, volume: 0.85 },
    { key: 'combo', label: 'Kombo seriya', text: 'Ajoyib!', voice: 'kamronbek', enabled: true, volume: 0.95 },
    { key: 'win', label: "O'yin g'alabasi", text: "Siz g'olibsiz!", voice: 'kamronbek', enabled: true, volume: 1.0 },
    { key: 'lose', label: 'Maglubiyat', text: 'Keyingi safar albatta yutasiz!', voice: 'kamronbek', enabled: true, volume: 0.9 },
    { key: 'levelUp', label: 'Yangi daraja', text: 'Yangi daraja!', voice: 'kamronbek', enabled: true, volume: 1.0 },
    { key: 'challengeComplete', label: 'Kunlik topshiriq', text: 'Kunlik maqsad bajarildi!', voice: 'kamronbek', enabled: true, volume: 0.95 },
    { key: 'rankUp', label: "Reytingda ko'tarilish", text: "Reytingda ko'tarildingiz!", voice: 'kamronbek', enabled: true, volume: 0.95 },
  ];

  for (const s of defaultSounds) {
    await prisma.soundAsset.upsert({
      where: { key: s.key },
      update: {},
      create: s,
    });
  }

  if (process.env.SEED_DEMO !== 'true') {
    console.log('Core settings and SoundAssets seeded. Set SEED_DEMO=true for demo users.');
    return;
  }

  await prisma.user.upsert({
    where: { telegramId: '100001' },
    update: {},
    create: {
      telegramId: '100001',
      username: 'azizbek_uz',
      name: 'Azizbek',
      xp: 1840,
      level: 'B1',
      streak: 12,
      coins: 340,
    },
  });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
