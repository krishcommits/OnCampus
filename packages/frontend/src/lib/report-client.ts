import {
  CreateReportRequest,
  AcknowledgeReportRequest,
  AssignReportRequest,
  ReassignReportRequest,
  StartProgressRequest,
  ResolveReportRequest,
  ConfirmResolutionRequest,
  RejectResolutionRequest,
  CreateProgressNoteRequest,
  ReportFilterQueryParams,
  SingleReportResponse,
  ReportListResponse,
  ReportTimelineResponse,
  ProgressNoteResponse,
} from '@oncampus/shared';
import { ApiError, getClientAuthHeaders, fetchWithTimeout } from './api-client';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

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

function buildQueryString(params?: ReportFilterQueryParams): string {
  if (!params) return '';
  const searchParams = new URLSearchParams();
  if (params.status) searchParams.set('status', params.status);
  if (params.categoryId) searchParams.set('categoryId', params.categoryId);
  if (params.priorityId) searchParams.set('priorityId', params.priorityId);
  if (params.departmentId) searchParams.set('departmentId', params.departmentId);
  if (params.limit) searchParams.set('limit', String(params.limit));
  if (params.cursor) searchParams.set('cursor', params.cursor);
  const qs = searchParams.toString();
  return qs ? `?${qs}` : '';
}

export const reportApi = {
  // 1. Create report (Student)
  async createReport(
    payload: CreateReportRequest,
    idempotencyKey?: string,
  ): Promise<SingleReportResponse> {
    const authHeaders = await getClientAuthHeaders();
    const headers: Record<string, string> = { 'Content-Type': 'application/json', ...authHeaders };
    if (idempotencyKey) {
      headers['Idempotency-Key'] = idempotencyKey;
    }
    const res = await fetchWithTimeout(`${API_BASE}/api/v1/reports`, {
      method: 'POST',
      headers,
      credentials: 'include',
      body: JSON.stringify(payload),
    });
    return handleResponse<SingleReportResponse>(res);
  },

  // 2. List own reports (Student)
  async listOwnReports(params?: ReportFilterQueryParams): Promise<ReportListResponse> {
    const authHeaders = await getClientAuthHeaders();
    const qs = buildQueryString(params);
    const res = await fetchWithTimeout(`${API_BASE}/api/v1/reports${qs}`, {
      method: 'GET',
      headers: authHeaders,
      credentials: 'include',
    });
    return handleResponse<ReportListResponse>(res);
  },

  // 3. Get single report by ID
  async getReportById(id: string): Promise<SingleReportResponse> {
    const authHeaders = await getClientAuthHeaders();
    const res = await fetchWithTimeout(`${API_BASE}/api/v1/reports/${id}`, {
      method: 'GET',
      headers: authHeaders,
      credentials: 'include',
    });
    return handleResponse<SingleReportResponse>(res);
  },

  // 4. Get report timeline
  async getReportTimeline(id: string): Promise<ReportTimelineResponse> {
    const authHeaders = await getClientAuthHeaders();
    const res = await fetchWithTimeout(`${API_BASE}/api/v1/reports/${id}/timeline`, {
      method: 'GET',
      headers: authHeaders,
      credentials: 'include',
    });
    return handleResponse<ReportTimelineResponse>(res);
  },

  // 5. Acknowledge report (Staff / Admin)
  async acknowledgeReport(
    id: string,
    payload: AcknowledgeReportRequest,
  ): Promise<SingleReportResponse> {
    const res = await fetch(`${API_BASE}/api/v1/reports/${id}/acknowledge`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(payload),
    });
    return handleResponse<SingleReportResponse>(res);
  },

  // 6. Assign report (Staff with authority / Admin)
  async assignReport(id: string, payload: AssignReportRequest): Promise<SingleReportResponse> {
    const res = await fetch(`${API_BASE}/api/v1/reports/${id}/assign`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(payload),
    });
    return handleResponse<SingleReportResponse>(res);
  },

  // 7. Reassign report (Staff with authority / Admin)
  async reassignReport(id: string, payload: ReassignReportRequest): Promise<SingleReportResponse> {
    const res = await fetch(`${API_BASE}/api/v1/reports/${id}/reassign`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(payload),
    });
    return handleResponse<SingleReportResponse>(res);
  },

  // 8. Start progress (Assigned Staff / Admin)
  async startProgress(id: string, payload: StartProgressRequest): Promise<SingleReportResponse> {
    const res = await fetch(`${API_BASE}/api/v1/reports/${id}/start-progress`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(payload),
    });
    return handleResponse<SingleReportResponse>(res);
  },

  // 9. Resolve report (Assigned Staff / Admin)
  async resolveReport(id: string, payload: ResolveReportRequest): Promise<SingleReportResponse> {
    const res = await fetch(`${API_BASE}/api/v1/reports/${id}/resolve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(payload),
    });
    return handleResponse<SingleReportResponse>(res);
  },

  // 10. Confirm resolution (Reporter Student only)
  async confirmResolution(
    id: string,
    payload: ConfirmResolutionRequest,
  ): Promise<SingleReportResponse> {
    const authHeaders = await getClientAuthHeaders();
    const res = await fetch(`${API_BASE}/api/v1/reports/${id}/confirm-resolution`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders },
      credentials: 'include',
      body: JSON.stringify(payload),
    });
    return handleResponse<SingleReportResponse>(res);
  },

  // 11. Reject resolution (Reporter Student only)
  async rejectResolution(
    id: string,
    payload: RejectResolutionRequest,
  ): Promise<SingleReportResponse> {
    const authHeaders = await getClientAuthHeaders();
    const res = await fetch(`${API_BASE}/api/v1/reports/${id}/reject-resolution`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders },
      credentials: 'include',
      body: JSON.stringify(payload),
    });
    return handleResponse<SingleReportResponse>(res);
  },

  // 12. Add progress note (Authenticated)
  async addProgressNote(
    id: string,
    payload: CreateProgressNoteRequest,
  ): Promise<ProgressNoteResponse> {
    const authHeaders = await getClientAuthHeaders();
    const res = await fetch(`${API_BASE}/api/v1/reports/${id}/progress-notes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders },
      credentials: 'include',
      body: JSON.stringify(payload),
    });
    return handleResponse<ProgressNoteResponse>(res);
  },

  // 13. List staff queue reports
  async listStaffReports(params?: ReportFilterQueryParams): Promise<ReportListResponse> {
    const qs = buildQueryString(params);
    const res = await fetch(`${API_BASE}/api/v1/staff/reports${qs}`, {
      method: 'GET',
      credentials: 'include',
    });
    return handleResponse<ReportListResponse>(res);
  },

  // 14. List staff department queue reports
  async listDepartmentReports(
    departmentId: string,
    params?: ReportFilterQueryParams,
  ): Promise<ReportListResponse> {
    const qs = buildQueryString(params);
    const res = await fetch(`${API_BASE}/api/v1/staff/departments/${departmentId}/reports${qs}`, {
      method: 'GET',
      credentials: 'include',
    });
    return handleResponse<ReportListResponse>(res);
  },

  // 15. List admin reports across campus
  async listAdminReports(params?: ReportFilterQueryParams): Promise<ReportListResponse> {
    const qs = buildQueryString(params);
    const res = await fetch(`${API_BASE}/api/v1/admin/reports${qs}`, {
      method: 'GET',
      credentials: 'include',
    });
    return handleResponse<ReportListResponse>(res);
  },
};
