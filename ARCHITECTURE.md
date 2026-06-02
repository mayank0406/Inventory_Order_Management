# Code Architecture & Developer Guide

Complete walkthrough of the codebase — structure, logic, data flow, and every API explained.

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Folder Structure](#2-folder-structure)
3. [Backend Deep Dive](#3-backend-deep-dive)
   - [Entry Point](#31-entry-point--appmainpy)
   - [Database Layer](#32-database-layer--appdatabasepy)
   - [Models](#33-models-appmodels)
   - [Schemas](#34-schemas-appschemas)
   - [Routers / API Logic](#35-routers-approuters)
4. [API Reference with Logic](#4-api-reference-with-logic)
   - [Products API](#41-products-api)
   - [Customers API](#42-customers-api)
   - [Orders API](#43-orders-api)
   - [Dashboard API](#44-dashboard-api)
5. [Business Rules Explained](#5-business-rules-explained)
6. [Frontend Deep Dive](#6-frontend-deep-dive)
   - [Entry Point](#61-entry-point)
   - [API Client](#62-api-client--srcapiclientjs)
   - [Pages & Components](#63-pages--components)
7. [Data Flow Diagrams](#7-data-flow-diagrams)
   - [Create Order Flow](#71-create-order-flow-most-complex)
   - [Request Lifecycle](#72-request-lifecycle)
8. [Docker & Infrastructure](#8-docker--infrastructure)
9. [Environment Variables](#9-environment-variables)
10. [Error Handling Strategy](#10-error-handling-strategy)

---

## 1. Project Overview

This is a **full-stack monorepo** with two independent applications:

```
backend/   →  Python REST API (FastAPI)  →  talks to PostgreSQL
frontend/  →  React SPA (Vite + Tailwind) →  talks to backend via HTTP
```

They are wired together only through HTTP — the frontend never touches the database directly. Docker Compose runs all three services (db, backend, frontend) as a single unit.

---

## 2. Folder Structure

```
Inventory_Order_Management_System/
│
├── backend/                        # Python FastAPI application
│   ├── app/
│   │   ├── __init__.py
│   │   ├── main.py                 # App factory, CORS, router registration
│   │   ├── database.py             # SQLAlchemy engine, session, Base
│   │   ├── models/                 # ORM table definitions
│   │   │   ├── product.py          # products table
│   │   │   ├── customer.py         # customers table
│   │   │   └── order.py            # orders + order_items tables
│   │   ├── schemas/                # Pydantic request/response contracts
│   │   │   ├── product.py
│   │   │   ├── customer.py
│   │   │   └── order.py
│   │   └── routers/                # Route handlers (controllers)
│   │       ├── products.py
│   │       ├── customers.py
│   │       ├── orders.py
│   │       └── dashboard.py
│   ├── Dockerfile
│   ├── .dockerignore
│   ├── .env.example
│   ├── requirements.txt
│   └── README.md
│
├── frontend/                       # React + Vite SPA
│   ├── src/
│   │   ├── main.jsx                # ReactDOM.render, Toaster setup
│   │   ├── App.jsx                 # Router, Navbar, page routes
│   │   ├── index.css               # Tailwind base import
│   │   ├── api/
│   │   │   └── client.js           # Axios instance + all API functions
│   │   └── components/
│   │       ├── Dashboard/
│   │       │   └── Dashboard.jsx   # Stats cards + low stock table
│   │       ├── Products/
│   │       │   ├── Products.jsx    # Product list table
│   │       │   └── ProductModal.jsx # Add / Edit form modal
│   │       ├── Customers/
│   │       │   ├── Customers.jsx   # Customer list table
│   │       │   └── CustomerModal.jsx # Add form modal
│   │       └── Orders/
│   │           ├── Orders.jsx      # Orders list table
│   │           ├── CreateOrderModal.jsx # Multi-item order form
│   │           └── OrderDetailModal.jsx # Read-only order detail view
│   ├── Dockerfile                  # Multi-stage: node build → nginx serve
│   ├── nginx.conf                  # SPA fallback routing
│   ├── .dockerignore
│   ├── .env.example
│   ├── package.json
│   ├── vite.config.js
│   ├── tailwind.config.js
│   └── README.md
│
├── docker-compose.yml              # Orchestrates db + backend + frontend
├── .env.example                    # Root env template
├── .gitignore
├── README.md                       # Quick-start guide
└── ARCHITECTURE.md                 # This file
```

---

## 3. Backend Deep Dive

The backend follows a **layered architecture**:

```
HTTP Request
    ↓
Router (handles HTTP, calls DB)
    ↓
Schema (validates input / serializes output)
    ↓
Model (ORM — maps Python class ↔ DB table)
    ↓
Database (PostgreSQL via SQLAlchemy)
```

### 3.1 Entry Point — `app/main.py`

This is where the FastAPI application is created and configured.

**What it does, step by step:**

```python
Base.metadata.create_all(bind=engine)
```
On every startup, SQLAlchemy compares the model definitions against the live database and **creates any missing tables**. It never drops or alters existing tables — safe for production restarts.

```python
app.add_middleware(CORSMiddleware, allow_origins=ALLOWED_ORIGINS, ...)
```
CORS middleware intercepts every request before it reaches any route. It checks the `Origin` header against `ALLOWED_ORIGINS` (read from env var). Requests from unlisted origins are rejected with `403`. This is what allows the React frontend (different domain) to call the API.

```python
app.include_router(products.router)
app.include_router(customers.router)
...
```
Each router is a self-contained module with its own prefix (`/products`, `/customers`, etc.) registered into the main app here.

---

### 3.2 Database Layer — `app/database.py`

```python
engine = create_engine(DATABASE_URL)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
```

- **engine** — the actual connection to PostgreSQL. One engine per application.
- **SessionLocal** — a factory for creating database sessions. Each HTTP request gets its own session (unit of work).
- `autocommit=False` — changes are only saved when you explicitly call `db.commit()`. This is critical for the order creation transaction.
- `autoflush=False` — SQLAlchemy won't auto-send pending changes to the DB mid-transaction.

```python
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
```

This is a **FastAPI dependency**. Every route that needs the database declares `db: Session = Depends(get_db)`. FastAPI injects a fresh session per request and the `finally` block guarantees the session is closed even if the route raises an exception — preventing connection leaks.

---

### 3.3 Models (`app/models/`)

Models are Python classes that map directly to PostgreSQL tables via SQLAlchemy ORM.

#### `product.py`
```
products table
├── id          INTEGER, PK, auto-increment
├── name        VARCHAR(255), NOT NULL
├── sku         VARCHAR(100), UNIQUE, NOT NULL, indexed
├── price       FLOAT, NOT NULL
├── quantity    INTEGER, NOT NULL, default 0
└── created_at  TIMESTAMP WITH TIMEZONE, server default NOW()
```
`sku` has a unique constraint at the **database level** — even if application code has a bug, the DB will reject duplicates.

#### `customer.py`
```
customers table
├── id          INTEGER, PK
├── full_name   VARCHAR(255), NOT NULL
├── email       VARCHAR(255), UNIQUE, NOT NULL, indexed
├── phone       VARCHAR(20), NOT NULL
└── created_at  TIMESTAMP WITH TIMEZONE
```
Same pattern — `email` unique at DB level.

#### `order.py`
Two tables with a one-to-many relationship:

```
orders table                        order_items table
├── id           INTEGER, PK        ├── id          INTEGER, PK
├── customer_id  FK → customers.id  ├── order_id    FK → orders.id
├── total_amount FLOAT              ├── product_id  FK → products.id
└── created_at   TIMESTAMP          ├── quantity    INTEGER
                                    └── unit_price  FLOAT
```

**Why store `unit_price` in order_items?**
Product prices can change over time. By snapshotting the price at order-creation time into `unit_price`, the order total remains historically accurate even if the product price is later edited.

**Relationships:**
- `Order.items` → list of `OrderItem` objects (one order has many items)
- `OrderItem.product` → the `Product` object for that line
- `cascade="all, delete-orphan"` on `Order.items` means deleting an order automatically deletes all its line items

---

### 3.4 Schemas (`app/schemas/`)

Schemas are **Pydantic models** — they define the shape of data coming IN (request body) and going OUT (response body). They are completely separate from the ORM models.

#### Why separate schemas from models?

| ORM Model | Pydantic Schema |
|---|---|
| Defines DB table structure | Defines API contract |
| Has relationships, DB types | Has validators, field aliases |
| Used by SQLAlchemy | Used by FastAPI |

Example — `ProductCreate` vs `ProductResponse`:
- `ProductCreate` has no `id` or `created_at` (client doesn't send these)
- `ProductResponse` has `id` and `created_at` (server sends these back)
- `ProductUpdate` makes all fields `Optional` so partial updates work

**Validators:**
```python
@field_validator("price")
def price_must_be_positive(cls, v):
    if v <= 0:
        raise ValueError("Price must be greater than 0")
    return v
```
FastAPI runs these automatically before the route function is called. If validation fails, FastAPI returns `422 Unprocessable Entity` with a detailed error message — the route function is never reached.

---

### 3.5 Routers (`app/routers/`)

Each router file handles one resource (products, customers, orders, dashboard).

The pattern used in every route:
```python
def some_route(payload: SomeSchema, db: Session = Depends(get_db)):
    # 1. Validate business rules (uniqueness, stock, etc.)
    # 2. Perform DB operation
    # 3. Commit + return
```

---

## 4. API Reference with Logic

### 4.1 Products API

#### `POST /products/` — Create Product

**Flow:**
1. FastAPI deserializes request body → `ProductCreate` schema
2. Pydantic validates: price > 0, quantity ≥ 0
3. Route queries DB: does a product with this SKU already exist?
4. If yes → raise `409 Conflict`
5. If no → create `Product` ORM object, `db.add()`, `db.commit()`
6. Return `ProductResponse` (201 Created)

**Why check SKU before insert?**
The DB has a unique constraint, but catching the constraint violation and returning a meaningful `409` error is better UX than letting a raw `IntegrityError` bubble up.

---

#### `GET /products/` — List All Products

Simple query: `db.query(Product).all()` — returns every row in the products table as a list.

---

#### `GET /products/{id}` — Get Single Product

Queries by primary key. Returns `404` if not found. FastAPI automatically extracts `{id}` from the URL path and passes it as a Python int.

---

#### `PUT /products/{id}` — Update Product

**Flow:**
1. Fetch product by ID → 404 if missing
2. If a new SKU is provided AND it's different from the current SKU → check uniqueness
3. `payload.model_dump(exclude_unset=True)` returns only fields the client actually sent (partial update support)
4. `setattr(product, field, value)` updates each field on the ORM object
5. `db.commit()` persists changes

`exclude_unset=True` is key — if the client sends `{"price": 50}`, only `price` is updated; `name`, `sku`, `quantity` remain untouched.

---

#### `DELETE /products/{id}` — Delete Product

Fetches, deletes, commits. Returns `204 No Content` (no body). `204` is the correct HTTP status for a successful delete — not `200`.

---

### 4.2 Customers API

Same pattern as Products. Key difference: no `PUT` endpoint — the spec only requires create, read, and delete for customers.

#### `POST /customers/` — Create Customer

The `email` field uses Pydantic's `EmailStr` type which validates the email format (checks for `@`, valid domain structure, etc.) before the route even runs. Then a uniqueness check is done at the application level.

---

### 4.3 Orders API

This is the most complex part of the system.

#### `POST /orders/` — Create Order

This is a **database transaction** — either everything succeeds or nothing is saved.

**Full flow step by step:**

```
Client sends:
{
  "customer_id": 1,
  "items": [
    { "product_id": 1, "quantity": 3 },
    { "product_id": 2, "quantity": 1 }
  ]
}
```

**Step 1 — Validate customer exists**
```python
customer = db.query(Customer).filter(Customer.id == payload.customer_id).first()
if not customer: raise 404
```

**Step 2 — Validate all products and stock (before touching anything)**
```python
for item in payload.items:
    product = db.query(Product).filter(Product.id == item.product_id).first()
    if not product: raise 404
    if product.quantity < item.quantity: raise 422
    total += product.price * item.quantity
    resolved_items.append((product, item.quantity))
```
All products are validated first. If item 3 of 5 has insufficient stock, nothing is created — no partial orders.

**Step 3 — Create the Order record**
```python
order = Order(customer_id=payload.customer_id, total_amount=round(total, 2))
db.add(order)
db.flush()  # gets the auto-generated order.id without committing
```
`db.flush()` sends the INSERT to the DB within the transaction so we get the auto-generated `order.id`, but the transaction is NOT committed yet. If something fails in Step 4, the whole thing rolls back.

**Step 4 — Create OrderItems + reduce stock**
```python
for product, qty in resolved_items:
    order_item = OrderItem(order_id=order.id, product_id=product.id,
                           quantity=qty, unit_price=product.price)
    db.add(order_item)
    product.quantity -= qty  # reduce stock
```
`unit_price` is snapshotted from the current product price at this moment.

**Step 5 — Commit**
```python
db.commit()
```
All changes (order row, order_item rows, product quantity updates) are committed atomically. If any SQL fails, SQLAlchemy rolls back everything.

---

#### `DELETE /orders/{id}` — Cancel Order (Stock Restoration)

**Flow:**
1. Load order with all its items (`joinedload` to avoid N+1 queries)
2. For each order item → find the product → add `item.quantity` back to `product.quantity`
3. Delete the order (`cascade` handles deleting order_items automatically)
4. Commit

This ensures inventory is always consistent — cancelling an order never leaves stock in a reduced state.

---

#### `GET /orders/` and `GET /orders/{id}`

Both use `joinedload(Order.items)` which tells SQLAlchemy to fetch order items in the same query using a SQL JOIN, avoiding the N+1 query problem (where fetching 100 orders would result in 101 queries).

---

### 4.4 Dashboard API

#### `GET /dashboard/`

Four separate queries, all read-only:
```python
total_products = db.query(Product).count()
total_customers = db.query(Customer).count()
total_orders = db.query(Order).count()
low_stock = db.query(Product).filter(Product.quantity < 10).all()
```

`LOW_STOCK_THRESHOLD = 10` is defined as a module-level constant so it can be easily changed in one place.

Returns a plain dict (not a Pydantic model) since the shape is fixed and non-recursive.

---

## 5. Business Rules Explained

| Rule | Where Enforced | What Happens if Violated |
|---|---|---|
| SKU uniqueness | App layer (router) + DB constraint | `409 Conflict` |
| Email uniqueness | App layer (router) + DB constraint | `409 Conflict` |
| Price > 0 | Pydantic schema validator | `422 Unprocessable Entity` |
| Quantity ≥ 0 | Pydantic schema validator | `422 Unprocessable Entity` |
| Stock sufficient for order | App layer (router), pre-commit | `422 Unprocessable Entity` |
| Total auto-calculated | App layer (router), never trusted from client | Always correct |
| Stock reduces on order | App layer, same transaction as order creation | Atomic — no inconsistency |
| Stock restores on cancel | App layer (DELETE /orders) | Inventory always consistent |

**Why double-enforce (app layer + DB constraint)?**
The app layer gives a friendly, descriptive error message. The DB constraint is the last line of defence against race conditions or bugs. Both are needed.

---

## 6. Frontend Deep Dive

### 6.1 Entry Point

**`src/main.jsx`**
Bootstraps React, renders `<App />` into `#root`, and places `<Toaster />` globally so any component can trigger toast notifications without prop drilling.

**`src/App.jsx`**
- Sets up `BrowserRouter` for client-side routing
- Defines the `<nav>` with `NavLink` (auto-applies active styles)
- Declares all four `<Route>` entries mapping paths to page components

---

### 6.2 API Client — `src/api/client.js`

```javascript
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8000',
})
```

One shared Axios instance with the base URL read from an environment variable. All API functions are grouped by resource:

```javascript
export const productsApi = {
  getAll: () => api.get('/products/'),
  create: (data) => api.post('/products/', data),
  ...
}
```

**Why group them here instead of inline in components?**
- Single place to change the base URL or add auth headers later
- Components stay clean — they just call `productsApi.create(data)`, no URL strings scattered around
- Easy to mock in tests

---

### 6.3 Pages & Components

#### `Dashboard.jsx`
- Calls `dashboardApi.get()` on mount via `useEffect`
- Renders 3 stat cards and a low-stock table
- Stock < 10 shows quantity in red as a visual alert

#### `Products.jsx` + `ProductModal.jsx`
- `Products.jsx` owns the data: fetches list, handles delete, controls modal visibility
- `ProductModal.jsx` is purely presentational + form logic
- Same modal is reused for both Add (no `product` prop) and Edit (receives `product` prop)
- On edit, form is pre-populated with `product?.name || ''`
- `onSaved` callback lets the modal tell the parent to refresh the list and close

#### `Customers.jsx` + `CustomerModal.jsx`
Same pattern as Products. Simpler because there's no edit — only add and delete.

#### `Orders.jsx` + `CreateOrderModal.jsx` + `OrderDetailModal.jsx`

**`CreateOrderModal.jsx`** is the most complex frontend component:
1. On mount, fetches both customers AND products in parallel (`Promise.all`)
2. Maintains a dynamic `items` array — user can add/remove line items
3. Product dropdown shows current stock so user knows availability before submitting
4. On submit, maps the form state to the API payload shape:
   ```javascript
   { customer_id: int, items: [{ product_id: int, quantity: int }] }
   ```
5. Error from the API (e.g. insufficient stock) is shown as a toast

**`OrderDetailModal.jsx`** is read-only — receives the order object as a prop and displays items in a table with subtotals calculated client-side (`qty × unit_price`).

---

## 7. Data Flow Diagrams

### 7.1 Create Order Flow (Most Complex)

```
User fills CreateOrderModal
        │
        ▼
ordersApi.create({ customer_id, items })
        │
        ▼
POST /orders/  →  FastAPI receives request
        │
        ▼
Pydantic validates OrderCreate schema
  - items not empty
  - each quantity ≥ 1
        │
        ▼
Router: validate customer exists         → 404 if not
        │
        ▼
Router: for each item
  - validate product exists              → 404 if not
  - validate product.quantity ≥ qty      → 422 if insufficient
  - snapshot unit_price = product.price
  - accumulate total
        │
        ▼
db.flush() → create Order row (get order.id)
        │
        ▼
for each item:
  - create OrderItem(order_id, product_id, qty, unit_price)
  - product.quantity -= qty
        │
        ▼
db.commit() → all changes saved atomically
        │
        ▼
Return OrderResponse (201 Created)
        │
        ▼
Frontend: toast "Order created" + refresh orders list
```

---

### 7.2 Request Lifecycle

```
Browser                  Nginx (frontend)         FastAPI (backend)         PostgreSQL
  │                           │                         │                       │
  │── GET /                   │                         │                       │
  │        ◄── index.html ────│                         │                       │
  │                           │                         │                       │
  │── GET /products (React) ──────────────────────────► │                       │
  │                                                      │── SELECT * FROM ────► │
  │                                                      │   products           │
  │                                                      │◄──────── rows ────── │
  │◄────────────────── JSON response ───────────────────│                       │
  │                           │                         │                       │
  │── POST /orders ───────────────────────────────────► │                       │
  │                                                      │── BEGIN TX ─────────► │
  │                                                      │── INSERT order ─────► │
  │                                                      │── INSERT items ─────► │
  │                                                      │── UPDATE stock ─────► │
  │                                                      │── COMMIT ───────────► │
  │◄───────────────── 201 Created ──────────────────────│                       │
```

---

## 8. Docker & Infrastructure

### How docker-compose.yml wires everything together

```yaml
db:
  image: postgres:15-alpine         # Official Postgres, minimal Alpine base
  volumes:
    - postgres_data:/var/lib/postgresql/data  # Named volume = data persists
  healthcheck:                      # Backend waits for DB to be truly ready
    test: pg_isready ...

backend:
  build: ./backend                  # Builds from backend/Dockerfile
  depends_on:
    db:
      condition: service_healthy    # Won't start until DB passes health check
  environment:
    DATABASE_URL: postgresql://...  # Connection string injected at runtime

frontend:
  build:
    context: ./frontend
    args:
      VITE_API_URL: ...             # Injected at BUILD TIME (Vite bakes it in)
  depends_on:
    - backend
```

### Why `depends_on: condition: service_healthy`?

Without this, Docker starts the backend container the moment the DB container starts — but Postgres takes a few seconds to initialize. The backend would fail to connect and crash. The `healthcheck` runs `pg_isready` every 10s; only once it passes does Docker start the backend.

### Frontend Dockerfile — Multi-stage Build

```dockerfile
# Stage 1: Builder (node:20-alpine)
COPY package*.json ./
RUN npm ci          # Install exact versions from package-lock.json
COPY . .
RUN npm run build   # Vite compiles JSX → static HTML/CSS/JS in /app/dist

# Stage 2: Serve (nginx:alpine)
COPY --from=builder /app/dist /usr/share/nginx/html
```

The final image contains only Nginx + the static files — no Node.js, no source code, no node_modules. This makes it ~25MB instead of ~500MB.

### `nginx.conf` — SPA Routing

```nginx
location / {
    try_files $uri $uri/ /index.html;
}
```

Without this, refreshing the browser on `/products` would return a 404 because Nginx would look for a file called `products` — it doesn't exist. This line tells Nginx: if the file doesn't exist, serve `index.html` and let React Router handle the path client-side.

---

## 9. Environment Variables

| Variable | Used By | Description |
|---|---|---|
| `POSTGRES_DB` | docker-compose → db | Database name |
| `POSTGRES_USER` | docker-compose → db | DB user |
| `POSTGRES_PASSWORD` | docker-compose → db | DB password |
| `DATABASE_URL` | backend | Full Postgres connection string |
| `ALLOWED_ORIGINS` | backend | Comma-separated list of allowed CORS origins |
| `VITE_API_URL` | frontend (build time) | Backend base URL baked into the JS bundle |

**Important:** `VITE_API_URL` is a **build-time** variable. Vite replaces `import.meta.env.VITE_API_URL` with the actual string during `npm run build`. Changing it after the build has no effect — you must rebuild the frontend image.

---

## 10. Error Handling Strategy

### Backend

| Scenario | HTTP Status | Response |
|---|---|---|
| Resource not found | `404 Not Found` | `{"detail": "Product not found"}` |
| Duplicate SKU / email | `409 Conflict` | `{"detail": "Product with SKU '...' already exists"}` |
| Invalid input (bad type, missing field) | `422 Unprocessable Entity` | Pydantic error details |
| Insufficient stock | `422 Unprocessable Entity` | `{"detail": "Insufficient stock for '...'"}` |
| Successful create | `201 Created` | Full resource object |
| Successful delete | `204 No Content` | Empty body |
| Successful read/update | `200 OK` | Resource object or list |

### Frontend

Every API call is wrapped in `try/catch`:
```javascript
try {
  await productsApi.create(payload)
  toast.success('Product created')
  onSaved()
} catch (err) {
  toast.error(err.response?.data?.detail || 'Error saving product')
}
```

`err.response?.data?.detail` extracts the backend's specific error message (e.g. "Insufficient stock for 'Dell Laptop'"). If the error shape is unexpected, it falls back to a generic message. The `?.` optional chaining prevents crashes if the error has no response (e.g. network timeout).
