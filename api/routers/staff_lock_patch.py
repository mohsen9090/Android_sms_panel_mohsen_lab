from fastapi import APIRouter, Request, HTTPException
from fastapi.responses import JSONResponse
import sqlite3, time, os

router = APIRouter()
DB = "/var/www/lab.claude24/api/lab.db"

def db():
    os.makedirs(os.path.dirname(DB), exist_ok=True)
    c = sqlite3.connect(DB, check_same_thread=False)
    c.row_factory = sqlite3.Row
    return c

def ensure():
    c = db()
    with c:
        c.execute("""CREATE TABLE IF NOT EXISTS staff_lockss(
            admission_code TEXT PRIMARY KEY,
            locked   INTEGER NOT NULL DEFAULT 0,
            ts       INTEGER NOT NULL
        )""")
        # قفل خودکار بعد از UPDATE به completed
        c.execute("""CREATE TRIGGER IF NOT EXISTS trg_lock_on_completed_update
                     AFTER UPDATE ON admissions
                     WHEN NEW.status='completed'
                     BEGIN
                       INSERT OR REPLACE INTO staff_lockss(admission_code,locked,ts)
                       VALUES(NEW.admission_code,1,CAST(strftime('%s','now') AS INTEGER));
                     END""")
        # قفل خودکار اگر رکورد از اول با completed درج شد
        c.execute("""CREATE TRIGGER IF NOT EXISTS trg_lock_on_completed_insert
                     AFTER INSERT ON admissions
                     WHEN NEW.status='completed'
                     BEGIN
                       INSERT OR REPLACE INTO staff_lockss(admission_code,locked,ts)
                       VALUES(NEW.admission_code,1,CAST(strftime('%s','now') AS INTEGER));
                     END""")

@router.on_event("startup")
def _start():
    ensure()

@router.post("/staff/lock")
async def set_lock(req: Request):
    data = await req.json()
    adm = (data.get("admission_code") or "").strip()
    lock = 1 if data.get("lock") else 0
    if not adm:
        raise HTTPException(400, "admission_code required")
    c = db()
    with c:
        c.execute("INSERT OR REPLACE INTO staff_lockss(admission_code,locked,ts) VALUES(?,?,?)",
                  (adm, lock, int(time.time())))
    return {"admission_code": adm, "locked": bool(lock), "ts": int(time.time())}

@router.get("/staff/locked")
async def is_locked(admission_code: str):
    c = db()
    r = c.execute("SELECT locked FROM staff_lockss WHERE admission_code=?",(admission_code,)).fetchone()
    return {"admission_code": admission_code, "locked": (r["locked"] if r else 0)}

@router.post("/staff/lock/backfill")
async def backfill_completed():
    c = db()
    with c:
        rows = c.execute("SELECT admission_code FROM admissions WHERE status='completed'").fetchall()
        now = int(time.time())
        for r in rows:
            c.execute("INSERT OR REPLACE INTO staff_lockss(admission_code,locked,ts) VALUES(?,?,?)",
                      (r["admission_code"],1,now))
    return {"ok": True, "count": len(rows)}
