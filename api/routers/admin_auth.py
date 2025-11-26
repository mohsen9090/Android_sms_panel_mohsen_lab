from fastapi import APIRouter, Form, Header, HTTPException
import sqlite3, os, time, secrets, hashlib

DB="/var/www/lab.claude24/api/lab.db"

def db():
    c=sqlite3.connect(DB, check_same_thread=False)
    c.row_factory = sqlite3.Row
    return c

def h(pw:str)->str:
    return hashlib.sha256(("lab24-admin:"+pw).encode()).hexdigest()

def ensure_schema():
    c=db()
    with c:
        c.execute("""CREATE TABLE IF NOT EXISTS admins(
            username TEXT PRIMARY KEY,
            password_hash TEXT,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        )""")
        c.execute("""CREATE TABLE IF NOT EXISTS admin_tokens(
            token TEXT PRIMARY KEY,
            username TEXT,
            expire_at INTEGER
        )""")
    c.close()

def mint_token(username:str, ttl:int=1800)->str:
    t = secrets.token_urlsafe(32)
    exp = int(time.time()) + ttl
    c=db()
    with c: c.execute("INSERT INTO admin_tokens(token,username,expire_at) VALUES (?,?,?)",(t,username,exp))
    c.close()
    return t

def check_admin_key(xkey:str|None)->bool:
    if not xkey: return False
    # 1) اجازه با LAB_ADMIN_KEY (قدیمی) برای سازگاری
    if xkey == os.getenv("LAB_ADMIN_KEY",""): 
        return True
    # 2) توکن لاگین
    c=db()
    try:
        r = c.execute("SELECT expire_at FROM admin_tokens WHERE token=?",(xkey,)).fetchone()
        if not r: return False
        return int(r["expire_at"]) > int(time.time())
    finally:
        c.close()

router = APIRouter()

@router.post("/api/v1/admin/login")
def admin_login(username:str=Form(...), password:str=Form(...)):
    ensure_schema()
    c=db()
    try:
        r = c.execute("SELECT username, password_hash FROM admins WHERE username=?", (username,)).fetchone()
        if not r or r["password_hash"] != h(password):
            raise HTTPException(status_code=401, detail="invalid credentials")
        tok = mint_token(username, ttl=1800)
        return {"access_token": tok, "token_type":"bearer", "expires_in":1800}
    finally:
        c.close()

@router.get("/api/v1/admin/ping")
def admin_ping(x_admin_key:str|None = Header(default=None, alias="X-Admin-Key")):
    ensure_schema()
    if not check_admin_key(x_admin_key):
        raise HTTPException(status_code=401, detail="admin key required or expired")
    return {"status":"ok"}

@router.post("/api/v1/admin/sso/staff")
def admin_sso_staff(x_admin_key:str|None = Header(default=None, alias="X-Admin-Key")):
    ensure_schema()
    if not check_admin_key(x_admin_key):
        raise HTTPException(status_code=401, detail="admin key required or expired")
    # توکن کوتاهمدت 5 دقیقهای برای SSO
    t = mint_token("sso_staff", ttl=300)
    return {"sso_token": t, "ttl":300}
