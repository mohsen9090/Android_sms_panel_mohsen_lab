from fastapi import APIRouter, Header, HTTPException, Form
import sqlite3, os

DB="/var/www/lab.claude24/api/lab.db"
ADMIN_KEY=os.getenv("LAB_ADMIN_KEY","")

def db():
    c=sqlite3.connect(DB); c.row_factory=sqlite3.Row; return c

def require_admin(key):
    if not ADMIN_KEY or key!=ADMIN_KEY:
        raise HTTPException(401, "admin key required")

router=APIRouter(prefix="/api/v1/admin", tags=["admin"])

@router.post("/unlock")
async def unlock_admission(admission_id:int=Form(...), x_admin_key:str=Header(None)):
    require_admin(x_admin_key)
    con=db()
    try:
        with con:
            con.execute("UPDATE admissions SET status='processing' WHERE id=?", (admission_id,))
        return {"ok":True, "admission_id": admission_id, "status":"processing"}
    finally:
        con.close()
