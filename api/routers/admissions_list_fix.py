from fastapi import APIRouter
from fastapi.responses import JSONResponse
import sqlite3

router = APIRouter(prefix="/api/v1/admissions", tags=["admissions"])

DB_PATH = "/var/www/lab.claude24/api/lab.db"

def db():
    c = sqlite3.connect(DB_PATH)
    c.row_factory = sqlite3.Row
    return c

@router.get("/list")
def list_admissions():
    c = db()
    with c:
        rows = c.execute("SELECT * FROM admissions ORDER BY id DESC LIMIT 100").fetchall()
    return JSONResponse(content={"ok": True, "count": len(rows), "items": [dict(r) for r in rows]})
