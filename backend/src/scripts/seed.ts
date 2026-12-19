import { connectDatabase, disconnectDatabase } from '../config/db';
import { env } from '../config/env';
import { ServiceCategory } from '../models/ServiceCategory.model';
import { User } from '../models/User.model';
import { Admin } from '../models/Admin.model';

export const CORE_CATEGORIES = [
  {
    name: 'Home Cleaning',
    nameHi: 'होम क्लीनिंग',
    slug: 'home-cleaning',
    description: 'Deep house cleaning, bathroom, kitchen, and sofa sanitization by trained teams.',
    icon: 'Sparkles',
    startingPrice: 399,
    isPopular: true,
    displayOrder: 1,
  },
  {
    name: 'Electrician',
    nameHi: 'इलेक्ट्रीशियन',
    slug: 'electrician',
    description: 'Wiring repairs, MCB/switchboard installation, fan, inverter & lighting fixes.',
    icon: 'Zap',
    startingPrice: 149,
    isPopular: true,
    displayOrder: 2,
  },
  {
    name: 'Plumber',
    nameHi: 'प्लंबर',
    slug: 'plumber',
    description: 'Tap leakage, pipe fitting, sink/drain unclogging, tank & bathroom repairs.',
    icon: 'Droplets',
    startingPrice: 149,
    isPopular: true,
    displayOrder: 3,
  },
  {
    name: 'AC Repair',
    nameHi: 'एसी रिपेयर',
    slug: 'ac-repair',
    description: 'Split & window AC servicing, gas refilling, installation, and cooling diagnostics.',
    icon: 'Wind',
    startingPrice: 449,
    isPopular: true,
    displayOrder: 4,
  },
  {
    name: 'Carpenter',
    nameHi: 'बढ़ई',
    slug: 'carpenter',
    description: 'Door locks, hinges, modular wardrobe repairs, furniture assembly & woodwork.',
    icon: 'Hammer',
    startingPrice: 199,
    isPopular: true,
    displayOrder: 5,
  },
  {
    name: 'Appliance Repair',
    nameHi: 'उपकरण मरम्मत',
    slug: 'appliance-repair',
    description: 'Refrigerator, washing machine, RO purifier, microwave & geyser servicing.',
    icon: 'Wrench',
    startingPrice: 249,
    isPopular: true,
    displayOrder: 6,
  },
  {
    name: 'Painter',
    nameHi: 'पेंटर',
    slug: 'painter',
    description: 'Interior & exterior wall painting, waterproofing, putty & texture finishes.',
    icon: 'Paintbrush',
    startingPrice: 499,
    isPopular: false,
    displayOrder: 7,
  },
  {
    name: 'Home Tutoring',
    nameHi: 'होम ट्यूटरिंग',
    slug: 'tutoring',
    description: 'Experienced home tutors for CBSE/MP Board classes 1-12, Maths, Science & English.',
    icon: 'BookOpen',
    startingPrice: 300,
    isPopular: true,
    displayOrder: 8,
  },
  {
    name: 'Cooking Services',
    nameHi: 'कुकिंग सेवाएं',
    slug: 'cooking',
    description: 'Hygienic home cooks for daily meals, family functions, and customized tiffin prep.',
    icon: 'ChefHat',
    startingPrice: 350,
    isPopular: false,
    displayOrder: 9,
  },
  {
    name: 'Beauty Services',
    nameHi: 'ब्यूटी सेवाएं',
    slug: 'beauty',
    description: 'At-home salon, facial, hair styling, mehndi, and bridal grooming professionals.',
    icon: 'Scissors',
    startingPrice: 399,
    isPopular: true,
    displayOrder: 10,
  },
  {
    name: 'Pandit & Religious',
    nameHi: 'पंडित और पूजा सेवाएं',
    slug: 'pandit',
    description: 'Verified pandits for Griha Pravesh, Satyanarayan Katha, havan & ceremonial rituals.',
    icon: 'Flame',
    startingPrice: 1100,
    isPopular: false,
    displayOrder: 11,
  },
  {
    name: 'Event Services',
    nameHi: 'इवेंट सेवाएं',
    slug: 'events',
    description: 'Balloon/floral decoration, photography, sound setup & local event coordination.',
    icon: 'PartyPopper',
    startingPrice: 1499,
    isPopular: false,
    displayOrder: 12,
  },
];

export const seedCategoriesAndAdmin = async () => {
  for (const cat of CORE_CATEGORIES) {
    await ServiceCategory.findOneAndUpdate(
      { slug: cat.slug },
      { $setOnInsert: cat },
      { upsert: true, new: true }
    );
  }

  if (env.admin.email && env.admin.password) {
    let adminUser = await User.findOne({ email: env.admin.email.toLowerCase() });
    if (!adminUser) {
      adminUser = await User.create({
        fullName: env.admin.name,
        email: env.admin.email.toLowerCase(),
        phone: '9826000000',
        password: env.admin.password,
        role: 'admin',
        isEmailVerified: true,
      });
    } else if (adminUser.role !== 'admin') {
      adminUser.role = 'admin';
      await adminUser.save();
    }

    await Admin.findOneAndUpdate(
      { userId: adminUser._id },
      { $setOnInsert: { userId: adminUser._id, provisionedBy: 'seed-script' } },
      { upsert: true }
    );
  }
};

const run = async () => {
  const connected = await connectDatabase();
  if (!connected) {
    console.error('[SEED] Cannot connect to MongoDB. Check MONGODB_URI in backend/.env');
    process.exit(1);
  }

  await seedCategoriesAndAdmin();
  console.log('[SEED] Core service categories and admin account ensured.');
  await disconnectDatabase();
};

if (require.main === module) {
  run().catch((err) => {
    console.error('[SEED] Error:', err);
    process.exit(1);
  });
}
