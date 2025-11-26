from fastapi import APIRouter, UploadFile, File, Form, HTTPException
from fastapi.responses import JSONResponse
import sqlite3, hashlib, secrets, os, time, shutil

DB = "/var/www/lab.claude24/api/lab.db"
UPLOAD_DIR = "/var/www/lab.claude24/uploads"
router = APIRouter(prefix="/api/v1/staff")

def db():
    os.makedirs(os.path.dirname(DB), exist_ok=True)
    c = sqlite3.connect(DB, check_same_thread=False)
    c.row_factory = sqlite3.Row
    c.execute("""CREATE TABLE IF NOT EXISTS staff_users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE,
        password_hash TEXT,
        created_at INTEGER DEFAULT (strftime('%s','now'))
    )""")
    c.execute("""CREATE TABLE IF NOT EXISTS admissions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        adm_code TEXT UNIQUE,
        name TEXT,
        national_id TEXT,
        status TEXT DEFAULT 'pending',
        card_path TEXT,
        result_path TEXT,
        timeline TEXT
    )""")
    c.commit()
    return c

def hash_pw(pw:str)->str:
    return hashlib.sha256(("labstaff:"+pw).encode()).hexdigest()

def ensure_default():
    c = db()
    cur = c.execute("SELECT * FROM staff_users WHERE username=?", ("mohsen",))
    if not cur.fetchone():
        c.execute("INSERT INTO staff_users (username, password_hash) VALUES (?,?)", ("mohsen", hash_pw("mohsen123456")))
        c.commit()
        print("✅ Default staff user created: mohsen / mohsen123456")

@router.post("/login")
def login(username:str=Form(...), password:str=Form(...)):
    c = db()
    cur = c.execute("SELECT * FROM staff_users WHERE username=?", (username,))
    u = cur.fetchone()
    if not u or u["password_hash"] != hash_pw(password):
        raise HTTPException(status_code=401, detail="نام کاربری یا رمز اشتباه است ❌")
    token = secrets.token_hex(16)
    return JSONResponse({"access_token": token, "token_type": "bearer"})

@router.get("/admissions")
def get_admissions():
    c = db()
    rows = c.execute("SELECT adm_code,name,national_id,status,timeline FROM admissions ORDER BY id DESC").fetchall()
    return JSONResponse([dict(r) for r in rows])

@router.post("/add_test_adm")
def add_test_adm():
    """افزودن پذیرش مرکزی ADM0032 برای تست"""
    c = db()
    try:
        c.execute("""INSERT OR IGNORE INTO admissions (adm_code,name,national_id,status)
                     VALUES (?,?,?,?)""",
                  ("ADM0032", "محسن ب", "229853099", "completed"))
        c.commit()
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    row = c.execute("SELECT adm_code,name,national_id,status FROM admissions WHERE adm_code='ADM0032'").fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="پذیرش یافت نشد")
    return JSONResponse(dict(row))

ensure_default()
