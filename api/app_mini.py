from fastapi import FastAPI, UploadFile, File, Form, Query, Request
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
import sqlite3, os, shutil, time, re, uuid

app = FastAPI()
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
            file_path TEXT,
            address TEXT,
            phleb_note TEXT,
            sample_code TEXT,
            result_note TEXT,
            result_pdf TEXT
        )""")
        c.execute("CREATE INDEX IF NOT EXISTS idx_adm_code ON admissions(admission_code)")
        c.execute("CREATE INDEX IF NOT EXISTS idx_adm_status ON admissions(status)")

        c.execute("""
        CREATE TABLE IF NOT EXISTS messages(
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            admission_id INTEGER, role TEXT, text TEXT,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        )""")
        c.execute("CREATE INDEX IF NOT EXISTS idx_msg_adm ON messages(admission_id)")

        c.execute("""
        CREATE TABLE IF NOT EXISTS attachments(
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            admission_id INTEGER, role TEXT, kind TEXT, file_path TEXT,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        )""")
        c.execute("CREATE INDEX IF NOT EXISTS idx_att_adm ON attachments(admission_id)")

        # 🔔 Notifications for phlebotomist (simple polling)
        c.execute("""
        CREATE TABLE IF NOT EXISTS notifications(
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            target_role TEXT,                -- e.g. 'phleb'
            admission_id INTEGER,
            title TEXT,
            body TEXT,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP,
            seen INTEGER DEFAULT 0
        )""")
        c.execute("CREATE INDEX IF NOT EXISTS idx_notif_role ON notifications(target_role)")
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
    safe = f"{uuid.uuid4().hex}{ext}"
    path = os.path.join(UPDIR, safe)
    with open(path, "wb") as f: shutil.copyfileobj(up.file, f)
    return f"uploads/{safe}"

def gen_sample_code():
    today = time.strftime("%y%m%d")
    c = conn()
    try:
        r = c.execute("SELECT sample_code FROM admissions WHERE sample_code LIKE ? ORDER BY id DESC LIMIT 1",
                      (f"TBT-{today}-%",)).fetchone()
        last = 0
        if r and r["sample_code"]:
            m = re.search(r"TBT-\\d{6}-(\\d{3})", r["sample_code"])
            if m: last = int(m.group(1))
        return f"TBT-{today}-{last+1:03d}"
    finally:
        c.close()

def push_notify(admission_id:int, title:str, body:str, target_role:str="phleb"):
    try:
        c=conn()
        with c:
            c.execute("INSERT INTO notifications(target_role,admission_id,title,body) VALUES (?,?,?,?)",
                      (target_role, admission_id, title, body))
        c.close()
    except Exception:
        pass

@app.middleware("http")
async def no_cache(request: Request, call_next):
    resp = await call_next(request)
    resp.headers["Cache-Control"] = "no-store"
    return resp

@app.get("/api/v1/health")
def health(): 
    ensure_db()
    return {"status":"ok","ts":int(time.time())}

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
                "address": r["address"] or "",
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
                        file: UploadFile = File(None)):
    try:
        ensure_db()
        file_path = save_upload(national_id, file, "card") if file and file.filename else None
        c = conn()
        with c:
            cur = c.execute("""INSERT INTO admissions
                (first_name,last_name,age,national_id,base_insurance,extra_insurance,tests,address,status,file_path)
                VALUES (?,?,?,?,?,?,?,?, 'pending', ?)""",
                (first_name,last_name,age,national_id,base_insurance,extra_insurance,tests,address,file_path))
            rid = cur.lastrowid
            code = f"ADM{pad4(rid)}"
            c.execute("UPDATE admissions SET admission_code=? WHERE id=?", (code,rid))
            c.execute("INSERT INTO messages(admission_id,role,text) VALUES (?,?,?)",(rid,"clerk","پذیرش جدید ثبت شد"))
        c.close()
        push_notify(rid, "پذیرش جدید", f"پذیرش {code} ثبت شد")
        return {"status":"success","admission_code":code,"adm_code":code}
    except Exception as e:
        return JSONResponse({"error": str(e)}, status_code=500)

# ----- Phleb -----
@app.post("/api/v1/phleb/draw")
async def phleb_draw(admission_id:int=Form(...), phleb_id:str=Form(""), note:str=Form("")):
    try:
        ensure_db(); c=conn()
        with c:
            c.execute("UPDATE admissions SET status='drawn', phleb_note=? WHERE id=?", (note, admission_id))
            c.execute("INSERT INTO messages(admission_id,role,text) VALUES (?,?,?)",(admission_id,"phleb","خونگیری انجام شد"))
        c.close()
        push_notify(admission_id, "ثبت خونگیری", "خونگیری انجام شد")
        return {"status":"success"}
    except Exception as e: return JSONResponse({"error":str(e)},status_code=500)

@app.post("/api/v1/phleb/deliver")
async def phleb_deliver(admission_id:int=Form(...), phleb_id:str=Form(""), note:str=Form("")):
    try:
        ensure_db(); c=conn()
        with c:
            c.execute("UPDATE admissions SET status='sent_to_lab', phleb_note=? WHERE id=?", (note, admission_id))
            c.execute("INSERT INTO messages(admission_id,role,text) VALUES (?,?,?)",(admission_id,"phleb","نمونه تحویل آزمایشگاه شد"))
        c.close()
        push_notify(admission_id, "تحویل به آزمایشگاه", "نمونه تحویل شد")
        return {"status":"success"}
    except Exception as e: return JSONResponse({"error":str(e)},status_code=500)

# Attachments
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
        if role=="clerk" and "to_phleb" in (kind or ""):
            push_notify(admission_id, "فایل برای خونگیر", "فایل جدید از منشی")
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
        c.close()
        push_notify(admission_id, "پذیرش در لابراتوار", f"نمونه ثبت شد: {sample_code}")
        return {"status":"success","sample_code":sample_code}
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
        c.close()
        push_notify(admission_id, "برگشت نمونه", reason or "به علت نامشخص")
        return {"status":"success"}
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
        c.close()
        push_notify(admission_id, "نتیجه آماده شد", "وضعیت به completed تغییر کرد")
        return {"status":"success","result_pdf":path}
    except Exception as e: return JSONResponse({"error":str(e)},status_code=500)

# Messages / Thread  (قفل پس از completed)
@app.post("/api/v1/msg/add")
async def msg_add(admission_id:int=Form(...), role:str=Form(...), text:str=Form(...)):
    try:
        ensure_db(); c=conn()
        row = conn().execute("SELECT status FROM admissions WHERE id=?", (admission_id,)).fetchone()
        if not row: return JSONResponse({"error":"admission not found"}, status_code=404)
        if (row["status"] or "").lower() == "completed":
            return JSONResponse({"error":"locked after completed"}, status_code=423)
        with c: c.execute("INSERT INTO messages(admission_id,role,text) VALUES (?,?,?)",
                          (admission_id, role, text))
        c.close()
        if role in ("clerk","lab"):
            push_notify(admission_id, "پیام جدید", f"از {role}: {text[:60]}")
        return {"status":"success"}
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

# Admin stats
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

# 🔔 Phleb Notifications (polling)
@app.get("/api/v1/phleb/notify/poll")
def phleb_notify_poll(last_id:int=0, limit:int=30):
    try:
        ensure_db(); c=conn()
        rows=c.execute("""SELECT * FROM notifications 
                          WHERE target_role='phleb' AND id>? 
                          ORDER BY id ASC LIMIT ?""",(last_id,limit)).fetchall()
        items=[dict(id=r["id"], admission_id=r["admission_id"], title=r["title"], body=r["body"], created_at=r["created_at"]) for r in rows]
        new_last = items[-1]["id"] if items else last_id
        c.close()
        return {"items":items, "last_id":new_last}
    except Exception as e:
        return JSONResponse({"error":str(e)},status_code=500)
