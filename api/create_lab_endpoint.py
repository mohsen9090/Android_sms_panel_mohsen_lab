from fastapi import FastAPI, HTTPException, Depends
from pydantic import BaseModel
import sqlite3
import subprocess
import secrets
from passlib.context import CryptContext
import os

app = FastAPI()
pwd_ctx = CryptContext(schemes=["bcrypt"], deprecated="auto")
DB = "/var/www/lab.claude24/api/lab.db"
CREATE_FOLDER_SCRIPT = "/root/create_lab_folder.sh"

class CreateLabReq(BaseModel):
    name: str
    slug: str
    admin_id: int = 1

def get_db():
    conn = sqlite3.connect(DB, timeout=10)
    conn.row_factory = sqlite3.Row
    try:
        yield conn
    finally:
        conn.close()

@app.post("/admin/create_lab")
def create_lab(payload: CreateLabReq, db=Depends(get_db)):
    name = payload.name.strip()
    slug = payload.slug.strip().lower()
    admin_id = int(payload.admin_id)

    if not name or not slug:
        raise HTTPException(status_code=400, detail="name and slug are required")

    if not slug.replace('-', '').isalnum():
        raise HTTPException(status_code=400, detail="slug must be alphanumeric or hyphen")

    cur = db.cursor()
    cur.execute("CREATE TABLE IF NOT EXISTS labs (id INTEGER PRIMARY KEY AUTOINCREMENT, slug TEXT UNIQUE, name TEXT, created_by INTEGER, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP)")
    cur.execute("CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY AUTOINCREMENT, lab_id INTEGER, username TEXT, password_hash TEXT, role TEXT, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP)")

    cur.execute("SELECT id FROM labs WHERE slug=?", (slug,))
    if cur.fetchone():
        raise HTTPException(status_code=400, detail="Slug already exists")

    cur.execute("INSERT INTO labs (slug, name, created_by) VALUES (?, ?, ?)", (slug, name, admin_id))
    db.commit()
    lab_id = cur.lastrowid

    username = f"{slug}_user"
    raw_pass = secrets.token_urlsafe(8)
    hashed = pwd_ctx.hash(raw_pass)

    cur.execute("INSERT INTO users (lab_id, username, password_hash, role) VALUES (?, ?, ?, ?)",
                (lab_id, username, hashed, "LAB"))
    db.commit()

    if not os.path.isfile(CREATE_FOLDER_SCRIPT) or not os.access(CREATE_FOLDER_SCRIPT, os.X_OK):
        raise HTTPException(status_code=500, detail=f"Script missing or not executable: {CREATE_FOLDER_SCRIPT}")

    try:
        subprocess.run([CREATE_FOLDER_SCRIPT, slug, name], check=True)
    except subprocess.CalledProcessError as e:
        cur.execute("DELETE FROM users WHERE lab_id=?", (lab_id,))
        cur.execute("DELETE FROM labs WHERE id=?", (lab_id,))
        db.commit()
        raise HTTPException(status_code=500, detail=f"Folder creation failed: {e}")

    url = f"https://{slug}.lab.khoongironline.com"
    return {"lab_id": lab_id, "username": username, "password": raw_pass, "url": url}
