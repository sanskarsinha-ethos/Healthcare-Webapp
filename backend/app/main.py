"""
Healthcare AI — FastAPI Backend
Main application entry point
"""
import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv

load_dotenv()

from app.database.mongo import connect_db
from app.routes import auth, skin_cancer, cdss

app = FastAPI(
    title="Healthcare AI API",
    description="Skin Cancer Detection + XAI Clinical Decision Support System",
    version="1.0.0",
    docs_url="/api/docs",
    redoc_url="/api/redoc",
)

# ── CORS ──────────────────────────────────────────────────────────────────────
origins = os.getenv("CORS_ORIGINS", "http://localhost:5173,http://localhost:3000").split(",")

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ── Startup ───────────────────────────────────────────────────────────────────
@app.on_event("startup")
async def startup():
    await connect_db()


# ── Routers ───────────────────────────────────────────────────────────────────
app.include_router(auth.router,         prefix="/api/auth", tags=["Authentication"])
app.include_router(skin_cancer.router,  prefix="/api/skin", tags=["Skin Cancer"])
app.include_router(cdss.router,         prefix="/api/cdss", tags=["CDSS"])


@app.get("/", tags=["Health"])
def root():
    return {"status": "ok", "message": "Healthcare AI API is running"}
