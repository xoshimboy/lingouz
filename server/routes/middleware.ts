import type { Request, Response, NextFunction } from 'express';
import { serverConfig } from '../config.ts';
import type { AdminRole } from '../db.ts';
import { verifyJwt, type JwtPayloadBase } from '../security.ts';

export interface AuthedRequest extends Request {
  auth?: JwtPayloadBase;
}

export function extractBearerToken(req: Request): string | null {
  const header = req.header('authorization') || '';
  if (header.toLowerCase().startsWith('bearer ')) {
    return header.slice(7).trim();
  }
  return null;
}

export function requireUserAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ error: 'Avtorizatsiya talab qilinadi' });
    return;
  }
  const payload = verifyJwt(token, serverConfig.jwtSecret);
  if (!payload || (payload.kind !== 'user' && payload.kind !== 'admin')) {
    res.status(401).json({ error: 'Sessiya muddati tugagan yoki yaroqsiz' });
    return;
  }
  req.auth = payload;
  next();
}

export function requireAdminAuth(allowedRoles: AdminRole[] = ['owner', 'admin', 'moderator']) {
  return (req: AuthedRequest, res: Response, next: NextFunction): void => {
    const token = extractBearerToken(req);
    if (!token) {
      res.status(401).json({ error: 'Admin avtorizatsiyasi talab qilinadi' });
      return;
    }
    const payload = verifyJwt(token, serverConfig.jwtSecret);
    if (!payload || payload.kind !== 'admin' || !payload.role) {
      res.status(401).json({ error: 'Admin sessiyasi yaroqsiz' });
      return;
    }
    if (!allowedRoles.includes(payload.role)) {
      res.status(403).json({ error: "Ushbu amal uchun ruxsat yetarli emas" });
      return;
    }
    req.auth = payload;
    next();
  };
}
