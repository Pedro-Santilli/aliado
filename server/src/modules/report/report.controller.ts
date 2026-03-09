import { Router, Response } from 'express';
import { authMiddleware, subscriptionMiddleware, AuthRequest } from '../../middleware/auth';
import { reportService } from './report.service';
import { successResponse } from '../../utils/response';
import { asyncHandler } from '../../middleware/asyncHandler';

const router = Router();

router.use(authMiddleware);
router.use(subscriptionMiddleware);

// GET /api/reports/summary
router.get('/summary', asyncHandler(async (req: AuthRequest, res: Response) => {
    const summary = await reportService.getSummary(req.user!.id);
    res.json(successResponse(summary));
}));

// GET /api/reports/monthly?month=2&year=2026
router.get('/monthly', asyncHandler(async (req: AuthRequest, res: Response) => {
    const month = parseInt(req.query.month as string) || new Date().getMonth() + 1;
    const year = parseInt(req.query.year as string) || new Date().getFullYear();
    const report = await reportService.getMonthlyReport(req.user!.id, month, year);
    res.json(successResponse(report));
}));

// GET /api/reports/weekly
router.get('/weekly', asyncHandler(async (req: AuthRequest, res: Response) => {
    const report = await reportService.getWeeklyReport(req.user!.id);
    res.json(successResponse(report));
}));

// GET /api/reports/by-category?startDate=2026-01-01&endDate=2026-01-31
router.get('/by-category', asyncHandler(async (req: AuthRequest, res: Response) => {
    const now = new Date();
    const startDate = (req.query.startDate as string) || new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
    const endDate = (req.query.endDate as string) || now.toISOString();
    const report = await reportService.getCategoryReport(req.user!.id, startDate, endDate);
    res.json(successResponse(report));
}));

// GET /api/reports/comparison?months=6
router.get('/comparison', asyncHandler(async (req: AuthRequest, res: Response) => {
    const months = parseInt(req.query.months as string) || 6;
    const report = await reportService.getComparisonReport(req.user!.id, months);
    res.json(successResponse(report));
}));

export default router;
