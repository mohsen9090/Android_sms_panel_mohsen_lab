from fastapi import APIRouter, Form, HTTPException
from fastapi.responses import JSONResponse
import sqlite3, hashlib, time

router = APIRouter(prefix="/api/v1/staff", tags=["staff"])
DB = "/var/www/lab.claude24/api/lab.db"

def h(pw:str)->str:
    return hashlib.sha256(("lab24:"+pw).encode()).hexdigest()

def db():
    c=sqlite3.connect(DB); c.row_factory=sqlite3.Row; return c

@router.post("/login")
def staff_login(username: str = Form(...), password: str = Form(...)):
    ph = h(password)
    conn = db(); cur = conn.cursor()

    # اول staff_users
    cur.execute("SELECT username, password_hash, role FROM staff_users WHERE username=?", (username,))
    row = cur.fetchone()
    if row:
        if row["password_hash"] != ph:
            raise HTTPException(status_code=401, detail="invalid pass")
        role = row["role"] or "uploader"
    else:
        # fallback: lab_users
        cur.execute("SELECT username, password_hash FROM lab_users WHERE username=?", (username,))
        row2 = cur.fetchone()
        if not row2:
            raise HTTPException(status_code=401, detail="invalid user")
        if row2["password_hash"] != ph:
            raise HTTPException(status_code=401, detail="invalid pass")
        role = "uploader"

    token = f"stf-{int(time.time())}-{abs(hash(username))%100000}"
    return JSONResponse({"access_token": token, "username": username, "role": role})
