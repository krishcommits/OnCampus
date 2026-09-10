# OnCampus Requirements Document

## 1. MVP (Minimum Viable Product)

### 1.1 Registration and Login (Student, Staff, Admin)
- **Purpose**: Authenticate users to ensure platform security and distinct user roles.
- **Primary user**: Student, Staff, Admin
- **User flow**: User navigates to login/register -> Enters credentials -> Authenticates via backend -> Redirected to role-specific dashboard.
- **Inputs**: Email/Username, Password (plus Name, Student ID for student registration).
- **Outputs**: Auth token/session, User role.
- **Permissions**: Unauthenticated users.
- **Validation requirements**: Valid institution email domain (if applicable), strong password, required fields.
- **Important edge cases**: Forgotten password, locked accounts after failed attempts, session expiry.
- **Dependencies**: Authentication service.
- **Security considerations**: Passwords must be hashed/salted. Never trust client role. Rate limiting on login attempts to prevent brute force.
- **Scalability considerations**: Auth service should handle burst logins during class hours.
- **Product Decision**: MVP uses email/password authentication. The architecture must allow future institutional SSO integration (e.g., SAML, OAuth, OIDC) without a major rewrite.

### 1.2 Student Profile
- **Purpose**: View and manage basic student information.
- **Primary user**: Student
- **User flow**: Student clicks profile icon -> Views details -> Edits allowed fields -> Saves.
- **Inputs**: Name, Contact Info.
- **Outputs**: Profile details.
- **Permissions**: Student (own profile only).
- **Validation requirements**: Valid phone number format, non-empty name.
- **Important edge cases**: Changing primary contact info while reports are active.
- **Dependencies**: None.
- **Security considerations**: Prevent students from accessing other students' profiles.

### 1.3 Dashboards (Student, Staff, Admin)
- **Purpose**: Provide an overview of active reports, quick actions, and status summaries tailored to the user's role.
- **Primary user**: Student, Staff, Admin
- **User flow**: User logs in -> Views dashboard -> Clicks into specific reports or actions.
- **Inputs**: None directly.
- **Outputs**: Aggregated list of reports based on visibility rules.
- **Validation requirements**: Ensure strict data scoping per role.
- **Important edge cases**: Zero reports state, massive number of reports.
- **Dependencies**: Report database.
- **Security considerations**: Strictly enforce data isolation.
- **Product Decision**: Offline functionality is NOT required for the MVP dashboard or app. However, the architecture must not unnecessarily prevent future offline/PWA capabilities.

### 1.4 Report an Issue (Submission)
- **Purpose**: Allow students to submit a campus issue with structured context.
- **Primary user**: Student
- **User flow**: Click "New Report" -> Select category -> Select structured location -> Upload media -> Set priority -> Submit.
- **Inputs**: 
  - **Category**: Electrical, Plumbing / Water, Internet / Wi-Fi, Cleaning / Hygiene, Furniture, Classroom / Lab, Hostel / Residence, Security, Transportation, Food / Cafeteria, Parking, Grounds / Landscaping, Equipment, Other.
  - **Location**: Structured hierarchy (Campus → Building → Floor → Room/Area). Optional GPS coordinate when available.
  - **Priority**: LOW, MEDIUM, HIGH, CRITICAL.
  - **Media files**: Photos/videos.
  - **Description**: Text details.
- **Outputs**: Created Report ID.
- **Permissions**: Student.
- **Validation requirements**: Required fields, file size limits. Categories and Priorities must be validated against admin-configured lists.
- **Security considerations**: Do not store media in the main DB. Scan/validate media.
- **Product Decision**: For MVP, trust the structured location selected by the student. GPS/geofence verification is NOT required for MVP.

### 1.5 Track Submitted Reports & Timeline
- **Purpose**: Allow students to see the progress and history of their reported issues.
- **Primary user**: Student
- **User flow**: Navigate to "My Reports" -> Click a report -> View status timeline and progress notes/evidence.
- **Inputs**: Report ID.
- **Outputs**: Report details, chronological status changes, staff notes.
- **Permissions**: Student.
- **Product Decision**: Basic in-app notifications are required in MVP for updates on report statuses.

### 1.6 Issue Resolution & Staff Assignment Workflow
- **Purpose**: Allow assigned staff to work on and resolve issues within their department.
- **Primary user**: Staff, Admin
- **User flow**: Report is submitted -> Assigned to a Department -> Assigned to an Individual Staff Member -> Staff begins work (IN PROGRESS) -> Staff adds notes/evidence -> Staff marks as RESOLVED.
- **Inputs**: Status updates, notes, media uploads, assignee updates.
- **Outputs**: Updated report timeline.
- **Permissions**: Staff, Admin.
- **Validation requirements**: Valid status transitions.
- **Security considerations**: Staff must not have unrestricted administrative privileges.
- **Product Decision**: Staff members belong to a Department. The assignment workflow is REPORT → DEPARTMENT → INDIVIDUAL STAFF MEMBER. The authorization model should eventually support scoped permissions so an authorized staff member could manage work within their own department without needing full Admin privileges. A separate "Department Manager" role is not created at this stage. Reassignment is supported.

### 1.7 Report Visibility Rules
- **Student**: Own reports only.
- **Staff**: Reports assigned to them. Additional department-level visibility only when explicitly authorized.
- **Admin**: Reports within their administrative authorization scope.
- **Security considerations**: Knowing a report ID must never be sufficient to access the report. Authorization must always be enforced server-side.

### 1.8 Admin Configuration & Management
- **Purpose**: Allow admins to view, filter, assign reports, and manage institutional configuration without touching source code.
- **Primary user**: Admin
- **User flow**: Admin manages the platform via settings UI.
- **Permissions**: Admin.
- **Security considerations**: Configuration changes must be authorized and auditable.
- **Product Decision**: The MVP includes an Admin configuration capability for managing: Issue categories, Priority definitions, Departments, Campus locations, Buildings, Floors, Rooms/Areas. Administrators should not need to modify source code or database seed scripts for ordinary configuration changes.

### 1.9 Report Lifecycle & Confirmation
- **Purpose**: Define the state machine for reports and allow student feedback.
- **Primary user**: Student, Staff, Admin
- **User flow**: Staff/Admin resolves -> Student notified -> Student confirms (CLOSED) or rejects (IN PROGRESS).
- **Product Decision**: **7-day default auto-close**. If the student does not respond after the issue is RESOLVED, the system will automatically close the report after 7 days by default.

---

## 2. Version 2

### 2.1 Notifications (Email, Push)
- **Purpose**: Alert users to report updates via external channels (Email/Push).
- **MVP vs later version**: Version 2 (MVP only requires basic in-app notifications).

### 2.2 Campus Announcements & Emergency Alerts
- **Purpose**: Broadcast information to the student body.
- **MVP vs later version**: Version 2.

### 2.3 Emergency/SOS Workflow
- **Purpose**: Immediate alert for student safety issues.
- **Product Decision**: **Emergency Distinction**. Emergency/SOS events are a separate operational workflow from ordinary issue reporting. A CRITICAL ticket is NOT an SOS event.
- **MVP vs later version**: Version 2.

### 2.4 Campus Services & Lost and Found
- **Purpose**: Directory of services and community item recovery.
- **MVP vs later version**: Version 2.

### 2.5 Analytics & Resolution-time monitoring
- **Purpose**: Insights into platform usage and efficiency.
- **MVP vs later version**: Version 2.

---

## 3. Future / Optional (Intelligent Features & Enhancements)
- **Automatic Issue Categorization**: AI analyzes the description/image and suggests the category.
- **Priority Recommendations**: AI assesses urgency based on keywords to suggest priority.
- **Duplicate/Related Issue Detection**: Identifies if an issue was already reported.
- **Geofencing Location Verification**: Validating GPS against campus geofences as a future anti-abuse/security enhancement.
- **Configurable Auto-Closure/Retention**: While the MVP hardcodes 7-day auto-closure and 12-month retention defaults, configuring these periods will be a future institutional UI feature.

---

## 4. Architectural & Operational Considerations

### Data Retention
- **Product Decision**: Media evidence must be retained for 12 months after a report is closed by default. The retention period should eventually be configurable by institutional policy. The requirements recognize that legal, regulatory, institutional, or audit requirements may require longer retention.

### Confirmed Product Decisions
* Email/password authentication for MVP.
* Architecture designed for future SSO compatibility.
* Three primary roles: Student, Staff, Admin.
* Staff organized by Department.
* Assignment workflow: Department → Individual Staff.
* Structured campus location hierarchy (Campus → Building → Floor → Room/Area).
* 7-day default auto-close for resolved reports.
* Initial media retention set to 12 months (configurable by policy later).
* Initial issue categories defined (Electrical, Plumbing, etc.).
* Initial priorities defined (LOW, MEDIUM, HIGH, CRITICAL).
* Emergency/SOS is a distinct, separate workflow from critical tickets.
* Basic in-app notifications included in MVP.
* No offline support required in MVP.
* Admin configuration UI included in MVP for taxonomy, locations, and departments.
* Trust selected location in MVP, with optional GPS capture.
* Future consideration for GPS geofencing.

### Working Assumptions
* Students have reliable internet to submit reports (given no offline MVP support).
* Admins actively monitor the dashboard during operating hours.
* Offline support implementation details (like PWA caching vs native app) remain undefined, only that the architecture shouldn't strictly block it.
* Media files will be stored in an object storage solution (e.g., S3), not directly in the DB.

### Remaining Institutional Decisions
Before full deployment, the specific adopting institution must determine:
1. Exact SLA timelines and whether they require modifications to the 7-day auto-close or 12-month retention defaults.
2. The specific mapping of their campus locations to seed into the Admin Configuration.
3. Their precise terms of service, privacy policy, and acceptable use guidelines.
4. Any regulatory or legal requirements that supersede the default media retention period.
