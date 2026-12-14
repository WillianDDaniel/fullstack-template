import type { UserRole } from '../generated/prisma/enums.js';

export type JwtPayload = {
  id: string;
  role: UserRole;
  sessionVersion: number;
  exp?: number;
};
