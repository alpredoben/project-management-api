import { Router } from 'express';
import { authMiddleware } from '../../middleware/auth.middleware';
import { validationMiddleware as validate } from '../../middleware/validation.middleware';
import { DashboardController } from './controller';
import {
    executiveDashboardValidation,
    projectManagerDashboardValidation,
    workMemberDashboardValidation,
} from './validate';

const router = Router();
const controller = new DashboardController();

// 1. Dashboard View Executive / Portfolio (Level Workspace)
router.get(
    '/executive',
    authMiddleware,
    validate(executiveDashboardValidation),
    controller.executive,
);

// 2. Dashboard Project Manager (Level Project)
router.get(
    '/project-manager',
    authMiddleware,
    validate(projectManagerDashboardValidation),
    controller.projectManager,
);

// 3. My Work / Member Dashboard (Level User / Member)
router.get(
    '/work-members',
    authMiddleware,
    validate(workMemberDashboardValidation),
    controller.workMembers,
);

// Opsional: Refresh Materialized View (dapat dipanggil cron / admin)
router.post('/refresh', authMiddleware, controller.refresh);

export default router;
