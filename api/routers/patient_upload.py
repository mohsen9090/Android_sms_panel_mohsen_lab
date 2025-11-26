from fastapi import APIRouter, UploadFile, Form
from fastapi.responses import JSONResponse
import os, time, sqlite3

router = APIRouter(prefix="/api/v1/patient", tags=["upload"])
DB_PATH = "/var/www/lab.claude24/api/lab.db"
UPLOAD_DIR = "/var/www/lab.claude24/api/uploads/results"

def db():
    c = sqlite3.connect(DB_PATH, check_same_thread=False)
    c.row_factory = sqlite3.Row
    return c

def now(): return int(time.time())

@router.post("/upload")
async def upload_result(patient_code: str = Form(...), file: UploadFile = None):
    if not file:
        return JSONResponse({"error": "فایل ارسال نشده"}, status_code=400)
    os.makedirs(UPLOAD_DIR, exist_ok=True)
    fname = f"{patient_code}_result_{int(time.time())}_{file.filename}"
    fpath = os.path.join(UPLOAD_DIR, fname)
    with open(fpath, "wb") as f:
        f.write(await file.read())
    # insert timeline record
    c = db()
    with c:
        c.execute("""INSERT INTO patient_timeline (patient_code, type, content, file_path, timestamp)
                     VALUES (?, ?, ?, ?, ?)""",
                  (patient_code, "upload", "نتیجه آپلود شد", fpath, now()))
    url = f"https://lab.lab.khoongironline.com/uploads/results/{fname}"
    return {"status":"ok", "file":url, "msg":f"✅ فایل برای {patient_code} ذخیره شد"}
