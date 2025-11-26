from fastapi import APIRouter, UploadFile, Form
import sqlite3, os, shutil

router = APIRouter()
DB = "/var/www/lab.claude24/api/lab.db"
UPLOAD_DIR = "/var/www/patient.lab.khoongironline.com/uploads"

os.makedirs(UPLOAD_DIR, exist_ok=True)

def db():
    c = sqlite3.connect(DB)
    c.row_factory = sqlite3.Row
    return c

@router.post("/patient/save_profile")
async def save_profile(
    mobile: str = Form(...),
    fname: str = Form(""),
    lname: str = Form(""),
    age: str = Form(""),
    national: str = Form(""),
    city: str = Form(""),
    province: str = Form(""),
    address: str = Form(""),
    lat: str = Form(""),
    lon: str = Form(""),
    card_img: UploadFile = None,
    face_img: UploadFile = None
):

    # ذخیره عکس‌ها
    card_path = None
    if card_img:
        card_path = f"{UPLOAD_DIR}/{mobile}_card_{card_img.filename}"
        with open(card_path, "wb") as f:
            shutil.copyfileobj(card_img.file, f)

    face_path = None
    if face_img:
        face_path = f"{UPLOAD_DIR}/{mobile}_face_{face_img.filename}"
        with open(face_path, "wb") as f:
            shutil.copyfileobj(face_img.file, f)

    # ذخیره در دیتابیس
    con = db()
    cur = con.cursor()

    cur.execute("""
        INSERT INTO patient_profile (
            mobile,fname,lname,age,national,city,province,address,lat,lon,card_img,face_img
        ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)
        ON CONFLICT(mobile) DO UPDATE SET
            fname=excluded.fname,
            lname=excluded.lname,
            age=excluded.age,
            national=excluded.national,
            city=excluded.city,
            province=excluded.province,
            address=excluded.address,
            lat=excluded.lat,
            lon=excluded.lon,
            card_img=excluded.card_img,
            face_img=excluded.face_img
    """, (mobile, fname, lname, age, national, city, province, address, lat, lon, card_path, face_path))

    con.commit()
    con.close()

    return {"status": "ok", "msg": "پروفایل با موفقیت ذخیره شد."}
