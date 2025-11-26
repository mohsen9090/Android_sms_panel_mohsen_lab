(() => {
  const API_BASE = "https://api.lab.claude24.com";
  const API = API_BASE + "/api/v1/tests?ts=" + Date.now(); // cache-bust
  const $  = (q,r)=> (r||document).querySelector(q);
  const $$ = (q,r)=> Array.from((r||document).querySelectorAll(q));

  function box(){
    let c = $("#tests-container");
    if(!c){
      c = document.createElement("div");
      c.id = "tests-container";
      c.style = "border:1px solid #384252;border-radius:10px;padding:10px;margin:8px 0";
      const h = document.createElement("div");
      h.textContent = "انتخاب آزمایشها 🧪";
      h.style = "font-weight:700;margin-bottom:6px";
      c.appendChild(h);
      ( $("form") || document.body ).prepend(c);
    }
    return c;
  }
  function errorView(msg){
    const c = box();
    const e = document.createElement("div");
    e.style = "color:#f55;font-weight:700";
    e.textContent = msg;
    c.appendChild(e);
  }
  function mount(items){
    const c = box();
    // پاکسازی قبلی
    $$("#tests-row", c).forEach(n=>n.remove());
    // گروهبندی
    const byCat = {};
    for(const t of items){
      if(!t) continue;
      const cat  = t.category || "Other";
      const name = t.name || "";
      if(!name) continue;
      (byCat[cat] ||= []).push(name);
    }
    Object.keys(byCat).sort().forEach(cat=>{
      const h = document.createElement("div");
      h.id = "tests-row";
      h.style = "font-weight:700;margin:8px 0 6px";
      h.textContent = cat;
      c.appendChild(h);
      byCat[cat].forEach(name=>{
        const lbl = document.createElement("label");
        lbl.id = "tests-row";
        lbl.style = "display:flex;align-items:center;gap:8px;line-height:1.9";
        lbl.innerHTML = `<input type="checkbox" name="tests" value="${name}"><span>${name}</span>`;
        c.appendChild(lbl);
      });
    });

    // هوک ارسال فرم: CSV
    const f = $("form");
    if (f && f.dataset.testsHooked!=="1"){
      f.dataset.testsHooked="1";
      f.addEventListener("submit", ()=>{
        const sel = $$('input[name="tests"]:checked').map(i=>i.value);
        let hid = $("#tests-json");
        if(!hid){ hid=document.createElement("input"); hid.type="hidden"; hid.name="tests"; hid.id="tests-json"; f.appendChild(hid); }
        hid.value = sel.join(",");
      });
    }
  }

  (async () => {
    try{
      const r = await fetch(API, {
        mode: 'cors',
        credentials: 'omit',
        cache: 'no-store',
        referrerPolicy: 'no-referrer'
      });
      const raw = await r.text(); // همیشه متن بگیر
      if(!r.ok){
        errorView(`خطا در بارگذاری لیست آزمایشها (HTTP ${r.status})`);
        console.error("tests fetch non-200:", r.status, raw.slice(0,200));
        return;
      }
      let data = null;
      try{
        // remove BOM/spaces
        const clean = raw.replace(/^\uFEFF/, "").trim();
        data = JSON.parse(clean);
      }catch(e){
        errorView("خطا در بارگذاری لیست آزمایشها (JSON parse)");
        console.error("JSON parse failed. raw:", raw.slice(0,300));
        return;
      }
      const items = Array.isArray(data) ? data : (data && Array.isArray(data.tests) ? data.tests : []);
      if(!items.length){
        errorView("لیست آزمایشها خالی است");
        console.warn("tests array empty, payload:", data);
        return;
      }
      mount(items);
    }catch(err){
      errorView("خطا در بارگذاری لیست آزمایشها");
      console.error("fetch error:", err);
    }
  })();
})();
