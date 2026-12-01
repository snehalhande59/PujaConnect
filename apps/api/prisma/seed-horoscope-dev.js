/**
 * Non-destructive Development Seed for Horoscope Rules, Puja Kits & Shukra Graha Shanti Pooja
 * Preserves all existing customers, pandits, bookings, and existing puja prices untouched.
 */
require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function main() {
  console.log('Running non-destructive DevSutra Horoscope & PujaKit dev initializer...');

  // 1. Ensure Dosha Nivaran category exists (reuse existing if present)
  let catDosha = await prisma.pujaCategory.findFirst({
    where: {
      OR: [
        { slug: 'dosha-nivaran-healing' },
        { slug: 'dosha-nivaran' },
      ],
    },
  });
  if (!catDosha) {
    catDosha = await prisma.pujaCategory.create({
      data: {
        name: 'Dosha Nivaran',
        slug: 'dosha-nivaran',
        description: 'Planetary pacification, Graha Shanti, and Vedic astrological remedies',
      },
    });
  }

  // 2. Ensure Graha Shanti / Dosha pujas exist ONLY if not already present (never overwrite existing prices)
  const additionalPujas = [
    {
      title: 'Shukra Graha Shanti Pooja',
      slug: 'shukra-graha-shanti-pooja',
      categoryId: catDosha.id,
      description:
        'Authentic Vedic Shukra (Venus) pacification ritual including Shukra Gayatri Japa, white lotus & sandalwood archana, and Shukra Havan to harmonize relationships, creative balance, and household harmony.',
      vidhi:
        '1. Sankalpa & Kalash Sthapana\n2. Ganesh & Navgraha Avahanam\n3. Shukra Beej Mantra Japa (108+ Ahutis)\n4. White Flower & Chandan Abhishek\n5. Pure Cow Ghee & White Til Havan\n6. Maha Aarti & Ashirwad',
      benefits: [
        'Traditionally performed to harmonize Shukra (Venus) planetary influences',
        'Supports marital warmth, artistic focus, and domestic serenity',
        'Brings auspicious balance during Venus Dasha or debilitated Venus periods',
      ],
      availableLocations: ['Pune', 'Mumbai', 'Varanasi', 'Ujjain', 'Bengaluru', 'Delhi'],
      basePrice: 3100,
      samagriPrice: 1200,
      durationMinutes: 120,
      languages: ['Marathi', 'Hindi', 'Sanskrit'],
      requiredSamagri: [
        'White Lotus / White Flowers',
        'Pure White Sandalwood Paste',
        'Rice (Akshat)',
        'Cow Ghee 500g',
        'White Til & Navgraha Samidha',
        'Camphor & Dhoop',
      ],
      imageUrl: '/images/pujas/navgrah-shanti.jpg',
    },
    {
      title: 'Shani Shanti Puja',
      slug: 'shani-shanti-puja',
      categoryId: catDosha.id,
      description:
        'Traditional Shani Graha Shanti & Tailabhishekam with Dasharatha Shani Stotra and Til Havan during Sade Sati or Shani Dhaiya transits.',
      vidhi:
        '1. Sankalpa & Ganapati Pujan\n2. Shani Dev Avahanam & Tailabhishekam\n3. Shani Beej Mantra & Hanuman Chalisa Path\n4. Black Til & Shami Samidha Havan\n5. Aarti & Daan Sankalpa',
      benefits: [
        'Traditionally observed during Sade Sati and Shani Dhaiya periods',
        'Supports steadiness, patience, and discipline in career and responsibilities',
      ],
      availableLocations: ['Pune', 'Mumbai', 'Varanasi', 'Ujjain', 'Bengaluru', 'Delhi'],
      basePrice: 5100,
      samagriPrice: 1500,
      durationMinutes: 150,
      languages: ['Marathi', 'Hindi', 'Sanskrit'],
      requiredSamagri: [
        'Sesame Oil',
        'Black Sesame (Til)',
        'Blue / Black Flowers',
        'Shami Leaves',
        'Pure Camphor & Dhoop',
      ],
      imageUrl: '/images/pujas/navgrah-shanti.jpg',
    },
    {
      title: 'Mangal Dosh Puja',
      slug: 'mangal-dosh-puja',
      categoryId: catDosha.id,
      description:
        'Traditional Manglik & Kuja Dosha Shanti Vidhi with Mangal Gayatri Japa, red flower archana, and Navgraha Havan.',
      vidhi:
        '1. Ganesh & Kalash Sthapana\n2. Mangal Graha Shanti Sankalpa\n3. Red Chandan & Masoor Dal Archana\n4. Khadira Samidha Havan\n5. Maha Aarti',
      benefits: [
        'Traditionally performed to pacify fiery Mars placement in Houses 1, 4, 7, 8, or 12',
        'Encourages calm temperament and harmony in family partnerships',
      ],
      availableLocations: ['Pune', 'Mumbai', 'Ujjain', 'Varanasi', 'Bengaluru'],
      basePrice: 5100,
      samagriPrice: 1500,
      durationMinutes: 150,
      languages: ['Marathi', 'Hindi', 'Sanskrit'],
      requiredSamagri: [
        'Red Sandalwood',
        'Red Hibiscus Flowers',
        'Red Masoor Dal',
        'Cow Ghee 500g',
        'Khadira Samidha',
      ],
      imageUrl: '/images/pujas/navgrah-shanti.jpg',
    },
    {
      title: 'Kaal Sarp Dosh Puja',
      slug: 'kaal-sarp-dosh-puja',
      categoryId: catDosha.id,
      description:
        'Authentic Rahu-Ketu & Naag Devata pacification ritual with Rudra Abhishek and Nag-Nagin Pratishtha.',
      vidhi:
        '1. Pratishtha & Sankalpa\n2. Rahu-Ketu Japa\n3. Rudra Abhishek\n4. Naag Devata Poojan & Havan\n5. Purnahuti & Aarti',
      benefits: [
        'Traditionally performed when planets align between the Rahu–Ketu nodal axis',
        'Supports mental clarity and steadiness across life transitions',
      ],
      availableLocations: ['Pune', 'Nashik', 'Ujjain', 'Varanasi', 'Mumbai'],
      basePrice: 7100,
      samagriPrice: 2100,
      durationMinutes: 210,
      languages: ['Marathi', 'Hindi', 'Sanskrit'],
      requiredSamagri: [
        'Silver Naag-Nagin Pair',
        'Panchamrit',
        'Durva & Belpatra',
        'White & Black Sesame',
        'Cow Ghee',
      ],
      imageUrl: '/images/pujas/rudrabhishek.jpg',
    },
  ];

  for (const pData of additionalPujas) {
    const existing = await prisma.puja.findUnique({ where: { slug: pData.slug } });
    if (!existing) {
      await prisma.puja.create({ data: pData });
      console.log(`+ Added Puja: ${pData.title}`);
    }
  }

  // 3. Configure PujaKit options ONLY for pujas that currently have 0 kits
  const allPujas = await prisma.puja.findMany({
    where: { isDeleted: false },
    include: { kits: true },
  });

  for (const puja of allPujas) {
    // Non-destructively fill vidhi/locations if null
    if (!puja.vidhi || (puja.availableLocations || []).length === 0) {
      await prisma.puja.update({
        where: { id: puja.id },
        data: {
          vidhi:
            puja.vidhi ||
            '1. Sankalpa & Achamana\n2. Ganesh & Kalash Sthapana\n3. Shodashopachara Deity Worship\n4. Sacred Mantra Japa & Havan\n5. Maha Aarti & Prasad',
          availableLocations:
            (puja.availableLocations || []).length > 0
              ? puja.availableLocations
              : ['Pune', 'Mumbai', 'Varanasi', 'Ujjain', 'Bengaluru'],
          benefits:
            (puja.benefits || []).length > 0
              ? puja.benefits
              : ['Performed by Gurukul-verified Vedic scholars according to Shastric Vidhi'],
        },
      });
    }

    if (puja.kits.length === 0) {
      const basicPrice = Number(puja.samagriPrice || 900);
      const completePrice = Math.round(basicPrice * 1.6);
      const reqItems = (puja.requiredSamagri || []).map((item) => ({
        name: item,
        quantity: '1 pack',
      }));

      await prisma.pujaKit.createMany({
        data: [
          {
            pujaId: puja.id,
            kitType: 'NONE',
            name: 'Without Samagri',
            description: 'Devotee arranges puja samagri using our checklist; Pandit ji carries Sankalp patra.',
            price: 0,
            includedItems: [{ name: 'Pandit Personal Puja Patra & Sankalp Jal', quantity: 'Included' }],
            isAvailable: true,
            isActive: true,
            sortOrder: 0,
          },
          {
            pujaId: puja.id,
            kitType: 'BASIC',
            name: 'Basic Puja Kit',
            description: 'Essential consecrated herbs, cow ghee, kumkum, akshat, dhoop & camphor.',
            price: basicPrice,
            includedItems:
              reqItems.length > 0
                ? reqItems.slice(0, 6)
                : [
                    { name: 'Pure Cow Ghee', quantity: '250g' },
                    { name: 'Haldi, Kumkum & Akshat', quantity: '1 set' },
                    { name: 'Dhoop, Kapoor & Mauli', quantity: '1 set' },
                  ],
            isAvailable: true,
            isActive: true,
            sortOrder: 1,
          },
          {
            pujaId: puja.id,
            kitType: 'COMPLETE',
            name: 'Complete Puja Kit',
            description: 'Full Shastric Vidhi kit including copper kalash, navdhanya, havan samidha, cow ghee & prasad essentials.',
            price: completePrice,
            includedItems:
              reqItems.length > 0
                ? [
                    ...reqItems,
                    { name: 'Copper Kalash & Puja Cloth', quantity: '1 set' },
                    { name: 'Navgraha Samidha & Havan Samagri', quantity: '500g' },
                  ]
                : [
                    { name: 'Pure Cow Ghee', quantity: '500g' },
                    { name: 'Copper Kalash & Vastra', quantity: '1 set' },
                    { name: 'Complete Havan & Panchamrit Pack', quantity: '1 pack' },
                  ],
            isAvailable: true,
            isActive: true,
            sortOrder: 2,
          },
        ],
      });
      console.log(`+ Configured 3 PujaKits for ${puja.title}`);
    }
  }

  // 4. Create Admin-configurable Horoscope Recommendation Rules ONLY if table is empty
  const rulesCount = await prisma.horoscopeRecommendationRule.count();
  if (rulesCount === 0) {
    const shukraPuja = await prisma.puja.findUnique({ where: { slug: 'shukra-graha-shanti-pooja' } });
    const shaniPuja = await prisma.puja.findUnique({ where: { slug: 'shani-shanti-puja' } });
    const mangalPuja = await prisma.puja.findUnique({ where: { slug: 'mangal-dosh-puja' } });
    const kaalSarpPuja = await prisma.puja.findUnique({ where: { slug: 'kaal-sarp-dosh-puja' } });
    const vastuNavgraha = await prisma.puja.findFirst({
      where: { slug: { in: ['navgraha-shanti-puja', 'vastu-shanti-navgraha-havan'] } },
    });
    const mrityunjaya = await prisma.puja.findFirst({
      where: { slug: { in: ['maha-mrityunjaya-hawan', 'maha-mrityunjaya-jaap'] } },
    });

    const rulesToCreate = [];

    if (shukraPuja) {
      rulesToCreate.push({
        title: 'Shukra Affliction / Debilitation Guidance',
        planet: 'SHUKRA',
        conditionType: 'AFFLICTED',
        conditionConfig: { includeTransitStress: true, includeDasha: true },
        pujaId: shukraPuja.id,
        reasonTemplate:
          'Recommended based on Venus (Shukra) sensitivity detected in your birth chart or current planetary period',
        astrologicalExplanation:
          'In Vedic Jyotish, Shukra governs harmony, artistic grace, comfort, and relational warmth. When Venus is placed in a Trik Bhava (6/8/12), debilitated in Kanya, combust, or under challenging transit/Dasha influence, Shukra Graha Shanti Pooja is traditionally performed to invoke balanced Venusian grace.',
        traditionalBenefits: shukraPuja.benefits,
        priority: 1,
        isActive: true,
      });
    }

    if (shaniPuja) {
      rulesToCreate.push({
        title: 'Shani Sade Sati & Dhaiya Pacification',
        planet: 'SHANI',
        conditionType: 'SADE_SATI',
        conditionConfig: { housesFromMoon: [12, 1, 2, 4, 8] },
        pujaId: shaniPuja.id,
        reasonTemplate:
          'Recommended due to active Shani Sade Sati or Dhaiya transit relative to your natal Moon sign',
        astrologicalExplanation:
          'When transit Shani passes through the 12th, 1st, 2nd, 4th, or 8th house from your natal Chandra Rashi, Vedic tradition prescribes Shani Shanti & Tailabhishekam to cultivate patience, resilience, and steady dharma.',
        traditionalBenefits: shaniPuja.benefits,
        priority: 2,
        isActive: true,
      });
    }

    if (mangalPuja) {
      rulesToCreate.push({
        title: 'Mangal / Kuja Dosha Balancing',
        planet: 'MANGAL',
        conditionType: 'MANGLIK',
        conditionConfig: { houses: [1, 4, 7, 8, 12] },
        pujaId: mangalPuja.id,
        reasonTemplate:
          'Recommended because Mangal occupies a sensitive Lagna/Moon relationship house in your Kundali',
        astrologicalExplanation:
          'Mars (Mangal) placed in Houses 1, 4, 7, 8, or 12 creates heightened fiery energy. Mangal Dosh Puja traditionally channels this Mars vigor toward constructive courage and domestic harmony.',
        traditionalBenefits: mangalPuja.benefits,
        priority: 3,
        isActive: true,
      });
    }

    if (kaalSarpPuja) {
      rulesToCreate.push({
        title: 'Rahu-Ketu Nodal Axis (Kaal Sarp) Alignment',
        planet: 'RAHU',
        conditionType: 'KAAL_SARP',
        conditionConfig: {},
        pujaId: kaalSarpPuja.id,
        reasonTemplate:
          'Recommended because your natal Grahas align along one arc between Rahu and Ketu',
        astrologicalExplanation:
          'When all seven visible planets sit within the Rahu–Ketu axis, Vedic tradition recommends Kaal Sarp Dosh Puja with Rudra Abhishek to foster clarity and steadiness.',
        traditionalBenefits: kaalSarpPuja.benefits,
        priority: 4,
        isActive: true,
      });
    }

    if (mrityunjaya) {
      rulesToCreate.push({
        title: 'Chandra Trik Bhava / Vitality Support',
        planet: 'CHANDRA',
        conditionType: 'TRIK_HOUSE',
        conditionConfig: { targetHouses: [6, 8, 12] },
        pujaId: mrityunjaya.id,
        reasonTemplate:
          'Recommended because your natal Moon is placed in a reflective Trik Bhava (6th, 8th, or 12th house)',
        astrologicalExplanation:
          'Moon in House 6, 8, or 12 often brings heightened emotional sensitivity. Maha Mrityunjaya Jaap invokes Lord Shiva for inner serenity, steadiness, and protection.',
        traditionalBenefits: [
          'Cultivates mental calm and restorative inner strength',
          'Traditional Shiva Vedic mantra anushthan',
        ],
        priority: 5,
        isActive: true,
      });
    }

    if (vastuNavgraha) {
      rulesToCreate.push({
        title: 'Surya Affliction / Navgraha Balance',
        planet: 'SURYA',
        conditionType: 'AFFLICTED',
        conditionConfig: { includeTransitStress: true },
        pujaId: vastuNavgraha.id,
        reasonTemplate:
          'Recommended due to Surya placement/transit sensitivity in your birth chart',
        astrologicalExplanation:
          'When Surya experiences affliction or Trik house placement, a combined Navgraha Havan seeks harmonious alignment of all nine celestial deities.',
        traditionalBenefits: [
          'Harmonizes all nine Navgrahas simultaneously',
          'Supports confidence, vitality, and household peace',
        ],
        priority: 6,
        isActive: true,
      });
    }

    for (const rule of rulesToCreate) {
      await prisma.horoscopeRecommendationRule.create({ data: rule });
      console.log(`+ Added Horoscope Rule: ${rule.title}`);
    }
  }

  console.log('Non-destructive Horoscope & PujaKit dev initialization completed.');
}

main()
  .catch((e) => {
    console.error('Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
