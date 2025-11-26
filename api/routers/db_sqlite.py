# lightweight sqlite helper (idempotent)
import sqlite3
import hashlib
import os

from typing import Optional, Dict

DB_PATH = os.environ.get("LAB_DB_PATH", "/var/www/lab.claude24/api/lab.db")

def connect():
    os.makedirs(os.path.dirname(DB_PATH), exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def ensure_tables():
    with connect() as c:
        cur = c.cursor()
        cur.execute("PRAGMA journal_mode=WAL;")
        cur.execute("""
        CREATE TABLE IF NOT EXISTS labs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT UNIQUE,
            is_active INTEGER DEFAULT 1,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );
        """)
        cur.execute("""
        CREATE TABLE IF NOT EXISTS lab_users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            lab_id INTEGER,
            username TEXT,
            password_hash TEXT,
            is_active INTEGER DEFAULT 1,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (lab_id) REFERENCES labs(id)
        );
        """)
        c.commit()

def add_lab(name: str) -> int:
    with connect() as c:
        cur = c.cursor()
        cur.execute("INSERT OR IGNORE INTO labs(name,is_active) VALUES(?,1)", (name,))
        c.commit()
        cur.execute("SELECT id FROM labs WHERE name=?", (name,))
        row = cur.fetchone()
        return int(row["id"]) if row else 0

def list_labs() -> list:
    with connect() as c:
        cur = c.cursor()
        cur.execute("SELECT id,name,is_active,created_at FROM labs ORDER BY id DESC")
        return [dict(r) for r in cur.fetchall()]

def set_lab_active(lab_id:int, active:int) -> bool:
    with connect() as c:
        cur = c.cursor()
        cur.execute("UPDATE labs SET is_active=? WHERE id=?", (1 if active else 0, lab_id))
        c.commit()
        return cur.rowcount>0

def add_staff(lab_id:int, username:str, password_plain:str) -> int:
    # use bcrypt if available, fallback to sha256$
    try:
        import bcrypt
        ph = bcrypt.hashpw(password_plain.encode(), bcrypt.gensalt()).decode()
    except Exception:
        ph = "sha256$" + hashlib.sha256(password_plain.encode()).hexdigest()
    with connect() as c:
        cur = c.cursor()
        cur.execute("INSERT INTO lab_users (lab_id,username,password_hash,is_active) VALUES(?,?,?,1)",
                    (lab_id, username, ph))
        c.commit()
        return cur.lastrowid

def list_staff(lab_id: Optional[int]=None) -> list:
    with connect() as c:
        cur = c.cursor()
        if lab_id:
            cur.execute("SELECT id,lab_id,username,is_active,created_at FROM lab_users WHERE lab_id=? ORDER BY id DESC", (lab_id,))
        else:
            cur.execute("SELECT id,lab_id,username,is_active,created_at FROM lab_users ORDER BY id DESC")
        return [dict(r) for r in cur.fetchall()]

def get_user_by_username(username: str):
    with connect() as c:
        cur = c.cursor()
        cur.execute("SELECT * FROM lab_users WHERE username=?", (username,))
        row = cur.fetchone()
        return dict(row) if row else None

def verify_password(plain: str, stored: str) -> bool:
    if not stored:
        return False
    if stored.startswith("$2") or stored.startswith("$2b$") or stored.startswith("$2a$"):
        try:
            import bcrypt
            return bcrypt.checkpw(plain.encode(), stored.encode())
        except Exception:
            return False
    if stored.startswith("sha256$"):
        return "sha256$" + hashlib.sha256(plain.encode()).hexdigest() == stored
    return plain == stored
