import { Router } from 'express';
import { authMiddleware } from '../../middleware/auth.middleware';
import { validationMiddleware as validate } from '../../middleware/validation.middleware';
import { AuthController } from './controller';
import { uploadAvatar } from './avatar-upload.middleware';
import {
    changePasswordValidation,
    forgotPasswordValidation,
    loginValidation,
    refreshTokenValidation,
    registerValidation,
    resetPasswordValidation,
    verifiedEmailValidation,
} from './validate';
import { userAccountUpdateValidation } from '../user/validate';

const router = Router();
const controller = new AuthController();

// Respons auth berisi token / data akun: jangan pernah di-cache browser atau proxy.
router.use((_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    next();
});

router.post('/register', validate(registerValidation), controller.register);
router.get('/verified-email', validate(verifiedEmailValidation), controller.verifyEmail);
router.post('/login', validate(loginValidation), controller.login);
router.post('/forgot-password', validate(forgotPasswordValidation), controller.forgotPassword);
router.post('/reset-password', validate(resetPasswordValidation), controller.resetPassword);
router.post('/refresh-token', validate(refreshTokenValidation), controller.refreshToken);
router.post('/logout', authMiddleware, controller.logout);
router.get('/me', authMiddleware, controller.me);
router.post('/change-avatar', authMiddleware, uploadAvatar, controller.changeAvatar);
router.put(
    '/update-account',
    authMiddleware,
    validate(userAccountUpdateValidation),
    controller.updateAccount,
);
// Sebelumnya ditulis tanpa "/" di depan sehingga route ini tidak pernah cocok.
router.post(
    '/change-password-manual',
    authMiddleware,
    validate(changePasswordValidation),
    controller.changePasswordManually,
);

export default router;
