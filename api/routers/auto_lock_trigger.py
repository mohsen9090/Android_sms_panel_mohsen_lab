from fastapi import APIRouter, Request
import sqlite3, time

router = APIRouter()
DB="/var/www/lab.claude24/api/lab.db"

def db():
    c = sqlite3.connect(DB, check_same_thread=False)
    c.row_factory = sqlite3.Row
    return c

@router.post("/lab/complete")
async def complete_with_lock(req: Request):
    data = await req.json()
    adm = data.get("admission_code") or data.get("adm_code")
    if not adm:
        return {"error": "admission_code required"}
    # 🔹 ثبت نتیجه در جدول اصلی
    c = db()
    ts = int(time.time())
    with c:
        c.execute("INSERT OR REPLACE INTO admission_locks(adm_code,locked,updated_at) VALUES (?,?,?)",
                  (adm,1,ts))
        c.execute("INSERT OR REPLACE INTO staff_locks(adm_code,locked,ts) VALUES (?,?,?)",
                  (adm,1,ts))
    print(f"✅ Auto-lock applied for {adm}")
    return {"ok": True, "adm_code": adm, "locked": True, "ts": ts}
