from fastapi import APIRouter, Query, HTTPException
import sqlite3, os

router = APIRouter(prefix="/api/v1/patient", tags=["Patient"])

DB = "/var/www/lab.claude24/api/lab.db"

def db():
    conn = sqlite3.connect(DB, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    return conn

@router.get("/")
def get_patient(national_id: str = Query(...), admission_code: str = Query(...)):
    conn = db()
    cur = conn.cursor()
    cur.execute("""
        SELECT * FROM admissions 
        WHERE (admission_code = ? OR adm_code = ?)
          AND national_id = ?
          AND status IN ('active', 'pending', 'completed')
        LIMIT 1
    """, (admission_code, admission_code, national_id))
    row = cur.fetchone()
    conn.close()
    if not row:
        raise HTTPException(status_code=404, detail="Not Found")
    return dict(row)
