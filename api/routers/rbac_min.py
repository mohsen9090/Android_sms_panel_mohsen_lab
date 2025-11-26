from fastapi import APIRouter, Header, HTTPException, Form
import sqlite3, os, time, hashlib, base64

DB_PATH = "/var/www/lab.claude24/api/lab.db"
ADMIN_KEY = os.getenv("LAB_ADMIN_KEY","")

def db():
    con = sqlite3.connect(DB_PATH)
    con.row_factory = sqlite3.Row
    return con

def ensure_schema():
    con = db()
    con.execute("""CREATE TABLE IF NOT EXISTS labs(
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT UNIQUE,
        is_active INTEGER DEFAULT 1
    )""")
    con.execute("""CREATE TABLE IF NOT EXISTS lab_users(
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        lab_id INTEGER,
        username TEXT UNIQUE,
        password_hash TEXT,
        is_active INTEGER DEFAULT 1
    )""")
    con.commit(); con.close()

def h(pw:str)->str:
    return hashlib.sha256(("lab24:"+pw).encode()).hexdigest()

def require_admin(key):
    if not ADMIN_KEY or key != ADMIN_KEY:
        raise HTTPException(status_code=401, detail="admin key required")

router = APIRouter()

@router.post("/admin/labs/add")
def add_lab(name: str = Form(...), x_admin_key: str = Header(None)):
    ensure_schema(); require_admin(x_admin_key)
    con = db()
    cur = con.execute("INSERT OR IGNORE INTO labs(name,is_active) VALUES(?,1)", (name,))
    if cur.rowcount == 0:
        lab_id = con.execute("SELECT id FROM labs WHERE name=?", (name,)).fetchone()["id"]
    else:
        lab_id = con.execute("SELECT last_insert_rowid()").fetchone()[0]
    con.commit(); con.close()
    return {"lab_id": lab_id}

@router.post("/admin/labs/toggle")
def toggle_lab(lab_id: int = Form(...), active: int = Form(...), x_admin_key: str = Header(None)):
    ensure_schema(); require_admin(x_admin_key)
    con = db()
    con.execute("UPDATE labs SET is_active=? WHERE id=?", (active, lab_id))
    con.commit(); con.close()
    return {"ok": True}

@router.post("/admin/staff/add")
def staff_add(lab_id: int = Form(...), username: str = Form(...), password: str = Form(...), x_admin_key: str = Header(None)):
    ensure_schema(); require_admin(x_admin_key)
    con = db()
    con.execute("DELETE FROM lab_users WHERE username=?", (username,))
    con.execute("INSERT INTO lab_users(lab_id,username,password_hash,is_active) VALUES(?,?,?,1)",
                (lab_id, username, h(password)))
    con.commit(); con.close()
    return {"ok": True}

@router.post("/staff/login")
def staff_login(username: str = Form(...), password: str = Form(...)):
    ensure_schema()
    con = db()
    u = con.execute("SELECT id, lab_id, is_active, password_hash FROM lab_users WHERE username=?", (username,)).fetchone()
    if not u or u["is_active"] != 1:
        con.close(); raise HTTPException(status_code=401, detail="invalid user")
    lab = con.execute("SELECT is_active FROM labs WHERE id=?", (u["lab_id"],)).fetchone()
    ok = (u["password_hash"] == h(password)) and lab and lab["is_active"]==1
    con.close()
    if not ok: raise HTTPException(status_code=401, detail="invalid pass")
    tok = base64.urlsafe_b64encode(f"{u['id']}:{u['lab_id']}:{int(time.time())}".encode()).decode()
    return {"access_token": tok}
