from fastapi import APIRouter, HTTPException
import random, time, sqlite3, requests, os

router = APIRouter(prefix="/patient", tags=["Patient OTP"])

DB = "/var/www/lab.claude24/api/lab.db"
OTP_CACHE = {}
LOG_FILE = "/var/log/patient_otp.log"

os.makedirs(os.path.dirname(LOG_FILE), exist_ok=True)

def log(msg: str):
    timestamp = time.strftime('%Y-%m-%d %H:%M:%S')
    with open(LOG_FILE, "a", encoding="utf-8") as f:
        f.write(f"[{timestamp}] {msg}\n")
    print(f"[{timestamp}] {msg}")

SMS_USER = "9373079192"
SMS_PASS = "6c3dddf6-4294-42d4-bbd7-38c25f32863c"
SMS_FROM = ""

def send_sms(to: str, text: str):
    url = "https://api.payamak-panel.com/post/send.asmx/SendSimpleSMS"
    data = {
        "username": SMS_USER,
        "password": SMS_PASS,
        "to": to,
        "from": SMS_FROM,
        "text": text,
        "isflash": "false"
    }
    try:
        r = requests.post(url, data=data, timeout=10)
        log(f"SMS SENT -> {to} | {r.text[:100]}")
    except Exception as e:
        log(f"SMS ERROR -> {to} | {str(e)}")

@router.post("/check_mobile")
def check_mobile(payload: dict):
    mobile = (payload.get("mobile") or "").strip()
    log(f"CHECK MOBILE: {mobile}")

    if len(mobile) != 11 or not mobile.startswith("09"):
        return {"exists": False}

    # Allow ANY number:
    return {"exists": True}

@router.post("/send_otp")
def send_otp(payload: dict):
    phone = (payload.get("mobile") or "").strip()
    log(f"SEND OTP: {phone}")

    if len(phone) != 11 or not phone.startswith("09"):
        raise HTTPException(400, "شماره موبایل نامعتبر است")

    code = str(random.randint(100000, 999999))
    OTP_CACHE[phone] = {"code": code, "timestamp": time.time()}

    log(f"OTP GENERATED: {phone} -> {code}")

    sms_text = f"کد ورود شما:\n{code}\nاعتبار: 3 دقیقه"
    send_sms(phone, sms_text)

    return {"success": True, "expires_in": 180}

@router.post("/verify_otp")
def verify_otp(payload: dict):
    phone = (payload.get("mobile") or "").strip()
    code = (payload.get("code") or "").strip()

    log(f"VERIFY OTP: {phone} with {code}")

    if phone not in OTP_CACHE:
        raise HTTPException(400, "کد تایید یافت نشد")

    otp_data = OTP_CACHE[phone]

    if time.time() - otp_data["timestamp"] > 180:
        del OTP_CACHE[phone]
        raise HTTPException(400, "کد منقضی شده است")

    if otp_data["code"] != code:
        raise HTTPException(400, "کد تایید اشتباه است")

    del OTP_CACHE[phone]

    token = f"PATIENT-{phone}-{int(time.time())}"

    return {"success": True, "token": token}
