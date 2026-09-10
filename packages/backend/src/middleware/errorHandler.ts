import { FastifyError, FastifyReply, FastifyRequest } from 'fastify';

export interface ApiErrorResponse {
  error: {
    code: string;
    message: string;
    details?: Record<string, unknown>;
    requestId: string;
  };
}

export function errorHandler(
  error: FastifyError,
  request: FastifyRequest,
  reply: FastifyReply,
): void {
  const requestId = request.id;
  const statusCode =
    error.statusCode && error.statusCode >= 400 && error.statusCode < 600 ? error.statusCode : 500;

  request.log.error(
    {
      err: error,
      requestId,
      statusCode,
      url: request.raw.url,
      method: request.raw.method,
    },
    'Request error occurred',
  );

  let errorCode = 'INTERNAL_SERVER_ERROR';
  let message = 'An unexpected internal error occurred.';

  if (statusCode === 400) {
    errorCode = 'BAD_REQUEST';
    message = error.message || 'Invalid request parameters.';
  } else if (statusCode === 401) {
    errorCode = 'UNAUTHORIZED';
    message = 'Authentication required.';
  } else if (statusCode === 403) {
    errorCode = 'FORBIDDEN';
    message = 'You do not have permission to access this resource.';
  } else if (statusCode === 404) {
    errorCode = 'RESOURCE_NOT_FOUND';
    message = 'The requested resource was not found.';
  } else if (statusCode === 409) {
    errorCode = 'VERSION_CONFLICT';
    message = error.message || 'Resource state conflict detected.';
  } else if (statusCode === 429) {
    errorCode = 'TOO_MANY_REQUESTS';
    message = 'Rate limit exceeded. Please retry later.';
  }

  const response: ApiErrorResponse = {
    error: {
      code: errorCode,
      message,
      requestId,
    },
  };

  reply.status(statusCode).send(response);
}
