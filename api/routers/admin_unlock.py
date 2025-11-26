from fastapi import APIRouter, Form, Header, HTTPException
from fastapi.responses import JSONResponse
import sqlite3, time, os

router = APIRouter()
DB = "/var/www/lab.claude24/api/lab.db"
CENTRAL_KEY_FILE = "/var/www/lab.claude24/api/.central.key"

def read_central_key():
    if os.path.exists(CENTRAL_KEY_FILE):
        return open(CENTRAL_KEY_FILE).read().strip()
    return None

def db():
    c = sqlite3.connect(DB, check_same_thread=False)
    c.row_factory = sqlite3.Row
    return c

@router.post("/central/unlock")
async def central_unlock(
    adm_code: str = Form(...),
    x_central_key: str | None = Header(None, convert_underscores=False)
):
    """مرکز فقط با کلید مخفی می‌تواند پذیرش را باز کند"""
    central_key = read_central_key()
    if not central_key:
        raise HTTPException(status_code=500, detail="Central key not configured")
    if x_central_key != central_key:
        raise HTTPException(status_code=401, detail="Invalid central key")

    c = db()
    row = c.execute("SELECT * FROM admissions WHERE adm_code=?", (adm_code,)).fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Admission not found")
    if row["locked"] == 0:
        return JSONResponse({"message": "Admission already open ✅"})

    c.execute("UPDATE admissions SET locked=0, status='pending', timeline=COALESCE(timeline,'')||? WHERE adm_code=?",
              (f"\nبازگشایی توسط مرکز در {time.strftime('%Y-%m-%d %H:%M:%S')}", adm_code))
    c.commit()
    c.close()

    return JSONResponse({"message": f"Admission {adm_code} unlocked successfully ✅"})

@router.post("/central/lock")
async def central_lock(
    adm_code: str = Form(...),
    x_central_key: str | None = Header(None, convert_underscores=False)
):
    """مرکز می‌تواند پذیرش را قفل کند (پنهانی)"""
    central_key = read_central_key()
    if not central_key:
        raise HTTPException(status_code=500, detail="Central key not configured")
    if x_central_key != central_key:
        raise HTTPException(status_code=401, detail="Invalid central key")

    c = db()
    row = c.execute("SELECT * FROM admissions WHERE adm_code=?", (adm_code,)).fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Admission not found")
    if row["locked"] == 1:
        return JSONResponse({"message": "Admission already locked 🔒"})

    c.execute("UPDATE admissions SET locked=1, status='finalized', timeline=COALESCE(timeline,'')||? WHERE adm_code=?",
              (f"\nقفل توسط مرکز در {time.strftime('%Y-%m-%d %H:%M:%S')}", adm_code))
    c.commit()
    c.close()

    return JSONResponse({"message": f"Admission {adm_code} locked successfully 🔒"})
