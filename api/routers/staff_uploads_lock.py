from fastapi import APIRouter, UploadFile, Form, HTTPException
import sqlite3, os, time, pathlib

DB="/var/www/lab.claude24/api/lab.db"
UP="/var/www/lab.claude24/api/uploads"
pathlib.Path(UP).mkdir(parents=True, exist_ok=True)

def db():
    c=sqlite3.connect(DB); c.row_factory=sqlite3.Row; return c

def find_adm(con, code):
    code=(code or "").strip()
    if not code: return None
    if code.upper().startswith("ADM"):
        return con.execute("SELECT * FROM admissions WHERE admission_code=?", (code,)).fetchone()
    return con.execute("SELECT * FROM admissions WHERE id=?", (code,)).fetchone()

def save(prefix, up:UploadFile, kind):
    ext=os.path.splitext(up.filename or "")[1].lower()[:8] or ".bin"
    ts=int(time.time())
    name=f"{prefix}_{kind}_{ts}{ext}"
    path=os.path.join(UP, name)
    with open(path,"wb") as f: f.write(up.file.read())
    return f"uploads/{name}"

router=APIRouter(prefix="/api/v1/staff", tags=["staff-lock"])

@router.post("/upload_result_locked")
async def upload_result_locked(adm: str = Form(...), file: UploadFile = None, result_note: str = Form("")):
    if not file or not file.filename:
        raise HTTPException(400, "no file")
    con=db()
    try:
        a=find_adm(con, adm)
        if not a: raise HTTPException(404, "admission not found")

        status=(a["status"] or "").lower().strip()
        # 🚫 قفل نهایی — اگر وضعیت پرونده completed یا reported بود، اجازه آپدیت نمیدهد
        if status in ("completed", "reported", "final", "done"):
            raise HTTPException(403, "result locked: cannot modify completed case")

        rel=save("lab", file, "result")
        aid=int(a["id"])
        with con:
            con.execute("UPDATE admissions SET result_note=?, result_pdf=?, status='completed' WHERE id=?", (result_note, rel, aid))
            con.execute("INSERT INTO attachments(admission_id,role,kind,file_path) VALUES(?,?,?,?)", (aid, "staff", "result", rel))
            con.execute("INSERT INTO messages(admission_id,role,text) VALUES(?,?,?)", (aid, "staff", "نتیجه ثبت و قفل شد"))
        return {"status":"success","admission_id":aid,"locked":True,"result_pdf":rel}
    finally:
        con.close()
