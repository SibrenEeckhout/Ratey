import 'dotenv/config';
import * as argon2 from 'argon2';
import { PrismaClient } from './generated/client';

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await argon2.hash('Password123!', { type: argon2.argon2id });

  const user = await prisma.user.upsert({
    where: { email: 'demo@ratey.app' },
    update: {},
    create: { email: 'demo@ratey.app', username: 'demo', passwordHash },
  });

  const existing = await prisma.category.count({ where: { userId: user.id } });
  if (existing > 0) {
    console.log('Seed data already present, skipping.');
    return;
  }

  const data: Array<{
    name: string;
    description?: string;
    items: Array<{ name: string; rating?: number; comment?: string }>;
  }> = [
    {
      name: 'Countries',
      description: 'Places I have visited',
      items: [
        { name: 'Vietnam', rating: 90, comment: 'Incredible food and landscapes.' },
        { name: 'Belgium', rating: 67 },
        { name: 'India', rating: 85 },
        { name: 'Italy', rating: 89 },
        { name: 'France', rating: 74 },
        { name: 'Croatia', rating: 84 },
      ],
    },
    {
      name: 'Beers',
      items: [
        { name: 'Westmalle Tripel', rating: 92 },
        { name: 'Duvel', rating: 80 },
        { name: 'Orval' },
      ],
    },
    { name: 'Restaurants', items: [] },
    { name: 'Movies', items: [{ name: 'Interstellar', rating: 95, comment: 'Masterpiece.' }] },
  ];

  let catOrder = 0;
  for (const cat of data) {
    const category = await prisma.category.create({
      data: {
        userId: user.id,
        name: cat.name,
        description: cat.description,
        sortOrder: catOrder++,
      },
    });

    let itemOrder = 0;
    for (const it of cat.items) {
      const item = await prisma.item.create({
        data: { categoryId: category.id, name: it.name, sortOrder: itemOrder++ },
      });
      if (it.rating !== undefined) {
        await prisma.review.create({
          data: { userId: user.id, itemId: item.id, rating: it.rating, comment: it.comment },
        });
      }
    }
  }

  console.log('Seeded demo user: demo@ratey.app / Password123!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
