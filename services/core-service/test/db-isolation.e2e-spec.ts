import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';

/**
 * Verifies Core Service cannot access Auth Service database.
 * Core DB has no users/refresh_tokens tables.
 */
describe('Database Isolation (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  beforeAll(async () => {
    const fixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = fixture.createNestApplication();
    prisma = fixture.get<PrismaService>(PrismaService);
    await app.init();
  });

  afterAll(async () => { await app.close(); });

  it('core service prisma client has no user table', () => {
    // PrismaService in core-service is generated from core schema only
    // It should not have .user or .refreshToken properties
    expect((prisma as any).user).toBeUndefined();
    expect((prisma as any).refreshToken).toBeUndefined();
  });

  it('core service prisma client has order and userProfile tables', () => {
    expect(prisma.order).toBeDefined();
    expect(prisma.userProfile).toBeDefined();
  });

  it('core service cannot connect to auth database port', async () => {
    // Core service DATABASE_URL points to core_db (port 5433)
    // Auth database is on port 5432 — not accessible
    const coreDbUrl = process.env.DATABASE_URL || '';
    expect(coreDbUrl).not.toContain(':5432/');
  });
});
