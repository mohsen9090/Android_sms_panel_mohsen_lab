from fastapi import APIRouter, Form
import sqlite3, time, os

router = APIRouter(prefix="/api/v1/staff", tags=["staff"])

DB = "/var/www/lab.claude24/api/lab.db"

def db():
    conn = sqlite3.connect(DB)
    conn.row_factory = sqlite3.Row
    return conn

@router.post("/admission")
def create_admission(
    first_name: str = Form(...),
    last_name: str = Form(...),
    national_id: str = Form(...),
    age: str = Form(...),
    address: str = Form(...),
    disease: str = Form(...)
):
    conn = db()
    adm_code = f"ADM{int(time.time())}"
    with conn:
        conn.execute("""
            INSERT INTO admissions (adm_code, first_name, last_name, national_id, age, address, disease, status)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        """, (adm_code, first_name, last_name, national_id, age, address, disease, "active"))
    return {"status": "ok", "adm_code": adm_code}
