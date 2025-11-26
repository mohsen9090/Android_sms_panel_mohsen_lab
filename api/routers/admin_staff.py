from fastapi import APIRouter, Form, HTTPException, Request
from fastapi.responses import JSONResponse
import sqlite3, hashlib, time

router = APIRouter(prefix="/api/v1/admin/staff", tags=["admin-staff"])
DB = "/var/www/lab.claude24/api/lab.db"

def h(pw: str) -> str:
    return hashlib.sha256(("lab24:" + pw).encode()).hexdigest()

def db():
    c = sqlite3.connect(DB)
    c.row_factory = sqlite3.Row
    return c

@router.get("/ping")
def ping():
    return {"ok": True, "router": "admin_staff_v2"}

@router.post("/add")
def add_staff(
    request: Request,
    lab_id: int = Form(...),
    username: str = Form(...),
    password: str = Form(...)
):
    if len(password) < 8:
        raise HTTPException(status_code=400, detail="weak password")

    ph  = h(password)
    now = str(int(time.time()))
    conn = db()
    cur  = conn.cursor()

    # درج/به‌روزرسانی در lab_users
    cur.execute("""
        INSERT OR REPLACE INTO lab_users (username, password_hash, created_at)
        VALUES (?, ?, ?)
    """, (username, ph, now))

    # همزمان sync به staff_users (برای لاگین استاف)
    cur.execute("""
        INSERT OR REPLACE INTO staff_users (username, password_hash, role, created_at)
        VALUES (?, ?, 'uploader', ?)
    """, (username, ph, now))

    conn.commit()
    conn.close()
    return JSONResponse({"ok": True, "username": username, "lab_id": lab_id})
