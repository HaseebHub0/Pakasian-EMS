# HRMS System - Attendance & Biometric Management

A full-stack HRMS (Human Resource Management System) with attendance tracking and biometric integration.

## Project Structure

```
hrms-system/
├── frontend/     # React + Vite frontend
└── backend/      # Node.js + Express backend
```

## Setup Instructions

### Backend Setup

1. Navigate to backend directory:
```bash
cd backend
```

2. Install dependencies:
```bash
npm install
```

3. Create `.env` file (copy from `.env.example`):
```bash
cp .env.example .env
```

4. Update `.env` with your configuration:
   - Set `MONGODB_URI` to your MongoDB connection string
   - Set `JWT_SECRET` to a secure random string
   - Set `CLIENT_URL` to `http://localhost:3000` (frontend URL)

5. Start the backend server:
```bash
npm run dev
```

Backend will run on `http://localhost:5000`

### Frontend Setup

1. Navigate to frontend directory:
```bash
cd frontend
```

2. Install dependencies:
```bash
npm install
```

3. Create `.env` file (copy from `.env.example`):
```bash
cp .env.example .env
```

4. Start the frontend development server:
```bash
npm run dev
```

Frontend will run on `http://localhost:3000`

## Backend-Frontend Connection

The frontend is configured to connect to the backend through:

1. **Development Mode**: Vite proxy forwards `/api` requests to `http://localhost:5000`
2. **Production Mode**: Uses `VITE_API_URL` from `.env` file

### API Endpoints

- `POST /api/auth/login` - User login
- `POST /api/auth/register` - User registration  
- `GET /api/auth/me` - Get current user (protected)

### CORS Configuration

Backend CORS is configured to accept requests from `CLIENT_URL` (default: `http://localhost:3000`)

## Notes

- Tailwind CSS warnings in `index.css` are harmless - they're just CSS linter warnings
- Make sure MongoDB is running before starting the backend
- Both servers need to be running for the application to work properly
