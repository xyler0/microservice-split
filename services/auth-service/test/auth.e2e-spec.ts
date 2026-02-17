import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';
import { randomUUID } from 'crypto';

describe('Auth Service (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  beforeAll(async () => {
    const fixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = fixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    prisma = fixture.get<PrismaService>(PrismaService);
    await app.init();
  });

  afterAll(async () => {
    await prisma.refreshToken.deleteMany({});
    await prisma.user.deleteMany({});
    await app.close();
  });

  beforeEach(async () => {
    await prisma.refreshToken.deleteMany({});
    await prisma.user.deleteMany({});
  });

  describe('POST /register', () => {
    it('should register new user and return token', async () => {
      const email = `${randomUUID()}@test.com`;
      const res = await request(app.getHttpServer())
        .post('/register')
        .send({ email, password: 'password123' })
        .expect(201);

      expect(res.body).toHaveProperty('accessToken');
      expect(res.body).toHaveProperty('userId');
      expect(res.body.email).toBe(email);
    });

    it('should reject duplicate email', async () => {
      const email = `${randomUUID()}@test.com`;
      await request(app.getHttpServer())
        .post('/register')
        .send({ email, password: 'password123' });

      await request(app.getHttpServer())
        .post('/register')
        .send({ email, password: 'password123' })
        .expect(409);
    });

    it('should reject weak password', async () => {
      await request(app.getHttpServer())
        .post('/register')
        .send({ email: 'test@test.com', password: 'short' })
        .expect(400);
    });
  });

  describe('POST /login', () => {
    it('should login with valid credentials', async () => {
      const email = `${randomUUID()}@test.com`;
      await request(app.getHttpServer())
        .post('/register')
        .send({ email, password: 'password123' });

      const res = await request(app.getHttpServer())
        .post('/login')
        .send({ email, password: 'password123' })
        .expect(201);

      expect(res.body).toHaveProperty('accessToken');
    });

    it('should reject wrong password', async () => {
      const email = `${randomUUID()}@test.com`;
      await request(app.getHttpServer())
        .post('/register')
        .send({ email, password: 'password123' });

      await request(app.getHttpServer())
        .post('/login')
        .send({ email, password: 'wrongpassword' })
        .expect(401);
    });
  });

  describe('GET /validate', () => {
    it('should validate a valid token', async () => {
      const email = `${randomUUID()}@test.com`;
      const registerRes = await request(app.getHttpServer())
        .post('/register')
        .send({ email, password: 'password123' });

      const token = registerRes.body.accessToken;

      const res = await request(app.getHttpServer())
        .get('/validate')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      expect(res.body.valid).toBe(true);
      expect(res.body.email).toBe(email);
    });

    it('should reject invalid token', async () => {
      const res = await request(app.getHttpServer())
        .get('/validate')
        .set('Authorization', 'Bearer invalid-token')
        .expect(200);

      expect(res.body.valid).toBe(false);
    });
  });
});
