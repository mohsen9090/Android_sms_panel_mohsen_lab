from fastapi import APIRouter, UploadFile, File, Form
import sqlite3, time, os, shutil

router = APIRouter(prefix="/patient/profile")

DB = "/var/www/lab.claude24/api/lab.db"
UPLOAD = "/var/www/lab.claude24/api/uploads/patients"
os.makedirs(UPLOAD, exist_ok=True)

def db():
    c = sqlite3.connect(DB, check_same_thread=False)
    c.row_factory = sqlite3.Row
    return c


# ------------------- SAVE PROFILE -------------------
@router.post("/save")
async def save_profile(
    mobile: str = Form(...),
    fname: str = Form(...),
    lname: str = Form(...),
    national_id: str = Form(...),
    age: int = Form(...),
    province: str = Form(...),
    city: str = Form(...),
    insurance: str = Form(...),
    test_type: str = Form(...),
    address: str = Form(...),
    lat: float = Form(...),
    lng: float = Form(...),
    photo: UploadFile = File(None),
    card: UploadFile = File(None)
):
    saved_photo = None
    saved_card = None

    # ---- ذخیره عکس سلفی ----
    if photo:
        ext = photo.filename.split(".")[-1]
        saved_photo = f"{mobile}_selfie_{int(time.time())}.{ext}"
        with open(f"{UPLOAD}/{saved_photo}", "wb") as f:
            shutil.copyfileobj(photo.file, f)

    # ---- ذخیره عکس کارت ملی ----
    if card:
        ext = card.filename.split(".")[-1]
        saved_card = f"{mobile}_card_{int(time.time())}.{ext}"
        with open(f"{UPLOAD}/{saved_card}", "wb") as f:
            shutil.copyfileobj(card.file, f)

    c = db()
    c.execute("""
    INSERT OR REPLACE INTO patient_profile
    (mobile,fname,lname,national_id,age,province,city,insurance,test_type,
     address,lat,lng,photo,card)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)
    """, (
        mobile, fname, lname, national_id, age,
        province, city, insurance, test_type,
        address, lat, lng, saved_photo, saved_card
    ))
    c.commit()

    return {"success": True, "photo": saved_photo, "card": saved_card}



# ------------------- LOAD PROFILE -------------------
@router.get("/{mobile}")
def load_profile(mobile: str):
    c = db()
    r = c.execute("SELECT * FROM patient_profile WHERE mobile=?", (mobile,)).fetchone()

    if not r:
        return {"exists": False}

    return {
        "exists": True,
        "fname": r["fname"],
        "lname": r["lname"],
        "national_id": r["national_id"],
        "age": r["age"],
        "province": r["province"],
        "city": r["city"],
        "insurance": r["insurance"],
        "test_type": r["test_type"],
        "address": r["address"],
        "lat": r["lat"],
        "lng": r["lng"],
        "photo": r["photo"],
        "card": r["card"]
    }
