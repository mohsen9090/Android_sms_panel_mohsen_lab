from fastapi import APIRouter, Header, Form, HTTPException
from .db_sqlite import ensure_tables, add_lab, list_labs, set_lab_active

router = APIRouter()

ADMIN_KEY = "$ADMIN_KEY"

@router.post("/api/v1/admin/labs/add")
def admin_add_lab(name: str = Form(...), x_admin_key: str = Header(..., alias="x-admin-key")):
    if x_admin_key != ADMIN_KEY:
        raise HTTPException(status_code=401, detail="invalid admin key")
    ensure_tables()
    lab_id = add_lab(name.strip())
    if not lab_id:
        raise HTTPException(status_code=500, detail="failed to create or fetch lab")
    return {"ok": True, "lab_id": lab_id, "name": name.strip()}

@router.get("/api/v1/admin/labs/list")
def admin_list_labs(x_admin_key: str = Header(..., alias="x-admin-key")):
    if x_admin_key != ADMIN_KEY:
        raise HTTPException(status_code=401, detail="invalid admin key")
    ensure_tables()
    return {"ok": True, "labs": list_labs()}

@router.post("/api/v1/admin/labs/set_active")
def admin_set_lab_active(lab_id: int = Form(...), is_active: int = Form(...), x_admin_key: str = Header(..., alias="x-admin-key")):
    if x_admin_key != ADMIN_KEY:
        raise HTTPException(status_code=401, detail="invalid admin key")
    ensure_tables()
    ok = set_lab_active(lab_id, is_active)
    if not ok:
        raise HTTPException(status_code=500, detail="failed to update")
    return {"ok": True}
