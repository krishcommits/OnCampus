'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { AuthGuard } from '../../../components/auth-guard';
import { AppShell } from '../../../components/shell/app-shell';
import { reportApi } from '../../../lib/report-client';
import { taxonomyApi, locationsApi } from '../../../lib/api-client';
import { mediaApi } from '../../../lib/taxonomy-client';
import {
  CheckCircleIcon,
  AlertCircleIcon,
  UploadIcon,
  ChevronDownIcon,
} from '../../../components/ui/icons';

interface CategoryOption {
  id: string;
  name: string;
  description: string | null;
}

interface PriorityOption {
  id: string;
  code: string;
  name: string;
}

interface BuildingOption {
  id: string;
  name: string;
  code: string | null;
}

interface FloorOption {
  id: string;
  name: string;
  floor_number: number;
}

interface RoomOption {
  id: string;
  name: string;
  room_number: string | null;
}

export default function NewReportPage() {
  // Reference data state
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [priorities, setPriorities] = useState<PriorityOption[]>([]);
  const [buildings, setBuildings] = useState<BuildingOption[]>([]);
  const [floors, setFloors] = useState<FloorOption[]>([]);
  const [rooms, setRooms] = useState<RoomOption[]>([]);

  // Selection states
  const [selectedCampusId, setSelectedCampusId] = useState('');
  const [selectedBuildingId, setSelectedBuildingId] = useState('');
  const [selectedFloorId, setSelectedFloorId] = useState('');
  const [selectedRoomId, setSelectedRoomId] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState('');
  const [selectedPriorityId, setSelectedPriorityId] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  // Form execution state
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submittedReport, setSubmittedReport] = useState<{
    id: string;
    trackingNumber: string;
    title: string;
    status: string;
  } | null>(null);

  // Load initial reference data
  useEffect(() => {
    async function loadData() {
      try {
        const [catRes, priRes, campRes] = await Promise.all([
          taxonomyApi.getCategories().catch(() => ({ data: [] })),
          taxonomyApi.getPriorities().catch(() => ({ data: [] })),
          locationsApi.getCampuses().catch(() => ({ data: [] })),
        ]);

        setCategories(catRes.data || []);
        if (catRes.data?.length > 0) setSelectedCategoryId(catRes.data[0].id);

        setPriorities(priRes.data || []);
        const defaultPri = priRes.data?.find((p) => p.code === 'MEDIUM') || priRes.data?.[0];
        if (defaultPri) setSelectedPriorityId(defaultPri.id);

        if (campRes.data?.length > 0) {
          const campId = campRes.data[0].id;
          setSelectedCampusId(campId);
          // Load buildings for primary campus
          const bldRes = await locationsApi.getBuildings(campId).catch(() => ({ data: [] }));
          setBuildings(bldRes.data || []);
          if (bldRes.data?.length > 0) {
            setSelectedBuildingId(bldRes.data[0].id);
            const flrRes = await locationsApi.getFloors(bldRes.data[0].id).catch(() => ({ data: [] }));
            setFloors(flrRes.data || []);
            if (flrRes.data?.length > 0) {
              setSelectedFloorId(flrRes.data[0].id);
              const rmRes = await locationsApi.getRooms(flrRes.data[0].id).catch(() => ({ data: [] }));
              setRooms(rmRes.data || []);
              if (rmRes.data?.length > 0) setSelectedRoomId(rmRes.data[0].id);
            }
          }
        }
      } catch (err) {
        console.warn('Reference taxonomy load warning:', err);
      }
    }
    loadData();
  }, []);

  // Handle building change
  const handleBuildingChange = async (buildingId: string) => {
    setSelectedBuildingId(buildingId);
    setSelectedFloorId('');
    setSelectedRoomId('');
    setFloors([]);
    setRooms([]);
    if (!buildingId) return;

    try {
      const flrRes = await locationsApi.getFloors(buildingId);
      setFloors(flrRes.data || []);
      if (flrRes.data?.length > 0) {
        setSelectedFloorId(flrRes.data[0].id);
        const rmRes = await locationsApi.getRooms(flrRes.data[0].id);
        setRooms(rmRes.data || []);
        if (rmRes.data?.length > 0) setSelectedRoomId(rmRes.data[0].id);
      }
    } catch (err) {
      console.warn('Floor fetch error:', err);
    }
  };

  // Handle floor change
  const handleFloorChange = async (floorId: string) => {
    setSelectedFloorId(floorId);
    setSelectedRoomId('');
    setRooms([]);
    if (!floorId) return;

    try {
      const rmRes = await locationsApi.getRooms(floorId);
      setRooms(rmRes.data || []);
      if (rmRes.data?.length > 0) setSelectedRoomId(rmRes.data[0].id);
    } catch (err) {
      console.warn('Room fetch error:', err);
    }
  };

  // Handle image upload selection
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setErrorMessage('Please upload a valid image file (JPEG, PNG, or WebP).');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setErrorMessage('Image size exceeds 5MB limit.');
      return;
    }

    setErrorMessage(null);
    setImageFile(file);
    const reader = new FileReader();
    reader.onload = () => setImagePreview(reader.result as string);
    reader.readAsDataURL(file);
  };

  // Handle submit report
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const trimmedTitle = title.trim();
    if (trimmedTitle.length < 3) {
      setErrorMessage('Title must be at least 3 characters long.');
      return;
    }

    const trimmedDesc = description.trim();
    if (trimmedDesc.length < 10) {
      setErrorMessage('Description must be at least 10 characters long.');
      return;
    }

    if (!selectedCategoryId) {
      setErrorMessage('Please select a complaint category.');
      return;
    }

    if (!selectedPriorityId) {
      setErrorMessage('Please select a priority level.');
      return;
    }

    if (!selectedCampusId || !selectedBuildingId || !selectedFloorId || !selectedRoomId) {
      setErrorMessage('Please select a valid campus location (Building, Floor, and Area).');
      return;
    }

    setIsSubmitting(true);
    const idempotencyKey = typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `idemp_${Date.now()}`;

    try {
      let mediaIds: string[] | undefined = undefined;
      if (imageFile) {
        const uploaded = await mediaApi.uploadMedia(imageFile);
        if (uploaded?.mediaId) {
          mediaIds = [uploaded.mediaId];
        }
      }

      const res = await reportApi.createReport(
        {
          title: trimmedTitle,
          description: trimmedDesc,
          categoryId: selectedCategoryId,
          priorityId: selectedPriorityId,
          campusId: selectedCampusId,
          buildingId: selectedBuildingId,
          floorId: selectedFloorId,
          roomAreaId: selectedRoomId,
          mediaIds,
        },
        idempotencyKey,
      );

      setSubmittedReport({
        id: res.data.id,
        trackingNumber: res.data.trackingNumber,
        title: res.data.title,
        status: res.data.currentStatus,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to submit report. Please try again.';
      setErrorMessage(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthGuard>
      <AppShell cardCanvas={false}>
        <div
          style={{
            maxWidth: '760px',
            margin: '1.5rem auto 3rem auto',
            width: '100%',
            display: 'flex',
            flexDirection: 'column',
            gap: '1.5rem',
            padding: '0 1rem',
          }}
        >
          {submittedReport ? (
            /* Success confirmation view */
            <div
              style={{
                backgroundColor: '#ffffff',
                border: '1px solid #e5e7eb',
                borderRadius: '1.25rem',
                padding: '2.5rem 2rem',
                textAlign: 'center',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '1.25rem',
                boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)',
              }}
            >
              <div
                style={{
                  width: '56px',
                  height: '56px',
                  borderRadius: '50%',
                  backgroundColor: '#ecfdf5',
                  color: '#10b981',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <CheckCircleIcon size={32} />
              </div>

              <div>
                <span
                  style={{
                    display: 'inline-block',
                    padding: '0.25rem 0.75rem',
                    borderRadius: '9999px',
                    backgroundColor: '#ecfdf5',
                    color: '#059669',
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    letterSpacing: '0.05em',
                    textTransform: 'uppercase',
                    marginBottom: '0.5rem',
                  }}
                >
                  Submitted Successfully
                </span>
                <h1
                  style={{
                    fontSize: '1.5rem',
                    fontWeight: 800,
                    color: '#111827',
                    letterSpacing: '-0.02em',
                    margin: 0,
                  }}
                >
                  Complaint Registered
                </h1>
                <p style={{ color: '#6b7280', fontSize: '0.9375rem', marginTop: '0.5rem' }}>
                  Your issue has been logged and assigned a tracking ID. Facilities & maintenance teams have been notified.
                </p>
              </div>

              {/* Tracking ID capsule */}
              <div
                style={{
                  backgroundColor: '#f9fafb',
                  border: '1px solid #e5e7eb',
                  borderRadius: '0.75rem',
                  padding: '1rem 1.5rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.25rem',
                  width: '100%',
                  maxWidth: '360px',
                }}
              >
                <span style={{ fontSize: '0.75rem', color: '#6b7280', textTransform: 'uppercase', fontWeight: 600 }}>
                  Tracking Number
                </span>
                <span style={{ fontSize: '1.25rem', fontWeight: 800, color: '#111827', letterSpacing: '0.02em' }}>
                  {submittedReport.trackingNumber}
                </span>
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', justifyContent: 'center', marginTop: '0.5rem' }}>
                <Link href="/reports" style={{ textDecoration: 'none' }}>
                  <button
                    style={{
                      padding: '0.625rem 1.25rem',
                      backgroundColor: '#111827',
                      color: '#ffffff',
                      borderRadius: '9999px',
                      fontSize: '0.875rem',
                      fontWeight: 600,
                      border: 'none',
                      cursor: 'pointer',
                    }}
                  >
                    View in My Complaints
                  </button>
                </Link>

                <button
                  onClick={() => {
                    setSubmittedReport(null);
                    setTitle('');
                    setDescription('');
                    setImageFile(null);
                    setImagePreview(null);
                  }}
                  style={{
                    padding: '0.625rem 1.25rem',
                    backgroundColor: '#ffffff',
                    color: '#374151',
                    borderRadius: '9999px',
                    fontSize: '0.875rem',
                    fontWeight: 600,
                    border: '1px solid #d1d5db',
                    cursor: 'pointer',
                  }}
                >
                  Submit Another Report
                </button>

                <Link href="/dashboard" style={{ textDecoration: 'none' }}>
                  <button
                    style={{
                      padding: '0.625rem 1.25rem',
                      backgroundColor: 'transparent',
                      color: '#4b5563',
                      borderRadius: '9999px',
                      fontSize: '0.875rem',
                      fontWeight: 500,
                      border: 'none',
                      cursor: 'pointer',
                    }}
                  >
                    Return to Dashboard →
                  </button>
                </Link>
              </div>
            </div>
          ) : (
            /* Issue Report Form */
            <div
              style={{
                backgroundColor: '#ffffff',
                border: '1px solid #e5e7eb',
                borderRadius: '1.25rem',
                padding: '2rem',
                boxShadow: '0 4px 6px -1px rgba(0,0,0,0.03)',
                display: 'flex',
                flexDirection: 'column',
                gap: '1.5rem',
              }}
            >
              <div>
                <Link
                  href="/dashboard"
                  style={{
                    fontSize: '0.8125rem',
                    color: '#6b7280',
                    textDecoration: 'none',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.25rem',
                    marginBottom: '0.75rem',
                  }}
                >
                  ← Back to Dashboard
                </Link>
                <h1
                  style={{
                    fontSize: '1.5rem',
                    fontWeight: 800,
                    color: '#111827',
                    letterSpacing: '-0.02em',
                    margin: 0,
                  }}
                >
                  Report a Campus Issue
                </h1>
                <p style={{ fontSize: '0.875rem', color: '#6b7280', marginTop: '0.25rem' }}>
                  Provide details and location so our campus maintenance teams can investigate and resolve the problem.
                </p>
              </div>

              {errorMessage && (
                <div
                  style={{
                    padding: '0.875rem 1rem',
                    borderRadius: '0.75rem',
                    backgroundColor: '#fef2f2',
                    border: '1px solid #fecaca',
                    color: '#b91c1c',
                    fontSize: '0.875rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                  }}
                >
                  <AlertCircleIcon size={18} />
                  <span>{errorMessage}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                {/* Issue Title */}
                <div>
                  <label
                    htmlFor="report-title"
                    style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, color: '#374151', marginBottom: '0.375rem' }}
                  >
                    Issue Title <span style={{ color: '#ef4444' }}>*</span>
                  </label>
                  <input
                    id="report-title"
                    type="text"
                    required
                    placeholder="e.g. Wi-Fi dropping frequently in Room 204"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    maxLength={200}
                    style={{
                      width: '100%',
                      padding: '0.75rem 1rem',
                      borderRadius: '0.75rem',
                      border: '1px solid #d1d5db',
                      fontSize: '0.9375rem',
                      outline: 'none',
                      backgroundColor: '#f9fafb',
                      transition: 'border-color 0.15s ease',
                    }}
                    onFocus={(e) => (e.currentTarget.style.borderColor = '#10b981')}
                    onBlur={(e) => (e.currentTarget.style.borderColor = '#d1d5db')}
                  />
                </div>

                {/* Category & Priority Grid */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem' }}>
                  {/* Category */}
                  <div>
                    <label
                      htmlFor="report-category"
                      style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, color: '#374151', marginBottom: '0.375rem' }}
                    >
                      Category <span style={{ color: '#ef4444' }}>*</span>
                    </label>
                    <div style={{ position: 'relative' }}>
                      <select
                        id="report-category"
                        value={selectedCategoryId}
                        onChange={(e) => setSelectedCategoryId(e.target.value)}
                        required
                        style={{
                          width: '100%',
                          padding: '0.75rem 2rem 0.75rem 1rem',
                          borderRadius: '0.75rem',
                          border: '1px solid #d1d5db',
                          fontSize: '0.9375rem',
                          outline: 'none',
                          backgroundColor: '#f9fafb',
                          appearance: 'none',
                        }}
                      >
                        {categories.map((cat) => (
                          <option key={cat.id} value={cat.id}>
                            {cat.name}
                          </option>
                        ))}
                      </select>
                      <div
                        style={{
                          position: 'absolute',
                          right: '0.75rem',
                          top: '50%',
                          transform: 'translateY(-50%)',
                          pointerEvents: 'none',
                          color: '#9ca3af',
                        }}
                      >
                        <ChevronDownIcon size={16} />
                      </div>
                    </div>
                  </div>

                  {/* Priority */}
                  <div>
                    <label
                      htmlFor="report-priority"
                      style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, color: '#374151', marginBottom: '0.375rem' }}
                    >
                      Priority Level
                    </label>
                    <div style={{ position: 'relative' }}>
                      <select
                        id="report-priority"
                        value={selectedPriorityId}
                        onChange={(e) => setSelectedPriorityId(e.target.value)}
                        style={{
                          width: '100%',
                          padding: '0.75rem 2rem 0.75rem 1rem',
                          borderRadius: '0.75rem',
                          border: '1px solid #d1d5db',
                          fontSize: '0.9375rem',
                          outline: 'none',
                          backgroundColor: '#f9fafb',
                          appearance: 'none',
                        }}
                      >
                        {priorities.map((pri) => (
                          <option key={pri.id} value={pri.id}>
                            {pri.name}
                          </option>
                        ))}
                      </select>
                      <div
                        style={{
                          position: 'absolute',
                          right: '0.75rem',
                          top: '50%',
                          transform: 'translateY(-50%)',
                          pointerEvents: 'none',
                          color: '#9ca3af',
                        }}
                      >
                        <ChevronDownIcon size={16} />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Campus Location Selection */}
                <div
                  style={{
                    padding: '1rem',
                    borderRadius: '0.75rem',
                    backgroundColor: '#f9fafb',
                    border: '1px solid #e5e7eb',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.75rem',
                  }}
                >
                  <span style={{ fontSize: '0.875rem', fontWeight: 700, color: '#374151' }}>
                    Location Details <span style={{ color: '#ef4444' }}>*</span>
                  </span>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.75rem' }}>
                    {/* Building */}
                    <div>
                      <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: '#6b7280', marginBottom: '0.25rem' }}>
                        Building / Block
                      </label>
                      <select
                        value={selectedBuildingId}
                        onChange={(e) => handleBuildingChange(e.target.value)}
                        required
                        style={{
                          width: '100%',
                          padding: '0.625rem 0.75rem',
                          borderRadius: '0.5rem',
                          border: '1px solid #d1d5db',
                          fontSize: '0.875rem',
                          backgroundColor: '#ffffff',
                          outline: 'none',
                        }}
                      >
                        {buildings.map((b) => (
                          <option key={b.id} value={b.id}>
                            {b.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Floor */}
                    <div>
                      <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: '#6b7280', marginBottom: '0.25rem' }}>
                        Floor
                      </label>
                      <select
                        value={selectedFloorId}
                        onChange={(e) => handleFloorChange(e.target.value)}
                        required
                        style={{
                          width: '100%',
                          padding: '0.625rem 0.75rem',
                          borderRadius: '0.5rem',
                          border: '1px solid #d1d5db',
                          fontSize: '0.875rem',
                          backgroundColor: '#ffffff',
                          outline: 'none',
                        }}
                      >
                        {floors.map((f) => (
                          <option key={f.id} value={f.id}>
                            {f.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Room / Specific Area */}
                    <div>
                      <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: '#6b7280', marginBottom: '0.25rem' }}>
                        Room / Specific Area
                      </label>
                      <select
                        value={selectedRoomId}
                        onChange={(e) => setSelectedRoomId(e.target.value)}
                        required
                        style={{
                          width: '100%',
                          padding: '0.625rem 0.75rem',
                          borderRadius: '0.5rem',
                          border: '1px solid #d1d5db',
                          fontSize: '0.875rem',
                          backgroundColor: '#ffffff',
                          outline: 'none',
                        }}
                      >
                        {rooms.map((r) => (
                          <option key={r.id} value={r.id}>
                            {r.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                {/* Detailed Description */}
                <div>
                  <label
                    htmlFor="report-desc"
                    style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, color: '#374151', marginBottom: '0.375rem' }}
                  >
                    Detailed Explanation <span style={{ color: '#ef4444' }}>*</span>
                  </label>
                  <textarea
                    id="report-desc"
                    rows={4}
                    required
                    placeholder="Provide specific details (e.g. exact spot, error message, equipment condition, when it started)..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    maxLength={5000}
                    style={{
                      width: '100%',
                      padding: '0.75rem 1rem',
                      borderRadius: '0.75rem',
                      border: '1px solid #d1d5db',
                      fontSize: '0.9375rem',
                      outline: 'none',
                      backgroundColor: '#f9fafb',
                      resize: 'vertical',
                    }}
                    onFocus={(e) => (e.currentTarget.style.borderColor = '#10b981')}
                    onBlur={(e) => (e.currentTarget.style.borderColor = '#d1d5db')}
                  />
                  <span style={{ fontSize: '0.75rem', color: '#9ca3af', display: 'block', marginTop: '0.25rem', textAlign: 'right' }}>
                    {description.length} / 5000 characters
                  </span>
                </div>

                {/* Photo / Evidence Upload */}
                <div>
                  <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, color: '#374151', marginBottom: '0.375rem' }}>
                    Photo / Evidence (Optional)
                  </label>
                  <div
                    style={{
                      border: '2px dashed #d1d5db',
                      borderRadius: '0.75rem',
                      padding: '1.25rem',
                      textAlign: 'center',
                      backgroundColor: '#f9fafb',
                      cursor: 'pointer',
                      position: 'relative',
                    }}
                    onClick={() => document.getElementById('report-photo-input')?.click()}
                  >
                    <input
                      id="report-photo-input"
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      style={{ display: 'none' }}
                      onChange={handleFileChange}
                    />
                    {imagePreview ? (
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem' }}>
                        <img
                          src={imagePreview}
                          alt="Attachment preview"
                          style={{ maxHeight: '140px', maxWidth: '100%', borderRadius: '0.5rem', objectFit: 'contain' }}
                        />
                        <span style={{ fontSize: '0.75rem', color: '#4b5563', fontWeight: 500 }}>
                          {imageFile?.name} (Click to replace)
                        </span>
                      </div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.375rem' }}>
                        <div
                          style={{
                            width: '36px',
                            height: '36px',
                            borderRadius: '50%',
                            backgroundColor: '#e5e7eb',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: '#4b5563',
                          }}
                        >
                          <UploadIcon size={18} />
                        </div>
                        <span style={{ fontSize: '0.875rem', fontWeight: 600, color: '#374151' }}>
                          Upload image of the problem
                        </span>
                        <span style={{ fontSize: '0.75rem', color: '#9ca3af' }}>
                          PNG, JPG, or WEBP up to 5MB
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Submit button */}
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.5rem' }}>
                  <Link href="/dashboard" style={{ textDecoration: 'none' }}>
                    <button
                      type="button"
                      disabled={isSubmitting}
                      style={{
                        padding: '0.75rem 1.25rem',
                        borderRadius: '9999px',
                        border: '1px solid #d1d5db',
                        backgroundColor: '#ffffff',
                        color: '#374151',
                        fontSize: '0.9375rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      Cancel
                    </button>
                  </Link>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    style={{
                      padding: '0.75rem 1.75rem',
                      borderRadius: '9999px',
                      border: 'none',
                      backgroundColor: '#111827',
                      color: '#ffffff',
                      fontSize: '0.9375rem',
                      fontWeight: 600,
                      cursor: isSubmitting ? 'not-allowed' : 'pointer',
                      opacity: isSubmitting ? 0.7 : 1,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.5rem',
                    }}
                  >
                    {isSubmitting ? 'Submitting Report...' : 'Submit Report →'}
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      </AppShell>
    </AuthGuard>
  );
}
