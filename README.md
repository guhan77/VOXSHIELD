# VOXSHIELD - AI-Powered Voice Cloning & Deepfake Impersonation Detection System

A simple, intuitive web application for detecting AI-generated (synthetic) speech and optionally comparing voice similarity between two recordings.

## Features

1. **Audio Analysis** - Upload or record audio to detect synthetic speech
2. **Voice Comparison** - Optional feature to compare two voice recordings
3. **History & Reports** - View past analyses and download reports
4. **Clean, Modern UI** - White workspace with blue accents and responsive design

## Tech Stack

- **Frontend**: React + TypeScript + Vite
- **Backend**: Python FastAPI
- **Database**: SQLite (local persistent database)
- **Deployment**: Vercel (frontend), Render (backend)
- **Version Control**: GitHub

## Project Structure

```
voxshield/
├── frontend/           # React + TypeScript application
│   ├── src/
│   │   ├── components/ # Reusable UI components
│   │   ├── pages/      # Page components
│   │   ├── services/   # API services
│   │   ├── types/      # TypeScript types
│   │   ├── hooks/      # Custom React hooks
│   │   └── utils/      # Utility functions
│   └── ...
├── backend/            # FastAPI application
│   ├── app/
│   │   ├── api/        # API routes
│   │   ├── models/     # Pydantic models
│   │   ├── services/   # Business logic
│   │   ├── core/       # Core configuration
│   │   └── db/         # Database models
│   └── ...
└── README.md
```

## Getting Started

### Prerequisites

- Node.js 18+
- Python 3.10+
- Git

The backend creates `backend/voxshield.db` automatically on first startup. Analysis and comparison results are stored there and shown in History. The database file is local runtime data and is excluded from Git.

### Frontend Setup

```bash
cd frontend
npm install
npm run dev -- --host 127.0.0.1
```

### Backend Setup

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate  # Windows
pip install -r requirements.txt
python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

The frontend uses `http://localhost:8000` by default. The API allows requests from both local Vite origins (`localhost:3000` and `127.0.0.1:3000`). Open the web app at `http://127.0.0.1:3000` and the API docs at `http://127.0.0.1:8000/docs`.

## Deployment

- Frontend: Vercel
- Backend: Render
- Database: SQLite for local use. Use a managed database for deployments where the filesystem is ephemeral.

## License

MIT
