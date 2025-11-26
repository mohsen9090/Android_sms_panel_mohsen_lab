from fastapi import APIRouter, Depends, Form, HTTPException
from ..db import get_db
from ..sec import make_token, verify_pass

router = APIRouter(prefix="/staff", tags=["staff"])

@router.post("/login")
def staff_login(username: str = Form(...), password: str = Form(...), db=Depends(get_db)):
    row = db.execute("SELECT id, lab_id, password_hash, is_active FROM lab_users WHERE username=?", (username,)).fetchone()
    if not row or row["is_active"] != 1:
        raise HTTPException(401, "invalid user")
    if not verify_pass(password, row["password_hash"]):
        raise HTTPException(401, "invalid pass")
    return {"access_token": make_token({"role":"staff","uid":row["id"],"lab":row["lab_id"]})}
