from fastapi import APIRouter, UploadFile, Form, File
from fastapi.responses import JSONResponse
import sqlite3, os, time, shutil

# همه‌ی اندپوینت‌ها زیر /api/v1 هستند
router = APIRouter(prefix="/api/v1")

DB = "/var/www/lab.claude24/api/lab.db"
UPLOAD_ROOT = "/var/www/lab.claude24/api/uploads/patient"

def db():
    c = sqlite3.connect(DB, check_same_thread=False)
    c.row_factory = sqlite3.Row
    return c

def now(): return int(time.time())

@router.post("/patient/chat/send")
async def chat_send(patient_code: str = Form(...), message: str = Form(...)):
    c = db()
    with c:
        c.execute(
            "INSERT INTO chat_messages (patient_code, sender, message, timestamp) VALUES (?,?,?,?)",
            (patient_code, "patient", message, now())
        )
        c.execute(
            "INSERT INTO patient_timeline (patient_code, type, content, timestamp) VALUES (?,?,?,?)",
            (patient_code, "chat", message, now())
        )
    return {"status": "ok", "msg": "✅ پیام ثبت شد"}

@router.get("/patient/chat/{code}")
async def chat_get(code: str):
    c = db()
    rows = c.execute(
        "SELECT * FROM chat_messages WHERE patient_code=? ORDER BY id ASC",
        (code,)
    ).fetchall()
    return {"chat": [dict(r) for r in rows]}

@router.post("/patient/upload")
async def upload_file(patient_code: str = Form(...), file: UploadFile = File(...)):
    folder = os.path.join(UPLOAD_ROOT, patient_code)
    os.makedirs(folder, exist_ok=True)
    filename = f"{int(time.time())}_{file.filename}"
    path = os.path.join(folder, filename)
    with open(path, "wb") as f:
        shutil.copyfileobj(file.file, f)
    c = db()
    with c:
        c.execute(
            "INSERT INTO patient_timeline (patient_code, type, file_path, timestamp) VALUES (?,?,?,?)",
            (patient_code, "file", path, now())
        )
    return {"status": "ok", "msg": "✅ فایل ذخیره شد", "path": path}

@router.post("/patient/location")
async def post_location(patient_code: str = Form(...), location_id: int = Form(...)):
    c = db()
    with c:
        c.execute(
            "INSERT INTO patient_timeline (patient_code, type, location_id, timestamp) VALUES (?,?,?,?)",
            (patient_code, "location", location_id, now())
        )
    return {"status": "ok", "msg": f"✅ مکان {location_id} ثبت شد"}

@router.get("/patient/timeline/{code}")
async def get_timeline(code: str):
    t24h = int(time.time()) - 86400
    c = db()
    rows = c.execute(
        "SELECT * FROM patient_timeline WHERE patient_code=? AND timestamp>=? ORDER BY id ASC",
        (code, t24h)
    ).fetchall()
    return {"timeline": [dict(r) for r in rows]}
