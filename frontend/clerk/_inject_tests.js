(function(){
  const API = "https://api.lab.claude24.com/api/v1/tests";

  function bySel(s){ try{ return document.querySelector(s); }catch(e){ return null; } }

  function mount(container){
    if (!container || container.dataset.mounted==="1") return;
    container.dataset.mounted = "1";
    container.style.marginTop = "12px";

    const title = document.createElement('div');
    title.textContent = "آزمایشها";
    title.style = "font-weight:700;margin-bottom:8px;";
    container.appendChild(title);

    const grid = document.createElement('div');
    grid.id = "tests-grid";
    grid.style = "display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:8px;";
    container.appendChild(grid);

    fetch(API)
      .then(r => r.json())
      .then(d => {
        // ✅ ساپورت هر دو شکل: آرایهٔ خام یا {"tests":[...]}
        const items = Array.isArray(d) ? d : (d && d.tests) ? d.tests : [];
        const byCat = {};
        items.forEach(t => {
          if (!t) return;
          const cat = t.category || "Other";
          (byCat[cat] ||= []).push(t.name || "");
        });

        Object.keys(byCat).forEach(cat=>{
          const catBadge = document.createElement('div');
          catBadge.textContent = cat;
          catBadge.style = "grid-column:1/-1;font-size:.9rem;opacity:.8;margin-top:6px;";
          grid.appendChild(catBadge);

          byCat[cat].forEach(name=>{
            if (!name) return;
            const lbl = document.createElement('label');
            lbl.style = "display:flex;align-items:center;gap:6px;white-space:nowrap;";
            lbl.innerHTML = `<input type="checkbox" name="tests" value="${name}"> <span>${name}</span>`;
            grid.appendChild(lbl);
          });
        });
      })
      .catch(err => {
        console.error("Load tests failed:", err);
        const errBox = document.createElement('div');
        errBox.textContent = "خطا در بارگذاری لیست آزمایشها";
        errBox.style = "color:#f55";
        container.appendChild(errBox);
      });
  }

  function place(){
    // اگر کانتینر اختصاصی داری
    let el = bySel("#tests-container");
    if (el) return el;

    // نزدیکترین فرم پذیرش
    el = bySel("form") || bySel(".card form") || bySel(".form");
    if (el){
      const holder = document.createElement('div');
      el.prepend(holder);
      return holder;
    }

    // آخرین شانس: بدنه
    const root = document.createElement('div');
    document.body.prepend(root);
    return root;
  }

  function init(){
    const target = place();
    mount(target);
  }

  if (document.readyState === "loading"){
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
