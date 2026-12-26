# StockFlow — Inventory & Requisition Approval System

A full-stack inventory management and stock requisition approval system built with **React + TypeScript**, **ASP.NET Core (.NET 11)**, **PostgreSQL 16**, **Nginx**, and **Docker**.

![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-7-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![ASP.NET Core](https://img.shields.io/badge/ASP.NET_Core-.NET_11-512BD4?style=flat-square&logo=dotnet&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?style=flat-square&logo=postgresql&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?style=flat-square&logo=docker&logoColor=white)
![Nginx](https://img.shields.io/badge/Nginx-Reverse_Proxy-009639?style=flat-square&logo=nginx&logoColor=white)

---

## Live Demo & Demo Accounts

- **Frontend (Vercel):** [https://stockflow-phi-lemon.vercel.app](https://stockflow-phi-lemon.vercel.app)
- **Backend Health Check (Render):** [https://stockflow-api-8mhk.onrender.com/health](https://stockflow-api-8mhk.onrender.com/health)
- **Database:** Managed PostgreSQL on **Neon.tech**

> **Note:** The backend runs on Render's free tier and may take 30–50 seconds to wake up on the first request after inactivity.

| Role | Email | Password | Permissions |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin@stockflow.local` | `Admin123!` | Full CRUD on items, approve/reject all requisitions, export CSV |
| **Staff** | `staff@stockflow.local` | `Staff123!` | Browse inventory, submit stock requisitions, view own requests |

---

## Key Features

- **JWT Authentication & BCrypt Password Hashing** — Secure login/registration flow with persistent sessions (`GET /api/auth/me`).
- **Role-Based Access Control (RBAC)** — Enforced on the backend via `[Authorize]` and `[Authorize(Roles = "Admin")]` alongside role-aware UI controls.
- **Inventory Management & Low-Stock Alerts** — Full CRUD for items with SKU uniqueness validation, search, category filtering, low-stock KPI cards, and delete protection when referenced by requisitions.
- **Requisition Approval Workflow** — Approving a pending request updates the requisition status and deducts item quantity inside a single **atomic PostgreSQL transaction** (`BeginTransactionAsync`).
- **Authenticated CSV Export** — Admins can download requisition reports as `requisitions.csv` using Bearer-authenticated `Blob` downloads.
- **Containerized Multi-Stage Builds** — Separate optimized Docker images for `.NET` Runtime and `React + Nginx` reverse proxy orchestrated via Docker Compose.

---

## System Architecture

```mermaid
flowchart LR
    User["User (Browser)"] -->|"HTTP :3000"| Frontend["Frontend Container (Nginx + React SPA)"]
    Frontend -->|"Reverse Proxy /api/*"| Backend["Backend Container (ASP.NET Core .NET 11)"]
    Backend -->|"EF Core + Npgsql :5432"| DB["PostgreSQL 16 Container (Persistent Volume)"]
```

---

## Database Schema (ER Diagram)

```mermaid
erDiagram
    users {
        uuid Id PK
        varchar Name
        varchar Email UK
        text PasswordHash
        varchar Role
        timestamptz CreatedAt
    }

    items {
        uuid Id PK
        varchar Sku UK
        varchar Name
        varchar Category
        int Quantity
        int MinStock
        timestamptz UpdatedAt
    }

    requisitions {
        uuid Id PK
        uuid ItemId FK
        uuid RequestedById FK
        int Quantity
        varchar Status
        varchar Note
        uuid ApprovedById FK
        timestamptz CreatedAt
        timestamptz ReviewedAt
    }

    items ||--o{ requisitions : "requested in"
    users ||--o{ requisitions : "submits"
    users ||--o{ requisitions : "reviews"
```

---

## API Endpoints

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/login` | Public | Authenticate user and return JWT token |
| `POST` | `/api/auth/register` | Public | Register a new `Staff` account |
| `GET` | `/api/auth/me` | Authenticated | Return current user profile from JWT |
| `GET` | `/api/items` | Authenticated | List items (supports `search`, `category`, `lowStockOnly`) |
| `GET` | `/api/items/{id}` | Authenticated | Get a single item by ID |
| `POST` | `/api/items` | Admin | Create a new inventory item |
| `PUT` | `/api/items/{id}` | Admin | Update an existing item |
| `DELETE` | `/api/items/{id}` | Admin | Delete an item (blocked if referenced by requisitions) |
| `GET` | `/api/requisitions` | Authenticated | List requisitions (Admin: all, Staff: own; optional `status`) |
| `POST` | `/api/requisitions` | Authenticated | Submit a new stock requisition request |
| `PATCH` | `/api/requisitions/{id}/approve` | Admin | Approve request and deduct stock atomically |
| `PATCH` | `/api/requisitions/{id}/reject` | Admin | Reject a pending requisition request |
| `GET` | `/api/requisitions/export` | Admin | Download all requisitions as `requisitions.csv` |
| `GET` | `/health` | Public | Service health check endpoint |

---

## Screenshots

> Add screenshots captured from the running app under `docs/screenshots/` and update the links below:
>
> - `docs/screenshots/login.png` — Login page with quick demo account buttons
> - `docs/screenshots/inventory.png` — Inventory dashboard with KPI cards & low-stock alerts
> - `docs/screenshots/requisitions.png` — Requisition approval queue & CSV export

---

## Quick Start with Docker

1. Clone the repository and enter the folder:

   ```bash
   git clone https://github.com/Tonnamsuppasri/stockflow.git
   cd stockflow
   ```

2. Create your local environment file from the example:

   ```bash
   cp .env.example .env
   ```

   Update `JWT_KEY` and `POSTGRES_PASSWORD` in `.env` with secure values (keep `JWT_KEY` at least 32 characters long).

3. Build and start all 3 containers (`db`, `backend`, `frontend`):

   ```bash
   docker compose up --build -d
   docker compose ps
   ```

4. Open in your browser:
   - **Web App:** `http://localhost:3000`
   - **API Health Check:** `http://localhost:5000/health`

5. Stop the containers:

   ```bash
   docker compose down
   ```

   > Use `docker compose down -v` only if you want to wipe the persistent PostgreSQL volume.

---

## Local Development (Hot Reload)

Run only PostgreSQL in Docker, then start the backend and frontend locally for hot reload:

```bash
# 1. Start PostgreSQL container
docker compose up db -d

# 2. Run ASP.NET Core API (Swagger available at http://localhost:5000/swagger)
cd backend
dotnet run

# 3. Run React + Vite frontend (in a second terminal)
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`.

---

## Environment Variables (Cloud Deployment)

Live production stack: **Vercel** (Frontend) + **Render Docker** (Backend) + **Neon.tech** (Managed PostgreSQL).

| Service | Variable | Description |
| :--- | :--- | :--- |
| **Backend** | `ConnectionStrings__DefaultConnection` | Npgsql connection string (or use `DATABASE_URL` in `postgres://` format) |
| **Backend** | `Jwt__Key` | Secret key used to sign JWT tokens (32+ chars) |
| **Backend** | `Cors__AllowedOrigins` | Comma-separated allowed frontend origins (e.g. Vercel URL) |
| **Backend** | `PORT` | Optional HTTP port injected automatically by cloud hosts |
| **Frontend** | `VITE_API_URL` | Backend base URL baked in at build time |
