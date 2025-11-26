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

@router.on_event("startup")
def start():
    ensure()

@router.post("/lab/complete")
async def lab_complete(req:Request):
    data=await req.json()
    adm=data.get("adm_code")
    if not adm:
        return {"error":"adm_code missing"}
    ts=int(time.time())
    c=db()
    with c:
        # نتیجه ثبت میشه
        c.execute("""INSERT INTO labs(adm_code,result,updated_at)
                     VALUES(?,?,?)
                     ON CONFLICT(adm_code) DO UPDATE SET result=?,updated_at=?""",
                     (adm, data.get("result","auto"), ts, data.get("result","auto"), ts))
        # و قفل فعال میشه
        c.execute("""INSERT OR REPLACE INTO staff_locks(adm_code,locked,ts)
                     VALUES(?,?,?)""",(adm,1,ts))
    return {"adm_code":adm,"locked":True,"auto":True,"ts":ts}

@router.get("/staff/locked")
async def check(adm_code:str):
    c=db()
    r=c.execute("SELECT locked FROM staff_locks WHERE adm_code=?",(adm_code,)).fetchone()
    return {"adm_code":adm_code,"locked":1 if (r and r['locked']) else 0}
