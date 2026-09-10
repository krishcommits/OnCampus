export interface HealthResponse {
  status: 'ok' | 'degraded' | 'unhealthy';
  timestamp: string;
  uptimeSeconds: number;
  environment: string;
}

export type DependencyStatus = 'healthy' | 'unhealthy' | 'not_configured' | 'unavailable';

export interface ReadinessResponse {
  status: 'ready' | 'not_ready';
  timestamp: string;
  checks: Record<string, { status: DependencyStatus; message?: string }>;
}
