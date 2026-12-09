// ==============================================================================
// Yemen Developers Community — Express RBAC Middlewares (requireAdmin / requireStaff)
// Strictly verifies HttpOnly session cookie AND live PostgreSQL role on every request.
// ==============================================================================

import type { NextFunction, Request, Response } from 'express';
import type { AuthUseCases } from '../layers/07-application';
import type { UserRole, UserSession } from '../layers/08-domain';
import { isAdminRole, isStaffRole } from '../layers/08-domain';
import type { IAdminRepository } from '../layers/11-repository-contracts';

export interface AdminAuthenticatedUser extends UserSession {
  readonly role: UserRole;
}

export interface AdminRequest extends Request {
  adminUser?: AdminAuthenticatedUser;
}

export interface AdminMiddlewareDeps {
  readonly sessionCookieName: string;
  readonly authUseCases: AuthUseCases;
  readonly adminRepository: IAdminRepository;
}

export function createAdminMiddlewares(deps: AdminMiddlewareDeps) {
  const resolveAuthenticatedUser = async (
    req: AdminRequest,
    res: Response,
  ): Promise<AdminAuthenticatedUser | null> => {
    const accessToken = req.cookies?.[deps.sessionCookieName] as string | undefined;
    if (!accessToken) {
      res.status(401).json({
        ok: false,
        error: 'غير مصرح: يرجى تسجيل الدخول أولاً.',
      });
      return null;
    }

    const user = await deps.authUseCases.getCurrentUser(accessToken);
    if (!user) {
      res.status(401).json({
        ok: false,
        error: 'انتهت صلاحية الجلسة أو المستخدم غير مصرح له.',
      });
      return null;
    }

    const liveRole = await deps.adminRepository.getRoleByUserId(user.id, accessToken);
    const enriched: AdminAuthenticatedUser = {
      ...user,
      role: liveRole,
      isAdmin: isAdminRole(liveRole, user.isAdmin),
    };
    return enriched;
  };

  const requireAuth = async (
    req: AdminRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const user = await resolveAuthenticatedUser(req, res);
      if (!user) return;
      req.adminUser = user;
      next();
    } catch (err) {
      next(err);
    }
  };

  const requireStaff = async (
    req: AdminRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const user = await resolveAuthenticatedUser(req, res);
      if (!user) return;

      if (!isStaffRole(user.role, user.isAdmin)) {
        res.status(403).json({
          ok: false,
          error: '403 Forbidden: يتطلب هذا المسار صلاحية مشرف أو مدير.',
        });
        return;
      }

      req.adminUser = user;
      next();
    } catch (err) {
      next(err);
    }
  };

  const requireAdmin = async (
    req: AdminRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const user = await resolveAuthenticatedUser(req, res);
      if (!user) return;

      if (user.role !== 'admin') {
        res.status(403).json({
          ok: false,
          error: '403 Forbidden: هذا الإجراء محصور على المديرين (Admin) فقط.',
        });
        return;
      }

      req.adminUser = user;
      next();
    } catch (err) {
      next(err);
    }
  };

  return {
    requireAuth,
    requireStaff,
    requireAdmin,
  };
}
