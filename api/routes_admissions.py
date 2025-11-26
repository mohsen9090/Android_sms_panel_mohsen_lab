from fastapi import APIRouter, UploadFile, File, Form, HTTPException
from pydantic import BaseModel
from typing import Optional, List, Dict, Any
import sqlite3, os, time, random, string, shutil
from datetime import datetime

DB_PATH = "/var/www/lab.claude24/api/lab.db"
UPLOAD_ROOT = "/var/www/lab.claude24/api/uploads"

router = APIRouter()

def conn():
    c = sqlite3.connect(DB_PATH)
    c.row_factory = sqlite3.Row
    return c

def ensure_schema():
    with conn() as cx:
        cx.execute("""CREATE TABLE IF NOT EXISTS admissions(
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            adm_code TEXT UNIQUE,
            status TEXT,
            first_name TEXT,last_name TEXT,national_id TEXT,
            phone TEXT,address TEXT,tests TEXT,note TEXT,
            file_path TEXT,result_pdf TEXT, created_at TEXT DEFAULT (datetime('now'))
        )""")
        cx.execute("""CREATE TABLE IF NOT EXISTS thread(
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            admission_id INTEGER,
            type TEXT,           -- 'msg' | 'file'
            role TEXT,           -- 'clerk' | 'phleb' | 'lab' | ...
            text TEXT,
            file_path TEXT,
            kind TEXT,           -- file kind: to_lab / to_clerk / result_pdf / staff_id ...
            created_at TEXT DEFAULT (datetime('now'))
        )""")

def gen_code():
    # مثل ADM20251104-AB12
    return "ADM" + datetime.now().strftime("%Y%m%d") + "-" + "".join(random.choices(string.ascii_uppercase + string.digits, k=4))

class AdmissionIn(BaseModel):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    national_id: Optional[str] = None
    phone: Optional[str] = None
    address: Optional[str] = None
    tests: Optional[str] = None
    note: Optional[str] = None
    status: Optional[str] = "registered"

def row2dict(r):
    return {k: r[k] for k in r.keys()}

@router.get("/api/v1/admissions")
def list_admissions(limit: int = 50, offset: int = 0, q: Optional[str] = None, status: Optional[str] = None):
    ensure_schema()
    wh, params = [], []
    if q:
        wh.append("(adm_code LIKE ? OR first_name LIKE ? OR last_name LIKE ? OR national_id LIKE ?)")
        like = f"%{q}%"
        params += [like, like, like, like]
    if status:
        wh.append("LOWER(status)=LOWER(?)")
        params.append(status)
    where = ("WHERE " + " AND ".join(wh)) if wh else ""
    sql = f"SELECT * FROM admissions {where} ORDER BY id DESC LIMIT ? OFFSET ?"
    params += [limit, offset]
    with conn() as cx:
        rows = cx.execute(sql, params).fetchall()
    return {"admissions": [row2dict(r) for r in rows]}

@router.post("/api/v1/admissions")
def create_admission_payload(data: AdmissionIn):
    ensure_schema()
    code = gen_code()
    with conn() as cx:
        cx.execute("""INSERT INTO admissions(adm_code,status,first_name,last_name,national_id,phone,address,tests,note)
                      VALUES(?,?,?,?,?,?,?,?,?)""",
                   (code, data.status or "registered", data.first_name, data.last_name, data.national_id,
                    data.phone, data.address, data.tests, data.note))
        aid = cx.execute("SELECT last_insert_rowid() AS id").fetchone()["id"]
    return {"ok": True, "id": aid, "adm_code": code}

# برای سازگاری با فرانت احتمالی:
@router.post("/api/v1/clerk/register")
async def clerk_register(
    first_name: str = Form(None), last_name: str = Form(None),
    national_id: str = Form(None), phone: str = Form(None),
    address: str = Form(None), tests: str = Form(None), note: str = Form(None)
):
    return create_admission_payload(AdmissionIn(
        first_name=first_name, last_name=last_name, national_id=national_id,
        phone=phone, address=address, tests=tests, note=note, status="registered"
    ))

@router.get("/api/v1/thread")
def get_thread(admission_id: int):
    ensure_schema()
    with conn() as cx:
        items = cx.execute("SELECT * FROM thread WHERE admission_id=? ORDER BY id ASC", (admission_id,)).fetchall()
    return {"items": [row2dict(r) for r in items]}

@router.post("/api/v1/msg/add")
def add_msg(admission_id: int = Form(...), role: str = Form(...), text: str = Form(...)):
    ensure_schema()
    with conn() as cx:
        # وجود پذیرش:
        ex = cx.execute("SELECT id FROM admissions WHERE id=?", (admission_id,)).fetchone()
        if not ex:
            raise HTTPException(status_code=404, detail="admission not found")
        cx.execute("INSERT INTO thread(admission_id,type,role,text) VALUES(?,?,?,?)",
                   (admission_id, "msg", role, text))
    return {"ok": True}

def save_upload(dst_dir: str, filename: str, up: UploadFile) -> str:
    os.makedirs(dst_dir, exist_ok=True)
    base = os.path.basename(filename)
    name = f"{int(time.time())}_{base}"
    full = os.path.join(dst_dir, name)
    with open(full, "wb") as f:
        shutil.copyfileobj(up.file, f)
    # مسیر وب (نسبی)
    rel = os.path.relpath(full, "/var/www/lab.claude24/api")
    return rel.replace("\\", "/")

@router.post("/api/v1/attach/upload")
async def attach_upload(
    admission_id: int = Form(...),
    role: str = Form(...),
    kind: str = Form("file"),
    file: UploadFile = File(...)
):
    ensure_schema()
    sub = "admissions"
    saved_rel = save_upload(os.path.join(UPLOAD_ROOT, sub), file.filename, file)
    with conn() as cx:
        ex = cx.execute("SELECT id, adm_code FROM admissions WHERE id=?", (admission_id,)).fetchone()
        if not ex:
            raise HTTPException(status_code=404, detail="admission not found")
        cx.execute("INSERT INTO thread(admission_id,type,role,file_path,kind) VALUES(?,?,?,?,?)",
                   (admission_id, "file", role, saved_rel, kind))
    return {"ok": True, "file_path": saved_rel}

@router.post("/api/v1/lab/complete")
async def lab_complete(
    admission_id: int = Form(...),
    operator_id: str = Form("EMP"),
    result_pdf: UploadFile = File(...)
):
    ensure_schema()
    saved_rel = save_upload(os.path.join(UPLOAD_ROOT, "results"), result_pdf.filename, result_pdf)
    with conn() as cx:
        ex = cx.execute("SELECT id FROM admissions WHERE id=?", (admission_id,)).fetchone()
        if not ex:
            raise HTTPException(status_code=404, detail="admission not found")
        cx.execute("UPDATE admissions SET status='completed', result_pdf=? WHERE id=?", (saved_rel, admission_id))
        cx.execute("INSERT INTO thread(admission_id,type,role,file_path,kind) VALUES(?,?,?,?,?)",
                   (admission_id, "file", "lab", saved_rel, "result_pdf"))
    return {"ok": True, "result_pdf": saved_rel}
