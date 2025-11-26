from fastapi import APIRouter, Header, HTTPException
from fastapi.responses import JSONResponse
import sqlite3, time

router = APIRouter(prefix="/api/v1/staff", tags=["staff"])

DB="/var/www/lab.claude24/api/lab.db"

def db():
    c=sqlite3.connect(DB)
    c.row_factory=sqlite3.Row
    return c

@router.get("/me")
def staff_me(authorization: str = Header(None)):
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="missing token")
    token = authorization.split("Bearer ")[1].strip()

    # استخراج username از توکن
    if not token.startswith("stf-"):
        raise HTTPException(status_code=401, detail="invalid token format")
    try:
        parts = token.split("-")
        username_hash = parts[2]
    except Exception:
        raise HTTPException(status_code=401, detail="bad token")

    conn = db(); cur = conn.cursor()
    # جستجو در staff_users
    cur.execute("SELECT username, role, created_at FROM staff_users WHERE abs(hash(username)) % 100000 = ?", (int(username_hash),))
    row = cur.fetchone()
    conn.close()
    if not row:
        raise HTTPException(status_code=404, detail="user not found")

    return JSONResponse({
        "username": row["username"],
        "role": row["role"],
        "created_at": row["created_at"],
        "checked_at": int(time.time())
    })
