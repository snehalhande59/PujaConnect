import { PrismaClient, Role, VerificationStatus } from '@prisma/client';

const prisma = new PrismaClient();

const PANDITS = [
  { name: 'Reyansh Rishi', fee: 1501, rating: 5.0, city: 'Surat', state: 'Gujarat', exp: 21, bio: 'Vedic Acharya · 21+ Years Exp · Satyanarayan Katha' },
  { name: 'Shaurya Rishi', fee: 1500, rating: 5.0, city: 'Surat', state: 'Gujarat', exp: 23, bio: 'Vedic Shastri · 23+ Years Exp · Shree Mad Bhagvad Geeta Path, Satya Narayan Puja' },
  { name: 'Dhruv Bhatt', fee: 1500, rating: 0, city: 'Vadodara', state: 'Gujarat', exp: 29, bio: 'Senior Acharya · 29+ Years Exp · Navchandi Yagna, Navgrah Shanti Aur Dosh Nivaran Puja, Satya Narayan Puja' },
  { name: 'Ayaan Bhatt', fee: 2100, rating: 0, city: 'Mumbai', state: 'Maharashtra', exp: 6, bio: 'Vedic Pandit · 6+ Years Exp · Chandi Path, Navchandi Yagna, Amavasya Shanti Puja' },
  { name: 'Kiaan Acharya', fee: 17000, rating: 0, city: 'Dhrangadhra', state: 'Gujarat', exp: 15, bio: 'Yagna Acharya · 15+ Years Exp · Navchandi Yagna' },
  { name: 'Anay Bhatt', fee: 2500, rating: 0, city: 'Patna', state: 'Bihar', exp: 6, bio: 'Vedic Pandit · 6+ Years Exp · Satyanarayan Katha' },
  { name: 'Anay Rishi', fee: 15000, rating: 0, city: 'Puri', state: 'Odisha', exp: 11, bio: 'Vedic Acharya · 11+ Years Exp · Chandi Path, Vastu Shanti, Janeu (Upnayan Sanskar)' },
  { name: 'Atharv Bhatt', fee: 2500, rating: 0, city: 'Lucknow', state: 'Uttar Pradesh', exp: 7, bio: 'Vedic Pandit · 7+ Years Exp · Rudrabhishek, Navratri Puja, Griha Pravesh' },
  { name: 'Atharv Shastri', fee: 1500, rating: 0, city: 'Muzaffarpur', state: 'Bihar', exp: 12, bio: 'Vedic Shastri · 12+ Years Exp · Maha Mrutyunjay Jap Anusthan, Satyanarayan Katha, Shree Mad Bhagvat Saptah' },
  { name: 'Atharv Pandit', fee: 11000, rating: 0, city: 'Rajkot', state: 'Gujarat', exp: 10, bio: 'Vedic Pandit · 10+ Years Exp · Griha Pravesh, Manglik Dosh Nivaran Puja, Wedding Ceremony' },
  { name: 'Reyansh Guru', fee: 1100, rating: 0, city: 'Faridabad', state: 'Haryana', exp: 8, bio: 'Vedic Guru · 8+ Years Exp · Rahu Ketu Shanti Puja, Navratri Puja, Lakshmi Puja' },
  { name: 'Dhruv Pandit', fee: 3100, rating: 0, city: 'Gurugram', state: 'Haryana', exp: 10, bio: 'Vedic Pandit · 10+ Years Exp · Mul Nakshatra Shanti Puja' },
  { name: 'Vihaan Shastri', fee: 2101, rating: 0, city: 'Surat', state: 'Gujarat', exp: 8, bio: 'Vedic Shastri · 8+ Years Exp · Shree Mad Bhagvad Geeta Path, Trik Prasav Shanti' },
  { name: 'Krish Shastri', fee: 2100, rating: 0, city: 'Patna', state: 'Bihar', exp: 10, bio: 'Vedic Shastri · 10+ Years Exp · Satyanarayan Katha, Shree Mad Bhagvad Geeta Path' },
  { name: 'Dhruv Acharya', fee: 11000, rating: 0, city: 'Surat', state: 'Gujarat', exp: 27, bio: 'Senior Acharya · 27+ Years Exp · Vastu Shanti' },
  { name: 'Vihaan Pandit', fee: 7000, rating: 0, city: 'Surat', state: 'Gujarat', exp: 15, bio: 'Vivah Acharya · 15+ Years Exp · Wedding Ceremony' },
  { name: 'Vivaan Rishi', fee: 15000, rating: 0, city: 'Mumbai', state: 'Maharashtra', exp: 30, bio: 'Senior Vedic Rishi · 30+ Years Exp · Navgrah Shanti Aur Dosh Nivaran Puja' },
  { name: 'Reyansh Acharya', fee: 2100, rating: 0, city: 'Surat', state: 'Gujarat', exp: 17, bio: 'Vedic Acharya · 17+ Years Exp · Satyanarayan Katha' },
  { name: 'Pranav Pandit', fee: 2100, rating: 0, city: 'Vadodara', state: 'Gujarat', exp: 12, bio: 'Vedic Pandit · 12+ Years Exp · Shree Mad Bhagvad Geeta Path, Satyanarayan Katha' },
];

async function main() {
  const pujas = await prisma.puja.findMany({ where: { isActive: true }, take: 5 });
  let created = 0;

  for (let i = 0; i < PANDITS.length; i++) {
    const p = PANDITS[i];
    const slug = p.name.toLowerCase().replace(/[^a-z0-9]+/g, '.');
    const email = `${slug}.${i + 1}@pandit.devsutra.in`;

    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) continue;

    const user = await prisma.user.create({
      data: {
        email,
        passwordHash: 'OTP_ONLY',
        role: Role.PANDIT,
        isActive: true,
      },
    });

    const profile = await prisma.panditProfile.create({
      data: {
        userId: user.id,
        fullName: p.name,
        bio: p.bio,
        experienceYears: p.exp,
        languages: ['Hindi', 'Sanskrit', 'Gujarati', 'Marathi'],
        specializations: ['Vedic Puja', 'Satyanarayan Katha', 'Vastu Shanti'],
        city: p.city,
        state: p.state,
        serviceAreas: [p.city, p.state],
        basePrice: p.fee,
        verificationStatus: VerificationStatus.VERIFIED,
        averageRating: p.rating,
        isAvailable: true,
      },
    });

    for (const puja of pujas) {
      await prisma.panditService.create({
        data: {
          panditProfileId: profile.id,
          pujaId: puja.id,
          customPrice: p.fee,
          isActive: true,
        },
      }).catch(() => {});
    }

    created++;
  }

  console.log(`Seeded ${created} Pandit profiles.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
