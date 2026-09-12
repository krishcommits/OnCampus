'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { AppShell } from '../../components/shell/app-shell';
import { BrandLogo } from '../../components/brand/brand-logo';
import { ThemeToggle } from '../../components/shell/theme-toggle';
import { useTheme } from '../../context/theme-context';
import {
  Button,
  IconButton,
  Input,
  Textarea,
  Select,
  Checkbox,
  RadioGroup,
  Card,
  GlassSurface,
  Badge,
  Divider,
  Avatar,
  Spinner,
  Skeleton,
  LoadingState,
  EmptyState,
  ErrorState,
} from '../../components/ui';
import {
  AlertCircleIcon,
  FileTextIcon,
  ArrowRightIcon,
  SearchIcon,
  SparklesIcon,
  ClipboardListIcon,
} from '../../components/ui/icons';

export default function DesignSystemShowcase() {
  const { theme, resolvedTheme } = useTheme();
  const [selectedRadio, setSelectedRadio] = useState('option-1');
  const [checkboxChecked, setCheckboxChecked] = useState(true);
  const [inputValue, setInputValue] = useState('');
  const [textareaValue, setTextareaValue] = useState(
    'The water fountain on the 2nd floor of Baker Hall is leaking onto the corridor floor.',
  );
  const [buttonLoading, setButtonLoading] = useState(false);

  return (
    <AppShell unreadAlertsCount={2}>
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '3rem',
          maxWidth: '1100px',
          margin: '0 auto',
        }}
      >
        {/* Header Hero */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <Badge variant="ASSIGNED" showIcon>
              Phase 6A Design System Checkpoint
            </Badge>
            <Badge variant="STUDENT_CONFIRMED">Approved Visual Spec</Badge>
          </div>
          <h1 className="text-display-hero" style={{ color: 'var(--text-primary)' }}>
            Design System Showcase
          </h1>
          <p
            className="text-body-primary"
            style={{ color: 'var(--text-secondary)', maxWidth: '680px' }}
          >
            Authoritative token library, accessible UI primitives, glass materials, and responsive
            application shell for the OnCampus platform.
          </p>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginTop: '0.5rem' }}>
            <ThemeToggle variant="pill" />
            <span style={{ fontSize: '0.8125rem', color: 'var(--text-muted)' }}>
              Active mode: <strong>{theme}</strong> (Resolved: <strong>{resolvedTheme}</strong>)
            </span>
          </div>
        </div>

        <Divider />

        {/* Section 1: Brand Mark & Logo */}
        <section style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div>
            <span className="text-overline" style={{ color: 'var(--brand-primary)' }}>
              Section 1
            </span>
            <h2 className="text-section-heading" style={{ color: 'var(--text-primary)' }}>
              Authoritative Brand Logo
            </h2>
            <p className="text-body-secondary" style={{ color: 'var(--text-secondary)' }}>
              Source of Truth: <code>packages/frontend/public/brand/oncampus-logo.png</code>.
              Preserves exact artwork and geometry across sizes.
            </p>
          </div>

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              gap: '2rem',
              padding: '1.5rem',
              backgroundColor: 'var(--bg-surface-card)',
              borderRadius: 'var(--radius-lg)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '0.5rem',
              }}
            >
              <BrandLogo size="xl" showText={false} />
              <span className="text-code" style={{ color: 'var(--text-muted)' }}>
                64px (XL)
              </span>
            </div>
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '0.5rem',
              }}
            >
              <BrandLogo size="lg" showText={false} />
              <span className="text-code" style={{ color: 'var(--text-muted)' }}>
                44px (LG)
              </span>
            </div>
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '0.5rem',
              }}
            >
              <BrandLogo size="md" showText={false} />
              <span className="text-code" style={{ color: 'var(--text-muted)' }}>
                32px (MD)
              </span>
            </div>
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '0.5rem',
              }}
            >
              <BrandLogo size="sm" showText={false} />
              <span className="text-code" style={{ color: 'var(--text-muted)' }}>
                24px (SM)
              </span>
            </div>
            <Divider orientation="vertical" style={{ height: '60px' }} />
            <BrandLogo size="lg" showText={true} />
          </div>
        </section>

        {/* Section 2: Typography Scale */}
        <section style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div>
            <span className="text-overline" style={{ color: 'var(--brand-primary)' }}>
              Section 2
            </span>
            <h2 className="text-section-heading" style={{ color: 'var(--text-primary)' }}>
              Typography Hierarchy
            </h2>
            <p className="text-body-secondary" style={{ color: 'var(--text-secondary)' }}>
              Strict typographic scale defined in <code>docs/ui-ux-design.md</code>.
            </p>
          </div>

          <Card padding="md" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'baseline',
                flexWrap: 'wrap',
              }}
            >
              <span className="text-display-hero">Display Hero — 44px / Bold</span>
              <span className="text-code" style={{ color: 'var(--text-muted)' }}>
                2.75rem (700)
              </span>
            </div>
            <Divider />
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'baseline',
                flexWrap: 'wrap',
              }}
            >
              <span className="text-page-title">Page Title — 32px / SemiBold</span>
              <span className="text-code" style={{ color: 'var(--text-muted)' }}>
                2.00rem (600)
              </span>
            </div>
            <Divider />
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'baseline',
                flexWrap: 'wrap',
              }}
            >
              <span className="text-section-heading">Section Heading — 24px / SemiBold</span>
              <span className="text-code" style={{ color: 'var(--text-muted)' }}>
                1.50rem (600)
              </span>
            </div>
            <Divider />
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'baseline',
                flexWrap: 'wrap',
              }}
            >
              <span className="text-subheading">Subheading / Card Title — 18px / Medium</span>
              <span className="text-code" style={{ color: 'var(--text-muted)' }}>
                1.125rem (500)
              </span>
            </div>
            <Divider />
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'baseline',
                flexWrap: 'wrap',
              }}
            >
              <span className="text-body-primary">
                Body Primary — 15px / Regular. Facility report descriptions and forms.
              </span>
              <span className="text-code" style={{ color: 'var(--text-muted)' }}>
                0.9375rem (400)
              </span>
            </div>
            <Divider />
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'baseline',
                flexWrap: 'wrap',
              }}
            >
              <span className="text-body-secondary">
                Body Secondary — 13px / Regular. Metadata, timestamps, and captions.
              </span>
              <span className="text-code" style={{ color: 'var(--text-muted)' }}>
                0.8125rem (400)
              </span>
            </div>
            <Divider />
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'baseline',
                flexWrap: 'wrap',
              }}
            >
              <span className="text-overline">Overline Micro — 11px / Medium Uppercase</span>
              <span className="text-code" style={{ color: 'var(--text-muted)' }}>
                0.6875rem (500)
              </span>
            </div>
            <Divider />
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'baseline',
                flexWrap: 'wrap',
              }}
            >
              <span className="text-numeric">1,248 Active Reports</span>
              <span className="text-code" style={{ color: 'var(--text-muted)' }}>
                1.75rem (700)
              </span>
            </div>
            <Divider />
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'baseline',
                flexWrap: 'wrap',
              }}
            >
              <span className="text-code">REP-2026-ENG-4912</span>
              <span className="text-code" style={{ color: 'var(--text-muted)' }}>
                0.8125rem (Mono)
              </span>
            </div>
          </Card>
        </section>

        {/* Section 3: Action Buttons */}
        <section style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div>
            <span className="text-overline" style={{ color: 'var(--brand-primary)' }}>
              Section 3
            </span>
            <h2 className="text-section-heading" style={{ color: 'var(--text-primary)' }}>
              Action Controls & Buttons
            </h2>
            <p className="text-body-secondary" style={{ color: 'var(--text-secondary)' }}>
              Primary Solid, Secondary Glass, Ghost, Emergency SOS, and Outline variants with
              keyboard focus and touch compliance.
            </p>
          </div>

          <Card padding="md" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '1rem' }}>
              <Button variant="primary">Primary Action</Button>
              <Button variant="secondary">Secondary Glass</Button>
              <Button variant="outline">Outline</Button>
              <Button variant="ghost">Ghost Button</Button>
              <Button variant="emergency" leftIcon={<AlertCircleIcon size={16} />}>
                Emergency SOS
              </Button>
            </div>

            <Divider />

            {/* Sizes */}
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '1rem' }}>
              <Button variant="primary" size="sm">
                Small (36px)
              </Button>
              <Button variant="primary" size="md">
                Medium (44px)
              </Button>
              <Button variant="primary" size="lg">
                Large (52px)
              </Button>
            </div>

            <Divider />

            {/* States & Icons */}
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '1rem' }}>
              <Button
                variant="primary"
                isLoading={buttonLoading}
                onClick={() => {
                  setButtonLoading(true);
                  setTimeout(() => setButtonLoading(false), 2000);
                }}
              >
                {buttonLoading ? 'Submitting...' : 'Click for Loading State'}
              </Button>
              <Button variant="primary" disabled>
                Disabled State
              </Button>
              <Button variant="secondary" leftIcon={<FileTextIcon size={16} />}>
                With Left Icon
              </Button>
              <Button variant="outline" rightIcon={<ArrowRightIcon size={16} />}>
                With Right Icon
              </Button>
              <IconButton variant="glass" aria-label="Search items" title="Search">
                <SearchIcon size={18} />
              </IconButton>
              <IconButton variant="ghost" aria-label="Bookmark report" title="Bookmark">
                <SparklesIcon size={18} />
              </IconButton>
            </div>
          </Card>
        </section>

        {/* Section 4: Status Badges */}
        <section style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div>
            <span className="text-overline" style={{ color: 'var(--brand-primary)' }}>
              Section 4
            </span>
            <h2 className="text-section-heading" style={{ color: 'var(--text-primary)' }}>
              Status & Priority Badges
            </h2>
            <p className="text-body-secondary" style={{ color: 'var(--text-secondary)' }}>
              Status is always communicated via unambiguous textual labels first, with optional
              reinforcing icons.
            </p>
          </div>

          <Card padding="md" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <div>
              <h4 className="text-subheading" style={{ marginBottom: '0.75rem' }}>
                Report Lifecycle States
              </h4>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
                <Badge variant="SUBMITTED" showIcon />
                <Badge variant="ACKNOWLEDGED" showIcon />
                <Badge variant="ASSIGNED" showIcon />
                <Badge variant="IN_PROGRESS" showIcon />
                <Badge variant="RESOLVED" showIcon />
                <Badge variant="STUDENT_CONFIRMED" showIcon />
                <Badge variant="CLOSED_STUDENT" showIcon />
                <Badge variant="CLOSED_AUTO" showIcon />
              </div>
            </div>

            <Divider />

            <div>
              <h4 className="text-subheading" style={{ marginBottom: '0.75rem' }}>
                Issue Priority Ranks
              </h4>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
                <Badge variant="LOW" showIcon />
                <Badge variant="MEDIUM" showIcon />
                <Badge variant="HIGH" showIcon />
                <Badge variant="CRITICAL" showIcon />
              </div>
            </div>

            <Divider />

            <div>
              <h4 className="text-subheading" style={{ marginBottom: '0.75rem' }}>
                Text-Only (Dense Table Mode)
              </h4>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
                <Badge variant="SUBMITTED" />
                <Badge variant="IN_PROGRESS" />
                <Badge variant="RESOLVED" />
                <Badge variant="CRITICAL" />
              </div>
            </div>
          </Card>
        </section>

        {/* Section 5: Form Controls */}
        <section style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div>
            <span className="text-overline" style={{ color: 'var(--brand-primary)' }}>
              Section 5
            </span>
            <h2 className="text-section-heading" style={{ color: 'var(--text-primary)' }}>
              Form Controls & Inputs
            </h2>
            <p className="text-body-secondary" style={{ color: 'var(--text-secondary)' }}>
              Accessible form primitives with inline validation, helper texts, and clear focus
              styling.
            </p>
          </div>

          <Card
            padding="md"
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
              gap: '1.5rem',
            }}
          >
            <Input
              label="Report Title"
              placeholder="e.g. Water leak in Science Hall 204"
              helperText="Provide a clear, brief summary of the issue."
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              required
            />

            <Input
              label="Validated Input (Error Example)"
              placeholder="user@institution.edu"
              value="invalid-email@"
              error="Please provide a valid institutional email address."
              required
            />

            <Select
              label="Issue Category"
              options={[
                { value: 'facilities', label: 'Facilities & Plumbing' },
                { value: 'it-network', label: 'IT & Campus Wi-Fi' },
                { value: 'electrical', label: 'Electrical & Lighting' },
                { value: 'safety', label: 'Safety & Security' },
              ]}
              helperText="Categorization assists automated server routing."
            />

            <Textarea
              label="Issue Description"
              value={textareaValue}
              maxLength={250}
              onChange={(e) => setTextareaValue(e.target.value)}
              helperText="Include relevant details for attending staff."
            />

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <label
                style={{ fontSize: '0.875rem', fontWeight: 500, color: 'var(--text-primary)' }}
              >
                Notification Preferences
              </label>
              <Checkbox
                label="Email Status Updates"
                description="Receive updates when staff acknowledge or resolve your report."
                checked={checkboxChecked}
                onChange={(e) => setCheckboxChecked(e.target.checked)}
              />
            </div>

            <RadioGroup
              name="priority-selection"
              label="Priority Selection"
              value={selectedRadio}
              onChange={setSelectedRadio}
              options={[
                {
                  value: 'option-1',
                  label: 'Standard Priority',
                  description: 'Handled during normal business hours',
                },
                {
                  value: 'option-2',
                  label: 'High Priority',
                  description: 'Directly impacting classroom operations',
                },
              ]}
            />
          </Card>
        </section>

        {/* Section 6: Glass Materials & Elevations */}
        <section style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div>
            <span className="text-overline" style={{ color: 'var(--brand-primary)' }}>
              Section 6
            </span>
            <h2 className="text-section-heading" style={{ color: 'var(--text-primary)' }}>
              Glass Layering & Materials
            </h2>
            <p className="text-body-secondary" style={{ color: 'var(--text-secondary)' }}>
              Selective glassmorphism used as a functional material for navigation, hero cards, and
              modal dialogs.
            </p>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
              gap: '1.5rem',
            }}
          >
            <GlassSurface level="nav" style={{ padding: '1.5rem' }}>
              <span className="text-overline" style={{ color: 'var(--brand-primary)' }}>
                Nav Elevation
              </span>
              <h3
                className="text-subheading"
                style={{ marginTop: '0.25rem', marginBottom: '0.5rem' }}
              >
                16px Backdrop Blur
              </h3>
              <p className="text-body-secondary" style={{ color: 'var(--text-secondary)' }}>
                Applied to sticky top headers and mobile bottom navigation bars.
              </p>
            </GlassSurface>

            <GlassSurface level="panel" interactive={true} style={{ padding: '1.5rem' }}>
              <span className="text-overline" style={{ color: 'var(--brand-primary)' }}>
                Panel Elevation
              </span>
              <h3
                className="text-subheading"
                style={{ marginTop: '0.25rem', marginBottom: '0.5rem' }}
              >
                20px Blur (Interactive)
              </h3>
              <p className="text-body-secondary" style={{ color: 'var(--text-secondary)' }}>
                Applied to hero cards, active triage modules, and floating containers. Hover for
                lift.
              </p>
            </GlassSurface>

            <GlassSurface level="modal" style={{ padding: '1.5rem' }}>
              <span className="text-overline" style={{ color: 'var(--brand-primary)' }}>
                Modal Elevation
              </span>
              <h3
                className="text-subheading"
                style={{ marginTop: '0.25rem', marginBottom: '0.5rem' }}
              >
                24px Blur & Deep Shadow
              </h3>
              <p className="text-body-secondary" style={{ color: 'var(--text-secondary)' }}>
                Applied to confirmation sheets, modal dialogs, and drawer overlays.
              </p>
            </GlassSurface>
          </div>
        </section>

        {/* Section 7: Feedback, Loading & Empty States */}
        <section style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div>
            <span className="text-overline" style={{ color: 'var(--brand-primary)' }}>
              Section 7
            </span>
            <h2 className="text-section-heading" style={{ color: 'var(--text-primary)' }}>
              Feedback & Utility States
            </h2>
            <p className="text-body-secondary" style={{ color: 'var(--text-secondary)' }}>
              Consistent feedback states, loading skeletons, and user avatars.
            </p>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
              gap: '1.5rem',
            }}
          >
            <EmptyState
              icon={<ClipboardListIcon size={36} color="var(--text-muted)" />}
              title="No Active Reports Found"
              description="You have not submitted any campus reports yet. Report a facility or IT issue to get started."
              actionLabel="Submit First Report"
              onAction={() => alert('Empty state action triggered')}
            />

            <ErrorState
              title="Unable to Load Campus Taxonomy"
              message="A network timeout occurred while fetching building hierarchies. Please check your connection."
              retryLabel="Retry Connection"
              onRetry={() => alert('Retry triggered')}
            />
          </div>

          {/* Skeletons & Avatars */}
          <Card padding="md" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <div>
              <h4 className="text-subheading" style={{ marginBottom: '0.75rem' }}>
                User Avatars
              </h4>
              <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
                <Avatar name="Sarah Connor" size="lg" status="online" />
                <Avatar name="Michael Scott" size="md" status="busy" />
                <Avatar name="John Doe" size="sm" status="offline" />
              </div>
            </div>

            <Divider />

            <div>
              <h4 className="text-subheading" style={{ marginBottom: '0.75rem' }}>
                Loading Shimmer & Spinner
              </h4>
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.5rem',
                  maxWidth: '400px',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '1rem',
                    marginBottom: '0.5rem',
                  }}
                >
                  <Spinner size="sm" />
                  <Spinner size="md" />
                  <Spinner size="lg" />
                </div>
                <Skeleton height="24px" width="60%" />
                <Skeleton height="16px" width="100%" />
                <Skeleton height="16px" width="80%" />
              </div>
            </div>

            <Divider />

            <div>
              <h4 className="text-subheading" style={{ marginBottom: '0.75rem' }}>
                Loading Container
              </h4>
              <LoadingState message="Fetching live telemetry and campus queues..." />
            </div>
          </Card>
        </section>

        {/* Section 8: Landing Page & Shell Integration Link */}
        <section
          style={{
            padding: '2rem',
            borderRadius: 'var(--radius-xl)',
            backgroundColor: 'var(--brand-subtle)',
            border: '1px solid var(--border-subtle)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '1rem',
          }}
        >
          <div>
            <h3
              className="text-section-heading"
              style={{ color: 'var(--brand-primary)', marginBottom: '0.25rem' }}
            >
              Phase 6A Foundation Ready
            </h3>
            <p className="text-body-secondary" style={{ color: 'var(--text-secondary)' }}>
              All future screens (Student, Staff, Admin, Reports) inherit these verified tokens and
              components.
            </p>
          </div>
          <Link href="/" style={{ textDecoration: 'none' }}>
            <Button variant="primary" size="md">
              Return to Landing Page
            </Button>
          </Link>
        </section>
      </div>
    </AppShell>
  );
}
