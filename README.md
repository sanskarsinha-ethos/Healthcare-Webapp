# HealthAI — Intelligent Clinical Decision Support

A full-stack AI-powered healthcare web application with two modules:

1. **Skin Cancer Detection AI** — CNN-based dermoscopic image classification with Dull Razor preprocessing
2. **Explainable AI + Machine Unlearning CDSS** — Clinical decision support with SHAP/LIME and SISA unlearning

---

## Tech Stack

| Layer      | Technology                                     |
|------------|------------------------------------------------|
| Frontend   | React 18 + Vite + Tailwind CSS                 |
| Backend    | Python FastAPI                                  |
| Auth       | JWT (python-jose) + bcrypt                      |
| ML         | scikit-learn, SHAP, LIME, OpenCV               |
| Database   | MongoDB Atlas (or in-memory fallback)           |
| Styling    | Glassmorphism dark-mode design                  |

---

## Quick Start (Local)

### Prerequisites
- **Node.js** ≥ 18
- **Python** ≥ 3.10
- **pip**

### 1. Backend

```bash
cd backend

# Create virtual environment
python -m venv venv
venv\Scripts\activate        # Windows
# source venv/bin/activate   # Mac/Linux

# Install dependencies
pip install -r requirements.txt

# Run server
uvicorn app.main:app --reload --port 8000
```

The API docs will be available at: http://localhost:8000/api/docs

### 2. Frontend

```bash
cd frontend

# Install dependencies
npm install

# Start dev server
npm run dev
```

Open http://localhost:5173 in your browser.

### 3. Usage

1. **Register** a new account on the Register page
2. **Login** with your credentials
3. **Skin Cancer AI**: Upload a dermoscopic JPEG/PNG → get classification
4. **CDSS + XAI**: Enter patient vitals → view SHAP/LIME charts
5. **Machine Unlearning**: Click "Trigger Unlearning" → check Audit Log

---

## Project Structure

```
SE 67/
├── backend/
│   ├── app/
│   │   ├── main.py                  # FastAPI entry point
│   │   ├── auth/jwt_handler.py      # JWT + bcrypt utilities
│   │   ├── database/mongo.py        # MongoDB + in-memory store
│   │   ├── models/
│   │   │   ├── skin_model.py        # CNN skin cancer classifier
│   │   │   └── cdss_model.py        # RF model + SHAP + LIME + SISA
│   │   ├── preprocessing/
│   │   │   └── dull_razor.py        # Hair removal algorithm
│   │   ├── routes/
│   │   │   ├── auth.py              # Register + Login
│   │   │   ├── skin_cancer.py       # Image prediction
│   │   │   └── cdss.py              # CDSS predict + unlearn + audit
│   │   └── schemas/models.py        # Pydantic schemas
│   ├── .env
│   └── requirements.txt
│
├── frontend/
│   ├── src/
│   │   ├── components/              # Sidebar, LoadingSpinner
│   │   ├── context/AuthContext.jsx   # JWT auth state
│   │   ├── pages/                   # Login, Register, Dashboard, modules
│   │   ├── services/api.js          # Axios with auth interceptor
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── index.html
│   ├── tailwind.config.js
│   └── package.json
│
└── README.md
```

---

## API Endpoints

| Method | Endpoint              | Auth | Description                    |
|--------|-----------------------|------|--------------------------------|
| POST   | `/api/auth/register`  | No   | Create account                 |
| POST   | `/api/auth/login`     | No   | Get JWT token                  |
| POST   | `/api/skin/predict`   | Yes  | Upload image → prediction      |
| POST   | `/api/cdss/predict`   | Yes  | Patient data → risk + XAI      |
| POST   | `/api/cdss/unlearn`   | Yes  | SISA machine unlearning        |
| GET    | `/api/cdss/audit-log` | Yes  | Unlearning audit trail         |

---

## ML Models

### Skin Cancer Classifier
- **Architecture**: VGG16-inspired CNN (supports real .h5 weights)
- **Classes**: Melanoma, Basal Cell Carcinoma, Benign
- **Preprocessing**: Dull Razor (OpenCV blackhat morphology + inpainting)
- **Mode**: Simulation by default; set `SKIN_MODEL_PATH` for real inference

### CDSS Model
- **Algorithm**: RandomForest (120 trees, depth 12)
- **Features**: 10 patient vitals (age, gender, BP, cholesterol, etc.)
- **XAI**: SHAP TreeExplainer + LIME TabularExplainer
- **Unlearning**: SISA approach — shard isolation + partial retraining (<1% drift)

---

## Deployment (Optional)

### Frontend → Vercel
```bash
cd frontend
npx vercel --prod
```

### Backend → Render
1. Push `backend/` to a Git repo
2. Create a Web Service on render.com
3. Set start command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
4. Add environment variables from `.env`
