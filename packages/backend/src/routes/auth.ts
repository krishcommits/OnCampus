import { FastifyInstance, FastifyPluginAsync } from 'fastify';
import {
  RegisterRequestSchema,
  LoginRequestSchema,
  ForgotPasswordRequestSchema,
  ResetPasswordRequestSchema,
  VerifyEmailRequestSchema,
} from '@oncampus/shared';
import { AuthService } from '../auth/auth-service.js';
import { AuthMiddleware } from '../auth/middleware.js';
import { EnvConfig } from '../config/index.js';

export interface AuthRoutesOptions {
  authService: AuthService;
  authMiddleware: AuthMiddleware;
  config: EnvConfig;
}

export const authRoutes: FastifyPluginAsync<AuthRoutesOptions> = async (
  fastify: FastifyInstance,
  opts: AuthRoutesOptions,
): Promise<void> => {
  const { authService, authMiddleware, config } = opts;
  const isProd = config.NODE_ENV === 'production';

  // 1. POST /api/v1/auth/register
  fastify.post('/register', async (request, reply) => {
    const parseResult = RegisterRequestSchema.safeParse(request.body);
    if (!parseResult.success) {
      return reply.code(400).send({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid registration details',
          details: parseResult.error.format(),
          requestId: request.id,
        },
      });
    }

    try {
      const result = await authService.registerStudent(parseResult.data);

      reply.header(
        'Set-Cookie',
        `oncampus_access_token=${encodeURIComponent(result.data.session.accessToken)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${result.data.session.expiresInSeconds}${isProd ? '; Secure' : ''}`,
      );

      return reply.code(201).send(result);
    } catch (error) {
      const rawMessage = error instanceof Error ? error.message : 'Registration failed';

      // 1. Client-facing validation or resource conflict errors
      if (rawMessage.includes('already exists')) {
        return reply.code(409).send({
          error: {
            code: 'USER_EXISTS',
            message: 'An account with this email address already exists',
            requestId: request.id,
          },
        });
      }

      if (rawMessage.includes('not authorized') || rawMessage.includes('Invalid email format')) {
        return reply.code(409).send({
          error: {
            code: 'USER_EXISTS',
            message: rawMessage,
            requestId: request.id,
          },
        });
      }

      // 2. Server-side / Database / Environment failure:
      // Log the real error with stack trace and request details for server-side debugging
      request.log.error(
        {
          err: error,
          requestId: request.id,
          url: request.raw.url,
          method: request.raw.method,
        },
        'Registration failed due to server or database error',
      );

      // Return clean, sanitized HTTP 5xx response without leaking internal details
      return reply.code(500).send({
        error: {
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Something went wrong. Please try again.',
          requestId: request.id,
        },
      });
    }
  });

  // 2. POST /api/v1/auth/login
  fastify.post('/login', async (request, reply) => {
    const parseResult = LoginRequestSchema.safeParse(request.body);
    if (!parseResult.success) {
      return reply.code(400).send({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Email and password are required',
          details: parseResult.error.format(),
          requestId: request.id,
        },
      });
    }

    try {
      const result = await authService.login(parseResult.data);

      reply.header(
        'Set-Cookie',
        `oncampus_access_token=${encodeURIComponent(result.data.session.accessToken)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${result.data.session.expiresInSeconds}${isProd ? '; Secure' : ''}`,
      );

      return reply.code(200).send(result);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Invalid credentials';
      return reply.code(401).send({
        error: {
          code: 'INVALID_CREDENTIALS',
          message,
          requestId: request.id,
        },
      });
    }
  });

  // 3. POST /api/v1/auth/logout
  fastify.post('/logout', { preHandler: [authMiddleware.authenticate] }, async (request, reply) => {
    const authHeader = request.headers.authorization;
    let token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

    if (!token && request.headers.cookie) {
      const cookies = request.headers.cookie.split(';');
      for (const cookie of cookies) {
        const [name, val] = cookie.trim().split('=');
        if (name === 'oncampus_access_token' && val) {
          token = decodeURIComponent(val);
          break;
        }
      }
    }

    if (token) {
      await authService.logout(token);
    }

    reply.header(
      'Set-Cookie',
      `oncampus_access_token=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${isProd ? '; Secure' : ''}`,
    );

    return reply.code(200).send({
      data: {
        success: true,
        message: 'Logged out successfully',
      },
    });
  });

  // 4. GET /api/v1/auth/me
  fastify.get('/me', { preHandler: [authMiddleware.authenticate] }, async (request, reply) => {
    try {
      const result = await authService.getMe(request.user!);
      return reply.code(200).send(result);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to retrieve profile';
      return reply.code(500).send({
        error: {
          code: 'PROFILE_ERROR',
          message,
          requestId: request.id,
        },
      });
    }
  });

  // 5. POST /api/v1/auth/forgot-password
  fastify.post('/forgot-password', async (request, reply) => {
    const parseResult = ForgotPasswordRequestSchema.safeParse(request.body);
    if (!parseResult.success) {
      return reply.code(400).send({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Valid email address is required',
          details: parseResult.error.format(),
          requestId: request.id,
        },
      });
    }

    try {
      await authService.requestPasswordReset(parseResult.data.email);
    } catch {
      // Do not disclose whether email exists for user enumeration protection
    }

    return reply.code(200).send({
      data: {
        success: true,
        message:
          'If an account exists with this email address, password recovery instructions have been sent.',
      },
    });
  });

  // 6. POST /api/v1/auth/reset-password
  fastify.post('/reset-password', async (request, reply) => {
    const parseResult = ResetPasswordRequestSchema.safeParse(request.body);
    if (!parseResult.success) {
      return reply.code(400).send({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Valid reset token and new password (min 8 characters) are required',
          details: parseResult.error.format(),
          requestId: request.id,
        },
      });
    }

    try {
      await authService.resetPassword(parseResult.data.token, parseResult.data.newPassword);
      return reply.code(200).send({
        data: {
          success: true,
          message:
            'Password has been reset successfully. You can now log in with your new password.',
        },
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Invalid or expired reset token';
      return reply.code(400).send({
        error: {
          code: 'PASSWORD_RESET_FAILED',
          message,
          requestId: request.id,
        },
      });
    }
  });

  // 7. POST /api/v1/auth/verify-email
  fastify.post('/verify-email', async (request, reply) => {
    const parseResult = VerifyEmailRequestSchema.safeParse(request.body);
    if (!parseResult.success) {
      return reply.code(400).send({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Verification token is required',
          details: parseResult.error.format(),
          requestId: request.id,
        },
      });
    }

    try {
      await authService.verifyEmail(parseResult.data.token);
      return reply.code(200).send({
        data: {
          success: true,
          message: 'Email address verified successfully.',
        },
      });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Invalid or expired verification token';
      return reply.code(400).send({
        error: {
          code: 'EMAIL_VERIFICATION_FAILED',
          message,
          requestId: request.id,
        },
      });
    }
  });
  // 8. POST /api/v1/auth/sync-student
  fastify.post('/sync-student', async (request, reply) => {
    const authHeader = request.headers.authorization;
    let token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

    const body = (request.body || {}) as {
      accessToken?: string;
      providerSubjectId?: string;
      email?: string;
      fullName?: string;
      institution?: string;
      studentIdNumber?: string;
      academicDepartment?: string;
      enrollmentYear?: number;
      phoneNumber?: string;
    };

    if (!token && body.accessToken) {
      token = body.accessToken;
    }

    try {
      if (token) {
        const user = await authService.resolveUserFromToken(token);
        if (body.institution || body.academicDepartment || body.phoneNumber || body.fullName) {
          await authService.provisionOrSyncStudent({
            providerSubjectId: user.providerSubjectId || '',
            email: user.email,
            fullName: body.fullName || user.fullName,
            institution: body.institution,
            studentIdNumber: body.studentIdNumber,
            academicDepartment: body.academicDepartment,
            enrollmentYear: body.enrollmentYear,
            phoneNumber: body.phoneNumber,
          });
        }
        const me = await authService.getMe(user);
        return reply.code(200).send(me);
      }

      if (body.providerSubjectId && body.email) {
        const user = await authService.provisionOrSyncStudent({
          providerSubjectId: body.providerSubjectId,
          email: body.email,
          fullName: body.fullName,
          institution: body.institution,
          studentIdNumber: body.studentIdNumber,
          academicDepartment: body.academicDepartment,
          enrollmentYear: body.enrollmentYear,
          phoneNumber: body.phoneNumber,
        });
        const me = await authService.getMe(user);
        return reply.code(200).send(me);
      }

      return reply.code(400).send({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Valid session token or user identity details required',
          requestId: request.id,
        },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to sync student';
      return reply.code(400).send({
        error: {
          code: 'SYNC_ERROR',
          message: msg,
          requestId: request.id,
        },
      });
    }
  });

  // 9. GET /api/v1/auth/oauth-status
  fastify.get('/oauth-status', async (request, reply) => {
    const authHeader = request.headers.authorization;
    let token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

    if (!token && request.headers.cookie) {
      const cookies = request.headers.cookie.split(';');
      for (const cookie of cookies) {
        const [name, val] = cookie.trim().split('=');
        if (name === 'oncampus_access_token' && val) {
          token = decodeURIComponent(val);
          break;
        }
      }
    }

    if (!token) {
      return reply.code(401).send({
        error: {
          code: 'UNAUTHORIZED',
          message: 'Bearer token or session cookie required',
          requestId: request.id,
        },
      });
    }

    try {
      const result = await authService.checkOAuthStatus(token);
      return reply.code(200).send({ data: result });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to verify OAuth status';
      return reply.code(400).send({
        error: {
          code: 'OAUTH_STATUS_ERROR',
          message: msg,
          requestId: request.id,
        },
      });
    }
  });

  // 10. POST /api/v1/auth/link-campus-email
  fastify.post('/link-campus-email', async (request, reply) => {
    const body = (request.body || {}) as {
      campusEmail?: string;
      oauthProviderSubjectId?: string;
      providerName?: string;
      fullName?: string;
    };

    if (!body.campusEmail || !body.oauthProviderSubjectId) {
      return reply.code(400).send({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'campusEmail and oauthProviderSubjectId are required',
          requestId: request.id,
        },
      });
    }

    try {
      const user = await authService.linkCampusEmail({
        campusEmail: body.campusEmail,
        oauthProviderSubjectId: body.oauthProviderSubjectId,
        providerName: body.providerName,
        fullName: body.fullName,
      });

      const me = await authService.getMe(user);
      return reply.code(200).send(me);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to link campus email';
      return reply.code(400).send({
        error: {
          code: 'LINK_ERROR',
          message: msg,
          requestId: request.id,
        },
      });
    }
  });

  // 11. POST /api/v1/auth/create-linking-ticket
  fastify.post('/create-linking-ticket', async (request, reply) => {
    const body = (request.body || {}) as {
      campusEmail?: string;
      oauthProviderSubjectId?: string;
      providerName?: string;
      fullName?: string;
    };

    if (!body.campusEmail || !body.oauthProviderSubjectId) {
      return reply.code(400).send({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'campusEmail and oauthProviderSubjectId are required',
          requestId: request.id,
        },
      });
    }

    try {
      const ticket = authService.createLinkingTicket({
        campusEmail: body.campusEmail,
        oauthProviderSubjectId: body.oauthProviderSubjectId,
        providerName: body.providerName,
        fullName: body.fullName,
      });

      return reply.code(201).send({
        data: {
          ticketId: ticket.id,
          expiresAt: ticket.expiresAt,
          campusEmail: ticket.campusEmail,
          status: ticket.status,
        },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to create linking ticket';
      return reply.code(400).send({
        error: {
          code: 'LINKING_TICKET_ERROR',
          message: msg,
          requestId: request.id,
        },
      });
    }
  });

  // 12. GET /api/v1/auth/linking-ticket-status
  fastify.get('/linking-ticket-status', async (request, reply) => {
    const query = (request.query || {}) as { ticketId?: string };
    if (!query.ticketId) {
      return reply.code(400).send({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'ticketId is required',
          requestId: request.id,
        },
      });
    }

    const ticket = authService.getLinkingTicket(query.ticketId);
    if (!ticket) {
      return reply.code(404).send({
        error: {
          code: 'NOT_FOUND',
          message: 'Linking ticket not found',
          requestId: request.id,
        },
      });
    }

    return reply.code(200).send({
      data: {
        ticketId: ticket.id,
        status: ticket.status,
        campusEmail: ticket.campusEmail,
      },
    });
  });

  // 13. POST /api/v1/auth/verify-and-link-ticket
  fastify.post('/verify-and-link-ticket', async (request, reply) => {
    const authHeader = request.headers.authorization;
    let token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

    const body = (request.body || {}) as {
      ticketId?: string;
      accessToken?: string;
    };

    if (!token && body.accessToken) {
      token = body.accessToken;
    }

    if (!body.ticketId) {
      return reply.code(400).send({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'ticketId is required',
          requestId: request.id,
        },
      });
    }

    try {
      const result = await authService.verifyAndLinkTicket({
        ticketId: body.ticketId,
        token: token || undefined,
      });

      const me = await authService.getMe(result.user);
      return reply.code(200).send({
        data: {
          success: true,
          ticket: result.ticket,
          user: me.data.user,
        },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to verify and link ticket';
      return reply.code(400).send({
        error: {
          code: 'VERIFY_LINK_ERROR',
          message: msg,
          requestId: request.id,
        },
      });
    }
  });
};
