import os, json
from fastapi import FastAPI, Query
from fastapi.responses import HTMLResponse, JSONResponse
from db_core import list_admissions

ROLE="patient"; app = FastAPI(title=f"LaunchPanel - {ROLE}")

@app.get("/api/my_admissions")
def mine(mobile: str = Query(...)):
    rows = list_admissions("WHERE mobile=?", (mobile,))
    # فقط نتایج منتشرشده را به بیمار نشان بده
    for r in rows:
        if not r.get("published"):
            r["result_text"] = None
    return {"items":rows}

@app.get("/", response_class=HTMLResponse)
def ui():
    return HTMLResponse("""
<!doctype html><meta charset="utf-8"><title>Patient Portal</title>
<style>
 body{font-family:Arial;background:linear-gradient(135deg,#0f144a,#3a0ca3);color:#fff;margin:0}
 .wrap{padding:36px} .card{background:rgba(255,255,255,.08);border-radius:14px;padding:20px;max-width:800px;margin:0 auto}
 input{padding:10px;border-radius:8px;border:0;margin-right:8px;width:220px} button{padding:10px 14px;border-radius:10px;border:0;background:#ffd166;color:#111;font-weight:700}
 pre{background:rgba(0,0,0,.35);padding:10px;border-radius:8px;overflow:auto}
</style>
<div class="wrap"><div class="card">
  <h2>🔎 View Admissions / Results</h2>
  <div><input id="mobile" placeholder="Mobile e.g. 0912..."><button onclick="load()">Lookup</button></div>
  <h3>Results</h3><pre id="box">{}</pre>
</div></div>
<script>
async function load(){
  const m = mobile.value.trim(); if(!m) return;
  const r = await fetch('/api/my_admissions?mobile='+encodeURIComponent(m));
  box.textContent = JSON.stringify(await r.json(), null, 2);
}
</script>
""")

if __name__ == "__main__":
    import uvicorn; uvicorn.run("main_ultra_simple:app", host="0.0.0.0", port=int(os.getenv("PORT",8005)))
