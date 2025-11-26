import os, json
from fastapi import FastAPI, Form
from fastapi.responses import HTMLResponse, JSONResponse, PlainTextResponse
from db_core import new_admission, list_admissions, set_status

ROLE="clerk"; app = FastAPI(title=f"LaunchPanel - {ROLE}")

@app.post("/api/admissions")
def create_adm(
    name: str = Form(...), mobile: str = Form(...), address: str = Form(""),
    insurance_base: str = Form(""), insurance_supp: str = Form(""),
    tests: str = Form("[]")
):
    adm = new_admission({
        "name":name,"mobile":mobile,"address":address,
        "insurance_base":insurance_base,"insurance_supp":insurance_supp,
        "tests": json.loads(tests or "[]")
    })
    return {"ok":True,"adm_code":adm}

@app.get("/api/admissions")
def list_all(q: str = ""):
    rows = list_admissions("WHERE name LIKE ? OR mobile LIKE ?",
                           (f"%{q}%", f"%{q}%")) if q else list_admissions()
    return {"items":rows,"count":len(rows)}

@app.patch("/api/admissions/{adm_code}/assign")
def assign_phleb(adm_code: str):
    ok = set_status(adm_code, "assigned")
    return {"ok":ok}

@app.get("/api/admissions/export.csv")
def csv_export():
    rows = list_admissions()
    cols = ["adm_code","name","mobile","address","status","tests_json","created_at"]
    lines = [",".join(cols)]
    for r in rows:
        lines.append(",".join(str(r.get(k,"")).replace(",",";") for k in cols))
    return PlainTextResponse("\n".join(lines), media_type="text/csv")

@app.get("/", response_class=HTMLResponse)
def ui():
    return HTMLResponse("""
<!doctype html><meta charset="utf-8"><title>Clerk Panel</title>
<style>
 body{font-family:Arial;background:linear-gradient(135deg,#102a43,#243b53);color:#fff;margin:0}
 .wrap{padding:32px} .card{background:rgba(255,255,255,.08);border-radius:14px;padding:20px;max-width:1100px;margin:0 auto}
 input,select{padding:10px;border-radius:8px;border:0;margin:4px} button{padding:10px 14px;border-radius:10px;border:0;background:#06d6a0;color:#111;font-weight:700}
 table{width:100%;border-collapse:collapse;margin-top:10px} th,td{padding:8px 10px;border-bottom:1px solid rgba(255,255,255,.2)}
 .row{display:flex;flex-wrap:wrap;gap:6px}
</style>
<div class="wrap"><div class="card">
  <h2>🧾 Register Admission</h2>
  <form onsubmit="submit(event)" class="row">
    <input name="name" placeholder="Name" required>
    <input name="mobile" placeholder="Mobile" required>
    <input name="address" placeholder="Address">
    <select name="insurance_base"><option value="">Insurance (base)</option><option>Iran</option><option>Asia</option><option>Dey</option></select>
    <select name="insurance_supp"><option value="">Supplementary</option><option>None</option><option>Extra</option></select>
    <select name="tests" multiple size="3">
      <option value="CBC">CBC</option><option value="TSH">TSH</option><option value="FBS">FBS</option><option value="LFT">LFT</option>
    </select>
    <button>Save</button>
  </form>
  <div style="margin-top:10px">
    <input id="q" placeholder="Search name/mobile"> <button onclick="load()">Search</button>
    <a href="/api/admissions/export.csv"><button>Export CSV</button></a>
  </div>
  <div id="list"></div>
</div></div>
<script>
async function submit(e){
  e.preventDefault();
  const fd = new FormData(e.target);
  const tests = [...e.target.tests.selectedOptions].map(o=>o.value);
  fd.set('tests', JSON.stringify(tests));
  const r = await fetch('/api/admissions',{method:'POST',body:fd});
  const j = await r.json(); alert('Saved: '+j.adm_code); load();
  e.target.reset();
}
async function assign(code){
  await fetch('/api/admissions/'+code+'/assign',{method:'PATCH'}); load();
}
async function load(){
  const r = await fetch('/api/admissions'+(q.value?('?q='+encodeURIComponent(q.value)):''));
  const j = await r.json();
  const rows = j.items.map(x=>`<tr>
    <td>${x.adm_code}</td><td>${x.name}</td><td>${x.mobile}</td><td>${x.status}</td>
    <td>${JSON.parse(x.tests_json||"[]").join(", ")}</td>
    <td><button onclick="assign('${x.adm_code}')">Assign → Phleb</button></td>
  </tr>`).join('');
  list.innerHTML = `<table><thead><tr><th>ADM</th><th>Name</th><th>Mobile</th><th>Status</th><th>Tests</th><th>Action</th></tr></thead><tbody>${rows}</tbody></table>`;
} load();
</script>
""")

if __name__ == "__main__":
    import uvicorn; uvicorn.run("main_simple:app", host="0.0.0.0", port=int(os.getenv("PORT",8002)))
