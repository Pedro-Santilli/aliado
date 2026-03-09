import { Router, Response } from 'express';
import { authMiddleware, AuthRequest } from '../../middleware/auth';
import { adminMiddleware } from '../../middleware/auth';
import { whatsappService } from './whatsapp.service';
import { successResponse } from '../../utils/response';
import { asyncHandler } from '../../middleware/asyncHandler';

const router = Router();

router.use(authMiddleware);
router.use(adminMiddleware);

// GET /api/whatsapp/status
router.get('/status', asyncHandler(async (_req: AuthRequest, res: Response) => {
    const status = whatsappService.getStatus();
    res.json(successResponse(status));
}));

// GET /api/whatsapp/qr
router.get('/qr', asyncHandler(async (_req: AuthRequest, res: Response) => {
    const status = whatsappService.getStatus();
    if (status.qrCode) {
        res.json(successResponse({ qrCode: status.qrCode }));
    } else {
        res.json(successResponse({ qrCode: null, message: 'QR Code não disponível' }));
    }
}));

// POST /api/whatsapp/connect
router.post('/connect', asyncHandler(async (_req: AuthRequest, res: Response) => {
    await whatsappService.connect();
    res.json(successResponse(whatsappService.getStatus(), 'Conexão WhatsApp iniciada. Aguarde o QR Code.'));
}));

// POST /api/whatsapp/disconnect
router.post('/disconnect', asyncHandler(async (_req: AuthRequest, res: Response) => {
    await whatsappService.disconnect();
    res.json(successResponse(null, 'WhatsApp desconectado'));
}));

export default router;
