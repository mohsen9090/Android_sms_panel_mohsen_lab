from fastapi import APIRouter, Query
import sqlite3

DB="/var/www/lab.claude24/api/lab.db"

def db():
    c=sqlite3.connect(DB); c.row_factory=sqlite3.Row; return c

router=APIRouter()

@router.get("/api/v1/admissions/one")
def one(code: str | None = Query(default=None), id: int | None = Query(default=None)):
    c=db()
    try:
        r=None
        if code:
            r=c.execute("SELECT * FROM admissions WHERE admission_code=?", (code,)).fetchone()
        elif id:
            r=c.execute("SELECT * FROM admissions WHERE id=?", (id,)).fetchone()
        if not r: return {"admission": None}
        def pad4(n): 
            try: n=int(n)
            except: n=0
            return f"{n:04d}"
        adm_code = r["admission_code"] or f"ADM{pad4(r['id'])}"
        return {"admission":{
            "id": r["id"], "adm_code": adm_code, "status": r["status"],
            "first_name": r["first_name"] or "", "last_name": r["last_name"] or "",
            "file_path": r["file_path"], "result_pdf": r["result_pdf"], "result_note": r["result_note"] or ""
        }}
    finally:
        c.close()
