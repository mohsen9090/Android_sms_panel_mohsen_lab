(function(){
  const API = "https://api.lab.claude24.com/api/v1";
  const HOST = "https://lab.claude24.com";
  const $ = s => document.querySelector(s);

  // 🟢🔴 چراغ سلامت
  async function checkHealth(){
    const el = document.getElementById("health") || (()=>{
      const d=document.createElement("div"); d.id="health"; d.style.margin="12px auto"; d.style.textAlign="center";
      document.body.prepend(d); return d;
    })();
    try{
      const r = await fetch(`${API}/health`, {cache:"no-store"});
      const j = await r.json();
      el.innerHTML = `<b style="color:lime">🟢 سرور فعال (${j.version||"-"})</b>`;
    }catch(e){
      el.innerHTML = `<b style="color:#ff5b5b">🔴 قطع ارتباط با سرور</b>`;
    }
  }
  setInterval(checkHealth, 6000);
  checkHealth();

  // یاریدهندهها
  function toWebPath(p){
    if(!p) return null;
    try{
      if(/^https?:\/\//i.test(p)) return p;
      const parts = p.split("/");
      const i = parts.lastIndexOf("uploads");
      const rel = (i >= 0) ? parts.slice(i).join("/") : ("uploads/" + parts.pop());
      return `${HOST}/${rel.replace(/^\/+/,"")}`;
    }catch{ return null }
  }
  function parseTests(v){
    if(!v) return "-";
    if(Array.isArray(v)) return v.join("، ");
    if(typeof v === "string"){
      try{ const arr = JSON.parse(v); if(Array.isArray(arr)) return arr.join("، "); }catch{}
      return v.replace(/[,;]/g, "، ");
    }
    return "-";
  }

  // 🚚 بارگذاری لیست پذیرشها (فولتحمل)
  async function loadList(){
    const table = document.querySelector("#t") || document.querySelector("table");
    if(!table) return;
    const tb = table.querySelector("tbody") || table.appendChild(document.createElement("tbody"));
    const cols = (table.querySelectorAll("thead th").length) || 9;

    tb.innerHTML = `<tr><td colspan="${cols}">⏳ در حال بارگذاری...</td></tr>`;
    try{
      const r = await fetch(`${API}/admissions`, {cache:"no-store"});
      if(!r.ok) throw new Error(`HTTP ${r.status}`);
      const j = await r.json();
      const items = Array.isArray(j?.items) ? j.items : (Array.isArray(j) ? j : []);

      tb.innerHTML = "";
      items.forEach((it, idx)=>{
        const recNo = (j?.count ? (j.count - idx) : (idx+1));
        const code  = it.admission_code || it.code || "-";
        const full  = `${it.first_name||""} ${it.last_name||""}`.trim() || "-";
        const age   = (it.age ?? "-");
        const base  = it.base_insurance || it.insurance || "-";
        const extra = it.extra_insurance || "-";
        const tests = parseTests(it.tests);
        const img   = toWebPath(it.idcard_path);
        const pdf   = it.receipt_path ? toWebPath(it.receipt_path) : (code && `${API}/receipt/${code}`);

        tb.insertAdjacentHTML("beforeend", `
          <tr>
            <td>${recNo}</td>
            <td>${code}</td>
            <td>${full}</td>
            <td>${age}</td>
            <td>${base}</td>
            <td>${extra}</td>
            <td>${tests}</td>
            <td>${img ? `<a href="${img}" target="_blank">🔗</a>` : "-"}</td>
            <td>${pdf ? `<a href="${pdf}" target="_blank">📄</a>` : "-"}</td>
          </tr>
        `);
      });

      if(items.length === 0){
        tb.innerHTML = `<tr><td colspan="${cols}">هیچ پذیرشی ثبت نشده.</td></tr>`;
      }
    }catch(err){
      tb.innerHTML = `<tr><td colspan="${cols}">❌ خطا در لیست: ${String(err).replace(/</g,"&lt;")}</td></tr>`;
    }
  }
  window.loadList = loadList;   // برای دکمه «بروزرسانی لیست»
  document.addEventListener("DOMContentLoaded", loadList);
})();
