from fastapi import APIRouter, Form, HTTPException
from fastapi.responses import JSONResponse
import sqlite3, os, time

router = APIRouter()
BASE = os.path.dirname(__file__)
DB_PATH = os.path.join(BASE, "lab.db")
ALLOWED_ROLES = {"admin","clerk","phleb","lab","patient"}
MAX_LIMIT = 100

def get_db():
    c = sqlite3.connect(DB_PATH, check_same_thread=False)
    c.row_factory = sqlite3.Row
    return c

def ensure_tables():
    c = get_db()
    try:
        c.execute("""
        CREATE TABLE IF NOT EXISTS notifications(
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            to_role TEXT NOT NULL,
            from_role TEXT,
            admission_id INTEGER,
            content TEXT NOT NULL,
            type TEXT DEFAULT 'message',
            is_read INTEGER DEFAULT 0,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        )""")
        c.execute("CREATE INDEX IF NOT EXISTS idx_notif_role ON notifications(to_role,is_read)")
        c.execute("""
        CREATE TABLE IF NOT EXISTS notification_settings(
            role TEXT PRIMARY KEY,
            enabled INTEGER DEFAULT 1,
            updated_at TEXT DEFAULT CURRENT_TIMESTAMP
        )""")
        for r in ["admin","clerk","phleb","lab","patient"]:
            c.execute("INSERT OR IGNORE INTO notification_settings(role,enabled) VALUES(?,1)", (r,))
        c.commit()
    finally:
        c.close()

ensure_tables()

@router.get("/api/v1/notifications")
def get_notifications(role: str, since: int = 0, limit: int = 20):
    if role not in ALLOWED_ROLES:
        raise HTTPException(status_code=400, detail="Invalid role")
    limit = min(limit, MAX_LIMIT)
    c = get_db()
    try:
        if since > 0:
            rows = c.execute(
              "SELECT * FROM notifications WHERE to_role=? AND id>? ORDER BY id DESC LIMIT ?",
              (role, since, limit)
            ).fetchall()
        else:
            rows = c.execute(
              "SELECT * FROM notifications WHERE to_role=? ORDER BY id DESC LIMIT ?",
              (role, limit)
            ).fetchall()
        return {"notifications":[dict(r) for r in rows]}
    except Exception as e:
        return JSONResponse(status_code=500, detail=str(e))
    finally:
        c.close()

@router.post("/api/v1/notifications/read")
def mark_as_read(id: int = Form(...), role: str = Form(...)):
    if role not in ALLOWED_ROLES:
        raise HTTPException(status_code=400, detail="Invalid role")
    c = get_db()
    try:
        c.execute("UPDATE notifications SET is_read=1 WHERE id=? AND to_role=?", (id, role))
        c.commit()
        return {"success": True}
    except Exception as e:
        return JSONResponse(status_code=500, detail=str(e))
    finally:
        c.close()

@router.post("/api/v1/notifications/read_all")
def mark_all_read(role: str = Form(...)):
    if role not in ALLOWED_ROLES:
        raise HTTPException(status_code=400, detail="Invalid role")
    c = get_db()
    try:
        c.execute("UPDATE notifications SET is_read=1 WHERE to_role=?", (role,))
        c.commit()
        return {"success": True}
    except Exception as e:
        return JSONResponse(status_code=500, detail=str(e))
    finally:
        c.close()

@router.get("/api/v1/notifications/settings")
def get_setting(role: str):
    if role not in ALLOWED_ROLES:
        raise HTTPException(status_code=400, detail="Invalid role")
    c = get_db()
    try:
        row = c.execute("SELECT enabled, updated_at FROM notification_settings WHERE role=?", (role,)).fetchone()
        if not row:
            return {"role": role, "enabled": 1}
        return {"role": role, "enabled": int(row["enabled"]), "updated_at": row["updated_at"]}
    except Exception as e:
        return JSONResponse(status_code=500, detail=str(e))
    finally:
        c.close()

@router.post("/api/v1/notifications/settings")
def set_setting(role: str = Form(...), enabled: int = Form(...)):
    if role not in ALLOWED_ROLES:
        raise HTTPException(status_code=400, detail="Invalid role")
    en = 1 if int(enabled) else 0
    c = get_db()
    try:
        c.execute("""
        INSERT INTO notification_settings(role,enabled,updated_at)
        VALUES(?, ?, CURRENT_TIMESTAMP)
        ON CONFLICT(role) DO UPDATE SET enabled=excluded.enabled, updated_at=CURRENT_TIMESTAMP
        """, (role, en))
        c.commit()
        return {"role": role, "enabled": en}
    except Exception as e:
        return JSONResponse(status_code=500, detail=str(e))
    finally:
        c.close()

@router.get("/api/v1/notifications/google_demo")
def google_demo(role: str):
    if role not in ALLOWED_ROLES:
        raise HTTPException(status_code=400, detail="Invalid role")
    demo = {
        "role": role,
        "title": "Doctor Snap • Performance",
        "summary": f"Demo score for {role}. Visual-only card.",
        "score": 95,
        "timestamp": time.strftime("%Y-%m-%d %H:%M:%S")
    }
    return {"google_card": demo}
