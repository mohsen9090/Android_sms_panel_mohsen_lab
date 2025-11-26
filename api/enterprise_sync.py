from fastapi import APIRouter, HTTPException, Form
import sqlite3, time

router = APIRouter(prefix="/enterprise")

DB = "/var/www/lab.claude24/api/lab.db"

def db():
    c = sqlite3.connect(DB, check_same_thread=False)
    c.row_factory = sqlite3.Row
    return c


# ===================== 1) SYNC EVENTS TABLE ======================
def init_sync():
    c = db()
    c.execute("""
    CREATE TABLE IF NOT EXISTS sync_events (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        module TEXT,
        mobile TEXT,
        event TEXT,
        payload TEXT,
        ts INTEGER
    )
    """)
    c.commit()

init_sync()

# Add sync event
def add_event(module, mobile, event, payload):
    c = db()
    c.execute(
        "INSERT INTO sync_events (module,mobile,event,payload,ts) VALUES (?,?,?,?,?)",
        (module, mobile, event, payload, int(time.time()))
    )
    c.commit()



# ===================== 2) PATIENT → CLERK EVENT ======================
@router.post("/patient/update_profile")
def patient_profile_sync(mobile: str = Form(...), payload: str = Form(...)):
    add_event("patient", mobile, "profile_update", payload)
    return {"success": True}


# ===================== 3) PATIENT → CLERK MESSAGE ======================
@router.post("/patient/send_msg")
def patient_msg_sync(mobile: str = Form(...), payload: str = Form(...)):
    add_event("patient", mobile, "new_message", payload)
    return {"success": True}


# ===================== 4) PATIENT GPS → PHLEB ======================
@router.post("/patient/gps")
def patient_gps_sync(mobile: str = Form(...), lat: str = Form(...), lng: str = Form(...)):
    add_event("patient", mobile, "gps_update", f"{lat},{lng}")
    return {"success": True}


# ===================== 5) CLERK → PATIENT MESSAGE ======================
@router.post("/clerk/send_message")
def clerk_msg_to_patient(mobile: str = Form(...), text: str = Form(...)):
    add_event("clerk", mobile, "reply_message", text)
    return {"success": True}


# ===================== 6) LAB OPERATOR → PATIENT TEST RESULT ======================
@router.post("/lab/test_result")
def lab_result_sync(
    mobile: str = Form(...),
    test_type: str = Form(...),
    status: str = Form(...),
    result: str = Form(...)
):
    payload = f"{test_type}|{status}|{result}"
    add_event("lab", mobile, "test_result", payload)
    return {"success": True}


# ===================== 7) PHLEB → CLERK SAMPLE STATUS ======================
@router.post("/phleb/sample_status")
def phleb_sample_update(
    mobile: str = Form(...),
    status: str = Form(...)
):
    add_event("phleb", mobile, "sample_update", status)
    return {"success": True}


# ===================== 8) ADMIN GLOBAL NOTIFY → ALL ======================
@router.post("/admin/broadcast")
def admin_broadcast(text: str = Form(...)):
    add_event("admin", "ALL", "broadcast", text)
    return {"success": True}



# ===================== 9) FETCH SYNC EVENTS PER MODULE ======================
@router.get("/events/{module}/{mobile}")
def fetch_events(module: str, mobile: str):
    c = db()
    if mobile == "ALL":
        r = c.execute("SELECT * FROM sync_events WHERE module=?", (module,)).fetchall()
    else:
        r = c.execute("SELECT * FROM sync_events WHERE module=? AND mobile=?", (module, mobile)).fetchall()

    return [dict(x) for x in r]

