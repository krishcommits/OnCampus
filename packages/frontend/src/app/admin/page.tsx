'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  adminApi,
  AdminOverviewStats,
  AdminComplaintItem,
} from '../../lib/api-client';
import { AdminSidebar, AdminTab } from '../../components/admin/admin-sidebar';
import { AdminHeader } from '../../components/admin/admin-header';
import { ComplaintsManagement } from '../../components/admin/complaints-management';
import { UsersManagement } from '../../components/admin/users-management';
import { NoticesManagement } from '../../components/admin/notices-management';
import { LostFoundManagement } from '../../components/admin/lost-found-management';
import { AnalyticsView } from '../../components/admin/analytics-view';
import { CategoriesView } from '../../components/admin/categories-view';
import { LocationsView } from '../../components/admin/locations-view';
import { SettingsView } from '../../components/admin/settings-view';
import { LoadingState } from '../../components/ui/loading-state';
import { ErrorState } from '../../components/ui/error-state';
import {
  ClipboardListIcon,
  CheckCircleIcon,
  ClockIcon,
  AlertCircleIcon,
  ChevronRightIcon,
} from '../../components/ui/icons';

export default function AdminDashboardPage() {
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statsData, setStatsData] = useState<AdminOverviewStats | null>(null);
  const [isLoadingStats, setIsLoadingStats] = useState(true);
  const [statsError, setStatsError] = useState<string | null>(null);
  const [timeRange, setTimeRange] = useState<'30' | '7' | '90'>('30');
  const [hoveredChartPoint, setHoveredChartPoint] = useState<{
    x: number;
    y: number;
    label: string;
    count: number;
  } | null>(null);

  // Read tab from query param if available on mount
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const tabParam = params.get('tab') as AdminTab | null;
      if (
        tabParam &&
        [
          'overview',
          'complaints',
          'users',
          'categories',
          'locations',
          'analytics',
          'notices',
          'lost-found',
          'settings',
        ].includes(tabParam)
      ) {
        setActiveTab(tabParam);
      }
    }
  }, []);

  const handleSelectTab = (tab: AdminTab) => {
    setActiveTab(tab);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      if (tab === 'overview') {
        url.searchParams.delete('tab');
      } else {
        url.searchParams.set('tab', tab);
      }
      window.history.replaceState({}, '', url.toString());
    }
  };

  const loadOverviewStats = useCallback(async () => {
    setIsLoadingStats(true);
    setStatsError(null);
    try {
      const res = await adminApi.getOverviewStats();
      setStatsData(res.data);
    } catch (err) {
      setStatsError(err instanceof Error ? err.message : 'Failed to fetch admin dashboard statistics');
    } finally {
      setIsLoadingStats(false);
    }
  }, []);

  useEffect(() => {
    loadOverviewStats();
  }, [loadOverviewStats]);

  // Calculations for Area Chart
  const chartPoints = useMemo(() => {
    if (!statsData?.chartData || statsData.chartData.length === 0) {
      return [];
    }
    const data = statsData.chartData;
    const maxVal = Math.max(...data.map((d) => d.count), 5);
    const width = 680;
    const height = 180;
    const padding = 20;

    const points = data.map((d, i) => {
      const x = padding + (i / Math.max(data.length - 1, 1)) * (width - padding * 2);
      const y = height - padding - (d.count / maxVal) * (height - padding * 2);
      return { x, y, label: d.label, count: d.count };
    });

    return points;
  }, [statsData]);

  // Generate SVG curve path using Catmull-Rom or smooth Bezier
  const { areaPath, linePath } = useMemo(() => {
    if (chartPoints.length === 0) return { areaPath: '', linePath: '' };
    const height = 180;
    const padding = 20;

    let d = `M ${chartPoints[0].x} ${chartPoints[0].y}`;
    for (let i = 0; i < chartPoints.length - 1; i++) {
      const p0 = chartPoints[Math.max(i - 1, 0)];
      const p1 = chartPoints[i];
      const p2 = chartPoints[i + 1];
      const p3 = chartPoints[Math.min(i + 2, chartPoints.length - 1)];

      const cp1x = p1.x + (p2.x - p0.x) / 6;
      const cp1y = p1.y + (p2.y - p0.y) / 6;
      const cp2x = p2.x - (p3.x - p1.x) / 6;
      const cp2y = p2.y - (p3.y - p1.y) / 6;

      d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
    }

    const line = d;
    const area = `${d} L ${chartPoints[chartPoints.length - 1].x} ${height - padding} L ${chartPoints[0].x} ${height - padding} Z`;
    return { areaPath: area, linePath: line };
  }, [chartPoints]);

  // Donut Chart calculations
  const donutData = useMemo(() => {
    if (!statsData) return null;
    const { statusDistribution, metrics } = statsData;
    const resolved = statusDistribution?.resolved?.count || metrics.resolved || 0;
    const inProgress = statusDistribution?.inProgress?.count || metrics.inProgress || 0;
    const pending = statusDistribution?.pending?.count || metrics.pending || 0;
    const total = resolved + inProgress + pending;

    const r = 64;
    const circ = 2 * Math.PI * r;

    const resolvedPct = total > 0 ? (resolved / total) * 100 : 0;
    const inProgressPct = total > 0 ? (inProgress / total) * 100 : 0;
    const pendingPct = total > 0 ? (pending / total) * 100 : 0;

    const resolvedLen = (resolvedPct / 100) * circ;
    const inProgressLen = (inProgressPct / 100) * circ;
    const pendingLen = (pendingPct / 100) * circ;

    const resolvedOffset = 0;
    const inProgressOffset = -resolvedLen;
    const pendingOffset = -(resolvedLen + inProgressLen);

    return {
      total,
      circ,
      r,
      resolved: { count: resolved, pct: Math.round(resolvedPct), len: resolvedLen, offset: resolvedOffset },
      inProgress: { count: inProgress, pct: Math.round(inProgressPct), len: inProgressLen, offset: inProgressOffset },
      pending: { count: pending, pct: Math.round(pendingPct), len: pendingLen, offset: pendingOffset },
    };
  }, [statsData]);

  const getStatusBadgeStyle = (status: string) => {
    switch (status) {
      case 'RESOLVED':
      case 'CLOSED':
        return { bg: '#ecfdf5', text: '#059669', label: 'Resolved' };
      case 'IN_PROGRESS':
        return { bg: '#fffbeb', text: '#d97706', label: 'In Progress' };
      case 'ACKNOWLEDGED':
        return { bg: '#eff6ff', text: '#2563eb', label: 'Acknowledged' };
      case 'PENDING':
      default:
        return { bg: '#fef2f2', text: '#e11d48', label: 'Pending' };
    }
  };

  const formatRelativeTime = (dateStr: string) => {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    const diffMs = Date.now() - d.getTime();
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    if (diffHours < 1) return 'Just now';
    if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
    const diffDays = Math.floor(diffHours / 24);
    if (diffDays < 7) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  return (
    <div style={{ display: 'flex', minHeight: '100vh', backgroundColor: '#f8fafc' }}>
      {/* Sidebar */}
      <AdminSidebar
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        complaintsCount={statsData?.metrics.totalComplaints || 0}
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />

      {/* Main Column */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        {/* Top Header */}
        <AdminHeader
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onToggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
          unreadNotificationsCount={statsData?.metrics.pending ? 1 : 0}
        />

        {/* Content Container */}
        <main style={{ flex: 1, padding: '1.75rem', maxWidth: '1440px', width: '100%', boxSizing: 'border-box', margin: '0 auto' }}>
          {activeTab === 'overview' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>
              {/* Hero Banner matching Design */}
              <div
                style={{
                  background: 'linear-gradient(135deg, #ecfdf5 0%, #d1fae5 50%, #a7f3d0 100%)',
                  borderRadius: '16px',
                  padding: '1.75rem 2rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  border: '1px solid #a7f3d0',
                  boxShadow: '0 4px 6px -1px rgba(16, 185, 129, 0.08)',
                  position: 'relative',
                  overflow: 'hidden',
                }}
                className="admin-hero-banner"
              >
                {/* Subtle Leaf Decorative Background in Banner */}
                <div
                  style={{
                    position: 'absolute',
                    right: '340px',
                    top: '-20px',
                    opacity: 0.12,
                    pointerEvents: 'none',
                  }}
                >
                  <svg width="180" height="180" viewBox="0 0 24 24" fill="#059669">
                    <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z" />
                  </svg>
                </div>

                {/* Left Text */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', zIndex: 1 }}>
                  <h1
                    style={{
                      margin: 0,
                      fontSize: '1.75rem',
                      fontWeight: 800,
                      letterSpacing: '-0.025em',
                      color: '#064e3b',
                      lineHeight: 1.2,
                    }}
                  >
                    Manage today.
                    <br />
                    <span style={{ color: '#047857' }}>A better campus tomorrow.</span>
                  </h1>
                  <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.875rem', color: '#065f46', fontWeight: 500 }}>
                    Monitor ongoing facility requests, resolve student complaints, and broadcast university updates.
                  </p>
                </div>

                {/* Right Quote Card matching media_1789553195836.png */}
                <div
                  style={{
                    backgroundColor: 'rgba(255, 255, 255, 0.92)',
                    backdropFilter: 'blur(8px)',
                    padding: '1.25rem 1.5rem',
                    borderRadius: '12px',
                    border: '1px solid rgba(255, 255, 255, 0.8)',
                    boxShadow: '0 4px 12px rgba(0, 0, 0, 0.05)',
                    maxWidth: '300px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.5rem',
                    zIndex: 1,
                  }}
                  className="admin-quote-card"
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span style={{ fontSize: '1.5rem', color: '#059669', lineHeight: 1, fontWeight: 700 }}>“</span>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#10b981" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z" />
                    </svg>
                  </div>
                  <p
                    style={{
                      margin: 0,
                      fontSize: '0.85rem',
                      fontStyle: 'italic',
                      fontWeight: 600,
                      color: '#064e3b',
                      lineHeight: 1.35,
                    }}
                  >
                    “Small actions create big change.”
                  </p>
                  <span style={{ fontSize: '0.7rem', color: '#059669', fontWeight: 600 }}>
                    Campus Sustainability & Facilities
                  </span>
                </div>
              </div>

              {/* 4 Stat Cards */}
              {isLoadingStats ? (
                <div style={{ padding: '2rem 0', display: 'flex', justifyContent: 'center' }}>
                  <LoadingState message="Loading dashboard statistics..." />
                </div>
              ) : statsError ? (
                <ErrorState
                  title="Dashboard Unavailable"
                  message={statsError}
                  retryLabel="Refresh Metrics"
                  onRetry={loadOverviewStats}
                />
              ) : (
                <>
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
                      gap: '1.25rem',
                    }}
                  >
                    {/* Card 1: Total Complaints */}
                    <div
                      style={{
                        backgroundColor: '#ffffff',
                        borderRadius: '12px',
                        padding: '1.25rem 1.5rem',
                        border: '1px solid #e2e8f0',
                        boxShadow: '0 1px 3px rgba(0, 0, 0, 0.04)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '0.85rem',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <span style={{ fontSize: '0.85rem', fontWeight: 600, color: '#64748b' }}>
                          Total Complaints
                        </span>
                        <div
                          style={{
                            width: '36px',
                            height: '36px',
                            borderRadius: '8px',
                            backgroundColor: '#e0e7ff',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <ClipboardListIcon size={20} color="#4338ca" />
                        </div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.75rem' }}>
                        <span style={{ fontSize: '2rem', fontWeight: 800, color: '#0f172a', lineHeight: 1 }}>
                          {statsData?.metrics.totalComplaints ?? 0}
                        </span>
                        <span
                          style={{
                            fontSize: '0.75rem',
                            fontWeight: 600,
                            color: (statsData?.metrics.totalChangePct ?? 0) >= 0 ? '#059669' : '#dc2626',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '2px',
                          }}
                        >
                          {(statsData?.metrics.totalChangePct ?? 0) >= 0 ? '↑' : '↓'}{' '}
                          {Math.abs(statsData?.metrics.totalChangePct ?? 12)}% from last month
                        </span>
                      </div>
                    </div>

                    {/* Card 2: Resolved */}
                    <div
                      style={{
                        backgroundColor: '#ffffff',
                        borderRadius: '12px',
                        padding: '1.25rem 1.5rem',
                        border: '1px solid #e2e8f0',
                        boxShadow: '0 1px 3px rgba(0, 0, 0, 0.04)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '0.85rem',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <span style={{ fontSize: '0.85rem', fontWeight: 600, color: '#64748b' }}>
                          Resolved
                        </span>
                        <div
                          style={{
                            width: '36px',
                            height: '36px',
                            borderRadius: '8px',
                            backgroundColor: '#ecfdf5',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <CheckCircleIcon size={20} color="#059669" />
                        </div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.75rem' }}>
                        <span style={{ fontSize: '2rem', fontWeight: 800, color: '#0f172a', lineHeight: 1 }}>
                          {statsData?.metrics.resolved ?? 0}
                        </span>
                        <span
                          style={{
                            fontSize: '0.75rem',
                            fontWeight: 600,
                            color: '#059669',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '2px',
                          }}
                        >
                          ↑ {Math.abs(statsData?.metrics.resolvedChangePct ?? 8)}% from last month
                        </span>
                      </div>
                    </div>

                    {/* Card 3: In Progress */}
                    <div
                      style={{
                        backgroundColor: '#ffffff',
                        borderRadius: '12px',
                        padding: '1.25rem 1.5rem',
                        border: '1px solid #e2e8f0',
                        boxShadow: '0 1px 3px rgba(0, 0, 0, 0.04)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '0.85rem',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <span style={{ fontSize: '0.85rem', fontWeight: 600, color: '#64748b' }}>
                          In Progress
                        </span>
                        <div
                          style={{
                            width: '36px',
                            height: '36px',
                            borderRadius: '8px',
                            backgroundColor: '#fffbeb',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <ClockIcon size={20} color="#d97706" />
                        </div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.75rem' }}>
                        <span style={{ fontSize: '2rem', fontWeight: 800, color: '#0f172a', lineHeight: 1 }}>
                          {statsData?.metrics.inProgress ?? 0}
                        </span>
                        <span
                          style={{
                            fontSize: '0.75rem',
                            fontWeight: 600,
                            color: '#64748b',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '2px',
                          }}
                        >
                          {(statsData?.metrics.inProgressChangePct ?? -3) >= 0 ? '↑' : '↓'}{' '}
                          {Math.abs(statsData?.metrics.inProgressChangePct ?? 3)}% from last month
                        </span>
                      </div>
                    </div>

                    {/* Card 4: Pending */}
                    <div
                      style={{
                        backgroundColor: '#ffffff',
                        borderRadius: '12px',
                        padding: '1.25rem 1.5rem',
                        border: '1px solid #e2e8f0',
                        boxShadow: '0 1px 3px rgba(0, 0, 0, 0.04)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '0.85rem',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <span style={{ fontSize: '0.85rem', fontWeight: 600, color: '#64748b' }}>
                          Pending
                        </span>
                        <div
                          style={{
                            width: '36px',
                            height: '36px',
                            borderRadius: '8px',
                            backgroundColor: '#fef2f2',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <AlertCircleIcon size={20} color="#e11d48" />
                        </div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.75rem' }}>
                        <span style={{ fontSize: '2rem', fontWeight: 800, color: '#0f172a', lineHeight: 1 }}>
                          {statsData?.metrics.pending ?? 0}
                        </span>
                        <span
                          style={{
                            fontSize: '0.75rem',
                            fontWeight: 600,
                            color: (statsData?.metrics.pending ?? 0) > 0 ? '#e11d48' : '#64748b',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '2px',
                          }}
                        >
                          {(statsData?.metrics.pendingChangePct ?? 2) >= 0 ? '↑' : '↓'}{' '}
                          {Math.abs(statsData?.metrics.pendingChangePct ?? 2)}% from last month
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Middle Row: Complaints Overview Area Chart + Status Distribution Donut Chart */}
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'minmax(0, 2fr) minmax(0, 1.2fr)',
                      gap: '1.5rem',
                    }}
                    className="admin-charts-grid"
                  >
                    {/* Complaints Overview Area Curve Chart */}
                    <div
                      style={{
                        backgroundColor: '#ffffff',
                        borderRadius: '16px',
                        padding: '1.5rem',
                        border: '1px solid #e2e8f0',
                        boxShadow: '0 1px 3px rgba(0, 0, 0, 0.04)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '1rem',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <div>
                          <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700, color: '#0f172a' }}>
                            Complaints Overview
                          </h3>
                          <span style={{ fontSize: '0.8rem', color: '#64748b' }}>
                            Report submission trends across campus
                          </span>
                        </div>

                        <select
                          value={timeRange}
                          onChange={(e) => setTimeRange(e.target.value as '30' | '7' | '90')}
                          style={{
                            padding: '0.35rem 0.75rem',
                            borderRadius: '8px',
                            border: '1px solid #cbd5e1',
                            backgroundColor: '#f8fafc',
                            fontSize: '0.8rem',
                            color: '#334155',
                            fontWeight: 500,
                            cursor: 'pointer',
                            outline: 'none',
                          }}
                        >
                          <option value="30">Last 30 days</option>
                          <option value="7">Last 7 days</option>
                          <option value="90">Last 90 days</option>
                        </select>
                      </div>

                      {/* SVG Chart */}
                      <div style={{ position: 'relative', width: '100%', height: '190px' }}>
                        <svg
                          viewBox="0 0 680 180"
                          style={{ width: '100%', height: '100%', overflow: 'visible' }}
                        >
                          <defs>
                            <linearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="0%" stopColor="#10b981" stopOpacity="0.32" />
                              <stop offset="90%" stopColor="#10b981" stopOpacity="0.01" />
                            </linearGradient>
                          </defs>

                          {/* Horizontal Grid lines */}
                          <line x1="20" y1="30" x2="660" y2="30" stroke="#f1f5f9" strokeWidth="1" strokeDasharray="4 4" />
                          <line x1="20" y1="80" x2="660" y2="80" stroke="#f1f5f9" strokeWidth="1" strokeDasharray="4 4" />
                          <line x1="20" y1="130" x2="660" y2="130" stroke="#f1f5f9" strokeWidth="1" strokeDasharray="4 4" />
                          <line x1="20" y1="160" x2="660" y2="160" stroke="#e2e8f0" strokeWidth="1" />

                          {/* Filled Area */}
                          {areaPath && (
                            <path d={areaPath} fill="url(#areaGradient)" />
                          )}

                          {/* Curve Line */}
                          {linePath && (
                            <path
                              d={linePath}
                              fill="none"
                              stroke="#10b981"
                              strokeWidth="2.75"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          )}

                          {/* Data points */}
                          {chartPoints.map((pt, idx) => (
                            <circle
                              key={idx}
                              cx={pt.x}
                              cy={pt.y}
                              r={hoveredChartPoint?.label === pt.label ? 5 : 3.5}
                              fill="#ffffff"
                              stroke="#059669"
                              strokeWidth="2"
                              style={{ cursor: 'pointer', transition: 'all 0.15s ease' }}
                              onMouseEnter={() => setHoveredChartPoint(pt)}
                              onMouseLeave={() => setHoveredChartPoint(null)}
                            />
                          ))}
                        </svg>

                        {/* Tooltip */}
                        {hoveredChartPoint && (
                          <div
                            style={{
                              position: 'absolute',
                              left: `${(hoveredChartPoint.x / 680) * 100}%`,
                              top: `${(hoveredChartPoint.y / 180) * 100}%`,
                              transform: 'translate(-50%, -120%)',
                              backgroundColor: '#0f172a',
                              color: '#ffffff',
                              padding: '0.35rem 0.65rem',
                              borderRadius: '6px',
                              fontSize: '0.75rem',
                              fontWeight: 600,
                              pointerEvents: 'none',
                              whiteSpace: 'nowrap',
                              boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.2)',
                            }}
                          >
                            {hoveredChartPoint.label}: {hoveredChartPoint.count} complaints
                          </div>
                        )}
                      </div>

                      {/* X-axis date labels */}
                      <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0 0.5rem' }}>
                        {chartPoints
                          .filter((_, idx, arr) => idx % Math.ceil(arr.length / 6) === 0 || idx === arr.length - 1)
                          .map((pt, idx) => (
                            <span key={idx} style={{ fontSize: '0.7rem', color: '#94a3b8', fontWeight: 500 }}>
                              {pt.label}
                            </span>
                          ))}
                      </div>
                    </div>

                    {/* Status Distribution Donut Chart */}
                    <div
                      style={{
                        backgroundColor: '#ffffff',
                        borderRadius: '16px',
                        padding: '1.5rem',
                        border: '1px solid #e2e8f0',
                        boxShadow: '0 1px 3px rgba(0, 0, 0, 0.04)',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        gap: '1rem',
                      }}
                    >
                      <div>
                        <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700, color: '#0f172a' }}>
                          Status Distribution
                        </h3>
                        <span style={{ fontSize: '0.8rem', color: '#64748b' }}>
                          Current active complaint lifecycle breakdown
                        </span>
                      </div>

                      {/* Donut Graphic */}
                      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', position: 'relative', height: '160px' }}>
                        <svg width="160" height="160" viewBox="0 0 160 160">
                          {/* Background Ring */}
                          <circle cx="80" cy="80" r="56" fill="transparent" stroke="#f1f5f9" strokeWidth="18" />

                          {donutData && donutData.total > 0 && (
                            <>
                              {/* Resolved Segment (Emerald) */}
                              <circle
                                cx="80"
                                cy="80"
                                r="56"
                                fill="transparent"
                                stroke="#10b981"
                                strokeWidth="18"
                                strokeDasharray={`${donutData.resolved.len} ${donutData.circ - donutData.resolved.len}`}
                                strokeDashoffset={donutData.resolved.offset}
                                strokeLinecap="round"
                                style={{ transformOrigin: 'center', transform: 'rotate(-90deg)' }}
                              />

                              {/* In Progress Segment (Amber) */}
                              <circle
                                cx="80"
                                cy="80"
                                r="56"
                                fill="transparent"
                                stroke="#f59e0b"
                                strokeWidth="18"
                                strokeDasharray={`${donutData.inProgress.len} ${donutData.circ - donutData.inProgress.len}`}
                                strokeDashoffset={donutData.inProgress.offset}
                                strokeLinecap="round"
                                style={{ transformOrigin: 'center', transform: 'rotate(-90deg)' }}
                              />

                              {/* Pending Segment (Rose) */}
                              <circle
                                cx="80"
                                cy="80"
                                r="56"
                                fill="transparent"
                                stroke="#f43f5e"
                                strokeWidth="18"
                                strokeDasharray={`${donutData.pending.len} ${donutData.circ - donutData.pending.len}`}
                                strokeDashoffset={donutData.pending.offset}
                                strokeLinecap="round"
                                style={{ transformOrigin: 'center', transform: 'rotate(-90deg)' }}
                              />
                            </>
                          )}
                        </svg>

                        {/* Center Total Count */}
                        <div
                          style={{
                            position: 'absolute',
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <span style={{ fontSize: '1.5rem', fontWeight: 800, color: '#0f172a', lineHeight: 1 }}>
                            {donutData?.total ?? 0}
                          </span>
                          <span style={{ fontSize: '0.7rem', color: '#64748b', fontWeight: 600, textTransform: 'uppercase' }}>
                            Total
                          </span>
                        </div>
                      </div>

                      {/* Legend List matching mock */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.8rem' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <span style={{ width: '10px', height: '10px', borderRadius: '50%', backgroundColor: '#10b981' }} />
                            <span style={{ color: '#334155', fontWeight: 500 }}>Resolved</span>
                          </div>
                          <span style={{ fontWeight: 600, color: '#0f172a' }}>
                            {donutData?.resolved.count ?? 0} ({donutData?.resolved.pct ?? 0}%)
                          </span>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.8rem' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <span style={{ width: '10px', height: '10px', borderRadius: '50%', backgroundColor: '#f59e0b' }} />
                            <span style={{ color: '#334155', fontWeight: 500 }}>In Progress</span>
                          </div>
                          <span style={{ fontWeight: 600, color: '#0f172a' }}>
                            {donutData?.inProgress.count ?? 0} ({donutData?.inProgress.pct ?? 0}%)
                          </span>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.8rem' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <span style={{ width: '10px', height: '10px', borderRadius: '50%', backgroundColor: '#f43f5e' }} />
                            <span style={{ color: '#334155', fontWeight: 500 }}>Pending</span>
                          </div>
                          <span style={{ fontWeight: 600, color: '#0f172a' }}>
                            {donutData?.pending.count ?? 0} ({donutData?.pending.pct ?? 0}%)
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Bottom: Recent Complaints Table */}
                  <div
                    style={{
                      backgroundColor: '#ffffff',
                      borderRadius: '16px',
                      padding: '1.5rem',
                      border: '1px solid #e2e8f0',
                      boxShadow: '0 1px 3px rgba(0, 0, 0, 0.04)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '1rem',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <div>
                        <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700, color: '#0f172a' }}>
                          Recent Complaints
                        </h3>
                        <span style={{ fontSize: '0.8rem', color: '#64748b' }}>
                          Latest submissions requiring campus administrative review
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleSelectTab('complaints')}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: '#059669',
                          fontSize: '0.85rem',
                          fontWeight: 600,
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.25rem',
                        }}
                      >
                        View all <ChevronRightIcon size={16} />
                      </button>
                    </div>

                    {/* Table */}
                    <div style={{ overflowX: 'auto' }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
                        <thead>
                          <tr style={{ borderBottom: '1px solid #f1f5f9', color: '#64748b', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                            <th style={{ padding: '0.75rem 0.5rem', fontWeight: 600 }}>#</th>
                            <th style={{ padding: '0.75rem 0.75rem', fontWeight: 600 }}>Title</th>
                            <th style={{ padding: '0.75rem 0.75rem', fontWeight: 600 }}>Location</th>
                            <th style={{ padding: '0.75rem 0.75rem', fontWeight: 600 }}>Category</th>
                            <th style={{ padding: '0.75rem 0.75rem', fontWeight: 600 }}>Status</th>
                            <th style={{ padding: '0.75rem 0.75rem', fontWeight: 600 }}>Reported On</th>
                            <th style={{ padding: '0.75rem 0.5rem', fontWeight: 600, textAlign: 'right' }}>Action</th>
                          </tr>
                        </thead>
                        <tbody>
                          {(!statsData?.recentComplaints || statsData.recentComplaints.length === 0) ? (
                            <tr>
                              <td colSpan={7} style={{ padding: '2rem 0', textAlign: 'center', color: '#94a3b8' }}>
                                No recent complaints recorded.
                              </td>
                            </tr>
                          ) : (
                            statsData.recentComplaints.slice(0, 6).map((report: AdminComplaintItem, idx: number) => {
                              const badge = getStatusBadgeStyle(report.status);
                              return (
                                <tr
                                  key={report.id || idx}
                                  style={{
                                    borderBottom: '1px solid #f8fafc',
                                    transition: 'background-color 0.15s ease',
                                  }}
                                  onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#f8fafc')}
                                  onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                                >
                                  <td style={{ padding: '0.875rem 0.5rem', color: '#94a3b8', fontFamily: 'monospace', fontSize: '0.8rem' }}>
                                    #{report.displayId || report.trackingNumber?.slice(-4) || String(idx + 1).padStart(3, '0')}
                                  </td>
                                  <td style={{ padding: '0.875rem 0.75rem', fontWeight: 600, color: '#1e293b' }}>
                                    {report.title}
                                  </td>
                                  <td style={{ padding: '0.875rem 0.75rem', color: '#475569' }}>
                                    {report.location}
                                  </td>
                                  <td style={{ padding: '0.875rem 0.75rem', color: '#475569' }}>
                                    {report.category}
                                  </td>
                                  <td style={{ padding: '0.875rem 0.75rem' }}>
                                    <span
                                      style={{
                                        display: 'inline-block',
                                        padding: '0.2rem 0.6rem',
                                        borderRadius: '9999px',
                                        fontSize: '0.725rem',
                                        fontWeight: 600,
                                        backgroundColor: badge.bg,
                                        color: badge.text,
                                      }}
                                    >
                                      {badge.label}
                                    </span>
                                  </td>
                                  <td style={{ padding: '0.875rem 0.75rem', color: '#64748b' }}>
                                    {formatRelativeTime(report.createdAt || report.reportedOn)}
                                  </td>
                                  <td style={{ padding: '0.875rem 0.5rem', textAlign: 'right' }}>
                                    <button
                                      type="button"
                                      onClick={() => handleSelectTab('complaints')}
                                      style={{
                                        background: 'none',
                                        border: '1px solid #e2e8f0',
                                        padding: '0.3rem 0.65rem',
                                        borderRadius: '6px',
                                        fontSize: '0.75rem',
                                        fontWeight: 600,
                                        color: '#334155',
                                        cursor: 'pointer',
                                      }}
                                    >
                                      Manage
                                    </button>
                                  </td>
                                </tr>
                              );
                            })
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          {/* Sub-views when other tabs are selected */}
          {activeTab === 'complaints' && (
            <ComplaintsManagement initialSearch={searchQuery} />
          )}

          {activeTab === 'users' && (
            <UsersManagement />
          )}

          {activeTab === 'categories' && (
            <CategoriesView />
          )}

          {activeTab === 'locations' && (
            <LocationsView />
          )}

          {activeTab === 'analytics' && (
            <AnalyticsView />
          )}

          {activeTab === 'notices' && (
            <NoticesManagement />
          )}

          {activeTab === 'lost-found' && (
            <LostFoundManagement />
          )}

          {activeTab === 'settings' && (
            <SettingsView />
          )}
        </main>
      </div>
    </div>
  );
}
