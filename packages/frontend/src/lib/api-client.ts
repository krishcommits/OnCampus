import {
  RegisterRequest,
  LoginRequest,
  ForgotPasswordRequest,
  ResetPasswordRequest,
  VerifyEmailRequest,
  AuthResponse,
  AuthMeResponse,
} from '@oncampus/shared';
import { createClient } from './supabase/client';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

export async function getClientAuthHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = {};
  if (typeof window !== 'undefined') {
    try {
      const supabase = createClient();
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.access_token) {
        headers['Authorization'] = `Bearer ${session.access_token}`;
      }
    } catch {
      // Ignore
    }
  }
  return headers;
}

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

export const taxonomyApi = {
  async getCategories(): Promise<{
    data: Array<{ id: string; name: string; description: string | null; icon: string | null }>;
  }> {
    const headers = await getClientAuthHeaders();
    const res = await fetch(`${API_BASE}/api/v1/categories`, {
      headers,
      credentials: 'include',
    });
    return handleResponse(res);
  },

  async getPriorities(): Promise<{
    data: Array<{ id: string; code: string; name: string; rank_order: number; description: string | null }>;
  }> {
    const headers = await getClientAuthHeaders();
    const res = await fetch(`${API_BASE}/api/v1/priorities`, {
      headers,
      credentials: 'include',
    });
    return handleResponse(res);
  },
};

export const locationsApi = {
  async getCampuses(): Promise<{
    data: Array<{ id: string; name: string; code: string | null }>;
  }> {
    const headers = await getClientAuthHeaders();
    const res = await fetch(`${API_BASE}/api/v1/locations/campuses`, {
      headers,
      credentials: 'include',
    });
    return handleResponse(res);
  },

  async getBuildings(campusId: string): Promise<{
    data: Array<{ id: string; name: string; code: string | null; campus_id: string }>;
  }> {
    const headers = await getClientAuthHeaders();
    const res = await fetch(`${API_BASE}/api/v1/locations/campuses/${campusId}/buildings`, {
      headers,
      credentials: 'include',
    });
    return handleResponse(res);
  },

  async getFloors(buildingId: string): Promise<{
    data: Array<{ id: string; building_id: string; floor_number: number; name: string }>;
  }> {
    const headers = await getClientAuthHeaders();
    const res = await fetch(`${API_BASE}/api/v1/locations/buildings/${buildingId}/floors`, {
      headers,
      credentials: 'include',
    });
    return handleResponse(res);
  },

  async getRooms(floorId: string): Promise<{
    data: Array<{ id: string; floor_id: string; name: string; room_number: string | null }>;
  }> {
    const headers = await getClientAuthHeaders();
    const res = await fetch(`${API_BASE}/api/v1/locations/floors/${floorId}/rooms`, {
      headers,
      credentials: 'include',
    });
    return handleResponse(res);
  },
};

export interface CampusNotice {
  id: string;
  title: string;
  content: string;
  priority: 'NORMAL' | 'URGENT' | 'EMERGENCY';
  targetAudience: string;
  isPinned: boolean;
  publishedAt: string;
  createdAt: string;
}

export const noticesApi = {
  async getNotices(): Promise<{ data: CampusNotice[] }> {
    const headers = await getClientAuthHeaders();
    const res = await fetch(`${API_BASE}/api/v1/notices`, {
      headers,
      credentials: 'include',
    });
    return handleResponse(res);
  },
};

export interface StudentNotification {
  id: string;
  eventType: string;
  title: string;
  body: string;
  actionUrl: string | null;
  isRead: boolean;
  readAt: string | null;
  createdAt: string;
}

export const notificationsApi = {
  async getNotifications(): Promise<{
    data: { unreadCount: number; notifications: StudentNotification[] };
  }> {
    const headers = await getClientAuthHeaders();
    const res = await fetch(`${API_BASE}/api/v1/notifications`, {
      headers,
      credentials: 'include',
    });
    return handleResponse(res);
  },

  async markAsRead(id: string): Promise<{ data: { success: boolean } }> {
    const headers = await getClientAuthHeaders();
    const res = await fetch(`${API_BASE}/api/v1/notifications/${id}/read`, {
      method: 'PATCH',
      headers,
      credentials: 'include',
    });
    return handleResponse(res);
  },

  async markAllAsRead(): Promise<{ data: { success: boolean } }> {
    const headers = await getClientAuthHeaders();
    const res = await fetch(`${API_BASE}/api/v1/notifications/mark-all-read`, {
      method: 'POST',
      headers,
      credentials: 'include',
    });
    return handleResponse(res);
  },
};

export interface LostFoundItem {
  id: string;
  itemType: 'LOST' | 'FOUND';
  title: string;
  description: string;
  location: string;
  contactInfo: string | null;
  status: string;
  reporterName: string;
  isOwn: boolean;
  createdAt: string;
}

export const lostFoundApi = {
  async getItems(type?: 'LOST' | 'FOUND'): Promise<{ data: LostFoundItem[] }> {
    const headers = await getClientAuthHeaders();
    const qs = type ? `?type=${type}` : '';
    const res = await fetch(`${API_BASE}/api/v1/lost-found${qs}`, {
      headers,
      credentials: 'include',
    });
    return handleResponse(res);
  },

  async createItem(payload: {
    itemType: 'LOST' | 'FOUND';
    title: string;
    description: string;
    location: string;
    contactInfo?: string;
  }): Promise<{ data: LostFoundItem }> {
    const authHeaders = await getClientAuthHeaders();
    const res = await fetch(`${API_BASE}/api/v1/lost-found`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders },
      credentials: 'include',
      body: JSON.stringify(payload),
    });
    return handleResponse(res);
  },

  async resolveItem(id: string): Promise<{ data: { success: boolean } }> {
    const headers = await getClientAuthHeaders();
    const res = await fetch(`${API_BASE}/api/v1/lost-found/${id}/resolve`, {
      method: 'PATCH',
      headers,
      credentials: 'include',
    });
    return handleResponse(res);
  },
};

