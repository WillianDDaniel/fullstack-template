import { Hono } from 'hono';

import { UserController } from '../controllers/user.controller.js';
import { authMiddleware } from '../middlewares/auth.middleware.js';

const userRoutes = new Hono();
const userController = new UserController();

userRoutes.get('/', authMiddleware, (c) => userController.getUsers(c));

export default userRoutes;
