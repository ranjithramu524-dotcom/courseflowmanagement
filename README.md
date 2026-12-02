# CourseFlow SIS — Student Registration & Management System

A full-stack Student Registration and Management System built with **React.js**, **Tailwind CSS**, **Node.js**, **Express.js**, and **MongoDB (Mongoose)**.

---

## Key Features

- **Premium SaaS Dashboard**: Navy Blue, Electric Violet, and White design system with glassmorphism cards, light/dark mode toggle, real-time KPI cards, interactive Recharts visualizations, recent registrations, and an activity timeline.
- **Complete Student Registration**: Auto-generated Student IDs (`STU-YYYY-XXXX`), drag-and-drop profile photo upload, dynamic department-to-course filtering, age calculation, and full client + server validation with duplicate email and register number protection.
- **Student Management Directory**: Smart search across name, Student ID, register number, email, and department; multi-criteria filtering (department, course, year, gender, status); column sorting; pagination; Active/Inactive status toggling; confirmation modal before permanent deletion; and CSV export.
- **Student Profile & PDF Export**: Dedicated student profile dossier page displaying personal, academic, contact, and guardian information, inline profile editing, and one-click PDF dossier generation.
- **Analytics & Settings**: Deep enrollment velocity, department breakdown, gender composition, year-of-study progress bars, workspace customization, and live backend/MongoDB health diagnostics.

---

## Project Structure

```text
management/
├── backend/
│   ├── config/          # MongoDB connection (external + optional embedded persistent fallback)
│   ├── controllers/     # Student CRUD, search, and MongoDB aggregation stats
│   ├── middleware/      # Multer file upload, payload validation, centralized error handler
│   ├── models/          # Mongoose Student & Counter schemas
│   ├── routes/          # Express REST API routes
│   ├── tests/           # Integration API tests
│   ├── uploads/         # Uploaded student profile photos
│   ├── .env.example
│   └── server.js
├── frontend/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/  # Reusable UI, charts, layout, and StudentForm
│   │   ├── context/     # Theme, Toast, and Student stats contexts
│   │   ├── hooks/       # Custom hooks (useDebounce, useStudents)
│   │   ├── pages/       # Dashboard, Register, Manage, Details, Analytics, Settings
│   │   ├── services/    # Axios REST client
│   │   ├── styles/      # Tailwind CSS & glassmorphism styling
│   │   └── utils/       # Validators, academic catalog, CSV & PDF exporters
│   ├── .env.example
│   └── vite.config.js
├── .env.example
├── package.json
└── README.md
```

---

## Prerequisites

- **Node.js** v18+ and **npm**
- **MongoDB** (local MongoDB Community Server on `mongodb://127.0.0.1:27017` or a MongoDB Atlas connection string)
  > Note: In `backend/.env`, `USE_EMBEDDED_MONGO_FALLBACK=true` is enabled for convenience so that if a local `mongod` service is not running, the backend automatically starts an embedded persistent MongoDB instance stored in `backend/.mongodb-data/`. Set `USE_EMBEDDED_MONGO_FALLBACK=false` in production or when requiring an external MongoDB instance exclusively.

---

## Environment Configuration

1. **Backend (`backend/.env`)** — copy from `backend/.env.example`:
   ```env
   PORT=5000
   NODE_ENV=development
   MONGO_URI=mongodb://127.0.0.1:27017/courseflow_sis
   CLIENT_URL=http://localhost:5173
   MAX_FILE_SIZE_MB=5
   USE_EMBEDDED_MONGO_FALLBACK=true
   ```

2. **Frontend (`frontend/.env`)** — copy from `frontend/.env.example`:
   ```env
   VITE_API_URL=http://localhost:5000/api
   VITE_SERVER_URL=http://localhost:5000
   ```

---

## Installation & Running the Application

### 1. Install Dependencies

From the project root:

```bash
npm run install:all
```

Or individually:

```bash
npm --prefix backend install
npm --prefix frontend install
```

### 2. Start the Backend Server

```bash
npm run dev:backend
```
*(Or `npm --prefix backend start` for production mode.)*

The API server runs on `http://localhost:5000`.

### 3. Start the Frontend Development Server

In a separate terminal:

```bash
npm run dev:frontend
```

The React application runs on `http://localhost:5173`.

---

## REST API Endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Backend & MongoDB connection status |
| `GET` | `/api/students/next-id` | Preview next auto-generated Student ID |
| `GET` | `/api/students/stats` | Aggregated dashboard & analytics statistics |
| `GET` | `/api/students/search?q=...` | Smart search across student fields |
| `POST` | `/api/students` | Register a new student (supports `multipart/form-data`) |
| `GET` | `/api/students` | Retrieve paginated, filtered, sorted students |
| `GET` | `/api/students/:id` | Retrieve single student by Mongo `_id` or `studentId` |
| `PUT` | `/api/students/:id` | Update student profile & optional photo |
| `PATCH` | `/api/students/:id/status` | Toggle or set `Active` / `Inactive` status |
| `DELETE` | `/api/students/:id` | Permanently delete student record |

---

## Running Tests & Production Build

- **Run backend integration tests**:
  ```bash
  npm run test:backend
  ```
- **Build frontend for production**:
  ```bash
  npm run build:frontend
  ```
