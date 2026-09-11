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
      const message = error instanceof Error ? error.message : 'Registration failed';
      const statusCode =
        message.includes('already exists') || message.includes('not authorized') ? 409 : 400;

      return reply.code(statusCode).send({
        error: {
          code: statusCode === 409 ? 'USER_EXISTS' : 'REGISTRATION_ERROR',
          message,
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
};
