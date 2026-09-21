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

export function fetchWithTimeout(
  url: string,
  options: RequestInit = {},
  timeoutMs: number = 20000,
): Promise<Response> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => {
    controller.abort(new DOMException('Request timed out', 'TimeoutError'));
  }, timeoutMs);

  let signal: AbortSignal;
  if (options.signal) {
    if (typeof AbortSignal.any === 'function') {
      signal = AbortSignal.any([options.signal, controller.signal]);
    } else {
      signal = controller.signal;
      if (options.signal.aborted) {
        controller.abort(options.signal.reason);
      } else {
        options.signal.addEventListener(
          'abort',
          () => {
            controller.abort(options.signal?.reason);
          },
          { once: true },
        );
      }
    }
  } else {
    signal = controller.signal;
  }

  return fetch(url, { ...options, signal }).finally(() => {
    clearTimeout(timeoutId);
  });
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
    const res = await fetchWithTimeout(`${API_BASE}/api/v1/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(payload),
    });
    return handleResponse<AuthResponse>(res);
  },

  async login(payload: LoginRequest): Promise<AuthResponse> {
    const res = await fetchWithTimeout(`${API_BASE}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(payload),
    });
    return handleResponse<AuthResponse>(res);
  },

  async logout(): Promise<{ data: { success: boolean; message: string } }> {
    const res = await fetchWithTimeout(`${API_BASE}/api/v1/auth/logout`, {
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
    } else {
      const authHeaders = await getClientAuthHeaders();
      Object.assign(headers, authHeaders);
    }
    const res = await fetchWithTimeout(`${API_BASE}/api/v1/auth/me`, {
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
    } else {
      const authHeaders = await getClientAuthHeaders();
      Object.assign(headers, authHeaders);
    }
    const res = await fetchWithTimeout(`${API_BASE}/api/v1/auth/sync-student`, {
      method: 'POST',
      headers,
      credentials: 'include',
      body: JSON.stringify(payload),
    });
    return handleResponse<AuthMeResponse>(res);
  },

  async forgotPassword(payload: ForgotPasswordRequest): Promise<{ data: { message: string } }> {
    const res = await fetchWithTimeout(`${API_BASE}/api/v1/auth/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return handleResponse(res);
  },

  async resetPassword(payload: ResetPasswordRequest): Promise<{ data: { message: string } }> {
    const res = await fetchWithTimeout(`${API_BASE}/api/v1/auth/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return handleResponse(res);
  },

  async verifyEmail(payload: VerifyEmailRequest): Promise<{ data: { message: string } }> {
    const res = await fetchWithTimeout(`${API_BASE}/api/v1/auth/verify-email`, {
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
    } else {
      const authHeaders = await getClientAuthHeaders();
      Object.assign(headers, authHeaders);
    }
    const res = await fetchWithTimeout(`${API_BASE}/api/v1/auth/oauth-status`, {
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
    const res = await fetchWithTimeout(`${API_BASE}/api/v1/categories`, {
      headers,
      credentials: 'include',
    });
    return handleResponse(res);
  },

  async getPriorities(): Promise<{
    data: Array<{ id: string; code: string; name: string; rank_order: number; description: string | null }>;
  }> {
    const headers = await getClientAuthHeaders();
    const res = await fetchWithTimeout(`${API_BASE}/api/v1/priorities`, {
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
    const res = await fetchWithTimeout(`${API_BASE}/api/v1/locations/campuses`, {
      headers,
      credentials: 'include',
    });
    return handleResponse(res);
  },

  async getBuildings(campusId: string): Promise<{
    data: Array<{ id: string; name: string; code: string | null; campus_id: string }>;
  }> {
    const headers = await getClientAuthHeaders();
    const res = await fetchWithTimeout(`${API_BASE}/api/v1/locations/campuses/${campusId}/buildings`, {
      headers,
      credentials: 'include',
    });
    return handleResponse(res);
  },

  async getFloors(buildingId: string): Promise<{
    data: Array<{ id: string; building_id: string; floor_number: number; name: string }>;
  }> {
    const headers = await getClientAuthHeaders();
    const res = await fetchWithTimeout(`${API_BASE}/api/v1/locations/buildings/${buildingId}/floors`, {
      headers,
      credentials: 'include',
    });
    return handleResponse(res);
  },

  async getRooms(floorId: string): Promise<{
    data: Array<{ id: string; floor_id: string; name: string; room_number: string | null }>;
  }> {
    const headers = await getClientAuthHeaders();
    const res = await fetchWithTimeout(`${API_BASE}/api/v1/locations/floors/${floorId}/rooms`, {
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

export interface AdminOverviewMetrics {
  totalComplaints: number;
  totalChangePct: number;
  resolved: number;
  resolvedChangePct: number;
  inProgress: number;
  inProgressChangePct: number;
  pending: number;
  pendingChangePct: number;
  activeNotices: number;
  openLostFound: number;
}

export interface AdminOverviewStats {
  metrics: AdminOverviewMetrics;
  statusDistribution: {
    resolved: { count: number; percentage: number };
    inProgress: { count: number; percentage: number };
    pending: { count: number; percentage: number };
  };
  chartData: Array<{ date: string; label: string; count: number }>;
  recentComplaints: AdminComplaintItem[];
}

export interface AdminComplaintItem {
  id: string;
  displayId: string;
  trackingNumber: string;
  title: string;
  description: string;
  location: string;
  category: string;
  priority: string;
  status: string;
  reportedOn: string;
  createdAt: string;
  resolvedAt: string | null;
  reporter?: {
    id: string;
    fullName: string;
    email: string;
  };
}

export interface AdminComplaintDetail extends AdminComplaintItem {
  acknowledgedAt?: string | null;
  closedAt?: string | null;
  reporterEmail?: string;
  studentIdNumber?: string | null;
  department?: string | null;
  media: Array<{
    id: string;
    originalFileName: string;
    mimeType: string;
    fileSizeBytes: number;
    storageKey: string;
    url?: string;
  }>;
  timeline: Array<{
    id: string;
    fromStatus: string | null;
    toStatus: string;
    actorRole: string | null;
    transitionReason: string | null;
    createdAt: string;
  }>;
  progressNotes: Array<{
    id: string;
    content: string;
    authorRole: string;
    createdAt: string;
  }>;
}

export interface AdminAnalytics {
  totalComplaints: number;
  avgResolutionHours: number;
  byCategory: Array<{ name: string; count: number; percentage: number }>;
  byStatus: Array<{ status: string; count: number; percentage: number }>;
  byPriority: Array<{ priority: string; count: number; percentage: number }>;
  byLocation: Array<{ building: string; count: number; percentage: number }>;
}

export interface AdminUserItem {
  id: string;
  email: string;
  fullName: string;
  role: 'STUDENT' | 'ADMIN';
  isActive: boolean;
  studentIdNumber: string | null;
  academicDepartment: string | null;
  createdAt: string;
}

export interface AdminNoticeItem {
  id: string;
  title: string;
  content: string;
  priority: 'NORMAL' | 'URGENT' | 'EMERGENCY';
  targetAudience: string;
  isPinned: boolean;
  isActive: boolean;
  authorName: string;
  publishedAt: string;
  createdAt: string;
}

export interface AdminLostFoundItem {
  id: string;
  itemType: 'LOST' | 'FOUND';
  title: string;
  description: string;
  location: string;
  contactInfo: string | null;
  status: string;
  reporterName: string;
  reporterEmail: string | null;
  createdAt: string;
  resolvedAt: string | null;
}

export const adminApi = {
  async getOverviewStats(): Promise<{ data: AdminOverviewStats }> {
    const headers = await getClientAuthHeaders();
    const res = await fetch(`${API_BASE}/api/v1/admin/stats/overview`, {
      headers,
      credentials: 'include',
    });
    return handleResponse(res);
  },

  async getAnalytics(): Promise<{ data: AdminAnalytics }> {
    const headers = await getClientAuthHeaders();
    const res = await fetch(`${API_BASE}/api/v1/admin/stats/analytics`, {
      headers,
      credentials: 'include',
    });
    return handleResponse(res);
  },

  async getReports(params?: {
    status?: string;
    category?: string;
    priority?: string;
    search?: string;
    page?: number;
    pageSize?: number;
  }): Promise<{
    data: AdminComplaintItem[];
    pagination: { page: number; pageSize: number; total: number; totalPages: number };
  }> {
    const headers = await getClientAuthHeaders();
    const query = new URLSearchParams();
    if (params?.status) query.set('status', params.status);
    if (params?.category) query.set('category', params.category);
    if (params?.priority) query.set('priority', params.priority);
    if (params?.search) query.set('search', params.search);
    if (params?.page) query.set('page', String(params.page));
    if (params?.pageSize) query.set('pageSize', String(params.pageSize));

    const qs = query.toString();
    const res = await fetch(`${API_BASE}/api/v1/admin/reports${qs ? `?${qs}` : ''}`, {
      headers,
      credentials: 'include',
    });
    return handleResponse(res);
  },

  async getReportDetails(id: string): Promise<{ data: AdminComplaintDetail }> {
    const headers = await getClientAuthHeaders();
    const res = await fetch(`${API_BASE}/api/v1/admin/reports/${id}`, {
      headers,
      credentials: 'include',
    });
    return handleResponse(res);
  },

  async updateReportStatus(
    id: string,
    payload: { status: string; notes?: string },
  ): Promise<{ data: { id: string; previousStatus: string; currentStatus: string; updatedAt: string } }> {
    const headers = await getClientAuthHeaders();
    const res = await fetch(`${API_BASE}/api/v1/admin/reports/${id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', ...headers },
      credentials: 'include',
      body: JSON.stringify(payload),
    });
    return handleResponse(res);
  },

  async getUsers(params?: { search?: string; role?: string }): Promise<{ data: AdminUserItem[] }> {
    const headers = await getClientAuthHeaders();
    const query = new URLSearchParams();
    if (params?.search) query.set('search', params.search);
    if (params?.role) query.set('role', params.role);
    const qs = query.toString();
    const res = await fetch(`${API_BASE}/api/v1/admin/users${qs ? `?${qs}` : ''}`, {
      headers,
      credentials: 'include',
    });
    return handleResponse(res);
  },

  async updateUserRole(
    id: string,
    role: 'STUDENT' | 'ADMIN',
  ): Promise<{ data: { id: string; role: string; message: string } }> {
    const headers = await getClientAuthHeaders();
    const res = await fetch(`${API_BASE}/api/v1/admin/users/${id}/role`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', ...headers },
      credentials: 'include',
      body: JSON.stringify({ role }),
    });
    return handleResponse(res);
  },

  async deleteUser(id: string): Promise<{ data: { success: boolean; message: string } }> {
    const headers = await getClientAuthHeaders();
    const res = await fetch(`${API_BASE}/api/v1/admin/users/${id}`, {
      method: 'DELETE',
      headers,
      credentials: 'include',
    });
    return handleResponse(res);
  },

  async getNotices(): Promise<{ data: AdminNoticeItem[] }> {
    const headers = await getClientAuthHeaders();
    const res = await fetch(`${API_BASE}/api/v1/admin/notices`, {
      headers,
      credentials: 'include',
    });
    return handleResponse(res);
  },

  async createNotice(payload: {
    title: string;
    content: string;
    priority?: 'NORMAL' | 'URGENT' | 'EMERGENCY';
    targetAudience?: 'ALL' | 'STUDENTS_ONLY' | 'STAFF_ONLY';
    isPinned?: boolean;
  }): Promise<{ data: AdminNoticeItem }> {
    const headers = await getClientAuthHeaders();
    const res = await fetch(`${API_BASE}/api/v1/admin/notices`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...headers },
      credentials: 'include',
      body: JSON.stringify(payload),
    });
    return handleResponse(res);
  },

  async updateNotice(
    id: string,
    payload: {
      title?: string;
      content?: string;
      priority?: 'NORMAL' | 'URGENT' | 'EMERGENCY';
      targetAudience?: 'ALL' | 'STUDENTS_ONLY' | 'STAFF_ONLY';
      isPinned?: boolean;
      isActive?: boolean;
    },
  ): Promise<{ data: { id: string; message: string } }> {
    const headers = await getClientAuthHeaders();
    const res = await fetch(`${API_BASE}/api/v1/admin/notices/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', ...headers },
      credentials: 'include',
      body: JSON.stringify(payload),
    });
    return handleResponse(res);
  },

  async deleteNotice(id: string): Promise<{ data: { success: boolean; message: string } }> {
    const headers = await getClientAuthHeaders();
    const res = await fetch(`${API_BASE}/api/v1/admin/notices/${id}`, {
      method: 'DELETE',
      headers,
      credentials: 'include',
    });
    return handleResponse(res);
  },

  async getLostFound(params?: {
    type?: 'LOST' | 'FOUND';
    status?: string;
    search?: string;
  }): Promise<{ data: AdminLostFoundItem[] }> {
    const headers = await getClientAuthHeaders();
    const query = new URLSearchParams();
    if (params?.type) query.set('type', params.type);
    if (params?.status) query.set('status', params.status);
    if (params?.search) query.set('search', params.search);
    const qs = query.toString();
    const res = await fetch(`${API_BASE}/api/v1/admin/lost-found${qs ? `?${qs}` : ''}`, {
      headers,
      credentials: 'include',
    });
    return handleResponse(res);
  },

  async resolveLostFound(id: string): Promise<{ data: { id: string; status: string; message: string } }> {
    const headers = await getClientAuthHeaders();
    const res = await fetch(`${API_BASE}/api/v1/admin/lost-found/${id}/resolve`, {
      method: 'PATCH',
      headers,
      credentials: 'include',
    });
    return handleResponse(res);
  },
};

