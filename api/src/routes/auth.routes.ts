import { Hono } from 'hono';

import { AuthController } from '../controllers/auth.controller.js';
import { authMiddleware } from '../middlewares/auth.middleware.js';

const authRoutes = new Hono();
const authController = new AuthController();

authRoutes.post('/login', (c) => authController.login(c));
authRoutes.post('/register', (c) => authController.register(c));
authRoutes.post('/logout', authMiddleware, (c) => authController.logout(c));
authRoutes.get('/me', authMiddleware, (c) => authController.me(c));
authRoutes.put('/password', authMiddleware, (c) => authController.changePassword(c));

export default authRoutes;
