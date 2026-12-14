import { Router } from 'express';
import { authMiddleware } from '../../middleware/auth.middleware';
import { validationMiddleware as validate } from '../../middleware/validation.middleware';
import { TaskSchedulerController } from './controller';
import {
    taskSchedulerCreateValidation,
    taskSchedulerIdValidation,
    taskSchedulerListValidation,
    taskSchedulerUpdateValidation,
} from './validate';

const router = Router();
const controller = new TaskSchedulerController();

router.get('/all', authMiddleware, controller.fetchAll);

router.get(
    '/list',
    authMiddleware,
    validate(taskSchedulerListValidation),
    controller.fetchPagination,
);

router.get('/find/:id', authMiddleware, validate(taskSchedulerIdValidation), controller.findById);

router.post('/create', authMiddleware, validate(taskSchedulerCreateValidation), controller.create);

router.put(
    '/update/:id',
    authMiddleware,
    validate([...taskSchedulerIdValidation, ...taskSchedulerUpdateValidation]),
    controller.update,
);

router.delete(
    '/delete/:id',
    authMiddleware,
    validate(taskSchedulerIdValidation),
    controller.delete,
);

export default router;
