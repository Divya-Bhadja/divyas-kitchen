import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  const menuItems = [
    {
      name: 'Channa and Paneer Salad',
      slug: 'channa-paneer-salad',
      description: 'A protein-rich combination of tender chickpeas and fresh paneer cubes on a bed of crisp greens, dressed with a light lemon-herb vinaigrette.',
      ingredients: ['Chickpeas', 'Paneer', 'Mixed Greens', 'Cherry Tomatoes', 'Cucumber', 'Red Onion', 'Lemon', 'Olive Oil', 'Fresh Herbs', 'Black Pepper', 'Rock Salt'],
      calories: 320, protein: 22.0, carbohydrates: 28.0, fats: 14.0, fiber: 8.0,
      allergens: ['Dairy', 'Chickpeas'],
      image: '/menu/channa-paneer-salad.jpg',
      priceInPaise: 15000, servingSizeMl: 250, displayOrder: 1,
    },
    {
      name: 'Warm Zucchini Salad',
      slug: 'warm-zucchini-salad',
      description: 'Lightly grilled zucchini ribbons with sun-dried tomatoes, toasted pine nuts, and a balsamic herb dressing. Warm, comforting, and nourishing.',
      ingredients: ['Zucchini', 'Sun-dried Tomatoes', 'Pine Nuts', 'Rocket Leaves', 'Balsamic Vinegar', 'Olive Oil', 'Garlic', 'Fresh Basil', 'Parmesan', 'Black Pepper'],
      calories: 240, protein: 10.0, carbohydrates: 18.0, fats: 16.0, fiber: 4.0,
      allergens: ['Dairy', 'Nuts'],
      image: '/menu/warm-zucchini-salad.jpg',
      priceInPaise: 15000, servingSizeMl: 250, displayOrder: 2,
    },
    {
      name: 'Caprese Salad with Avocado',
      slug: 'caprese-salad-avocado',
      description: 'Classic Italian caprese elevated with creamy avocado slices, heirloom tomatoes, fresh mozzarella, and a basil-infused olive oil drizzle.',
      ingredients: ['Avocado', 'Fresh Mozzarella', 'Heirloom Tomatoes', 'Fresh Basil', 'Extra Virgin Olive Oil', 'Balsamic Glaze', 'Sea Salt', 'Black Pepper'],
      calories: 340, protein: 14.0, carbohydrates: 12.0, fats: 28.0, fiber: 6.0,
      allergens: ['Dairy'],
      image: '/menu/caprese-avocado-salad.jpg',
      priceInPaise: 15000, servingSizeMl: 250, displayOrder: 3,
    },
    {
      name: 'Mexican Black Bean Salad',
      slug: 'mexican-black-bean-salad',
      description: 'A vibrant fiesta of black beans, roasted corn, diced peppers, and jalapeño, tossed in a zesty lime-cilantro dressing. Bold flavors, plant-powered protein.',
      ingredients: ['Black Beans', 'Roasted Corn', 'Red Bell Pepper', 'Jalapeño', 'Red Onion', 'Cilantro', 'Lime', 'Olive Oil', 'Cumin', 'Cherry Tomatoes', 'Avocado'],
      calories: 290, protein: 15.0, carbohydrates: 38.0, fats: 10.0, fiber: 12.0,
      allergens: [],
      image: '/menu/mexican-black-bean-salad.jpg',
      priceInPaise: 15000, servingSizeMl: 250, displayOrder: 4,
    },
    {
      name: 'Greek Quinoa Salad',
      slug: 'greek-quinoa-salad',
      description: 'Fluffy quinoa tossed with Kalamata olives, cucumber, cherry tomatoes, red onion, and crumbled feta in a classic Greek vinaigrette.',
      ingredients: ['Quinoa', 'Kalamata Olives', 'Cucumber', 'Cherry Tomatoes', 'Red Onion', 'Feta Cheese', 'Fresh Oregano', 'Lemon', 'Olive Oil', 'Red Wine Vinegar'],
      calories: 310, protein: 12.0, carbohydrates: 34.0, fats: 15.0, fiber: 5.0,
      allergens: ['Dairy', 'Gluten'],
      image: '/menu/greek-quinoa-salad.jpg',
      priceInPaise: 15000, servingSizeMl: 250, displayOrder: 5,
    },
  ];

  for (const item of menuItems) {
    await prisma.menuItem.upsert({
      where: { slug: item.slug },
      update: item,
      create: item,
    });
  }
  console.log('✅ Menu items seeded');

  const settings = [
    { key: 'default_daily_capacity', value: '22' },
    { key: 'weekly_subscription_price', value: '60000' },
    { key: 'max_override_bowls', value: '2' },
    { key: 'upi_qr_image', value: '/payment/upi-qr-placeholder.png' },
    { key: 'ordering_cutoff_hours', value: '48' },
    { key: 'serving_start_time', value: '06:00' },
    { key: 'serving_end_time', value: '08:00' },
  ];

  for (const setting of settings) {
    await prisma.appSetting.upsert({
      where: { key: setting.key },
      update: { value: setting.value },
      create: setting,
    });
  }
  console.log('✅ App settings seeded');
  console.log('🎉 Database seeding complete!');
  console.log('');
  console.log('ℹ️  Note: All nutritional values are estimates and should be verified before serving.');
  console.log('ℹ️  All prices are temporary placeholders (₹150 per salad, ₹600 weekly subscription).');
}

main()
  .catch((e) => { console.error('❌ Seeding error:', e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });
