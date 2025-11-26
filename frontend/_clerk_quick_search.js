(function(){
  function $(q,root=document){return root.querySelector(q)}
  function $$ (q,root=document){return Array.from(root.querySelectorAll(q))}
  const fa="۰۱۲۳۴۵۶۷۸۹", en="0123456789";
  const norm=s=>(s||"").toString().toLowerCase().replace(/[۰-۹]/g,d=>en[fa.indexOf(d)]);
  function attach(){
    if (document.getElementById("quickbar")) return;
    const form = $("form") || document.body;
    const bar = document.createElement("div"); bar.id="quickbar";
    bar.style = "display:flex;gap:8px;align-items:center;margin:8px 0 12px 0";
    bar.innerHTML = `
      <input id="qfind" placeholder="جستجو: نام، کدملی یا کد پذیرش…" style="height:40px;border-radius:10px;padding:0 10px;min-width:230px">
      <button id="qgo" type="button" class="btn">جستجو</button>
      <button id="qclr" type="button" class="btn">پاکسازی</button>
    `;
    form.prepend(bar);
    const run=()=>{
      const q=norm($("#qfind").value.trim());
      const tbody = $("tbody") || document;
      const rows = $$("tr", tbody).filter(tr=>tr.children.length>2);
      rows.forEach(tr=>{ tr.style.outline=""; tr.style.display=""; });
      if(!q) return;
      let first=null, hits=0;
      rows.forEach(tr=>{
        const ok = norm(tr.innerText).includes(q);
        if(ok){ tr.style.outline="2px solid #7c3aed"; if(!first) first=tr; hits++; }
        else{ tr.style.display="none"; }
      });
      if(first) first.scrollIntoView({behavior:"smooth",block:"center"});
      if(!hits) alert("چیزی پیدا نشد");
    };
    const clear=()=>{
      const tbody = $("tbody") || document;
      $$("tr", tbody).forEach(tr=>{ tr.style.outline=""; tr.style.display=""; });
      $("#qfind").value=""; $("#qfind").focus();
    };
    $("#qgo").onclick=run; $("#qclr").onclick=clear;
    $("#qfind").addEventListener("keydown",e=>{
      if(e.key==="Enter"){e.preventDefault();run();}
      if(e.key==="Escape"){clear();}
    });
  }
  if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",attach); else attach();
})();
