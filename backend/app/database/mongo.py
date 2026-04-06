"""
Database layer — supports MongoDB Atlas + in-memory fallback.
Set MONGODB_URL in .env to use Atlas; leave empty for in-memory mode.
"""
import os
import logging
from datetime import datetime

logger = logging.getLogger(__name__)

# ── In-memory store ────────────────────────────────────────────────────────────
_mem = {
    "users": {},       # email → user_doc
    "predictions": [], # list
    "audit_logs": [],  # list
}

USE_MONGODB = False
db = None


async def connect_db():
    global db, USE_MONGODB
    url = os.getenv("MONGODB_URL", "").strip()
    if url:
        try:
            from motor.motor_asyncio import AsyncIOMotorClient
            client = AsyncIOMotorClient(url, serverSelectionTimeoutMS=5000)
            db = client[os.getenv("DB_NAME", "healthcare_ai")]
            await client.admin.command("ping")
            USE_MONGODB = True
            logger.info("✅ Connected to MongoDB Atlas")
        except Exception as exc:
            logger.warning(f"⚠️  MongoDB connection failed ({exc}). Using in-memory storage.")
            USE_MONGODB = False
    else:
        logger.info("ℹ️  No MONGODB_URL set — using in-memory storage.")


# ── User operations ────────────────────────────────────────────────────────────
async def find_user_by_email(email: str):
    if USE_MONGODB:
        return await db.users.find_one({"email": email})
    return _mem["users"].get(email)


async def create_user(user_doc: dict):
    if USE_MONGODB:
        await db.users.insert_one(user_doc)
    else:
        _mem["users"][user_doc["email"]] = user_doc


# ── Audit log operations ───────────────────────────────────────────────────────
async def save_audit_log(log_doc: dict):
    if USE_MONGODB:
        await db.audit_logs.insert_one(log_doc)
    else:
        _mem["audit_logs"].append(log_doc)


async def get_audit_logs(limit: int = 100):
    if USE_MONGODB:
        cursor = db.audit_logs.find({}).sort("timestamp", -1).limit(limit)
        logs = await cursor.to_list(length=limit)
        for log in logs:
            log["_id"] = str(log["_id"])
        return logs
    return sorted(_mem["audit_logs"], key=lambda x: x.get("timestamp", ""), reverse=True)[:limit]
