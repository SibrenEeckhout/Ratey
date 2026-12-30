import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { PrismaService } from '../src/prisma/prisma.module.js';

const COOKIE = 'ratey_token';
const suffix = Date.now().toString(36);
const alice = { email: `alice-${suffix}@test.dev`, username: `alice_${suffix}`, password: 'Password123!' };
const bob = { email: `bob-${suffix}@test.dev`, username: `bob_${suffix}`, password: 'Password123!' };

function cookieOf(res: request.Response): string {
  const raw = res.headers['set-cookie'] as unknown as string[] | undefined;
  const found = raw?.find((c) => c.startsWith(`${COOKIE}=`));
  if (!found) throw new Error('No auth cookie set');
  return found.split(';')[0];
}

describe('Ratey API (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let aliceCookie: string;
  let bobCookie: string;
  let categoryId: string;
  let itemId: string;

  const http = () => request(app.getHttpServer());

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.use(cookieParser());
    await app.init();
    prisma = app.get(PrismaService);
  });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { email: { in: [alice.email, bob.email] } } });
    await app.close();
  });

  describe('auth', () => {
    it('rejects invalid registration payloads', async () => {
      const res = await http()
        .post('/api/v1/auth/register')
        .send({ email: 'nope', username: 'a', password: 'short', extra: 1 })
        .expect(400);
      expect(res.body.statusCode).toBe(400);
      expect(Array.isArray(res.body.message)).toBe(true);
    });

    it('registers and sets an HttpOnly cookie', async () => {
      const res = await http().post('/api/v1/auth/register').send(alice).expect(201);
      expect(res.body.user).toMatchObject({ email: alice.email, username: alice.username });
      expect(res.body.user).not.toHaveProperty('passwordHash');
      const raw = (res.headers['set-cookie'] as unknown as string[])[0];
      expect(raw).toMatch(/HttpOnly/i);
      aliceCookie = cookieOf(res);
    });

    it('prevents duplicate email (case-insensitive) but allows duplicate usernames', async () => {
      await http()
        .post('/api/v1/auth/register')
        .send({ ...alice, email: alice.email.toUpperCase() })
        .expect(409);
      const twin = await http()
        .post('/api/v1/auth/register')
        .send({ ...alice, email: `twin-${alice.email}` })
        .expect(201);
      expect(twin.body.user.username).toBe(alice.username);
      await prisma.user.delete({ where: { id: twin.body.user.id } });
    });

    it('logs in with email', async () => {
      const byEmail = await http()
        .post('/api/v1/auth/login')
        .send({ email: alice.email, password: alice.password })
        .expect(200);
      expect(byEmail.body.user.username).toBe(alice.username);
      await http()
        .post('/api/v1/auth/login')
        .send({ email: alice.email.toUpperCase(), password: alice.password })
        .expect(200);
    });

    it('rejects wrong credentials', async () => {
      await http()
        .post('/api/v1/auth/login')
        .send({ email: alice.email, password: 'wrong-password' })
        .expect(401);
      await http()
        .post('/api/v1/auth/login')
        .send({ email: 'nobody@test.dev', password: 'whatever1' })
        .expect(401);
    });

    it('protects endpoints and accepts the cookie', async () => {
      await http().get('/api/v1/auth/me').expect(401);
      const res = await http().get('/api/v1/auth/me').set('Cookie', aliceCookie).expect(200);
      expect(res.body.user.email).toBe(alice.email);
    });

    it('registers a second user', async () => {
      const res = await http().post('/api/v1/auth/register').send(bob).expect(201);
      bobCookie = cookieOf(res);
    });
  });

  describe('categories', () => {
    it('starts empty', async () => {
      const res = await http().get('/api/v1/categories').set('Cookie', aliceCookie).expect(200);
      expect(res.body).toEqual([]);
    });

    it('creates a category', async () => {
      const res = await http()
        .post('/api/v1/categories')
        .set('Cookie', aliceCookie)
        .send({ name: 'Movies', description: 'Films I watched', color: '#4f46e5' })
        .expect(201);
      expect(res.body).toMatchObject({ name: 'Movies', itemCount: 0, averageRating: null, sortOrder: 0 });
      categoryId = res.body.id;
    });

    it('rejects an image key that belongs to another user namespace', async () => {
      await http()
        .post('/api/v1/categories')
        .set('Cookie', aliceCookie)
        .send({ name: 'Hack', imageKey: 'users/someone-else/categories/x.webp' })
        .expect(400);
    });

    it('is invisible to other users', async () => {
      await http().get(`/api/v1/categories/${categoryId}`).set('Cookie', bobCookie).expect(404);
      await http()
        .patch(`/api/v1/categories/${categoryId}`)
        .set('Cookie', bobCookie)
        .send({ name: 'Stolen' })
        .expect(404);
      await http().delete(`/api/v1/categories/${categoryId}`).set('Cookie', bobCookie).expect(404);
      const list = await http().get('/api/v1/categories').set('Cookie', bobCookie).expect(200);
      expect(list.body).toEqual([]);
    });

    it('updates a category', async () => {
      const res = await http()
        .patch(`/api/v1/categories/${categoryId}`)
        .set('Cookie', aliceCookie)
        .send({ name: 'Films', description: '' })
        .expect(200);
      expect(res.body.name).toBe('Films');
      expect(res.body.description).toBeNull();
      expect(res.body.stats).toMatchObject({ itemCount: 0, ratedCount: 0 });
    });

    it('reorders categories', async () => {
      const second = await http()
        .post('/api/v1/categories')
        .set('Cookie', aliceCookie)
        .send({ name: 'Beers' })
        .expect(201);
      await http()
        .patch('/api/v1/categories/reorder')
        .set('Cookie', aliceCookie)
        .send({ ids: [second.body.id, categoryId] })
        .expect(200);
      const list = await http().get('/api/v1/categories').set('Cookie', aliceCookie).expect(200);
      expect(list.body.map((c: { name: string }) => c.name)).toEqual(['Beers', 'Films']);

      await http()
        .patch('/api/v1/categories/reorder')
        .set('Cookie', aliceCookie)
        .send({ ids: [categoryId] })
        .expect(400);
      await http().delete(`/api/v1/categories/${second.body.id}`).set('Cookie', aliceCookie).expect(204);
    });
  });

  describe('items', () => {
    it('creates an item in a category', async () => {
      const res = await http()
        .post(`/api/v1/categories/${categoryId}/items`)
        .set('Cookie', aliceCookie)
        .send({ name: 'Interstellar' })
        .expect(201);
      expect(res.body).toMatchObject({ name: 'Interstellar', categoryId, rating: null, review: null });
      itemId = res.body.id;
    });

    it('enforces a case-insensitive unique name per category', async () => {
      await http()
        .post(`/api/v1/categories/${categoryId}/items`)
        .set('Cookie', aliceCookie)
        .send({ name: 'interstellar' })
        .expect(409);
    });

    it('cannot be created in another user category', async () => {
      await http()
        .post(`/api/v1/categories/${categoryId}/items`)
        .set('Cookie', bobCookie)
        .send({ name: 'Intruder' })
        .expect(404);
    });

    it('is hidden from other users', async () => {
      await http().get(`/api/v1/items/${itemId}`).set('Cookie', bobCookie).expect(404);
      await http().delete(`/api/v1/items/${itemId}`).set('Cookie', bobCookie).expect(404);
    });

    it('cannot be moved into another user category', async () => {
      const bobCat = await http()
        .post('/api/v1/categories')
        .set('Cookie', bobCookie)
        .send({ name: 'Bob stuff' })
        .expect(201);
      await http()
        .patch(`/api/v1/items/${itemId}`)
        .set('Cookie', aliceCookie)
        .send({ categoryId: bobCat.body.id })
        .expect(404);
    });

    it('moves an item to another own category', async () => {
      const other = await http()
        .post('/api/v1/categories')
        .set('Cookie', aliceCookie)
        .send({ name: 'Series' })
        .expect(201);
      const moved = await http()
        .patch(`/api/v1/items/${itemId}`)
        .set('Cookie', aliceCookie)
        .send({ categoryId: other.body.id })
        .expect(200);
      expect(moved.body.categoryId).toBe(other.body.id);
      await http()
        .patch(`/api/v1/items/${itemId}`)
        .set('Cookie', aliceCookie)
        .send({ categoryId })
        .expect(200);
      await http().delete(`/api/v1/categories/${other.body.id}`).set('Cookie', aliceCookie).expect(204);
    });

    it('searches and filters items', async () => {
      await http()
        .post(`/api/v1/categories/${categoryId}/items`)
        .set('Cookie', aliceCookie)
        .send({ name: 'Inception' })
        .expect(201);
      const res = await http()
        .get(`/api/v1/categories/${categoryId}/items?search=inter`)
        .set('Cookie', aliceCookie)
        .expect(200);
      expect(res.body).toHaveLength(1);
      expect(res.body[0].name).toBe('Interstellar');
    });
  });

  describe('reviews', () => {
    it('rejects ratings outside 0-100 or non-integers', async () => {
      for (const rating of [-1, 101, 50.5, 'abc']) {
        await http()
          .post(`/api/v1/items/${itemId}/review`)
          .set('Cookie', aliceCookie)
          .send({ rating })
          .expect(400);
      }
    });

    it('creates a review and returns the item', async () => {
      const res = await http()
        .post(`/api/v1/items/${itemId}/review`)
        .set('Cookie', aliceCookie)
        .send({ rating: 87, comment: 'Great' })
        .expect(201);
      expect(res.body.rating).toBe(87);
      expect(res.body.review.comment).toBe('Great');
    });

    it('only allows one review per item', async () => {
      await http()
        .post(`/api/v1/items/${itemId}/review`)
        .set('Cookie', aliceCookie)
        .send({ rating: 10 })
        .expect(409);
    });

    it('updates the review and category average', async () => {
      await http()
        .patch(`/api/v1/items/${itemId}/review`)
        .set('Cookie', aliceCookie)
        .send({ rating: 90 })
        .expect(200);
      const cat = await http().get(`/api/v1/categories/${categoryId}`).set('Cookie', aliceCookie).expect(200);
      expect(cat.body.averageRating).toBe(90);
      expect(cat.body.stats).toMatchObject({ itemCount: 2, ratedCount: 1, unratedCount: 1 });
    });

    it('ignores unrated items in averages and sorts them last', async () => {
      const res = await http()
        .get(`/api/v1/categories/${categoryId}/items?sort=rating`)
        .set('Cookie', aliceCookie)
        .expect(200);
      expect(res.body[0].name).toBe('Interstellar');
      expect(res.body[1].rating).toBeNull();
    });

    it('cannot be touched by another user', async () => {
      await http()
        .patch(`/api/v1/items/${itemId}/review`)
        .set('Cookie', bobCookie)
        .send({ rating: 1 })
        .expect(404);
    });

    it('persists the rating across requests and feeds the dashboard', async () => {
      const item = await http().get(`/api/v1/items/${itemId}`).set('Cookie', aliceCookie).expect(200);
      expect(item.body.rating).toBe(90);
      const dash = await http().get('/api/v1/dashboard').set('Cookie', aliceCookie).expect(200);
      expect(dash.body.stats).toMatchObject({ categories: 1, items: 2, reviews: 1, averageRating: 90 });
      expect(dash.body.topRated[0]).toMatchObject({ id: itemId, rating: 90 });
    });

    it('deleting the review keeps the item', async () => {
      await http().delete(`/api/v1/items/${itemId}/review`).set('Cookie', aliceCookie).expect(204);
      const item = await http().get(`/api/v1/items/${itemId}`).set('Cookie', aliceCookie).expect(200);
      expect(item.body.rating).toBeNull();
      await http().delete(`/api/v1/items/${itemId}/review`).set('Cookie', aliceCookie).expect(404);
    });
  });

  describe('account', () => {
    it('returns the profile with counts', async () => {
      const res = await http().get('/api/v1/users/me').set('Cookie', aliceCookie).expect(200);
      expect(res.body.counts).toMatchObject({ categories: 1, items: 2, reviews: 0 });
    });

    it('changes the password and requires the current one', async () => {
      await http()
        .patch('/api/v1/users/me/password')
        .set('Cookie', aliceCookie)
        .send({ currentPassword: 'wrong', newPassword: 'NewPassword123!' })
        .expect(401);
      await http()
        .patch('/api/v1/users/me/password')
        .set('Cookie', aliceCookie)
        .send({ currentPassword: alice.password, newPassword: 'NewPassword123!' })
        .expect(204);
      await http()
        .post('/api/v1/auth/login')
        .send({ email: alice.email, password: 'NewPassword123!' })
        .expect(200);
      alice.password = 'NewPassword123!';
    });

    it('deleting a category cascades to items and reviews', async () => {
      await http()
        .post(`/api/v1/items/${itemId}/review`)
        .set('Cookie', aliceCookie)
        .send({ rating: 70 })
        .expect(201);
      await http().delete(`/api/v1/categories/${categoryId}`).set('Cookie', aliceCookie).expect(204);
      expect(await prisma.item.count({ where: { id: itemId } })).toBe(0);
      expect(await prisma.review.count({ where: { itemId } })).toBe(0);
    });

    it('deletes the account and invalidates the token', async () => {
      await http().delete('/api/v1/users/me').set('Cookie', aliceCookie).send({ password: 'nope' }).expect(401);
      await http()
        .delete('/api/v1/users/me')
        .set('Cookie', aliceCookie)
        .send({ password: alice.password })
        .expect(204);
      await http().get('/api/v1/auth/me').set('Cookie', aliceCookie).expect(401);
    });

    it('logout clears the cookie', async () => {
      const res = await http().post('/api/v1/auth/logout').set('Cookie', bobCookie).expect(204);
      const raw = (res.headers['set-cookie'] as unknown as string[])[0];
      expect(raw).toMatch(new RegExp(`^${COOKIE}=;`));
    });
  });
});
