from fastapi import APIRouter, Form, File, UploadFile, HTTPException, Header
import os, time, shutil, sqlite3

router = APIRouter()
DB="/var/www/lab.claude24/api/lab.db"
UPLOAD_DIR="/var/www/lab.claude24/uploads"

def db():
    c = sqlite3.connect(DB, check_same_thread=False)
    c.row_factory = sqlite3.Row
    return c

@router.post("/upload_card")
def upload_card(adm_code: str = Form(...), file: UploadFile = File(...)):
    c = db()
    row = c.execute("SELECT * FROM admissions WHERE adm_code=?", (adm_code,)).fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="کارت یافت نشد")
    if row["locked"]:
        raise HTTPException(status_code=403, detail="پذیرش قفل شده و قابل آپلود نیست")
    os.makedirs(f"{UPLOAD_DIR}/{adm_code}", exist_ok=True)
    dest = f"{UPLOAD_DIR}/{adm_code}/card_{int(time.time())}.jpg"
    with open(dest, "wb") as f:
        shutil.copyfileobj(file.file, f)
    c.execute("UPDATE admissions SET card_path=?, timeline=COALESCE(timeline,'')||? WHERE adm_code=?",
              (dest, "\nآپلود کارت "+time.strftime("%Y-%m-%d %H:%M:%S"), adm_code))
    c.commit()
    return {"message":"کارت با موفقیت بارگذاری شد ✅"}

@router.post("/upload_result")
def upload_result(adm_code: str = Form(...), file: UploadFile = File(...), complete: int = Form(0)):
    c = db()
    row = c.execute("SELECT * FROM admissions WHERE adm_code=?", (adm_code,)).fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="پذیرش یافت نشد")
    if row["locked"]:
        raise HTTPException(status_code=403, detail="پذیرش قفل شده و قابل آپلود نیست")
    os.makedirs(f"{UPLOAD_DIR}/{adm_code}", exist_ok=True)
    dest = f"{UPLOAD_DIR}/{adm_code}/result_{int(time.time())}.pdf"
    with open(dest, "wb") as f:
        shutil.copyfileobj(file.file, f)
    c.execute("UPDATE admissions SET result_path=?, timeline=COALESCE(timeline,'')||? WHERE adm_code=?",
              (dest, "\nآپلود نتیجه "+time.strftime("%Y-%m-%d %H:%M:%S"), adm_code))
    if str(complete) in ("1","true","True"):
        c.execute("UPDATE admissions SET status=?, locked=1, timeline=COALESCE(timeline,'')||? WHERE adm_code=?",
                  ("completed","\nتکمیل و قفل توسط کارمند: "+time.strftime("%Y-%m-%d %H:%M:%S"),adm_code))
    c.commit()
    return {"message":"نتیجه با موفقیت بارگذاری شد ✅"}

@router.post("/unlock_admission")
def unlock_admission(adm_code: str = Form(...), x_central_key: str | None = Header(None, convert_underscores=False)):
    central_key = "MASTER_KEY_123"
    if x_central_key != central_key:
        raise HTTPException(status_code=401, detail="کلید مرکزی معتبر نیست")
    c = db()
    row = c.execute("SELECT * FROM admissions WHERE adm_code=?", (adm_code,)).fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="پذیرش یافت نشد")
    c.execute("UPDATE admissions SET locked=0, status=?, timeline=COALESCE(timeline,'')||? WHERE adm_code=?",
              ("pending","\nبازگشایی توسط مرکز: "+time.strftime("%Y-%m-%d %H:%M:%S"),adm_code))
    c.commit()
    return {"message":"پذیرش باز شد (Unlocked) ✅"}
