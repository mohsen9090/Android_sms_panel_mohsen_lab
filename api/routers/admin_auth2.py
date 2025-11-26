from fastapi import APIRouter, Form, Header, HTTPException, Request
from fastapi.responses import JSONResponse
import sqlite3, os, time, secrets, hashlib, base64

DB="/var/www/lab.claude24/api/lab.db"
def db():
    c=sqlite3.connect(DB, check_same_thread=False); c.row_factory=sqlite3.Row; return c

def h(pw:str)->str: return hashlib.sha256(("lab24:"+pw).encode()).hexdigest()
def now()->int: return int(time.time())

def ensure():
    c=db()
    with c:
        c.execute("""CREATE TABLE IF NOT EXISTS admin_users(
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT UNIQUE, password_hash TEXT,
            is_active INTEGER DEFAULT 1, created_at TEXT DEFAULT CURRENT_TIMESTAMP)""")
        c.execute("""CREATE TABLE IF NOT EXISTS admin_tokens(
            token TEXT PRIMARY KEY, user_id INTEGER, exp INTEGER)""")
        c.execute("""CREATE TABLE IF NOT EXISTS admin_sso(
            token TEXT PRIMARY KEY, user_id INTEGER, exp INTEGER)""")
    # seed admin from env if empty
    r=c.execute("SELECT COUNT(*) cnt FROM admin_users").fetchone()["cnt"]
    if r==0:
        u=os.getenv("ADMIN_INIT_USER","admin")
        p=os.getenv("ADMIN_INIT_PASS") or os.getenv("LAB_ADMIN_KEY") or secrets.token_hex(8)
        c.execute("INSERT INTO admin_users(username,password_hash) VALUES(?,?)",(u,h(p)))
        c.commit()
    c.close()

def user_by_token(tok:str):
    if not tok: return None
    c=db()
    try:
        r=c.execute("SELECT user_id, exp FROM admin_tokens WHERE token=?", (tok,)).fetchone()
        if not r or r["exp"]<now(): return None
        u=c.execute("SELECT id, username, is_active FROM admin_users WHERE id=?", (r["user_id"],)).fetchone()
        if not u or u["is_active"]!=1: return None
        return u
    finally:
        c.close()

def issue_token(uid:int, ttl:int=8*3600)->str:
    tok=base64.urlsafe_b64encode(secrets.token_bytes(24)).decode().rstrip("=")
    exp=now()+ttl
    c=db(); c.execute("INSERT OR REPLACE INTO admin_tokens(token,user_id,exp) VALUES(?,?,?)",(tok,uid,exp)); c.commit(); c.close()
    return tok, exp

router=APIRouter(prefix="/api/v1/admin", tags=["admin"])

@router.get("/ping")
def ping(): return {"status":"ok"}

@router.post("/login")
def login(username:str=Form(...), password:str=Form(...)):
    ensure()
    c=db()
    try:
        u=c.execute("SELECT id, password_hash, is_active FROM admin_users WHERE username=?", (username,)).fetchone()
        if not u or u["is_active"]!=1 or u["password_hash"]!=h(password):
            raise HTTPException(401,"invalid credentials")
        tok, exp = issue_token(u["id"])
        return {"access_token": tok, "expires_at": exp}
    finally:
        c.close()

@router.get("/whoami")
def whoami(authorization:str|None=Header(default=None)):
    tok=(authorization or "").replace("Bearer ","").strip()
    u=user_by_token(tok)
    if not u: raise HTTPException(401,"unauthorized")
    return {"username": u["username"]}

@router.post("/sso/start")
def sso_start(authorization:str|None=Header(default=None)):
    tok=(authorization or "").replace("Bearer ","").strip()
    u=user_by_token(tok)
    if not u: raise HTTPException(401,"unauthorized")
    sso=base64.urlsafe_b64encode(secrets.token_bytes(24)).decode().rstrip("=")
    exp=now()+5*60
    c=db(); c.execute("INSERT OR REPLACE INTO admin_sso(token,user_id,exp) VALUES(?,?,?)",(sso,u["id"],exp)); c.commit(); c.close()
    return {"sso": sso, "expires_at": exp}

@router.post("/sso/exchange")
def sso_exchange(sso:str=Form(...)):
    ensure()
    c=db()
    try:
        r=c.execute("SELECT user_id, exp FROM admin_sso WHERE token=?", (sso,)).fetchone()
        if not r or r["exp"]<now(): raise HTTPException(401,"sso expired")
        c.execute("DELETE FROM admin_sso WHERE token=?", (sso,))
        tok, exp = issue_token(r["user_id"])
        c.commit()
        return {"access_token": tok, "expires_at": exp}
    finally:
        c.close()
