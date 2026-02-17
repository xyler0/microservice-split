import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';
import { AuthClient } from '../src/auth/auth.client';

// Mock auth client to avoid external dependency in tests
const mockAuthClient = {
  validateToken: jest.fn(),
};

describe('Core Service - Orders (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  beforeAll(async () => {
    const fixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(AuthClient)
      .useValue(mockAuthClient)
      .compile();

    app = fixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    prisma = fixture.get<PrismaService>(PrismaService);
    await app.init();
  });

  afterAll(async () => {
    await prisma.order.deleteMany({});
    await prisma.userProfile.deleteMany({});
    await app.close();
  });

  beforeEach(async () => {
    await prisma.order.deleteMany({});
    await prisma.userProfile.deleteMany({});
    mockAuthClient.validateToken.mockReset();
  });

  describe('POST /orders (protected)', () => {
    it('should create order for authenticated user', async () => {
      mockAuthClient.validateToken.mockResolvedValue({
        userId: 'user-abc',
        email: 'test@test.com',
      });

      const res = await request(app.getHttpServer())
        .post('/orders')
        .set('Authorization', 'Bearer valid-token')
        .send({ amount: 99.99, currency: 'USD' })
        .expect(201);

      expect(res.body).toHaveProperty('id');
      expect(res.body.userId).toBe('user-abc');
      expect(res.body.amount).toBe(99.99);
    });

    it('should reject unauthenticated request', async () => {
      await request(app.getHttpServer())
        .post('/orders')
        .send({ amount: 99.99, currency: 'USD' })
        .expect(401);
    });

    it('should reject when auth service returns invalid', async () => {
      mockAuthClient.validateToken.mockRejectedValue(new Error('Invalid token'));

      await request(app.getHttpServer())
        .post('/orders')
        .set('Authorization', 'Bearer bad-token')
        .send({ amount: 99.99, currency: 'USD' })
        .expect(500);
    });
  });

  describe('GET /orders', () => {
    it('should list orders for user', async () => {
      mockAuthClient.validateToken.mockResolvedValue({
        userId: 'user-abc',
        email: 'test@test.com',
      });

      await request(app.getHttpServer())
        .post('/orders')
        .set('Authorization', 'Bearer valid-token')
        .send({ amount: 50.00, currency: 'USD' });

      const res = await request(app.getHttpServer())
        .get('/orders')
        .set('Authorization', 'Bearer valid-token')
        .expect(200);

      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.length).toBe(1);
    });

    it('should only return orders belonging to user', async () => {
      // User A creates order
      mockAuthClient.validateToken.mockResolvedValue({ userId: 'user-a', email: 'a@test.com' });
      await request(app.getHttpServer())
        .post('/orders')
        .set('Authorization', 'Bearer token-a')
        .send({ amount: 50.00, currency: 'USD' });

      // User B should see no orders
      mockAuthClient.validateToken.mockResolvedValue({ userId: 'user-b', email: 'b@test.com' });
      const res = await request(app.getHttpServer())
        .get('/orders')
        .set('Authorization', 'Bearer token-b')
        .expect(200);

      expect(res.body.length).toBe(0);
    });
  });

  describe('Auth Service Failure', () => {
    it('should return 503 when auth service is unavailable', async () => {
      const { ServiceUnavailableException } = await import('@nestjs/common');
      mockAuthClient.validateToken.mockRejectedValue(
        new ServiceUnavailableException('Auth service unavailable'),
      );

      await request(app.getHttpServer())
        .post('/orders')
        .set('Authorization', 'Bearer any-token')
        .send({ amount: 99.99, currency: 'USD' })
        .expect(503);
    });
  });
});
