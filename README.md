# Inventory & Order Management System

A full-stack production-ready application for managing products, customers, orders, and inventory.

## Tech Stack

| Layer | Technology |
|---|---|
| Backend | Python 3.11, FastAPI, SQLAlchemy |
| Frontend | React 18, Vite, Tailwind CSS |
| Database | PostgreSQL 15 |
| Containerization | Docker, Docker Compose |

## Project Structure

```
Inventory_Order_Management_System/
├── backend/          # FastAPI application
├── frontend/         # React application
├── docker-compose.yml
├── .env.example
└── .gitignore
```

## Quick Start (Docker Compose)

### 1. Clone the Repository
```bash
git clone <your-repo-url>
cd Inventory_Order_Management_System
```

### 2. Configure Environment Variables
```bash
cp .env.example .env
```
Edit `.env` and set a strong `POSTGRES_PASSWORD`.

### 3. Run the Application
```bash
docker compose up --build
```

### 4. Open in Browser
| Service | URL |
|---|---|
| Frontend | http://localhost:3000 |
| Backend API | http://localhost:8000 |
| API Docs (Swagger) | http://localhost:8000/docs |

### 5. Stop the Application
```bash
docker compose down
```
To also remove the database volume:
```bash
docker compose down -v
```

## Running Without Docker (Local Development)

See individual READMEs:
- [Backend README](./backend/README.md)
- [Frontend README](./frontend/README.md)

## API Overview

| Resource | Endpoints |
|---|---|
| Products | `GET/POST /products`, `GET/PUT/DELETE /products/{id}` |
| Customers | `GET/POST /customers`, `GET/DELETE /customers/{id}` |
| Orders | `GET/POST /orders`, `GET/DELETE /orders/{id}` |
| Dashboard | `GET /dashboard` |

Full interactive documentation: `http://localhost:8000/docs`

## Features

- Product management with unique SKU enforcement
- Customer management with unique email enforcement
- Order creation with automatic stock validation and reduction
- Order cancellation restores stock automatically
- Dashboard with totals and low-stock alerts
- Responsive UI for desktop and mobile

## Deployment

| Component | Platform |
|---|---|
| Backend | Render / Railway / Fly.io |
| Frontend | Vercel / Netlify |
| Database | Render PostgreSQL (free tier) |

See [Backend README](./backend/README.md) and [Frontend README](./frontend/README.md) for deployment steps.

## Submission Links

| Item | URL |
|---|---|
| GitHub Repository | _(add after pushing)_ |
| Docker Hub Image | _(add after pushing)_ |
| Live Frontend URL | _(add after deploying)_ |
| Live Backend URL | _(add after deploying)_ |
