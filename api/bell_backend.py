#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
🔔 LAB Bell Notification System - Backend API
Supports 5 roles: admin, clerk, patient, phleb, sahand
"""

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from datetime import datetime
import json
import os

app = FastAPI(title="LAB Bell API v1")

# CORS برای همه دامینها
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# مسیر ذخیره نوتیفها
NOTIF_DIR = "/var/www/lab.claude24/notifications"
os.makedirs(NOTIF_DIR, exist_ok=True)

VALID_ROLES = ["admin", "clerk", "patient", "phleb", "sahand"]

class NotifyRequest(BaseModel):
    message: str
    priority: str = "normal"

def get_file(role: str) -> str:
    return os.path.join(NOTIF_DIR, f"{role}.json")

def read_notifs(role: str) -> list:
    f = get_file(role)
    if not os.path.exists(f):
        return []
    try:
        with open(f, 'r', encoding='utf-8') as fp:
            return json.load(fp)
    except:
        return []

def write_notifs(role: str, data: list):
    with open(get_file(role), 'w', encoding='utf-8') as fp:
        json.dump(data, fp, ensure_ascii=False, indent=2)

@app.get("/v1/ping")
def ping():
    return {"ok": True, "ts": datetime.now().timestamp()}

@app.post("/v1/notify/{role}")
def send_notification(role: str, req: NotifyRequest):
    if role not in VALID_ROLES:
        raise HTTPException(400, f"Invalid role: {role}")
    
    notifs = read_notifs(role)
    new = {
        "id": len(notifs) + 1,
        "message": req.message,
        "priority": req.priority,
        "timestamp": datetime.now().isoformat(),
        "seen": False
    }
    notifs.append(new)
    write_notifs(role, notifs)
    
    return {"status": "sent", "target": role, "notification": new}

@app.get("/v1/notifications/{role}")
def get_notifications(role: str):
    if role not in VALID_ROLES:
        raise HTTPException(400, f"Invalid role: {role}")
    
    notifs = read_notifs(role)
    unseen = [n for n in notifs if not n.get("seen", False)]
    
    return {
        "role": role,
        "count": len(unseen),
        "notifications": unseen
    }

@app.post("/v1/notifications/seen/{role}")
def mark_seen(role: str):
    if role not in VALID_ROLES:
        raise HTTPException(400, f"Invalid role: {role}")
    
    notifs = read_notifs(role)
    for n in notifs:
        n["seen"] = True
    write_notifs(role, notifs)
    
    return {"status": "ok", "role": role}

@app.get("/v1/notifications/all/{role}")
def get_all(role: str, limit: int = 50):
    if role not in VALID_ROLES:
        raise HTTPException(400, f"Invalid role: {role}")
    
    notifs = read_notifs(role)
    notifs.reverse()
    
    return {
        "role": role,
        "total": len(notifs),
        "notifications": notifs[:limit]
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="127.0.0.1", port=8001)
