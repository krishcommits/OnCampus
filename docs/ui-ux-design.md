# OnCampus — UI/UX Design Specification

**Document Version:** 1.1.0  
**Status:** Approved Reference Specification  
**Scope:** Design System, Visual Language, Interaction Flows, Component Architecture & Multi-Role Experiences  
**Target Implementation:** Phase 6 Frontend

---

## 1. Executive Summary & Brand Identity

### 1.1 Product Vision & Core Essence
OnCampus is a high-reliability, campus-wide facility, infrastructure, and operational management platform. The user interface bridges institutional authority with consumer-grade software elegance. It rejects the archaic, form-heavy, visual clutter of traditional university portals in favor of a calm, trustworthy, and modern digital environment.

### 1.2 Brand Philosophy & Identity
- **Product Name:** `OnCampus`
- **Branding Tone:** Clean, authoritative, effortless, welcoming, and technologically refined.
- **Brand Placement Guidelines:**
  - The name and mark appear deliberately in key brand anchors: primary navigation headers, landing hero, authentication cards, and mobile launch/splash experiences.
  - The product name is **never** repetitively blasted across internal views, breadcrumbs, card headers, or sub-navigation widgets.
- **Visual Clutter Prohibition (Strict "Do Not Use" Policy):**
  - **No** campus lifestyle photographs or generic university stock images (e.g., students walking with backpacks on grass).
  - **No** decorative campus architectural illustrations or cartoonish mascots.
  - **No** AI-generated decorative artwork, glossy 3D spheres, or pseudo-futuristic isometric graphics.
  - **No** visual gimmicks that distract from operational efficiency and situational awareness.

### 1.3 Authoritative Brand Mark & Logo Rule
- **Approved Logo — Source of Truth:**
  The approved logo asset supplied by the product owner is the authoritative OnCampus brand mark. The implementation must use the approved supplied asset and must not redesign, reinterpret, regenerate, replace, or substitute the mark without explicit product-owner approval.
- **Production Asset Location:**
  `packages/frontend/public/brand/oncampus-logo.png`
- **Strict Brand Integrity Rules:**
  - **No Alternative Logo Invention:** Do not generate, invent, or substitute alternate logo concepts, ASCII diagrams, AI icons, or custom SVG glyphs in place of the approved asset.
  - **Zero Internal Typography:** The brand mark contains zero embedded text or sub-labels inside the graphic itself.
  - **Scalability & Derived Assets:** The approved supplied asset is the authoritative source artwork for product branding. It may be used at appropriate interface sizes while preserving its exact visual identity. Any future favicon, app-icon, or other derived size-specific assets must be created as controlled derivatives of the approved asset and must not introduce a different brand mark.
  - **Color Representation:** The supplied logo must be used as provided. Any future derived variants require explicit product-owner approval.

---

## 2. Overall Aesthetic & Material Philosophy

The OnCampus aesthetic rests upon seven interconnected pillars:

```
┌─────────────────────────────────────────────────────────────────────────┐
│                     ONCAMPUS AESTHETIC FOUNDATION                       │
├────────────────────┬────────────────────┬───────────────────────────────┤
│ Institutional Base │ Premium Tech Tone  │ Apple/iOS Minimal Language    │
│ Trustworthy, solid │ Crisp, responsive  │ Restrained, refined surfaces  │
├────────────────────┼────────────────────┼───────────────────────────────┤
│ Atmospheric Haze   │ Glassmorphism      │ Intentional Whitespace        │
│ Subtle blue depth  │ Selective layering │ Generous, breathing layouts   │
└────────────────────┴────────────────────┴───────────────────────────────┘
```

### 2.1 Atmospheric Depth
The background is never flat neutral gray. In Light Mode, it features a pale blue-white sky gradient with soft ambient light cones. In Dark Mode, it is anchored in deep cosmic charcoal and obsidian navy with ultra-subtle luminous blue undertones.

### 2.2 Glassmorphism as a Material, Not a Decoration
Glassmorphism is used exclusively as a **functional layering technique** to establish hierarchy, z-index depth, and modal focus.
- **Where Glass is Applied:**
  - Sticky navigation bars (header and mobile tab bar).
  - Hero action modules and high-priority container cards.
  - Modal dialogues, drawers, and overlay sheets.
  - Floating contextual action pills and dropdown popovers.
- **Where Glass is Prohibited:**
  - Dense data table rows, inputs inside forms, nested cards inside cards, and primary text bodies.

---

## 3. Color System & Theme Palettes

The color palette prioritizes accessibility (WCAG 2.1 AA compliant across all text-to-background combinations), high visual clarity, and distinct emotional signaling.

### 3.1 Primary Brand & Semantic Tokens

```
==================================================================================================
TOKEN NAME            LIGHT MODE (DEFAULT)      DARK MODE                 USAGE
==================================================================================================
--brand-primary       #2563EB (Royal Blue 600)  #3B82F6 (Blue 500)        Primary accents, active states
--brand-secondary     #1D4ED8 (Blue 700)        #60A5FA (Blue 400)        Hover states, highlights
--brand-subtle        #EFF6FF (Blue 50)         #1E293B (Slate 800)       Tinted badges, active pills
--bg-surface-canvas   #F8FAFC (Slate 50)        #0B0F19 (Deep Obsidian)   Main viewport background
--bg-surface-card     #FFFFFF (Pure White)      #111827 (Gray 900)        Standard card surfaces
--bg-surface-glass    rgba(255,255,255,0.75)    rgba(17,24,39,0.75)       Translucent glass layers
--border-subtle       rgba(226,232,240,0.8)     rgba(255,255,255,0.08)   Card borders, dividers
--border-glass        rgba(255,255,255,0.9)     rgba(255,255,255,0.15)   Glass edge highlight
--text-primary        #0F172A (Slate 900)       #F8FAFC (Slate 50)        Headings, primary body
--text-secondary      #475569 (Slate 600)       #94A3B8 (Slate 400)       Supporting text, metadata
--text-muted          #94A3B8 (Slate 400)       #64748B (Slate 500)       Placeholders, timestamps
--color-success       #16A34A (Green 600)       #22C55E (Green 500)       Resolved, confirmed states
--color-warning       #D97706 (Amber 600)       #F59E0B (Amber 500)       In-progress, pending actions
--color-danger        #DC2626 (Red 600)         #EF4444 (Red 500)         Critical priority, errors
--color-emergency     #E11D48 (Rose 600)        #F43F5E (Rose 500)        SOS / Emergency telemetry
==================================================================================================
```

### 3.2 Light Mode Palette Architecture (Default)
- **Base Canvas:** Extremely soft cool-white with radial blue haze (`radial-gradient(ellipse at top, #EEF2FF 0%, #F8FAFC 100%)`).
- **Surfaces:** Pure white cards with ultra-soft ambient occlusion (`box-shadow: 0 4px 20px -2px rgba(15, 23, 42, 0.05)`).
- **High-Contrast CTAs:** Dark slate/black buttons (`#0F172A`) paired with royal blue action buttons for strong visual priority.

### 3.3 Dark Mode Palette Architecture
- **Base Canvas:** Deep obsidian with a subtle midnight-blue ambient gradient (`radial-gradient(ellipse at top, #0F172A 0%, #080C14 100%)`).
- **Surfaces:** Dark slate translucent panels with subtle 1px luminous edge borders (`border: 1px solid rgba(255, 255, 255, 0.08)`).
- **Lighting:** Restrained ambient glow; zero blinding neon glare.

---

## 4. Typography Hierarchy

The typography system uses a clean, highly legible modern sans-serif typeface (Inter / SF Pro Display / system-ui).

```
==================================================================================================
ROLE                  SIZE / LINE-HEIGHT         WEIGHT       TRACKING      USAGE
==================================================================================================
Display Hero          44px / 52px (2.75rem)      Bold (700)   -0.03em       Landing hero headlines
Page Title            32px / 40px (2.00rem)      SemiBold(600)-0.02em       Main page / screen titles
Section Heading       24px / 32px (1.50rem)      SemiBold(600)-0.015em      Major module headers
Subheading / Card     18px / 26px (1.125rem)     Medium (500) -0.01em       Card titles, step names
Body Primary          15px / 24px (0.9375rem)    Normal (400)  0.00em       Descriptions, form labels
Body Secondary        13px / 20px (0.8125rem)    Normal (400) +0.005em      Metadata, captions, notes
Overline / Micro      11px / 16px (0.6875rem)    Medium (500) +0.05em       Status badges, tags (UPPER)
Numeric / Statistics  28px / 36px (1.75rem)      Bold (700)   -0.02em       Dashboard counter values
Code / Tracking Ref   13px / 20px (0.8125rem)    Mono (500)    0.00em       Tracking codes (e.g. REP-...)
==================================================================================================
```

---

## 5. Spacing, Elevation & Radius System

### 5.1 Spatial Scale (8-Point Rhythm)
- `space-1` (4px): Micro padding, badge inner spacing.
- `space-2` (8px): Icon-to-text spacing, input vertical padding.
- `space-3` (12px): Form field spacing, list item padding.
- `space-4` (16px): Card internal padding, button horizontal padding.
- `space-6` (24px): Card-to-card gap, section spacing.
- `space-8` (32px): Page column gutter, modal padding.
- `space-12` (48px): Page section division.
- `space-16` (64px): Hero block breathing space.

### 5.2 Radius Scale
- `radius-sm` (6px): Badges, tooltips, tags.
- `radius-md` (10px): Form inputs, select menus, buttons.
- `radius-lg` (16px): Standard content cards, dropdowns.
- `radius-xl` (24px): Prominent hero panels, modal sheets, bottom navigation bar.
- `radius-full` (9999px): Pill badges, avatar rings, floating action buttons.

### 5.3 Elevation & Glass Layering Matrix

```
==================================================================================================
LEVEL        BACKDROP BLUR    BACKGROUND OPACITY        BORDER TREATMENT        SHADOW
==================================================================================================
Base Canvas  None             100% Solid                None                    None
Card Flat    None             100% Solid                1px solid border-subtle 0 1px 3px rgba(0,0,0,0.04)
Glass Nav    16px Blur        Light: 75% | Dark: 70%    1px solid border-glass  0 4px 20px rgba(0,0,0,0.06)
Glass Panel  20px Blur        Light: 80% | Dark: 75%    1px solid border-glass  0 8px 30px rgba(0,0,0,0.08)
Modal Sheet  24px Blur        Light: 90% | Dark: 85%    1px solid border-glass  0 20px 50px rgba(0,0,0,0.18)
==================================================================================================
```

---

## 6. Core Component Design Specifications

### 6.1 Action Controls (Buttons)
- **Primary Action Button:** High-contrast solid container (Deep Navy/Black in light mode, Bright Royal Blue in dark mode), 44px min height, 16px horizontal padding, bold text, subtle hover lift (y: -1px).
- **Secondary Glass Button:** Translucent glass surface (`bg-white/60 dark:bg-gray-800/60`), 1px border, smooth background transition on hover.
- **Ghost Action Button:** Zero background, subtle hover fill, optimal for secondary actions, cancel buttons, and table row tools.
- **Emergency Action Button:** Vivid rose red solid container (`#E11D48`), white bold text, unmistakable visual weight.

### 6.2 Form Inputs & Controls
- **Text Inputs & Textareas:** 44px height (inputs), rounded `radius-md`, subtle border (`border-slate-200 dark:border-slate-700`), crisp blue focus ring (`ring-2 ring-blue-500/20`), generous placeholder styling.
- **Selects & Dropdowns:** Custom chevron indicators, clean translucent menu popovers with instant keyboard navigation.
- **Location Selector Hierarchy Widget:** Stepped selector chaining Campus $\to$ Building $\to$ Floor $\to$ Room with clear breadcrumb feedback.

### 6.3 Status Badges & Visual State Communication
Status must always be communicated with a clear textual label and must never rely on color alone. Icons may reinforce status where useful, but icons are not mandatory for every status presentation.

- **Label Priority:** Every status indicator displays an unambiguous, high-contrast textual status label (e.g., "Submitted", "Acknowledged", "Assigned", "In Progress", "Resolved", "Student Confirmed", "Closed").
- **Icon Usage:** Icons serve as optional visual reinforcements in prominent hero cards, tracking headers, and status timelines, but may be omitted in dense tables or secondary views to maintain visual clarity and prevent visual clutter.
- **Visual Badge Tokens & Styling:**

```
┌────────────────────┬───────────────────────────────────────────┬──────────────────┐
│ STATUS             │ VISUAL BADGE SPECIFICATION                │ REINFORCING ICON │
├────────────────────┼───────────────────────────────────────────┼──────────────────┤
│ SUBMITTED          │ Pale Slate (bg-slate-100 text-slate-700)   │ 🕒 Clock (opt.)  │
│ ACKNOWLEDGED       │ Soft Sky Blue (bg-sky-100 text-sky-800)   │ 👁️ Eye (opt.)    │
│ ASSIGNED           │ Soft Indigo (bg-indigo-100 text-indigo-800)│ 👤 User (opt.)   │
│ IN_PROGRESS        │ Amber / Orange (bg-amber-100 text-amber-800)│ ⚡ Zap (opt.)     │
│ RESOLVED           │ Emerald Green (bg-emerald-100 text-emerald-800)│ ✓ Check (opt.) │
│ STUDENT_CONFIRMED  │ Teal / Cyan (bg-teal-100 text-teal-800)   │ ★ Star (opt.)    │
│ CLOSED (Student)   │ Neutral Gray (bg-gray-100 text-gray-700)  │ 🔒 Lock (opt.)   │
│ CLOSED (Auto-Close)│ Muted Purple (bg-purple-100 text-purple-800)│ ⏱️ Timer (opt.)  │
└────────────────────┴───────────────────────────────────────────┴──────────────────┘
```

### 6.4 Status Timeline Component
- **Dual-Closure Distinction:**
  - **Student-Confirmed Timeline:** Displays sequential checkpoints: `RESOLVED` $\to$ `STUDENT_CONFIRMED` $\to$ `CLOSED` with student feedback notes and timestamp.
  - **System Auto-Closed Timeline:** Displays direct transition: `RESOLVED` $\to$ `CLOSED` with an explicit badge: `System Inactivity Auto-Close (7 Days)`.

---

## 7. Multi-Role Screen Layouts & User Journeys

```
               ┌──────────────────────────────────────────────┐
               │           ONCAMPUS ROLE ECOSYSTEM            │
               └──────────────────────┬───────────────────────┘
                                      │
         ┌────────────────────────────┼────────────────────────────┐
         ▼                            ▼                            ▼
┌──────────────────┐        ┌──────────────────┐        ┌──────────────────┐
│     STUDENT      │        │      STAFF       │        │      ADMIN       │
├──────────────────┤        ├──────────────────┤        ├──────────────────┤
│ • Welcoming UI   │        │ • Operational UI │        │ • Management UI  │
│ • Guided Report  │        │ • Queue triage   │        │ • Full taxonomy  │
│ • Live tracking  │        │ • Work logs      │        │ • User roles     │
│ • Confirmation   │        │ • Resolution     │        │ • Analytics      │
└──────────────────┘        └──────────────────┘        └──────────────────┘
```

### 7.1 Landing Page Experience (`/`)
1. **Glass Navigation Header:** Approved product-owner OnCampus mark, simple brand label, Sign In button, and primary "Report Issue" action.
2. **Hero Atmospheric Section:**
   - Headline: *"Report. Track. Resolve."*
   - Subtitle: *"A unified, transparent operations and facility management platform for modern university campuses."*
   - Dual Call to Action: `[ Submit a Report ]` (Primary Solid) and `[ View Campus Updates ]` (Secondary Glass).
3. **Product Preview Visual:** A high-fidelity, interactive vector mockup of the Report Tracking Timeline floating over a soft atmospheric blue light cone.
4. **Value Pillars (3-Column Layout):**
   - *Instant Routing:* Server-side routing directly to responsible facilities & IT departments.
   - *Transparent Lifecycle:* Step-by-step progress tracking with direct staff notes.
   - *Student-First Closure:* Resolutions require student confirmation before final closure.
5. **Minimal Footer:** Privacy, status link, institutional credentials, copyright.

### 7.2 Authentication Experience (`/login`, `/register`, etc.)
- **Layout:** Centered, floating glass card (`max-w-md`) over a gentle radial blue background with atmospheric haze.
- **Form Clarity:** Minimal, focused form fields with inline validation feedback and clear error states.
- **Domain Validation & Federation:**
  - Standard email/password authentication validating against institution-configured institutional email domain(s), where applicable.
  - Institutional Single Sign-On (SSO) / SAML / OAuth federation integration is designed as a configurable authentication provider where supported, with no hardcoded assumptions on specific external identity providers for MVP.

### 7.3 Student Experience
- **Dashboard:**
  - Personalized top greeting with live date.
  - Quick Metric Cards: `Active Reports (count)`, `Resolved This Month (count)`.
  - Prominent Primary Hero Card: `[ + Report a New Campus Issue ]` (48px height, instant access).
  - Recent Reports Feed: Status badges, relative timestamps, and one-tap access to full timeline.
- **Guided 5-Step Report Submission Flow:**

```
  Step 1: Location ──► Step 2: Details ──► Step 3: Media ──► Step 4: Review ──► Step 5: Submit
  [ Campus/Room ]       [ Cat/Priority ]   [ Photo/Video ]    [ Snapshot ]      [ Tracking ID ]
```

  1. *Location:* Stepped cascade: Campus $\to$ Building $\to$ Floor $\to$ Room, with optional device location verification where permitted and available.
  2. *Details:* Category grid with clear icons, Priority selector (Low, Medium, High, Critical), concise Title & Description.
  3. *Media:* Visual drag-and-drop zone with instant thumbnail previews, file size validation, and remove tools.
  4. *Review:* Immutable snapshot summary previewing exact routing and location hierarchy.
  5. *Submit:* Instant tracking number generation (`REP-...`) with seamless transition to tracking page.

- **Report Detail & Timeline Page:**
  - Header: Tracking number, copy button, status badge, priority badge.
  - Snapshot Summary: Location path, category, description, and attached verified media gallery.
  - Timeline Stream: Chronological vertical stepper with author attribution, timestamps, and public progress notes.
  - Resolution Action Bar (when `RESOLVED`):
    - `[ Confirm Resolution ]` $\to$ Prompts feedback $\to$ Transitions to `STUDENT_CONFIRMED` $\to$ `CLOSED`.
    - `[ Reopen Issue ]` $\to$ Prompts mandatory rejection reason $\to$ Transitions to `IN_PROGRESS`.

### 7.4 Staff Experience
- **Operational Dashboard:**
  - Metric Strip: `Assigned to Me`, `Department Queue (Unassigned)`, `Overdue > 48h`, `Critical Priority`.
  - Filterable Queue Table: Instant status toggles, sort by priority rank, category, and building.
  - Quick Action Drawer: Acknowledge, Assign, Start Progress, Resolve, and Add Internal/Public Progress Notes without leaving queue context.

### 7.5 Admin Experience
- **System Governance Dashboard:**
  - High-density data grid with global campus report filtering across all departments.
  - Taxonomy & Hierarchy Manager: Add/deactivate campuses, buildings, floors, rooms, categories, and default department routing rules.
  - Staff Scope & Role Management: Assign staff department scopes and assignment authority.

### 7.6 SOS / Emergency Experience & Location Telemetry
- **Prominent Distinction:** High-visibility rose/red emergency action trigger available via dedicated quick-action.
- **Safety Safeguard:** Press-and-hold (e.g., 3-second hold) or 2-step confirmation modal to prevent accidental dispatches while ensuring rapid triggering in genuine emergencies.
- **Truthful Location Telemetry States:**
  The UI must never assume that precise GPS or hardware telemetry is universally available. The emergency dispatch interface truthfully represents and communicates one of four explicit location states:
  1. **Structured Campus Location Selected:** User has designated their location via the structured hierarchy (Campus $\to$ Building $\to$ Floor $\to$ Room).
  2. **Device GPS / Telemetry Available:** Device hardware coordinates (latitude/longitude, accuracy radius) are available and user permission is granted; displayed with a live accuracy indicator.
  3. **Location Unavailable / Not Specified:** Neither structured location nor telemetry is available; UI clearly flags location as unverified and prompts for quick room/building input.
  4. **Permission Denied / Telemetry Unavailable:** Location hardware permissions were denied or unavailable; UI provides an immediate manual campus location picker without blocking emergency contact info and dispatch actions.
- **Live Dispatch Information:** Immediate, high-contrast presentation of campus security/dispatch contact phone numbers, active emergency reference ID, and dispatch status updates.

---

## 8. Navigation & Responsive Architecture

```
==================================================================================================
DEVICE CLASS          PRIMARY NAVIGATION                       SECONDARY / TOOLS
==================================================================================================
Desktop (>=1024px)    Top Glass Bar + Sidebar Navigation       Top Right: Notifications, Profile, Theme
Tablet (768px-1023px) Collapsible Side Rail + Top Glass Bar    Header Drawer for contextual filters
Mobile (<768px)       Sticky Bottom Glass Bar (5 Icons)        Top Right Avatar opens Full Sheet Menu
==================================================================================================
```

### 8.1 Mobile Bottom Navigation Bar (First-Class Native Feel)
- **Structure:** 5 navigation touch targets with 44px min touch height:
  1. `Home` (Dashboard)
  2. `My Reports` (List & Filters)
  3. `[+] Report` (Elevated center action button with royal blue fill)
  4. `Alerts` (Notifications with unread dot)
  5. `Profile` (Settings & Account)

---

## 9. Animation & Motion Design

All animations use fluid cubic-bezier curves (`cubic-bezier(0.16, 1, 0.3, 1)`) and strictly respect the `prefers-reduced-motion` accessibility standard.

- **Page Transitions:** Gentle opacity fade + subtle y-axis translation (10px $\to$ 0px, 200ms).
- **Modal & Sheet Presentation:** Spring-assisted slide-up with backdrop opacity fade (250ms).
- **Status Stepper Progression:** Luminous ring pulse and checkmark draw animation on state changes (300ms).
- **Button Micro-Interactions:** Subtle scale-down on active press (`transform: scale(0.98)`, 100ms).

---

## 10. Accessibility (a11y) & Usability Standards

1. **Color Contrast:** All body text meets WCAG AAA (7:1) or WCAG AA (4.5:1 minimum); UI borders and icon controls meet minimum 3:1 against background.
2. **Keyboard Navigation:** Full tab-order coverage with high-visibility 2px blue focus rings (`outline: 2px solid #3B82F6; outline-offset: 2px`).
3. **Screen Reader Semantics:** Semantic HTML5 (`<main>`, `<nav>`, `<header>`, `<article>`, `<dialog>`), explicit ARIA attributes on modals, live status announcements on progress changes (`aria-live="polite"`).
4. **Touch Target Sizing:** Minimum 44x44 CSS pixels for all interactive mobile controls, buttons, list triggers, and tab items.

---

## 11. Design Do's and Don'ts

```
┌──────────────────────────────────────────────┬──────────────────────────────────────────────┐
│ DO                                           │ DO NOT                                       │
├──────────────────────────────────────────────┼──────────────────────────────────────────────┤
│ ✓ Use generous whitespace and breathing room │ ✗ Cram every corner with cards and widgets   │
│ ✓ Use glassmorphism selectively on nav & hero│ ✗ Turn every form input and table into glass │
│ ✓ Always pair status colors with clear text  │ ✗ Rely on colored dots alone for report state│
│ ✓ Provide guided multi-step report creation  │ ✗ Dump a 20-field monolithic form on students│
│ ✓ Use subtle blue atmospheric background haze│ ✗ Use noisy photography or stock campus art  │
│ ✓ Make mobile bottom navigation first-class  │ ✗ Shrink the desktop dashboard into mobile   │
└──────────────────────────────────────────────┴──────────────────────────────────────────────┘
```

---

## 12. Implementation Authority

```
==================================================================================================
PHASE 6 UI IMPLEMENTATION STATUS: NOT AUTHORIZED
==================================================================================================
```
*Note: This document serves solely as the approved UI/UX Design Specification. No frontend code, styles, or components are to be modified or implemented until explicit authorization for Phase 6 is granted.*
