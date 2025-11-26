from fastapi import APIRouter, Request, HTTPException, Form, Depends
from fastapi.responses import JSONResponse
import sqlite3, os, time, hashlib, base64, secrets

DB = "/var/www/lab.claude24/api/lab.db"
def db():
    c = sqlite3.connect(DB, check_same_thread=False)
    c.row_factory = sqlite3.Row
    return c

def ensure_schema():
    c = db()
    c.executescript("""
    CREATE TABLE IF NOT EXISTS labs(
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT UNIQUE,
      is_active INTEGER DEFAULT 1,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS lab_users(
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      lab_id INTEGER,
      username TEXT UNIQUE,
      password_hash TEXT,
      is_active INTEGER DEFAULT 1,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS admin_users(
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE,
      password_hash TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS sso_tokens(
      token TEXT PRIMARY KEY,
      kind TEXT,
      user_id INTEGER,
      lab_id INTEGER,
      used INTEGER DEFAULT 0,
      expires_at INTEGER,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
    """)
    c.commit(); c.close()

def h(pw:str)->str:
    # salt ثابت پروژه؛ اگر خواستی بعداً ENV بذار
    return hashlib.sha256(("lab24:"+pw).encode()).hexdigest()

def new_token(kind:str, ttl_sec:int, user_id:int|None=None, lab_id:int|None=None)->str:
    t = base64.urlsafe_b64encode(os.urandom(24)).decode().rstrip("=")
    c = db()
    c.execute("INSERT INTO sso_tokens(token,kind,user_id,lab_id,expires_at) VALUES(?,?,?,?,?)",
              (t, kind, user_id, lab_id, int(time.time())+ttl_sec))
    c.commit(); c.close()
    return t

def admin_required(req: Request):
    ensure_schema()
    auth = req.headers.get("authorization","")
    if not auth.lower().startswith("bearer "):
        raise HTTPException(401, "auth required")
    tok = auth.split(" ",1)[1].strip()
    c = db()
    r = c.execute("""SELECT * FROM sso_tokens
                    WHERE token=? AND kind='admin_session' AND used=0 AND expires_at>?
                 """,(tok,int(time.time()))).fetchone()
    c.close()
    if not r: raise HTTPException(401, "invalid session")
    return True

router = APIRouter()

# ---- Admin login (واقعی) ----
@router.post("/admin/login")
def admin_login(username: str = Form(...), password: str = Form(...)):
    ensure_schema()
    c = db()
    r = c.execute("SELECT * FROM admin_users WHERE username=?", (username,)).fetchone()
    if not r:
        c.close()
        raise HTTPException(401, "user not found")
    ok = (r["password_hash"] == h(password)) and len(password) >= 8
    if not ok:
        c.close()
        raise HTTPException(401, "invalid credentials")
    tok = new_token("admin_session", 24*3600)
    return {"admin_token": tok}

# ---- Admin labs/staff CRUD ----
@router.get("/admin/labs/list")
def labs_list(req: Request, _=Depends(admin_required)):
    c = db()
    rows = [dict(id=r["id"], name=r["name"], is_active=r["is_active"], created_at=r["created_at"])
            for r in c.execute("SELECT * FROM labs ORDER BY id DESC")]
    c.close(); return {"labs": rows}

@router.post("/admin/labs/add")
def labs_add(req: Request, name: str = Form(...), _=Depends(admin_required)):
    ensure_schema(); c = db()
    try:
        c.execute("INSERT INTO labs(name,is_active) VALUES(?,1)", (name,))
        lab_id = c.execute("SELECT last_insert_rowid()").fetchone()[0]
        c.commit(); return {"lab_id": lab_id}
    except sqlite3.IntegrityError:
        lab_id = c.execute("SELECT id FROM labs WHERE name=?", (name,)).fetchone()["id"]
        return {"lab_id": lab_id}

@router.post("/admin/labs/toggle")
def labs_toggle(req: Request, lab_id: int = Form(...), active: int = Form(...), _=Depends(admin_required)):
    c=db(); c.execute("UPDATE labs SET is_active=? WHERE id=?", (1 if active else 0, lab_id)); c.commit(); c.close()
    return {"ok": True}

@router.get("/admin/staff/list")
def staff_list(req: Request, lab_id: int|None=None, _=Depends(admin_required)):
    q="SELECT u.id,u.username,u.is_active,u.created_at,u.lab_id,l.name lab_name FROM lab_users u LEFT JOIN labs l ON l.id=u.lab_id"
    p=[]
    if lab_id: q+=" WHERE u.lab_id=?"; p=[lab_id]
    q+=" ORDER BY u.id DESC"
    c=db(); rows=[dict(id=r["id"],username=r["username"],is_active=r["is_active"],created_at=r["created_at"],lab_id=r["lab_id"],lab_name=r["lab_name"]) for r in c.execute(q,p)]
    c.close(); return {"staff": rows}

@router.post("/admin/staff/add")
def staff_add(req: Request, lab_id: int = Form(...), username: str = Form(...), password: str = Form(...), _=Depends(admin_required)):
    if len(password)<8: raise HTTPException(400, "weak password")
    ensure_schema(); c=db()
    c.execute("DELETE FROM lab_users WHERE username=?", (username,))
    c.execute("INSERT INTO lab_users(lab_id,username,password_hash,is_active) VALUES(?,?,?,1)",
              (lab_id, username, h(password)))
    c.commit(); uid = c.execute("SELECT last_insert_rowid()").fetchone()[0]; c.close()
    return {"user_id": uid}

@router.post("/admin/staff/toggle")
def staff_toggle(req: Request, user_id: int = Form(...), active: int = Form(...), _=Depends(admin_required)):
    c=db(); c.execute("UPDATE lab_users SET is_active=? WHERE id=?", (1 if active else 0, user_id)); c.commit(); c.close()
    return {"ok": True}

# ---- Staff login (برای پورتال) ----

@router.post("/staff/login")
def staff_login(username: str = Form(...), password: str = Form(...)):
    import sqlite3, hashlib, time
    DB="/var/www/lab.claude24/api/lab.db"
    conn=sqlite3.connect(DB)
    conn.row_factory=sqlite3.Row
    c=conn.cursor()
    c.execute("SELECT id, username, password_hash, role FROM staff_users WHERE username=?", (username,))
    u=c.fetchone()
    if not u:
        conn.close()
        raise HTTPException(status_code=401, detail="invalid user")
    h=hashlib.sha256(("lab24:"+password).encode()).hexdigest()
    if u["password_hash"]!=h:
        conn.close()
        raise HTTPException(status_code=401, detail="invalid pass")
    conn.close()
    token=f"stf-{int(time.time())}-{u['id']}"
    return {"access_token": token, "username": u["username"], "role": u["role"]}


    tok = base64.urlsafe_b64encode(f"{u['id']}:{u['lab_id']}:{int(time.time())}".encode()).decode()
    return {"access_token": tok}

# ---- Admin→Staff SSO (یکبارمصرف) ----
@router.post("/admin/sso")
def admin_sso(req: Request, _=Depends(admin_required)):
    return {"sso": new_token("staff_sso", 300)}  # 5 دقیقه

@router.post("/staff/sso/exchange")
def staff_sso_exchange(sso: str = Form(...)):
    ensure_schema(); c=db()
    r = c.execute("SELECT * FROM sso_tokens WHERE token=? AND kind='staff_sso' AND used=0 AND expires_at>?", (sso,int(time.time()))).fetchone()
    if not r: c.close(); raise HTTPException(401, "invalid sso")
    c.execute("UPDATE sso_tokens SET used=1 WHERE token=?", (sso,)); c.commit(); c.close()
    # توکن مشاهدهگر: user_id=0, lab_id=0
    tok = base64.urlsafe_b64encode(f"0:0:{int(time.time())}".encode()).decode()
    return {"access_token": tok}

# --- Health check endpoint for admin.lab ---
from fastapi import APIRouter
try:
    router
except NameError:
    router = APIRouter()

@router.get("/health")
def health_admin():
    return {"status": "ok"}
