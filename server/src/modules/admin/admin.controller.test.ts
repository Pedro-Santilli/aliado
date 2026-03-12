import express from 'express';
import { beforeEach, describe, expect, it, vi } from 'vitest';
const request = require('supertest');

const prismaMock = vi.hoisted(() => ({
  settings: {
    findUnique: vi.fn(),
    create: vi.fn(),
    upsert: vi.fn(),
    findFirst: vi.fn(),
  },
  user: {
    count: vi.fn(),
    findMany: vi.fn(),
  },
  transaction: {
    count: vi.fn(),
    aggregate: vi.fn(),
  },
  category: {
    count: vi.fn(),
  },
}));

const whatsappServiceMock = vi.hoisted(() => ({
  getStatus: vi.fn(),
}));

vi.mock('../../config/database', () => ({
  default: prismaMock,
}));

vi.mock('../../middleware/auth', () => ({
  authMiddleware: (req: any, _res: any, next: any) => {
    req.user = { id: 'admin-1', role: 'ADMIN' };
    next();
  },
  adminMiddleware: (_req: any, _res: any, next: any) => next(),
}));

vi.mock('../whatsapp/whatsapp.service', () => ({
  whatsappService: whatsappServiceMock,
}));

import adminController from './admin.controller';

function createApp() {
  const app = express();
  app.use(express.json());
  app.use('/api/admin', adminController);
  return app;
}

describe('admin.controller', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns admin stats contract expected by frontend', async () => {
    prismaMock.user.count.mockResolvedValue(12);
    prismaMock.transaction.count.mockResolvedValue(345);
    prismaMock.category.count.mockResolvedValue(78);
    prismaMock.transaction.aggregate
      .mockResolvedValueOnce({ _sum: { amount: 1000 } })
      .mockResolvedValueOnce({ _sum: { amount: 2000 } });
    prismaMock.settings.findFirst.mockResolvedValue({ id: 'settings-1' });
    whatsappServiceMock.getStatus.mockReturnValue({ status: 'connected' });

    const app = createApp();
    const response = await request(app).get('/api/admin/stats');

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      success: true,
      data: {
        totalUsers: 12,
        totalTransactions: 345,
        totalCategories: 78,
        whatsappStatus: 'connected',
        geminiConfigured: true,
      },
    });
  });

  it('does not overwrite Gemini key when masked value is submitted', async () => {
    prismaMock.settings.findUnique.mockResolvedValue({ geminiApiKey: 'real_key_1234' });
    prismaMock.settings.upsert.mockResolvedValue({ geminiApiKey: 'real_key_1234' });

    const app = createApp();
    const response = await request(app)
      .put('/api/admin/settings')
      .send({ geminiApiKey: '••••••••1234' });

    expect(response.status).toBe(200);
    expect(prismaMock.settings.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        update: { geminiApiKey: 'real_key_1234' },
      })
    );
  });
});
