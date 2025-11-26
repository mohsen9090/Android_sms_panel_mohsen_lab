(function(){
  const API = "https://api.lab.claude24.com/api/v1/tests";
  function bySel(sel){ try { return document.querySelector(sel); } catch(e){ return null; } }
  function sectionTitle(txt){
    const h = document.createElement('div');
    h.textContent = txt;
    h.style = "font-weight:700;margin:8px 0 6px 0;";
    return h;
  }
  function chip(txt){
    const s = document.createElement('span');
    s.textContent = txt;
    s.style = "display:inline-flex;align-items:center;gap:6px;border:1px solid rgba(255,255,255,.15);padding:6px 8px;border-radius:8px;font-size:.92rem;";
    return s;
  }

  function mount(container){
    if (!container) return;
    if (container.dataset.mounted === "1") return;
    container.dataset.mounted = "1";
    container.style.marginTop = "10px";
    container.style.padding = "10px";
    container.style.border = "1px dashed rgba(255,255,255,.15)";
    container.style.borderRadius = "10px";

    const legend = sectionTitle("آزمایشها");
    container.appendChild(legend);

    const grid = document.createElement('div');
    grid.id = "tests-grid";
    grid.style = "display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:8px;";
    container.appendChild(grid);

    fetch(API)
      .then(r=>r.json())
      .then(d=>{
        const byCat = {};
        (d.tests||[]).forEach(t=>{
          (byCat[t.category] ||= []).push(t.name);
        });
        Object.keys(byCat).forEach(cat=>{
          const catTitle = chip(cat);
          grid.appendChild(catTitle);
          byCat[cat].forEach(name=>{
            const lbl = document.createElement('label');
            lbl.style = "display:flex;align-items:center;gap:6px;white-space:nowrap;";
            lbl.innerHTML = `<input type="checkbox" name="tests" value="${name}"> <span>${name}</span>`;
            grid.appendChild(lbl);
          });
        });
      })
      .catch(err=>console.error("Load tests failed:", err));
  }

  function findPlace(){
    // اول دنبال کانتینر اختصاصی میگردیم
    let el = bySel("#tests-container");
    if (el) return el;

    // بعد دنبال فرم پذیرش
    el = bySel("form") || bySel(".card form") || bySel(".form");
    if (el){
      const block = document.createElement('div');
      el.prepend(block);
      return block;
    }

    // در بدترین حالت، به بدنه صفحه اضافه کن
    el = document.createElement('div');
    document.body.prepend(el);
    return el;
  }

  function init(){
    const target = findPlace();
    mount(target);
  }

  if (document.readyState === "loading"){
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
