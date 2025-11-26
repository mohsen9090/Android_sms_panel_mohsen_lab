(function(){
  const API='/api/v1';
  const CSS=`
  .lockbar{height:6px;background:#b91c1c;border-radius:6px 6px 0 0;margin:-12px -12px 8px -12px}
  .locked-note{margin-top:6px;background:#4a1b1b;color:#fff;padding:8px 10px;border-radius:8px;font-size:13px}
  .locked-scrim{position:absolute;inset:0;background:rgba(0,0,0,.25);pointer-events:none;border-radius:12px}
  .lock-disabled{opacity:.55;pointer-events:none;filter:grayscale(1)}
  `; const st=document.createElement('style'); st.textContent=CSS; document.head.appendChild(st);
  const $$=(s,root=document)=>Array.from(root.querySelectorAll(s));
  function admFrom(card){
    const t=(card.innerText||'');
    const m=t.match(/ADM\d{3,6}/); return m?m[0]:null;
  }
  function block(card, msg){
    if(!card.classList.contains('lock-disabled')){
      card.classList.add('lock-disabled'); card.style.position='relative';
      const bar=document.createElement('div'); bar.className='lockbar'; card.prepend(bar);
      const scr=document.createElement('div'); scr.className='locked-scrim'; card.appendChild(scr);
      const note=document.createElement('div'); note.className='locked-note'; note.textContent=msg||'🔒 پذیرش بسته است — آپلود/ارسال غیرفعال شد'; card.appendChild(note);
    }
    $$("input[type=file],button,label", card).forEach(el=>{
      const txt=((el.innerText||'')+' '+(el.value||'')).toLowerCase();
      if(el.type==='file' || /(upload|آپلود|result|نتیجه|card|کارت|ارسال)/i.test(txt)){ el.disabled=true; }
    });
  }
  async function locked(code){
    try{ const r=await fetch(`${API}/staff/locked?adm_code=${encodeURIComponent(code)}`,{cache:'no-store'});
         const j=await r.json(); return String(j.locked)==='1'; }catch(e){ return false; }
  }
  async function enforce(){
    const cards=document.querySelectorAll('.card');
    for(const c of cards){
      const code=admFrom(c); if(!code) continue;
      if(await locked(code)) block(c, `🔒 پذیرش ${code} بسته است`);
    }
  }
  const _fetch=window.fetch;
  window.fetch=async function(...a){
    const res=await _fetch.apply(this,a);
    try{
      const u=(a[0]&&a[0].url)?a[0].url:String(a[0]||'');
      if(/(lab\/complete|upload_result|upload_card|result|card)/i.test(u)){
        setTimeout(enforce, 1200); setTimeout(enforce, 4000);
      }
    }catch(e){}
    return res;
  };
  window.addEventListener('load', ()=>{ enforce(); setInterval(enforce, 5000); });
  const mo=new MutationObserver(()=>enforce()); mo.observe(document.documentElement,{childList:true,subtree:true});
})();
