from fastapi import FastAPI
from fastapi.responses import HTMLResponse, JSONResponse

app = FastAPI(title="Lab Multi-Panel API")

@app.get("/api/v1/health")
def health():
    return JSONResponse({"status": "ok", "message": "Lab API multi-domain alive ✅"}, media_type="application/json; charset=utf-8")

@app.get("/api/v1/{panel}")
def panel_info(panel: str):
    msg = f"🔹 {panel.capitalize()} panel backend responding OK ✅"
    return JSONResponse({"panel": panel, "message": msg}, media_type="application/json; charset=utf-8")

@app.get("/")
def home():
    html = """
    <html><head><meta charset="utf-8"><title>Lab System</title></head>
    <body style="text-align:center; font-family:sans-serif; margin-top:80px;">
        <h1 style="color:green;">🧪 Lab API Online</h1>
        <p>All systems operational ✅</p>
    </body></html>
    """
    return HTMLResponse(html)
