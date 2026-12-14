import { Hono } from 'hono';

import { UserController } from '../controllers/user.controller.js';
import { authMiddleware } from '../middlewares/auth.middleware.js';

const userRoutes = new Hono();
const userController = new UserController();

userRoutes.get('/', authMiddleware, (c) => userController.getUsers(c));

userRoutes.get('/:id', authMiddleware, (c) => userController.getUser(c));
userRoutes.put('/:id', authMiddleware, (c) => userController.updateUser(c));
userRoutes.delete('/:id', authMiddleware, (c) => userController.deleteUser(c));

export default userRoutes;
