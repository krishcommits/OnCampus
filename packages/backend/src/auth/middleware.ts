import { FastifyRequest, FastifyReply } from 'fastify';
import { UserRole } from '@oncampus/shared';
import { AuthenticatedUser } from './types.js';
import { AuthService } from './auth-service.js';

declare module 'fastify' {
  interface FastifyRequest {
    user?: AuthenticatedUser;
  }
}

export interface AuthMiddleware {
  authenticate: (request: FastifyRequest, reply: FastifyReply) => Promise<void>;
  requireAuthenticatedUser: (request: FastifyRequest, reply: FastifyReply) => Promise<void>;
  requireRole: (
    ...allowedRoles: UserRole[]
  ) => (request: FastifyRequest, reply: FastifyReply) => Promise<void>;
  requireAnyRole: (
    ...allowedRoles: UserRole[]
  ) => (request: FastifyRequest, reply: FastifyReply) => Promise<void>;
  requireDepartmentScope: (
    scopeKey: 'canAssignReports' | 'canViewDepartmentAnalytics' | 'canManageDepartmentStaff',
    getDepartmentId?: (request: FastifyRequest) => string | undefined,
  ) => (request: FastifyRequest, reply: FastifyReply) => Promise<void>;
  requireOwnershipOrRole: (
    getOwnerId: (request: FastifyRequest) => string | undefined | Promise<string | undefined>,
    ...allowedRoles: UserRole[]
  ) => (request: FastifyRequest, reply: FastifyReply) => Promise<void>;
}

export function createAuthMiddleware(authService: AuthService): AuthMiddleware {
  const authenticate = async (request: FastifyRequest, reply: FastifyReply): Promise<void> => {
    const authHeader = request.headers.authorization;
    let token: string | undefined;

    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.slice(7).trim();
    } else if (request.headers.cookie) {
      // Look for session token cookie
      const cookies = request.headers.cookie.split(';');
      for (const cookie of cookies) {
        const [name, val] = cookie.trim().split('=');
        if (name === 'oncampus_access_token' && val) {
          token = decodeURIComponent(val);
          break;
        }
      }
    } else if ((request.query as Record<string, string | undefined>)?.token) {
      token = (request.query as Record<string, string | undefined>).token;
    }

    if (
      process.env.NODE_ENV === 'development' &&
      (!token || token === 'dev_preview_token') &&
      request.headers.cookie?.includes('oncampus_dev_preview=true')
    ) {
      try {
        const user = await authService.getUserById('01a096cf-944b-7be1-8c4d-93f5350d7c50');
        request.user = user;
        return;
      } catch {
        // Fall back to normal authentication
      }
    }

    if (!token) {
      reply.code(401).send({
        error: {
          code: 'UNAUTHORIZED',
          message: 'Authentication required. Please provide a valid session or Bearer token.',
          requestId: request.id,
        },
      });
      return;
    }

    try {
      const user = await authService.resolveUserFromToken(token);
      request.user = user;
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Invalid or expired authentication token';
      reply.code(401).send({
        error: {
          code: 'INVALID_TOKEN',
          message,
          requestId: request.id,
        },
      });
    }
  };

  const requireRole = (...allowedRoles: UserRole[]) => {
    return async (request: FastifyRequest, reply: FastifyReply): Promise<void> => {
      if (!request.user) {
        reply.code(401).send({
          error: {
            code: 'UNAUTHORIZED',
            message: 'Authentication required before verifying role permissions.',
            requestId: request.id,
          },
        });
        return;
      }

      if (!allowedRoles.includes(request.user.role)) {
        reply.code(403).send({
          error: {
            code: 'FORBIDDEN',
            message: `Access denied. Required role: ${allowedRoles.join(' or ')}. Your role: ${request.user.role}`,
            requestId: request.id,
          },
        });
        return;
      }
    };
  };

  const requireDepartmentScope = (
    scopeKey: 'canAssignReports' | 'canViewDepartmentAnalytics' | 'canManageDepartmentStaff',
    getDepartmentId?: (request: FastifyRequest) => string | undefined,
  ) => {
    return async (request: FastifyRequest, reply: FastifyReply): Promise<void> => {
      if (!request.user) {
        reply.code(401).send({
          error: {
            code: 'UNAUTHORIZED',
            message: 'Authentication required.',
            requestId: request.id,
          },
        });
        return;
      }

      // ADMIN role possesses global authority across all departments
      if (request.user.role === 'ADMIN') {
        return;
      }

      if (request.user.role !== 'STAFF') {
        reply.code(403).send({
          error: {
            code: 'FORBIDDEN',
            message: 'Departmental operations require STAFF or ADMIN credentials.',
            requestId: request.id,
          },
        });
        return;
      }

      const params = request.params as Record<string, string | undefined>;
      const targetDeptId = getDepartmentId
        ? getDepartmentId(request)
        : params?.deptId || params?.departmentId;

      if (!targetDeptId) {
        reply.code(400).send({
          error: {
            code: 'BAD_REQUEST',
            message: 'Department identifier is required to verify scoped permissions.',
            requestId: request.id,
          },
        });
        return;
      }

      const hasScope = request.user.departmentScopes.some((scope) => {
        return scope.departmentId === targetDeptId && scope[scopeKey] === true;
      });

      if (!hasScope) {
        reply.code(403).send({
          error: {
            code: 'FORBIDDEN',
            message: `You do not have the required scoped permission '${scopeKey}' for this department.`,
            requestId: request.id,
          },
        });
        return;
      }
    };
  };

  const requireOwnershipOrRole = (
    getOwnerId: (request: FastifyRequest) => string | undefined | Promise<string | undefined>,
    ...allowedRoles: UserRole[]
  ) => {
    return async (request: FastifyRequest, reply: FastifyReply): Promise<void> => {
      if (!request.user) {
        reply.code(401).send({
          error: {
            code: 'UNAUTHORIZED',
            message: 'Authentication required.',
            requestId: request.id,
          },
        });
        return;
      }

      if (allowedRoles.includes(request.user.role)) {
        return;
      }

      const ownerId = await getOwnerId(request);
      if (!ownerId || ownerId !== request.user.id) {
        reply.code(403).send({
          error: {
            code: 'FORBIDDEN',
            message: 'Access denied. You do not own this resource or have sufficient privileges.',
            requestId: request.id,
          },
        });
        return;
      }
    };
  };

  return {
    authenticate,
    requireAuthenticatedUser: authenticate,
    requireRole,
    requireAnyRole: requireRole,
    requireDepartmentScope,
    requireOwnershipOrRole,
  };
}
