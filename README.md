# IEPF Tracker

Internal web-based case management system for handling IEPF (Investor Education and Protection Fund) related cases from receipt to closure.

## Tech Stack

- **Frontend**: Next.js 14 + TypeScript + Tailwind CSS
- **Backend**: Next.js API Routes
- **Database**: Prisma ORM + SQLite (production-ready for PostgreSQL swap)
- **Auth**: JWT with HTTP-only cookies
- **Validation**: Zod

## Quick Start

### Prerequisites
- Node.js 18+ installed
- npm or yarn

### Installation

```bash
# 1. Install dependencies
npm install

# 2. Generate Prisma client, create DB, and seed data
npm run setup
```

### Run

```bash
npm run dev
```

Open http://localhost:3000

### Demo Credentials

| Role    | Email              | Password    |
|---------|--------------------|-------------|
| Admin   | admin@company.com  | Admin@123   |
| Maker   | maker@company.com  | Maker@123   |
| Checker | checker@company.com| Checker@123 |
| Viewer  | viewer@company.com | Viewer@123  |

## Features

### Core
- Create, edit, view IEPF cases with full form validation
- Multi-select request types (Transmission, Duplicate, Deletion, Transfer, Others, General)
- Auto-generated case numbers (IEPF-YYYYMM-NNNN)
- Auto-built search strings from key fields
- Duplicate detection with override capability

### Status Tracking
- 8 configurable statuses: Received → Under Review → Pending Docs → Query Raised → In Process → Completed / Rejected / Closed
- Color-coded status badges
- Full status history with timestamps, user, and remarks
- Mandatory remarks on status change

### Search & Filters
- Global search across shareholder name, claimant name, folio, SRN
- Case-insensitive partial matching
- Filter by status, request type, date range
- Pagination and sorting

### Reports
- Filterable report generation
- CSV export
- Print-friendly layout
- Report columns: S.No., Date, SRN, Folio, Shareholder, Claimant, Shares, Request Type, Status

### User Management
- 4 roles: Admin, Maker, Checker, Viewer
- Role-based permissions
- Department assignment
- Permission matrix view

### Audit Trail
- Every action logged: case create/edit, status change, login, export
- Filterable by module
- Shows old/new values, user, timestamp

## Database Schema

Key tables:
- `User`, `Role`, `Permission`, `RolePermission`, `Department`
- `IepfCase`, `CaseRequestType`, `StatusHistory`
- `MasterRequestType`, `MasterStatus`, `AppConfig`
- `Attachment`, `CaseRemark`, `AuditLog`

## Pages

| Page | Path | Description |
|------|------|-------------|
| Login | /login | Authentication |
| Dashboard | /dashboard | Summary cards, status/type charts, recent cases |
| Cases | /cases | Filterable/searchable case list with pagination |
| New Case | /cases/new | Full case creation form with validation |
| Case Detail | /cases/[id] | All case data, status history, remarks, attachments |
| Edit Case | /cases/[id]/edit | Edit existing case |
| Reports | /reports | Generate and export filtered reports |
| Users | /users | User list, permission matrix |
| Settings | /settings | Master data configuration |
| Audit Log | /audit-log | Full audit trail |

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/auth/login | Login |
| GET | /api/auth/me | Current user |
| POST | /api/auth/logout | Logout |
| GET | /api/dashboard | Dashboard metrics |
| GET | /api/cases | List cases (paginated, filtered) |
| POST | /api/cases | Create case |
| GET | /api/cases/[id] | Case detail |
| PUT | /api/cases/[id] | Update case |
| POST | /api/cases/[id]/status | Change status |
| POST | /api/cases/[id]/remarks | Add remark |
| GET | /api/cases/export | Export cases |
| GET | /api/masters/request-types | List request types |
| GET | /api/masters/statuses | List statuses |
| GET/POST | /api/users | List/create users |
| GET | /api/audit-logs | List audit logs |

## Switching to PostgreSQL

1. Update `prisma/schema.prisma`:
   ```prisma
   datasource db {
     provider = "postgresql"
     url      = env("DATABASE_URL")
   }
   ```

2. Update `.env`:
   ```
   DATABASE_URL="postgresql://user:password@localhost:5432/iepf_tracker"
   ```

3. Run migrations:
   ```bash
   npx prisma migrate dev --name init
   npm run db:seed
   ```

## Future Enhancements

- File upload/download for attachments
- Email notifications on status change
- Advanced role/permission editor UI
- PDF report generation
- Bulk import from Excel
- Case assignment workflow
- SLA tracking and overdue alerts
- Multi-tenancy support
- Advanced dashboard with Recharts
- Dark mode
