from fastapi import APIRouter, Request, UploadFile, Form
from fastapi.responses import JSONResponse
import sqlite3, time, os

router = APIRouter()
DB = "/var/www/lab.claude24/api/lab.db"

def db():
    c = sqlite3.connect(DB, check_same_thread=False)
    c.row_factory = sqlite3.Row
    return c

@router.post("/login")
async def patient_login(req: Request):
    data = await req.json()
    code, nid = data.get("code"), data.get("nid")
    c=db()
    r=c.execute("SELECT * FROM patients WHERE code=? AND nid=?", (code, nid)).fetchone()
    if r:
        return JSONResponse({"ok": True, "msg": "Welcome"})
    return JSONResponse({"ok": False, "error": "Invalid"}, status_code=401)

@router.get("/timeline")
async def patient_timeline(req: Request):
    code = req.query_params.get("code")
    nid = req.query_params.get("nid")
    if not code or not nid:
        return JSONResponse({"ok": False})
    # داده‌های ساختگی (دمو)
    items = [
        {"text": "🧾 نتیجه آزمایش خون", "link": f"https://lab.claude24.com/demo-results/{code}.pdf"},
        {"text": "🪪 کارت پذیرش", "link": f"https://lab.claude24.com/demo-idcards/{nid}.jpg"},
    ]
    c=db()
    c.execute("CREATE TABLE IF NOT EXISTS patient_uploads (id INTEGER PRIMARY KEY, code TEXT, path TEXT, ts INTEGER)")
    up = c.execute("SELECT path FROM patient_uploads WHERE code=?", (code,)).fetchall()
    for f in up:
        items.append({"text": "📤 فایل آپلود شده", "link": f[0]})
    return JSONResponse({"ok": True, "code": code, "nid": nid, "items": items})

@router.post("/upload")
async def patient_upload(file: UploadFile, code: str = Form(...), nid: str = Form(...)):
    folder = f"/var/www/lab.claude24/api/uploads/{code}"
    os.makedirs(folder, exist_ok=True)
    path = os.path.join(folder, file.filename)
    with open(path, "wb") as f: f.write(await file.read())
    c=db()
    c.execute("INSERT INTO patient_uploads (code,path,ts) VALUES (?,?,?)",(code,path,int(time.time())))
    c.commit()
    return JSONResponse({"ok": True, "path": path})
