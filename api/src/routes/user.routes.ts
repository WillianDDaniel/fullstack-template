import { Hono } from 'hono';

import { UserController } from '../controllers/user.controller.js';
import { authMiddleware } from '../middlewares/auth.middleware.js';

const userRoutes = new Hono();
const userController = new UserController();

userRoutes.get('/', authMiddleware, (c) => userController.getUsers(c));
userRoutes.post('/', authMiddleware, (c) => userController.createUser(c));
userRoutes.put('/profile', authMiddleware, (c) => userController.updateProfile(c));

userRoutes.get('/:id', authMiddleware, (c) => userController.getUser(c));
userRoutes.put('/:id', authMiddleware, (c) => userController.updateUser(c));
userRoutes.post('/:id/reset-password', authMiddleware, (c) => userController.resetPassword(c));
userRoutes.delete('/:id', authMiddleware, (c) => userController.deleteUser(c));

export default userRoutes;
