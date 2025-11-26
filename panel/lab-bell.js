(function(){
  const API = '/api/v1';
  const MAX_ADM = 30;
  const POLL_MS = 25000;
  const LS_GLOBAL = 'lab_last_seen_global';
  const LS_PER_ADM_PREFIX = 'lab_seen_';

  function ensureUI(){
    if(document.getElementById('notifDock')) return;
    const linkCss = document.createElement('link'); linkCss.rel='stylesheet'; linkCss.href='/panel/phleb-bell.css?v='+(Date.now()); document.head.appendChild(linkCss);
    const dock=document.createElement('div');
    dock.id='notifDock';
    dock.innerHTML = `
      <button class="bellBtn" id="bellBtn">🔔 نوتیف <span id="bellBadge" class="badge">0</span></button>
      <div id="bellPanel" class="panel">
        <div class="hdr"><div class="ttl">نوتیفیکیشنهای آزمایشگاه</div>
          <div class="act"><button id="markAll" class="btn">علامتِ خوانده شد</button><button id="closeBell" class="btn sec">بستن</button></div>
        </div><div id="bellList"></div>
      </div>`;
    document.body.appendChild(dock);
    document.getElementById('bellBtn').onclick=()=>document.getElementById('bellPanel').classList.toggle('show');
    document.getElementById('closeBell').onclick=()=>document.getElementById('bellPanel').classList.remove('show');
    document.getElementById('markAll').onclick=markAllRead;
  }
  function toTS(s){ if(!s) return 0; const p=s.split(/[- :]/); if(p.length>=6){ return new Date(p[0],p[1]-1,p[2],p[3],p[4],p[5]).getTime(); } const t=Date.parse(s.replace(' ','T')); return isNaN(t)?0:t; }
  const lsGet=(k,defv)=>{ try{const v=localStorage.getItem(k); return v?parseInt(v,10):defv;}catch(e){return defv;} };
  const lsSet=(k,v)=>{ try{localStorage.setItem(k,String(v));}catch(e){} };

  async function fetchAdmissions(){
    const url = API + '/admissions?' + new URLSearchParams({limit:String(MAX_ADM),offset:'0'}) + '&_=' + Date.now();
    const r = await fetch(url,{cache:'no-store'}); const j=await r.json().catch(()=>({})); return j.admissions||[];
  }
  async function fetchThread(admission_id){ const r=await fetch(API+'/thread?'+new URLSearchParams({admission_id}),{cache:'no-store'}); return await r.json().catch(()=>({items:[]})); }

  function buildRow(it,adm_code){
    const who=(it.role||'').toUpperCase();
    if(it.type==='file'){ return `<div class="row">📎 <b>${adm_code}</b> — فایل از ${who} — <a target="_blank" href="/${it.file_path}">${it.kind||'file'}</a><br><span class="small">${it.created_at||''}</span></div>`; }
    return `<div class="row">💬 <b>${adm_code}</b> — پیام از ${who}: ${it.text||''}<br><span class="small">${it.created_at||''}</span></div>`;
  }
  function isForLab(it){
    if(it.type==='file'){ return /to_lab/i.test(String(it.kind||'')); }
    if(it.type==='msg'){ return String(it.role||'').toLowerCase()!=='lab'; }
    return false;
  }

  async function check(){
    ensureUI();
    // baseline: اگر اولین اجراست، از شمارش بکلاگ جلوگیری کن
    if(!lsGet(LS_GLOBAL,0)){ lsSet(LS_GLOBAL, Date.now()); }

    const bell=document.getElementById('bellBadge'); const listBox=document.getElementById('bellList');
    let total=0, rows=[];
    const adms=await fetchAdmissions();

    for(const a of adms){
      const admId=a.id; const code=a.adm_code||a.admission_code||('ADM'+String(a.id).padStart(4,'0'));
      const lsKey=LS_PER_ADM_PREFIX+admId;
      const lastSeen=Math.max(lsGet(lsKey,0), lsGet(LS_GLOBAL,0));
      const th=await fetchThread(admId);
      const news=(th.items||[]).filter(it=>isForLab(it) && toTS(it.created_at||'')>lastSeen);
      if(news.length){ total+=news.length; news.forEach(it=>rows.push(buildRow(it,code))); }
    }
    bell.textContent=String(total); bell.classList.toggle('show', total>0);
    listBox.innerHTML = rows.length ? rows.join('') : '<div class="empty">نوتیف تازهای نیست.</div>';
  }

  function markAllRead(){ const now=Date.now(); lsSet(LS_GLOBAL,now); const b=document.getElementById('bellBadge'); b.textContent='0'; b.classList.remove('show'); document.getElementById('bellPanel').classList.remove('show'); }
  window.labBell={check,markAllRead};
  window.addEventListener('load',()=>{ ensureUI(); check(); setInterval(check, POLL_MS); });
})();
