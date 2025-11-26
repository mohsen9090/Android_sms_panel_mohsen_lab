from fastapi import APIRouter, UploadFile, Form, HTTPException
import os, sqlite3, time, pathlib

DB="/var/www/lab.claude24/api/lab.db"
UP="/var/www/lab.claude24/api/uploads"
pathlib.Path(UP).mkdir(parents=True, exist_ok=True)

LOCK_STATUSES = {"completed","returned","final","done","reported"}

def db():
    c=sqlite3.connect(DB); c.row_factory=sqlite3.Row; return c

def find_adm(con, s):
    s=(s or "").strip()
    if not s: return None
    if s.upper().startswith("ADM"):
        return con.execute("SELECT * FROM admissions WHERE admission_code=?", (s,)).fetchone()
    return con.execute("SELECT * FROM admissions WHERE id=?", (s,)).fetchone()

def save(prefix, up:UploadFile, kind):
    ext=os.path.splitext(up.filename or "")[1].lower()[:8] or ".bin"
    ts=int(time.time())
    name=f"{prefix}_{kind}_{ts}{ext}"
    p=os.path.join(UP, name)
    with open(p,"wb") as f: f.write(up.file.read())
    return f"uploads/{name}"

def is_locked(st):
    return (st or "").strip().lower() in LOCK_STATUSES

router=APIRouter(prefix="/api/v1/staff", tags=["staff"])

@router.post("/upload_card")
async def upload_card(adm: str = Form(...),
                      file: UploadFile = None,
                      note: str = Form(""),
                      role: str = Form("staff")):
    if not file or not file.filename: raise HTTPException(400, "no file")
    con=db()
    try:
        a=find_adm(con, adm)
        if not a: raise HTTPException(404, "admission not found")
        if is_locked(a["status"]):
            raise HTTPException(403, "locked: cannot update id card after completion")
        aid=int(a["id"]); code=a["admission_code"] or f"ADM{aid:04d}"
        rel=save(code, file, "idcard")
        with con:
            # آپدیت قطعی کارت + ثبت در تاریخچه
            con.execute("UPDATE admissions SET file_path=? WHERE id=?", (rel, aid))
            con.execute("INSERT INTO attachments(admission_id,role,kind,file_path) VALUES(?,?,?,?)",
                        (aid, role, "idcard", rel))
            con.execute("INSERT INTO messages(admission_id,role,text) VALUES(?,?,?)",
                        (aid, role, "کارت شناسایی ارسال/جایگزین شد"))
        return {"status":"success","admission_id":aid,"file_path":rel}
    finally:
        con.close()

@router.post("/upload_result")
async def upload_result(adm: str = Form(...),
                        file: UploadFile = None,
                        result_note: str = Form(""),
                        finalize: int = Form(1),
                        role: str = Form("staff")):
    """
    finalize=1 (پیشفرض): نتیجه ثبت و پرونده قفل میشود (status='completed').
    finalize=0: فقط نتیجه/یادداشت آپدیت میشود، بدون قفل.
    در هر دو حالت، اگر پرونده قبلاً قفل شده باشد => 403.
    """
    if not file or not file.filename: raise HTTPException(400, "no file")
    con=db()
    try:
        a=find_adm(con, adm)
        if not a: raise HTTPException(404, "admission not found")
        aid=int(a["id"])
        st=(a["status"] or "").lower()
        if is_locked(st):
            raise HTTPException(403, "locked: result cannot be updated after completion")

        rel=save("lab", file, "result")

        with con:
            if int(finalize or 0)==1:
                # آپدیت اتمیک + قفل: تنها اگر قفل نیست
                cur = con.execute("""
                    UPDATE admissions
                       SET result_note=?,
                           result_pdf=?,
                           status='completed'
                     WHERE id=? AND LOWER(COALESCE(status,'')) NOT IN ({locks})
                """.format(locks=",".join(["?"]*len(LOCK_STATUSES))),
                    (result_note, rel, aid, *[s for s in LOCK_STATUSES]))
                if cur.rowcount==0:
                    raise HTTPException(403, "locked: already finalized")
            else:
                # فقط آپدیت بدون قفل؛ ولی باز هم اگر قفل شده باشد، بالا 403 میدهد
                cur = con.execute("""
                    UPDATE admissions
                       SET result_note=?,
                           result_pdf=?
                     WHERE id=? AND LOWER(COALESCE(status,'')) NOT IN ({locks})
                """.format(locks=",".join(["?"]*len(LOCK_STATUSES))),
                    (result_note, rel, aid, *[s for s in LOCK_STATUSES]))
                if cur.rowcount==0:
                    raise HTTPException(403, "locked")

            con.execute("INSERT INTO attachments(admission_id,role,kind,file_path) VALUES(?,?,?,?)",
                        (aid, role, "result", rel))
            con.execute("INSERT INTO messages(admission_id,role,text) VALUES(?,?,?)",
                        (aid, role, "نتیجه توسط استاف ارسال/جایگزین شد" if not finalize else "نتیجه ثبت شد (قفل)"))
        return {"status":"success","admission_id":aid,"result_pdf":rel}
    finally:
        con.close()
