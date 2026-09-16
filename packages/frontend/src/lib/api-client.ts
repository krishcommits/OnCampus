import {
  RegisterRequest,
  LoginRequest,
  ForgotPasswordRequest,
  ResetPasswordRequest,
  VerifyEmailRequest,
  AuthResponse,
  AuthMeResponse,
} from '@oncampus/shared';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

export class ApiError extends Error {
  code: string;
  details?: Record<string, unknown>;

  constructor(message: string, code: string = 'UNKNOWN_ERROR', details?: Record<string, unknown>) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.details = details;
  }
}

async function handleResponse<T>(res: Response): Promise<T> {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const errorObj = data?.error || {};
    throw new ApiError(
      errorObj.message || `Request failed with status ${res.status}`,
      errorObj.code || 'API_ERROR',
      errorObj.details,
    );
  }
  return data as T;
}

export const authApi = {
  async register(payload: RegisterRequest): Promise<AuthResponse> {
    const res = await fetch(`${API_BASE}/api/v1/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(payload),
    });
    return handleResponse<AuthResponse>(res);
  },

  async login(payload: LoginRequest): Promise<AuthResponse> {
    const res = await fetch(`${API_BASE}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(payload),
    });
    return handleResponse<AuthResponse>(res);
  },

  async logout(): Promise<{ data: { success: boolean; message: string } }> {
    const res = await fetch(`${API_BASE}/api/v1/auth/logout`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
    });
    return handleResponse(res);
  },

  async getMe(token?: string): Promise<AuthMeResponse> {
    const headers: Record<string, string> = {};
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    const res = await fetch(`${API_BASE}/api/v1/auth/me`, {
      method: 'GET',
      headers,
      credentials: 'include',
    });
    return handleResponse<AuthMeResponse>(res);
  },

  async syncStudent(payload: {
    accessToken?: string;
    providerSubjectId?: string;
    email?: string;
    fullName?: string;
    institution?: string;
    studentIdNumber?: string;
    academicDepartment?: string;
    enrollmentYear?: number;
    phoneNumber?: string;
  }): Promise<AuthMeResponse> {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (payload.accessToken) {
      headers['Authorization'] = `Bearer ${payload.accessToken}`;
    }
    const res = await fetch(`${API_BASE}/api/v1/auth/sync-student`, {
      method: 'POST',
      headers,
      credentials: 'include',
      body: JSON.stringify(payload),
    });
    return handleResponse<AuthMeResponse>(res);
  },

  async forgotPassword(payload: ForgotPasswordRequest): Promise<{ data: { message: string } }> {
    const res = await fetch(`${API_BASE}/api/v1/auth/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return handleResponse(res);
  },

  async resetPassword(payload: ResetPasswordRequest): Promise<{ data: { message: string } }> {
    const res = await fetch(`${API_BASE}/api/v1/auth/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return handleResponse(res);
  },

  async verifyEmail(payload: VerifyEmailRequest): Promise<{ data: { message: string } }> {
    const res = await fetch(`${API_BASE}/api/v1/auth/verify-email`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return handleResponse(res);
  },

  async checkOAuthStatus(token?: string): Promise<{
    data: {
      linked: boolean;
      user?: AuthMeResponse['data']['user'];
      providerEmail?: string;
      providerSubjectId?: string;
      fullName?: string;
    };
  }> {
    const headers: Record<string, string> = {};
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    const res = await fetch(`${API_BASE}/api/v1/auth/oauth-status`, {
      method: 'GET',
      headers,
      credentials: 'include',
    });
    return handleResponse(res);
  },

  async linkCampusEmail(payload: {
    campusEmail: string;
    oauthProviderSubjectId: string;
    providerName?: string;
    fullName?: string;
    accessToken?: string;
  }): Promise<AuthMeResponse> {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (payload.accessToken) {
      headers['Authorization'] = `Bearer ${payload.accessToken}`;
    }
    const res = await fetch(`${API_BASE}/api/v1/auth/link-campus-email`, {
      method: 'POST',
      headers,
      credentials: 'include',
      body: JSON.stringify(payload),
    });
    return handleResponse<AuthMeResponse>(res);
  },

  async createLinkingTicket(payload: {
    campusEmail: string;
    oauthProviderSubjectId: string;
    providerName?: string;
    fullName?: string;
  }): Promise<{ data: { ticketId: string; expiresAt: number; campusEmail: string; status: string } }> {
    const res = await fetch(`${API_BASE}/api/v1/auth/create-linking-ticket`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return handleResponse(res);
  },

  async getLinkingTicketStatus(ticketId: string): Promise<{
    data: {
      ticketId: string;
      status: 'PENDING' | 'VERIFIED' | 'EXPIRED';
      campusEmail: string;
    };
  }> {
    const res = await fetch(
      `${API_BASE}/api/v1/auth/linking-ticket-status?ticketId=${encodeURIComponent(ticketId)}`,
      {
        method: 'GET',
      },
    );
    return handleResponse(res);
  },

  async verifyAndLinkTicket(payload: {
    ticketId: string;
    accessToken?: string;
  }): Promise<{
    data: {
      success: boolean;
      user: AuthMeResponse['data']['user'];
    };
  }> {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (payload.accessToken) {
      headers['Authorization'] = `Bearer ${payload.accessToken}`;
    }
    const res = await fetch(`${API_BASE}/api/v1/auth/verify-and-link-ticket`, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
    });
    return handleResponse(res);
  },
};
