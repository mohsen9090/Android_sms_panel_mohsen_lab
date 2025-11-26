from routers import patient_otp
from routers.staff_me import router as staff_me_router
from routers import patient_routes
from routers.staff_auth import router as staff_auth_router
from routers import patient_routes
from routers.admin_staff import router as admin_staff_router
from routers import patient_routes
from fastapi import FastAPI, UploadFile, File, Form, Query, Request
from routers.profile_router import router as profile_router
from routers.admin_full import router as admin_full_router
from routers import patient_routes
from routers.admin_auth import router as admin_router
from routers import patient_routes
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
import sqlite3, os, shutil, time, re

from enterprise_sync import router as sync_router
from enterprise_sync import router as sync_router
from enterprise_sync import router as sync_router
app = FastAPI()
from routers.patient_profile import router as patient_profile_router
app.include_router(profile_router)
app.include_router(patient_profile_router)
from routers.patient_profile import router as patient_profile_router
app.include_router(sync_router)
app.include_router(patient_profile_router)
from routers.patient_profile import router as patient_profile_router
app.include_router(sync_router)
app.include_router(patient_profile_router)
from routers.patient_profile import router as patient_profile_router
app.include_router(sync_router)
app.include_router(patient_profile_router)
from routers.patient_profile import router as patient_profile_router
app.include_router(patient_otp.router, prefix="/api")
app.include_router(patient_profile_router)
from routers.patient_profile import router as patient_profile_router
app.include_router(patient_routes.router, prefix="/api/v1/patient")
app.include_router(patient_profile_router)
from routers.patient_profile import router as patient_profile_router
app.include_router(admin_staff_router)
app.include_router(patient_profile_router)
from routers.patient_profile import router as patient_profile_router
app.include_router(staff_auth_router)
app.include_router(patient_profile_router)
@app.get("/api/v1/health")
def health():
    return {"status": "ok"}
from routers.patient_profile import router as patient_profile_router
app.include_router(admin_full_router, prefix="/api/v1")
app.include_router(patient_profile_router)
from routers.patient_profile import router as patient_profile_router
app.include_router(admin_router)
app.include_router(patient_profile_router)
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])

BASE = os.path.dirname(__file__)
DB    = os.path.join(BASE, "lab.db")
UPDIR = os.path.join(BASE, "uploads")
os.makedirs(UPDIR, exist_ok=True)

def conn():
    c = sqlite3.connect(DB, check_same_thread=False)
    c.row_factory = sqlite3.Row
    return c

def add_col(c, table, coldef):
    try: c.execute(f"ALTER TABLE {table} ADD COLUMN {coldef}")
    except Exception: pass

def ensure_db():
    c = conn()
    with c:
        c.execute("""
        CREATE TABLE IF NOT EXISTS admissions(
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            admission_code TEXT,
            first_name TEXT, last_name TEXT,
            age TEXT, national_id TEXT,
            base_insurance TEXT, extra_insurance TEXT,
            tests TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP,
            status TEXT DEFAULT 'pending',
            file_path TEXT
        )""")
        # optional columns
        add_col(c,"admissions","address TEXT")
        add_col(c,"admissions","phleb_note TEXT")
        add_col(c,"admissions","sample_code TEXT")
        add_col(c,"admissions","result_note TEXT")
        add_col(c,"admissions","result_pdf TEXT")
        add_col(c,"admissions","phone TEXT")

        c.execute("""
        CREATE TABLE IF NOT EXISTS messages(
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            admission_id INTEGER, role TEXT, text TEXT,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        )""")
        c.execute("""
        CREATE TABLE IF NOT EXISTS attachments(
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            admission_id INTEGER, role TEXT, kind TEXT, file_path TEXT,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        )""")
        # آخرین زمان دیدهشدن برای هر نقش
        c.execute("""
        CREATE TABLE IF NOT EXISTS role_seen(
            admission_id INTEGER,
            role TEXT,
            last_seen TEXT DEFAULT '1970-01-01 00:00:00',
            PRIMARY KEY(admission_id, role)
        )""")
    c.close()

def pad4(n):
    try:n=int(n)
    except:return "0000"
    return f"{n:04d}"

def save_upload(prefix: str, up: UploadFile, kind: str) -> str:
    os.makedirs(UPDIR, exist_ok=True)
    name, ext = os.path.splitext(up.filename or "")
    ext = (ext or "").lower()[:8]
    ts  = int(time.time())
    fname = f"{prefix}_{kind}_{ts}{ext}" if prefix else f"f_{ts}{ext}"
    path = os.path.join(UPDIR, fname)
    with open(path, "wb") as f: shutil.copyfileobj(up.file, f)
    return f"uploads/{fname}"

def gen_sample_code():
    today = time.strftime("%y%m%d")
    c = conn()
    try:
        r = c.execute("SELECT sample_code FROM admissions WHERE sample_code LIKE ? ORDER BY id DESC LIMIT 1",
                      (f"TBT-{today}-%",)).fetchone()
        last = 0
        if r and r["sample_code"]:
            m = re.search(r"TBT-\d{6}-(\d{3})", r["sample_code"])
            if m: last = int(m.group(1))
        return f"TBT-{today}-{last+1:03d}"
    finally:
        c.close()

@app.middleware("http")
async def no_cache(request: Request, call_next):
    resp = await call_next(request)
    resp.headers["Cache-Control"] = "no-store"
    return resp

@app.get("/api/v1/health")
def health(): return {"status":"ok"}

@app.get("/api/v1/admissions")
def list_admissions(q: str | None = Query(default=None),
                    national_id: str | None = None,
                    code: str | None = None,
                    status: str | None = None,
                    limit: int = 100, offset: int = 0):
    try:
        ensure_db()
        c = conn()
        wh, pr = [], []
        if q:
            wh.append("(first_name || ' ' || last_name LIKE ? OR national_id LIKE ? OR admission_code LIKE ?)")
            pr += [f"%{q}%", f"%{q}%", f"%{q}%"]
        if national_id: wh.append("national_id LIKE ?"); pr.append(f"%{national_id}%")
        if code:        wh.append("admission_code LIKE ?"); pr.append(f"%{code}%")
        if status:      wh.append("status = ?"); pr.append(status)
        where = (" WHERE " + " AND ".join(wh)) if wh else ""
        rows = c.execute(f"SELECT * FROM admissions {where} ORDER BY id DESC LIMIT ? OFFSET ?", pr+[limit,offset]).fetchall()
        out=[]
        for r in rows:
            acode = r["admission_code"] or f"ADM{pad4(r['id'])}"
            out.append({
                "id": r["id"], "admission_code": acode, "adm_code": acode,
                "first_name": r["first_name"] or "", "last_name": r["last_name"] or "",
                "age": r["age"] or "", "national_id": r["national_id"] or "",
                "base_insurance": r["base_insurance"] or "", "extra_insurance": r["extra_insurance"] or "",
                "tests": r["tests"] or "", "created_at": r["created_at"] or "",
                "status": r["status"] or "pending", "file_path": r["file_path"],
                "address": r["address"] or "", "phone": r["phone"] or "",
                "phleb_note": r["phleb_note"], "sample_code": r["sample_code"],
                "result_note": r["result_note"], "result_pdf": r["result_pdf"]
            })
        c.close()
        return {"admissions": out}
    except Exception as e:
        return JSONResponse({"error": str(e)}, status_code=500)

@app.post("/api/v1/admissions")
async def add_admission(first_name: str = Form(...),
                        last_name:  str = Form(...),
                        age:        str = Form(...),
                        national_id: str = Form(...),
                        base_insurance: str = Form(...),
                        extra_insurance: str = Form(""),
                        tests: str = Form(""),
                        address: str = Form(""),
                        phone: str = Form(""),
                        file: UploadFile = File(None)):
    try:
        ensure_db()
        file_path = save_upload(national_id, file, "card") if file and file.filename else None
        c = conn()
        with c:
            cur = c.execute("""INSERT INTO admissions
                (first_name,last_name,age,national_id,base_insurance,extra_insurance,tests,address,phone,status,file_path)
                VALUES (?,?,?,?,?,?,?,?,?, 'pending', ?)""",
                (first_name,last_name,age,national_id,base_insurance,extra_insurance,tests,address,phone,file_path))
            rid = cur.lastrowid
            code = f"ADM{pad4(rid)}"
            c.execute("UPDATE admissions SET admission_code=? WHERE id=?", (code,rid))
            c.execute("INSERT INTO messages(admission_id,role,text) VALUES (?,?,?)",(rid,"clerk","پذیرش جدید ثبت شد"))
        c.close()
        return {"status":"success","admission_code":code,"adm_code":code}
    except Exception as e:
        return JSONResponse({"error": str(e)}, status_code=500)

# ----- Phleb basic actions -----
@app.post("/api/v1/phleb/draw")
async def phleb_draw(admission_id:int=Form(...), phleb_id:str=Form(""), note:str=Form("")):
    try:
        ensure_db(); c=conn()
        with c:
            c.execute("UPDATE admissions SET status='drawn', phleb_note=? WHERE id=?", (note, admission_id))
            c.execute("INSERT INTO messages(admission_id,role,text) VALUES (?,?,?)",(admission_id,"phleb","خونگیری انجام شد"))
        c.close(); return {"status":"success"}
    except Exception as e: return JSONResponse({"error":str(e)},status_code=500)

@app.post("/api/v1/phleb/deliver")
async def phleb_deliver(admission_id:int=Form(...), phleb_id:str=Form(""), note:str=Form("")):
    try:
        ensure_db(); c=conn()
        with c:
            c.execute("UPDATE admissions SET status='sent_to_lab', phleb_note=? WHERE id=?", (note, admission_id))
            c.execute("INSERT INTO messages(admission_id,role,text) VALUES (?,?,?)",(admission_id,"phleb","نمونه تحویل آزمایشگاه شد"))
        c.close(); return {"status":"success"}
    except Exception as e: return JSONResponse({"error":str(e)},status_code=500)

# لوکیشن خونگیر (برای زنگوله هم رویداد ایجاد میکند)
@app.post("/api/v1/phleb/location")
async def phleb_location(admission_id:int=Form(...), lat:str=Form(...), lng:str=Form(...), role:str=Form("phleb")):
    try:
        ensure_db(); c=conn()
        with c:
            c.execute("INSERT INTO messages(admission_id,role,text) VALUES (?,?,?)",
                      (admission_id, role, f"loc: {lat},{lng}"))
        c.close(); return {"status":"ok"}
    except Exception as e: return JSONResponse({"error":str(e)},status_code=500)

# ----- Attachments -----
@app.post("/api/v1/attach/upload")
async def attach_upload(admission_id:int=Form(...), role:str=Form(...), kind:str=Form("file"), file:UploadFile=File(...)):
    try:
        ensure_db()
        path=save_upload(role,file,kind)
        c=conn()
        with c:
            c.execute("INSERT INTO attachments(admission_id,role,kind,file_path) VALUES (?,?,?,?)",
                      (admission_id, role, kind, path))
            c.execute("INSERT INTO messages(admission_id,role,text) VALUES (?,?,?)",
                      (admission_id, role, f"فایل {kind} بارگذاری شد"))
        c.close()
        return {"status":"success","file_path":path}
    except Exception as e:
        return JSONResponse({"error":str(e)},status_code=500)

# ----- Lab -----
@app.post("/api/v1/lab/accept")
async def lab_accept(admission_id:int=Form(...), operator_id:str=Form(""), sample_code:str=Form("")):
    try:
        ensure_db(); c=conn()
        if not sample_code: sample_code = gen_sample_code()
        with c:
            c.execute("UPDATE admissions SET status='registered', sample_code=? WHERE id=?",
                      (sample_code, admission_id))
            c.execute("INSERT INTO messages(admission_id,role,text) VALUES (?,?,?)",
                      (admission_id,"lab",f"ثبت شد: {sample_code}"))
        c.close(); return {"status":"success","sample_code":sample_code}
    except Exception as e: return JSONResponse({"error":str(e)},status_code=500)

@app.post("/api/v1/lab/processing")
async def lab_processing(admission_id:int=Form(...), operator_id:str=Form("")):
    try:
        ensure_db(); c=conn()
        with c:
            c.execute("UPDATE admissions SET status='processing' WHERE id=?", (admission_id,))
            c.execute("INSERT INTO messages(admission_id,role,text) VALUES (?,?,?)",
                      (admission_id,"lab","Processing"))
        c.close(); return {"status":"success"}
    except Exception as e: return JSONResponse({"error":str(e)},status_code=500)

@app.post("/api/v1/lab/reject")
async def lab_reject(admission_id:int=Form(...), operator_id:str=Form(""), reason:str=Form("")):
    try:
        ensure_db(); c=conn()
        with c:
            note=f"returned: {reason}".strip()
            c.execute("UPDATE admissions SET status='returned', result_note=? WHERE id=?", (note, admission_id))
            c.execute("INSERT INTO messages(admission_id,role,text) VALUES (?,?,?)",
                      (admission_id,"lab",f"برگشتی: {reason}"))
        c.close(); return {"status":"success"}
    except Exception as e: return JSONResponse({"error":str(e)},status_code=500)

@app.post("/api/v1/lab/complete")
async def lab_complete(admission_id:int=Form(...), operator_id:str=Form(""),
                       result_note:str=Form(""), result_pdf:UploadFile=File(None)):
    try:
        ensure_db()
        path=None
        if result_pdf and result_pdf.filename:
            path=save_upload("lab", result_pdf, "result")
        c=conn()
        with c:
            c.execute("UPDATE admissions SET status='completed', result_note=?, result_pdf=? WHERE id=?",
                      (result_note, path, admission_id))
            c.execute("INSERT INTO messages(admission_id,role,text) VALUES (?,?,?)",
                      (admission_id,"lab","نتیجه آماده شد"))
        c.close(); return {"status":"success","result_pdf":path}
    except Exception as e: return JSONResponse({"error":str(e)},status_code=500)

# ----- Messages / Thread -----
@app.post("/api/v1/msg/add")
async def msg_add(admission_id:int=Form(...), role:str=Form(...), text:str=Form(...)):
    try:
        ensure_db(); c=conn()
        with c: c.execute("INSERT INTO messages(admission_id,role,text) VALUES (?,?,?)",
                          (admission_id, role, text))
        c.close(); return {"status":"success"}
    except Exception as e: return JSONResponse({"error":str(e)},status_code=500)

@app.get("/api/v1/thread")
def thread(admission_id:int):
    try:
        ensure_db(); c=conn()
        msgs = [dict(id=r["id"], type="msg", role=r["role"], text=r["text"], created_at=r["created_at"])
                for r in c.execute("SELECT * FROM messages WHERE admission_id=? ORDER BY id ASC", (admission_id,))]
        atts = [dict(id=r["id"], type="file", role=r["role"], kind=r["kind"], file_path=r["file_path"], created_at=r["created_at"])
                for r in c.execute("SELECT * FROM attachments WHERE admission_id=? ORDER BY id ASC", (admission_id,))]
        items = msgs + atts
        items.sort(key=lambda x: x["created_at"])
        c.close()
        return {"items":items}
    except Exception as e:
        return JSONResponse({"error":str(e)},status_code=500)

# ----- Notify (bell) -----
def _last_seen(c, role, admission_id):
    r = c.execute("SELECT last_seen FROM role_seen WHERE admission_id=? AND role=?",
                  (admission_id, role)).fetchone()
    return r["last_seen"] if r else "1970-01-01 00:00:00"

@app.get("/api/v1/notify")
def notify(role:str):
    """
    آیتمهای ندیده برای نقش دادهشده (role): هر چیزی که نقش دیگری ارسال کرده.
    خروجی: total و لیست per admission
    """
    try:
        ensure_db(); c=conn()
        items=[]
        for r in c.execute("SELECT id, admission_code FROM admissions ORDER BY id DESC LIMIT 200"):
            last = _last_seen(c, role, r["id"])
            m = c.execute("SELECT COUNT(*) as cnt FROM messages WHERE admission_id=? AND role<>? AND datetime(created_at)>datetime(?)",
                          (r["id"], role, last)).fetchone()["cnt"]
            a = c.execute("SELECT COUNT(*) as cnt FROM attachments WHERE admission_id=? AND role<>? AND datetime(created_at)>datetime(?)",
                          (r["id"], role, last)).fetchone()["cnt"]
            cnt = int(m)+int(a)
            if cnt>0:
                items.append({"admission_id":r["id"], "adm_code": r["admission_code"] or f"ADM{pad4(r['id'])}", "count":cnt})
        total = sum(x["count"] for x in items)
        c.close(); return {"total": total, "items": items}
    except Exception as e:
        return JSONResponse({"error":str(e)},status_code=500)

@app.post("/api/v1/notify/seen")
async def notify_seen(role:str=Form(...), admission_id:int=Form(...)):
    try:
        ensure_db(); c=conn()
        with c:
            try:
                c.execute("INSERT INTO role_seen(admission_id,role,last_seen) VALUES (?,?,CURRENT_TIMESTAMP)",
                          (admission_id, role))
            except sqlite3.IntegrityError:
                c.execute("UPDATE role_seen SET last_seen=CURRENT_TIMESTAMP WHERE admission_id=? AND role=?",
                          (admission_id, role))
        c.close(); return {"status":"ok"}
    except Exception as e:
        return JSONResponse({"error":str(e)},status_code=500)

# ----- Admin stats -----
@app.get("/api/v1/stats")
def stats():
    try:
        ensure_db(); c=conn()
        counts = {row["status"]: row["cnt"] for row in c.execute("SELECT status, COUNT(*) cnt FROM admissions GROUP BY status")}
        latest = []
        for r in c.execute("SELECT * FROM admissions ORDER BY id DESC LIMIT 10"):
            latest.append({
                "adm_code": r["admission_code"] or f"ADM{pad4(r['id'])}",
                "status": r["status"], "created_at": r["created_at"],
                "name": (r["first_name"] or "")+" "+(r["last_name"] or ""),
                "nid": r["national_id"] or ""
            })
        c.close()
        return {"counts":counts,"latest":latest}
    except Exception as e:
        return JSONResponse({"error":str(e)},status_code=500)

# ---- Health check endpoint ----
from fastapi import FastAPI
from routers.profile_router import router as profile_router
try:
    app
except NameError:
    app = FastAPI()
from routers.patient_profile import router as patient_profile_router
app.include_router(profile_router)
app.include_router(patient_profile_router)
from routers.patient_profile import router as patient_profile_router
app.include_router(sync_router)
app.include_router(patient_profile_router)
from routers.patient_profile import router as patient_profile_router
app.include_router(sync_router)
app.include_router(patient_profile_router)
from routers.patient_profile import router as patient_profile_router
app.include_router(sync_router)
app.include_router(patient_profile_router)
from routers.patient_profile import router as patient_profile_router
app.include_router(patient_routes.router, prefix="/api/v1/patient")
app.include_router(patient_profile_router)
@app.get("/api/v1/health")
def health():
    return {"status": "ok"}

@app.get("/api/v1/health")
def health():
    return {"status": "ok"}

# auto-include admin staff router

# auto-include staff auth router

# include staff me router
from routers.patient_profile import router as patient_profile_router
app.include_router(staff_me_router)
app.include_router(patient_profile_router)

from routers import staff_auto_lock
from routers import patient_routes
from routers.patient_profile import router as patient_profile_router
app.include_router(staff_auto_lock.router, prefix='/api/v1')
app.include_router(patient_profile_router)

from routers import staff_lock_enforcer
from routers import patient_routes
from routers.patient_profile import router as patient_profile_router
app.include_router(staff_lock_enforcer.router, prefix='/api/v1')
app.include_router(patient_profile_router)

from routers import staff_lock_patch
from routers import patient_routes
from routers.patient_profile import router as patient_profile_router
app.include_router(staff_lock_patch.router, prefix='/api/v1')
app.include_router(patient_profile_router)

from routers import auto_lock_trigger
from routers import patient_routes
from routers.patient_profile import router as patient_profile_router
app.include_router(auto_lock_trigger.router, prefix='/api/v1')
app.include_router(patient_profile_router)


from routers import timeline
from routers.patient_profile import router as patient_profile_router
app.include_router(timeline.router)
app.include_router(patient_profile_router)

from routers import patient_upload
from routers.patient_profile import router as patient_profile_router
app.include_router(patient_upload.router)
app.include_router(patient_profile_router)

