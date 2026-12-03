# Fellowship Attendance — Technical Architecture

## 1. System Architecture & Stack

| Layer | Technology | Hosting |
| --- | --- | --- |
| **Frontend** | React 19, Vite 8, Tailwind CSS v4 (`@tailwindcss/vite`), `lucide-react`, `axios`, `vite-plugin-pwa` (Workbox) | Vercel |
| **Backend** | Node.js (ESM), Express 4 (MVC), `multer` (memory storage), `xlsx` | Render |
| **Email Delivery** | Brevo Transactional Email API (`https://api.brevo.com/v3/smtp/email`) | Brevo |
| **Database** | TiDB Cloud (MySQL-compatible, `mysql2/promise` pool with TLS v1.2) | TiDB Cloud |

### High-Level Flow
1. **PWA Client (`frontend/`)** communicates with the Express API over HTTPS using `VITE_API_URL`. `vite-plugin-pwa` caches static assets and applies a `NetworkFirst` strategy (5s timeout, 24h TTL) to `GET /api/*` requests, while `App.jsx` persists `cached_service`, `cached_members`, and `offline_queue` in `localStorage`.
2. **Express API (`backend/`)** exposes REST endpoints under `/api/*`, enforces CORS via `FRONTEND_URL`, and connects to TiDB Cloud using `mysql2/promise`.
3. **Email Broadcasts** are submitted as `multipart/form-data` via `multer.memoryStorage()` and dispatched individually (no CC/BCC) through Brevo's HTTP API.

---

## 2. Folder Structure & Key Modules

### Backend (`backend/`)
- `server.js` — Express app entry point, CORS/JSON middleware, `/api/health` check, route mounting, and global error handler.
- `config/db.js` — `mysql2/promise` connection pool (`connectionLimit: 10`, TLS v1.2 `rejectUnauthorized: true`).
- `middleware/pinAuth.js` — `verifyTeamPin` handler comparing `req.body.pin` against `process.env.TEAMS_PIN`.
- `routes/` — Express routers: `serviceRoutes.js`, `memberRoutes.js`, `attendanceRoutes.js`, `teamRoutes.js`, `newsLetterRoutes.js`.
- `controllers/` — Request validation and HTTP response orchestration (`serviceController.js`, `memberController.js`, `attendanceController.js`, `teamController.js`, `newsLetterController.js`).
- `models/` — Parameterized SQL queries and transactions (`serviceModel.js`, `memberModel.js`, `attendanceModel.js`, `teamModel.js`, `followUpModel.js`, `newsLetterModel.js`).
- `utils/phoneHelper.js` — `normalizePhone()` standardizes Nigerian numbers (`234...` or 10-digit -> `0...` 11-digit).
- `utils/followUpSchema.js` — `getFollowUpSchema()` inspects `INFORMATION_SCHEMA.COLUMNS` once and caches whether `follow_up_notes` includes `service_id` and `notes`/`note`.
- `ingestion.js` — Standalone CLI script using `xlsx` to parse, normalize, deduplicate (by phone/email, newest timestamp wins), and bulk-upsert `.xlsx` records via `MemberModel.bulkUpsert`.

### Frontend (`frontend/src/`)
- `App.jsx` — Root state container: active tab (`usher` | `teams`), active/selected service, member directory, offline queue sync, PIN unlock (`sessionStorage`), and dashboard/analytics fetching.
- `services/api.js` — Axios client (`VITE_API_URL` or `http://localhost:5000/api`) with typed endpoint helpers.
- `components/header.jsx` — Sticky header, `beforeinstallprompt` **Install** button, and **Check-In** / **Teams View** switcher.
- `components/checkInView.jsx` — Real-time search (`full_name`, `phone`, `course`, `level`) and one-tap **Tick Present**.
- `components/newMemberModal.jsx` — Newcomer registration modal posting to `/api/members/newcomer`.
- `components/pinModal.jsx` — Numeric PIN prompt for unlocking **Teams View**.
- `components/teamView.jsx` — Service creation/switching, CSV export, summary metrics, First-Timers follow-up list, Absentees/Frequent Absentees filter, and **Fellowship Trends & Insights**.
- `components/newsLetterCard.jsx` — Audience selector, subject, `resize-none` body `<textarea>`, multi-file picker (up to 5 files, 10MB max total), removable file chips, and `FormData` submission.

---

## 3. Database Schema & Data Flows

### Core Tables (Inferred from SQL Queries)
- **`members`**: `id`, `full_name`, `phone`, `gmail`, `course`, `level`, `address`, `is_first_timer` (boolean).
- **`services`**: `id`, `title`, `service_date` (unique date key), `status` (`'open'`).
- **`attendance`**: `id`, `service_id` (FK -> `services.id`), `member_id` (FK -> `members.id`), `checked_in_at`.
- **`follow_up_notes`**: `id`, `member_id` (FK -> `members.id`), optional `service_id`, `status` (`'pending'` | `'contacted'` | `'visited'`), `notes` or `note`.
- **`newsletters`**: `id`, `subject`, `body`, `recipient_count`, `sent_at`.

### Key Data Flows
1. **Transactional Newcomer Registration (`MemberModel.registerNewcomerAndCheckIn`)**
   - Opens a dedicated connection and starts a transaction (`conn.beginTransaction()`).
   - Searches `members` by normalized `phone` or `gmail`. If found, reuses `existing[0].id`.
   - Otherwise inserts into `members` with `is_first_timer = TRUE` and seeds `follow_up_notes` with `status = 'pending'`.
   - Calls `AttendanceModel.markPresent(service_id, memberId, conn)` inside the same transaction, then commits (or rolls back on error).
2. **Idempotent Check-In & Auto-Graduation (`AttendanceModel.markPresent`)**
   - Checks `attendance` for `(service_id, member_id)` first; returns `{ alreadyPresent: true, graduated: false }` if present.
   - Inserts via `INSERT IGNORE INTO attendance (service_id, member_id) VALUES (?, ?)`.
   - Counts total attendances for `memberId`. When `total >= GRADUATION_THRESHOLD` (`3`), runs `UPDATE members SET is_first_timer = FALSE WHERE id = ? AND is_first_timer = TRUE` and returns `graduated: true`.
3. **Absentee & Frequent Absentee Window (`TeamModel.getServiceDashboard`)**
   - Selects up to 3 most recent services with `service_date <= selectedService.service_date`.
   - Queries established members (`is_first_timer = FALSE`) missing from `attendance` for `selectedService`.
   - Flags `is_frequent_absentee = true` when `recentServiceIds.length >= 2 && recentCount <= 1` (missed at least 2 of the last 3 services).
4. **Analytics Aggregation (`TeamModel.getAnalytics`)**
   - `serviceTrends`: Last 8 services ordered chronologically with `total_present` and `first_timers`.
   - `byLevel`: Member count and total check-ins grouped by trimmed `level`.
   - `topCourses`: Top 5 `course` values ordered by `total_checkins DESC`.
   - `retention`: Counts `total_directory`, `active_first_timers`, `established_members`, and `graduated_first_timers` (established members with both attendance and `follow_up_notes` records).
5. **In-Memory Multer -> Brevo Attachment Streaming**
   - `newsLetterRoutes.js` applies `multer.memoryStorage()` with `upload.array('attachments', 5)` and a 10MB per-file limit.
   - `newsLetterController.js` enforces a 10MB combined size cap across `req.files`, converts each `file.buffer` to Base64 (`{ name: file.originalname, content: file.buffer.toString('base64') }`), and attaches it to the Brevo `/v3/smtp/email` JSON payload when files are present.
   - Recipients are emailed one by one (120ms delay between requests, no CC/BCC) and logged in `newsletters`.

---

## 4. API Reference

| Method | Path | Request Params / Payload | Response |
| --- | --- | --- | --- |
| `GET` | `/api/health` | — | `{ status: 'ok', database: 'connected' }` |
| `GET` | `/api/services/today` | — | Today's service object (creates `'Sunday Service'` if missing) |
| `GET` | `/api/services` | — | Array of services with `attendance_count` |
| `POST` | `/api/services` | `{ title, service_date? }` | Created/updated service object (`201`) |
| `GET` | `/api/members` | `?serviceId=<id>` | Array of members with `is_present` (`0`/`1`) and `checked_in_at` |
| `POST` | `/api/members/newcomer` | `{ full_name, phone, gmail?, course, level, address, service_id }` | `{ success: true, member_id, alreadyExisted, graduated }` (`201`) |
| `POST` | `/api/members/import` | `{ members: [...] }` | `{ success: true, imported, skipped }` |
| `GET` | `/api/attendance/service/:serviceId` | Path: `serviceId` | Array of checked-in members for the service |
| `GET` | `/api/attendance/export/:serviceId` | Path: `serviceId` | `text/csv` download (`attendance-service-<id>.csv`) |
| `POST` | `/api/attendance/check-in` | `{ service_id, member_id }` | `{ service_id, member_id, status: 'present', graduated }` (`201`) |
| `POST` | `/api/attendance/uncheck-in` | `{ service_id, member_id }` | `{ success: true }` |
| `GET` | `/api/attendance/absentees` | `?limit=4` | Array of absent established members with recent counts |
| `POST` | `/api/attendance/follow-up` | `{ member_id, service_id?, status?, note? }` | Upserted `follow_up_notes` row |
| `POST` | `/api/teams/verify-pin` | `{ pin }` | `{ authorized: true }` or `401` `{ authorized: false, error }` |
| `GET` | `/api/teams/analytics` | — | `{ serviceTrends, byLevel, topCourses, retention }` |
| `GET` | `/api/teams/dashboard/:serviceId` | Path: `serviceId` | `{ totalPresent, firstTimers, absentees, frequentAbsenteeCount }` |
| `PATCH` | `/api/teams/followup/:memberId/:serviceId` | Body: `{ status }` (`pending`\|`contacted`\|`visited`) | `{ success: true }` |
| `GET` | `/api/newsletter/` *(or `/api/newsletters/`)* | — | Array of sent newsletter logs |
| `POST` | `/api/newsletter/send` *(or `/api/newsletters/send`)* | `multipart/form-data`: `subject`, `body`, `filterGroup?`, `serviceId?`, `testEmail?`, `attachments[]` (max 5, 10MB total) | `{ message, sent_count, total_targeted, failed_count, failures, newsletter }` |

---

## 5. Environment Variables, Local Setup & CI/CD Deployment

### Required Environment Variables
- **Backend (`backend/.env`):**
  - `DB_HOST`, `DB_PORT` (default `4000`), `DB_USER`, `DB_PASSWORD`, `DB_NAME` (default `fellowship_attendance`)
  - `TEAMS_PIN` (default fallback `'2026'` if unset)
  - `BREVO_API_KEY`, `BREVO_SENDER_EMAIL`, `BREVO_SENDER_NAME` (default `'Fellowship Secretariat'`)
  - `FRONTEND_URL` (CORS origin; defaults to `'*'`), `PORT` (default `5000`)
- **Frontend (`frontend/.env`):**
  - `VITE_API_URL` (defaults to `http://localhost:5000/api`)

### Local Development & Data Ingestion
```bash
# Backend
cd backend
npm install
npm run dev

# Frontend (separate terminal)
cd frontend
npm install
npm run dev
```
- **Bulk Excel Ingestion:** Place `.xlsx` response sheets in `backend/` (ignored by `.gitignore` along with `*.csv` and `backend/ingestion.js`) and run `node ingestion.js` inside `backend/`.

### CI/CD Deployment
- Pushing to the `main` branch triggers automatic deployments:
  - **Vercel** builds and deploys `frontend/` (`npm run build` -> `dist/`).
  - **Render** deploys `backend/` (`npm start` -> `node server.js`).
