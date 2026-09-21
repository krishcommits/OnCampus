import {
  IssueCategory,
  IssuePriority,
  Campus,
  Building,
  Floor,
  RoomArea,
  ValidateReportClassificationRequest,
  ValidatedReportClassificationResponse,
  RequestMediaUploadUrlRequest,
  MediaUploadUrlResponse,
  MediaDownloadUrlResponse,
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

export const taxonomyApi = {
  async getCategories(): Promise<{ data: IssueCategory[] }> {
    const headers = await getClientAuthHeaders();
    const res = await fetchWithTimeout(`${API_BASE}/api/v1/categories`, {
      method: 'GET',
      headers,
      credentials: 'include',
    });
    return handleResponse<{ data: IssueCategory[] }>(res);
  },

  async getPriorities(): Promise<{ data: IssuePriority[] }> {
    const headers = await getClientAuthHeaders();
    const res = await fetchWithTimeout(`${API_BASE}/api/v1/priorities`, {
      method: 'GET',
      headers,
      credentials: 'include',
    });
    return handleResponse<{ data: IssuePriority[] }>(res);
  },

  async validateClassification(
    payload: ValidateReportClassificationRequest,
  ): Promise<ValidatedReportClassificationResponse> {
    const headers = await getClientAuthHeaders();
    const res = await fetchWithTimeout(`${API_BASE}/api/v1/taxonomy/validate-classification`, {
      method: 'POST',
      headers: { ...headers, 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(payload),
    });
    return handleResponse<ValidatedReportClassificationResponse>(res);
  },
};

export const locationApi = {
  async getCampuses(): Promise<{ data: Campus[] }> {
    const headers = await getClientAuthHeaders();
    const res = await fetchWithTimeout(`${API_BASE}/api/v1/locations/campuses`, {
      method: 'GET',
      headers,
      credentials: 'include',
    });
    return handleResponse<{ data: Campus[] }>(res);
  },

  async getBuildings(campusId: string): Promise<{ data: Building[] }> {
    const headers = await getClientAuthHeaders();
    const res = await fetchWithTimeout(`${API_BASE}/api/v1/locations/campuses/${campusId}/buildings`, {
      method: 'GET',
      headers,
      credentials: 'include',
    });
    return handleResponse<{ data: Building[] }>(res);
  },

  async getFloors(buildingId: string): Promise<{ data: Floor[] }> {
    const headers = await getClientAuthHeaders();
    const res = await fetchWithTimeout(`${API_BASE}/api/v1/locations/buildings/${buildingId}/floors`, {
      method: 'GET',
      headers,
      credentials: 'include',
    });
    return handleResponse<{ data: Floor[] }>(res);
  },

  async getRooms(floorId: string): Promise<{ data: RoomArea[] }> {
    const headers = await getClientAuthHeaders();
    const res = await fetchWithTimeout(`${API_BASE}/api/v1/locations/floors/${floorId}/rooms`, {
      method: 'GET',
      headers,
      credentials: 'include',
    });
    return handleResponse<{ data: RoomArea[] }>(res);
  },
};

export const mediaApi = {
  async requestUploadUrl(payload: RequestMediaUploadUrlRequest): Promise<MediaUploadUrlResponse> {
    const authHeaders = await getClientAuthHeaders();
    const res = await fetchWithTimeout(`${API_BASE}/api/v1/media/upload-url`, {
      method: 'POST',
      headers: { ...authHeaders, 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(payload),
    });
    return handleResponse<MediaUploadUrlResponse>(res);
  },

  async getDownloadUrl(mediaId: string): Promise<MediaDownloadUrlResponse> {
    const authHeaders = await getClientAuthHeaders();
    const res = await fetchWithTimeout(`${API_BASE}/api/v1/media/${mediaId}/download-url`, {
      method: 'GET',
      headers: authHeaders,
      credentials: 'include',
    });
    return handleResponse<MediaDownloadUrlResponse>(res);
  },

  async uploadMedia(file: File): Promise<{ mediaId: string; storageKey: string; uploadStatus: string }> {
    const authHeaders = await getClientAuthHeaders();
    const arrayBuffer = await file.arrayBuffer();
    const uint8Array = new Uint8Array(arrayBuffer);
    let binary = '';
    const len = uint8Array.byteLength;
    for (let i = 0; i < len; i++) {
      binary += String.fromCharCode(uint8Array[i]);
    }
    const base64 = btoa(binary);

    const res = await fetchWithTimeout(`${API_BASE}/api/v1/media/upload`, {
      method: 'POST',
      headers: { ...authHeaders, 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        fileName: file.name,
        mimeType: file.type === 'image/png' ? 'image/png' : 'image/jpeg',
        fileSizeBytes: file.size,
        data: base64,
      }),
    });
    const result = await handleResponse<{ data: { mediaId: string; storageKey: string; uploadStatus: string } }>(res);
    return result.data;
  },
};
