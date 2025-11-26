(function(){
  const API = '/api/v1';
  const MAX_ADM = 30;
  const POLL_MS = 20000;
  const LS_GLOBAL = 'phleb_last_seen_global';
  const LS_PER_ADM_PREFIX = 'phleb_seen_';
  const LS_SEEN_IDS = 'phleb_seen_ids_v1'; // برای حذف تکراریها

  const state = { latestTsByAdm:{}, latestIds:new Set() };

  function ensureUI(){
    if(document.getElementById('notifDock')) return;
    const l = document.createElement('link'); l.rel='stylesheet'; l.href='/panel/phleb-bell.css?v='+(Date.now()); document.head.appendChild(l);
    const dock=document.createElement('div'); dock.id='notifDock';
    dock.innerHTML = `
      <button class="bellBtn" id="bellBtn">🔔 نوتیف <span id="bellBadge" class="badge">0</span></button>
      <div id="bellPanel" class="panel">
        <div class="hdr">
          <div class="ttl">نوتیفیکیشنهای خونگیر</div>
          <div class="act">
            <button id="markAll" class="btn">علامتِ خوانده شد</button>
            <button id="closeBell" class="btn sec">بستن</button>
          </div>
        </div>
        <div id="bellList"></div>
      </div>`;
    document.body.appendChild(dock);
    document.getElementById('bellBtn').onclick = ()=>{ document.getElementById('bellPanel').classList.toggle('show'); /* باز شد => خواندهشدن */ if(document.getElementById('bellPanel').classList.contains('show')) markAllRead(); };
    document.getElementById('closeBell').onclick = ()=> document.getElementById('bellPanel').classList.remove('show');
    document.getElementById('markAll').onclick = markAllRead;
  }

  function toTS(s){ const p=s? s.split(/[- :]/):[]; if(p.length>=6){ return new Date(p[0],p[1]-1,p[2],p[3],p[4],p[5]).getTime(); } const t=Date.parse((s||'').replace(' ','T')); return isNaN(t)?0:t; }
  const lsGet=(k,d)=>{ try{const v=localStorage.getItem(k); return v?JSON.parse(v):d;}catch(e){return d;} };
  const lsSet=(k,v)=>{ try{localStorage.setItem(k,JSON.stringify(v));}catch(e){} };

  async function fetchAdmissions(){
    const url = API + '/admissions?' + new URLSearchParams({limit:String(MAX_ADM),offset:'0'}) + '&_=' + Date.now();
    const r = await fetch(url,{cache:'no-store'});
    const j = await r.json().catch(()=>({}));
    return Array.isArray(j)? j : (j.admissions||[]);
  }
  async function fetchThread(admission_id){
    const r = await fetch(API+'/thread?'+new URLSearchParams({admission_id}),{cache:'no-store'});
    return await r.json().catch(()=>({items:[]}));
  }
  function isForPhleb(it){
    if(it.type==='file') return /to_phleb/i.test(String(it.kind||''));
    if(it.type==='msg') return String(it.role||'').toLowerCase()!=='phleb';
    return false;
  }
  function buildRow(it, code){
    const who = (it.role||'').toUpperCase();
    if(it.type==='file'){ return `<div class="row">📎 <b>${code}</b> — فایل از ${who} — <a target="_blank" href="/${it.file_path}">${it.kind||'file'}</a><br><span class="small">${it.created_at||''}</span></div>`; }
    return `<div class="row">💬 <b>${code}</b> — پیام از ${who}: ${it.text||''}<br><span class="small">${it.created_at||''}</span></div>`;
  }

  async function check(){
    ensureUI();
    const bell=document.getElementById('bellBadge');
    const listBox=document.getElementById('bellList');
    let total=0; const rows=[];
    state.latestTsByAdm = {};
    state.latestIds = new Set();

    const seenIds = new Set(lsGet(LS_SEEN_IDS, []));
    const gSeenTs = Number(lsGet(LS_GLOBAL, 0)) || 0;

    const adms = await fetchAdmissions();
    for(const a of adms){
      const admId = a.id;
      const admCode = a.adm_code || a.admission_code || ('ADM'+String(a.id).padStart(4,'0'));
      const perTs = Number(lsGet(LS_PER_ADM_PREFIX+admId, 0)) || 0;
      const lastSeen = Math.max(perTs, gSeenTs);

      const th = await fetchThread(admId);
      let latestTs = lastSeen;

      for(const it of (th.items||[])){
        if(!isForPhleb(it)) continue;
        const ts = toTS(it.created_at||'');
        const uniqId = `${admId}:${it.type}:${it.id}`;
        if(ts>lastSeen && !seenIds.has(uniqId)){
          rows.push(buildRow(it, admCode));
          total++;
        }
        if(ts>latestTs) latestTs=ts;
        state.latestIds.add(uniqId);
      }
      state.latestTsByAdm[admId]=latestTs;
    }

    bell.textContent = String(total);
    bell.classList.toggle('show', total>0);
    listBox.innerHTML = rows.length? rows.join('') : '<div class="empty">نوتیف تازهای نیست.</div>';
  }

  function markAllRead(){
    const now = Date.now();
    // آخرین TS برای هر پذیرش را ذخیره کن
    for(const [admId, ts] of Object.entries(state.latestTsByAdm)){ lsSet(LS_PER_ADM_PREFIX+admId, Number(ts)||now); }
    lsSet(LS_GLOBAL, now);
    // آیدیهای دیدهشده را نیز ذخیره کن تا تکرار نشود
    lsSet(LS_SEEN_IDS, Array.from(state.latestIds));
    const bell=document.getElementById('bellBadge'); bell.textContent='0'; bell.classList.remove('show');
  }

  window.phlebBell = {check, markAllRead};

  // درخواست مجوز نوتیف در اولین کلیک زنگوله
  document.addEventListener('click', function once(e){
    if(e.target && e.target.id==='bellBtn'){
      if('Notification' in window && Notification.permission==='default'){
        try{ Notification.requestPermission().catch(()=>{}); }catch(_){}
      }
      document.removeEventListener('click', once, true);
    }
  }, true);

  // استارت
  window.addEventListener('load', ()=>{ check(); setInterval(check, POLL_MS); });
})();
