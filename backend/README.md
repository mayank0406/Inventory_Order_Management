# Backend — FastAPI

Python REST API for the Inventory & Order Management System.

## Requirements

- Python 3.11+
- PostgreSQL 15+

## Local Setup

### 1. Create Virtual Environment
```bash
cd backend
python3 -m venv venv
source venv/bin/activate        # macOS/Linux
# venv\Scripts\activate         # Windows
```

### 2. Install Dependencies
```bash
pip install -r requirements.txt
```

### 3. Configure Environment
```bash
cp .env.example .env
```
Edit `.env`:
```env
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/inventory_db
ALLOWED_ORIGINS=http://localhost:3000
```

### 4. Create Database
```bash
psql -U postgres -c "CREATE DATABASE inventory_db;"
```

### 5. Run the Server
```bash
uvicorn app.main:app --reload --port 8000
```

API will be available at http://localhost:8000  
Swagger docs at http://localhost:8000/docs

## API Endpoints

### Products
| Method | Endpoint | Description |
|---|---|---|
| POST | `/products/` | Create product |
| GET | `/products/` | List all products |
| GET | `/products/{id}` | Get product by ID |
| PUT | `/products/{id}` | Update product |
| DELETE | `/products/{id}` | Delete product |

### Customers
| Method | Endpoint | Description |
|---|---|---|
| POST | `/customers/` | Create customer |
| GET | `/customers/` | List all customers |
| GET | `/customers/{id}` | Get customer by ID |
| DELETE | `/customers/{id}` | Delete customer |

### Orders
| Method | Endpoint | Description |
|---|---|---|
| POST | `/orders/` | Create order (reduces stock) |
| GET | `/orders/` | List all orders |
| GET | `/orders/{id}` | Get order with items |
| DELETE | `/orders/{id}` | Cancel order (restores stock) |

### Dashboard
| Method | Endpoint | Description |
|---|---|---|
| GET | `/dashboard/` | Summary stats + low stock |

## Business Rules
- Product SKU must be unique → `409 Conflict`
- Customer email must be unique → `409 Conflict`
- Quantity cannot be negative → `422 Unprocessable Entity`
- Insufficient stock blocks order creation → `422 Unprocessable Entity`
- Order total is calculated server-side automatically
- Cancelling an order restores product stock

## Docker

### Build Image
```bash
docker build -t your-dockerhub-username/inventory-backend:latest .
```

### Push to Docker Hub
```bash
docker login
docker push your-dockerhub-username/inventory-backend:latest
```

## Deployment on Render

1. Go to [render.com](https://render.com) → New → Web Service
2. Connect your GitHub repository
3. Set **Build Command**: `pip install -r requirements.txt`
4. Set **Start Command**: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
5. Add environment variables:
   - `DATABASE_URL` → from Render PostgreSQL service
   - `ALLOWED_ORIGINS` → your Vercel frontend URL

### Create Free PostgreSQL on Render
1. Render Dashboard → New → PostgreSQL
2. Copy the **Internal Database URL** and set it as `DATABASE_URL` in your web service
