from fastapi import APIRouter, Request
import sqlite3, time

router = APIRouter()
DB = "/var/www/lab.claude24/api/lab.db"

def db():
    c=sqlite3.connect(DB, check_same_thread=False)
    c.row_factory=sqlite3.Row
    return c

def ensure():
    c=db()
    with c:
        c.execute("""
        CREATE TABLE IF NOT EXISTS staff_locks(
            adm_code TEXT PRIMARY KEY,
            locked INTEGER NOT NULL,
            ts INTEGER NOT NULL
        )
        """)
ensure()

def lock(adm:str):
    if not adm: return
    ts=int(time.time())
    c=db()
    with c:
        c.execute("""INSERT OR REPLACE INTO staff_locks(adm_code,locked,ts)
                     VALUES(?,?,?)""",(adm,1,ts))

# پوشش lab.complete
@router.post("/lab/complete")
async def complete(req:Request):
    data=await req.json()
    adm=data.get("adm_code")
    lock(adm)
    return {"adm_code":adm,"locked":True,"source":"lab.complete"}

# پوشش to_lab / staff_id / card آپلود
@router.post("/lab/upload")
async def upload(req:Request):
    data=await req.json()
    adm=data.get("adm_code")
    lock(adm)
    return {"adm_code":adm,"locked":True,"source":"lab.upload"}

# بررسی قفل
@router.get("/staff/locked")
async def check(adm_code:str):
    c=db()
    r=c.execute("SELECT locked FROM staff_locks WHERE adm_code=?",(adm_code,)).fetchone()
    return {"adm_code":adm_code,"locked":1 if (r and r['locked']) else 0}
