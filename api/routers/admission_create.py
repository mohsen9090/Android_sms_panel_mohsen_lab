from fastapi import APIRouter, Form
from fastapi.responses import JSONResponse
import sqlite3, time

router = APIRouter(prefix="/api/v1")

DB_PATH = "/var/www/lab.claude24/api/lab.db"

def db():
    c = sqlite3.connect(DB_PATH, check_same_thread=False)
    c.row_factory = sqlite3.Row
    return c

def gen_code():
    c = db()
    with c:
        r = c.execute("SELECT MAX(id) FROM admissions").fetchone()[0]
        n = (r or 0) + 1
    return f"ADM{n:04d}"

@router.post("/api/v1/admissions")
def create_admission(first_name: str = Form(""),
                     last_name: str = Form(""),
                     national_id: str = Form(""),
                     phone: str = Form(""),
                     age: str = Form(""),
                     address: str = Form(""),
                     insurance_basic: str = Form(""),
                     insurance_extra: str = Form(""),
                     disease: str = Form("")):
    code = gen_code()
    c = db()
    with c:
        c.execute("""
        INSERT INTO admissions(admission_code,status,first_name,last_name,national_id,phone,age,address)
        VALUES (?, 'active', ?, ?, ?, ?, ?, ?)
        """, (code, first_name, last_name, national_id, phone, age, address))
        c.commit()
    return JSONResponse({"status":"ok","admission_code":code})

@router.post("/admissions")
def create_admission(
    first_name: str = Form(""),
    last_name: str = Form(""),
    national_id: str = Form(""),
    phone: str = Form(""),
    age: str = Form(""),
    address: str = Form(""),
    insurance_basic: str = Form(""),
    insurance_extra: str = Form(""),
    disease: str = Form("")
):
    code = gen_code()
    c = db()
    with c:
        c.execute("""
        INSERT INTO admissions(admission_code,status,first_name,last_name,national_id,phone,age,address)
        VALUES (?, 'active', ?, ?, ?, ?, ?, ?)
        """, (code, first_name, last_name, national_id, phone, age, address))
        c.commit()
    return JSONResponse({"status": "ok", "admission_code": code})
