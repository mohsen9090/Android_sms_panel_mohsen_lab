from fastapi import APIRouter, File, UploadFile, Form, HTTPException
from fastapi.responses import JSONResponse
import os, time, sqlite3

router = APIRouter()
DB = "/var/www/lab.claude24/api/lab.db"
UPLOAD_DIR = "/var/www/lab.claude24/uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)

def db():
    c = sqlite3.connect(DB, check_same_thread=False)
    c.row_factory = sqlite3.Row
    return c

def now(): return int(time.time())

def lock_admission(code:str):
    con=db()
    with con:
        con.execute("UPDATE admissions SET locked=1, status='done' WHERE adm_code=?", (code,))
    con.close()

@router.post("/upload_card")
async def upload_card(adm_code: str = Form(...), file: UploadFile = File(...)):
    con=db()
    ad = con.execute("SELECT * FROM admissions WHERE adm_code=?", (adm_code,)).fetchone()
    if not ad: raise HTTPException(status_code=404, detail="Not Found")
    if ad["locked"] == 1: raise HTTPException(status_code=403, detail="Admission locked")

    fname = f"card_{adm_code}_{int(time.time())}_{file.filename}"
    fpath = os.path.join(UPLOAD_DIR, fname)
    with open(fpath, "wb") as f: f.write(await file.read())

    con.execute("UPDATE admissions SET status='card_uploaded' WHERE adm_code=?", (adm_code,))
    con.commit(); con.close()
    return JSONResponse({"message": f"کارت پذیرش ذخیره شد ✅", "file": fname})

@router.post("/upload_result")
async def upload_result(adm_code: str = Form(...), file: UploadFile = File(...), complete: int = Form(0)):
    con=db()
    ad = con.execute("SELECT * FROM admissions WHERE adm_code=?", (adm_code,)).fetchone()
    if not ad: raise HTTPException(status_code=404, detail="Not Found")
    if ad["locked"] == 1: raise HTTPException(status_code=403, detail="Admission locked")

    fname = f"result_{adm_code}_{int(time.time())}_{file.filename}"
    fpath = os.path.join(UPLOAD_DIR, fname)
    with open(fpath, "wb") as f: f.write(await file.read())

    # اگر استاف خودش نتیجه داده => بلافاصله قفل کن
    con.execute("UPDATE admissions SET status='result_uploaded', locked=? WHERE adm_code=?", (1 if complete else 0, adm_code))
    con.commit(); con.close()

    if complete: lock_admission(adm_code)
    return JSONResponse({"message": f"نتیجه با موفقیت ثبت شد ✅", "file": fname})
