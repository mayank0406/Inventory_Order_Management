# Frontend — React + Vite

React frontend for the Inventory & Order Management System.

## Requirements

- Node.js 20+
- npm 10+

## Local Setup

### 1. Install Dependencies
```bash
cd frontend
npm install
```

### 2. Configure Environment
```bash
cp .env.example .env
```
Edit `.env`:
```env
VITE_API_URL=http://localhost:8000
```

### 3. Run Development Server
```bash
npm run dev
```

Frontend will be available at http://localhost:3000

### 4. Build for Production
```bash
npm run build
```

## Pages & Features

| Page | Route | Features |
|---|---|---|
| Dashboard | `/` | Stats cards, low stock alert table |
| Products | `/products` | Add, edit, delete products |
| Customers | `/customers` | Add, delete customers |
| Orders | `/orders` | Create order, view details, cancel order |

## Project Structure

```
src/
├── api/
│   └── client.js          # Axios API client
├── components/
│   ├── Dashboard/
│   │   └── Dashboard.jsx
│   ├── Products/
│   │   ├── Products.jsx
│   │   └── ProductModal.jsx
│   ├── Customers/
│   │   ├── Customers.jsx
│   │   └── CustomerModal.jsx
│   └── Orders/
│       ├── Orders.jsx
│       ├── CreateOrderModal.jsx
│       └── OrderDetailModal.jsx
├── App.jsx
├── main.jsx
└── index.css
```

## Docker

### Build Image
```bash
docker build --build-arg VITE_API_URL=https://your-backend-url.com -t inventory-frontend .
```

> Note: `VITE_API_URL` must be passed at **build time** because Vite bakes it into the static bundle.

## Deployment on Vercel

### Option A — GitHub Integration (Recommended)
1. Push code to GitHub
2. Go to [vercel.com](https://vercel.com) → New Project → Import your repo
3. Set **Root Directory** to `frontend`
4. Add environment variable:
   - `VITE_API_URL` = `https://your-backend-url.onrender.com`
5. Click **Deploy**

### Option B — Vercel CLI
```bash
npm install -g vercel
cd frontend
vercel --prod
```
Set `VITE_API_URL` in Vercel project settings under Environment Variables.

## Deployment on Netlify

1. Go to [netlify.com](https://netlify.com) → New site → Import from Git
2. Set **Base directory**: `frontend`
3. Set **Build command**: `npm run build`
4. Set **Publish directory**: `frontend/dist`
5. Add environment variable `VITE_API_URL` in Site Settings → Environment Variables
6. Redeploy after adding env variables
