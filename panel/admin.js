(function(){
  const API='/api/v1';
  const LS='lab_admin_ok';
  const loginBox=document.getElementById('loginBox');
  const dash=document.getElementById('dash');
  const u=document.getElementById('u'), p=document.getElementById('p');
  const lt=document.getElementById('loginToast'); const dt=document.getElementById('dashToast');
  function ok(t,m){t.className='toast ok';t.textContent=m}
  function er(t,m){t.className='toast err';t.textContent=m}
  async function ping(){try{const r=await fetch(API+'/health',{cache:'no-store'});const j=await r.json();return j&&j.status==='ok'}catch(e){return false}}
  function doLogin(){const U=(u.value||'').trim(), P=(p.value||'').trim(); if(!U||!P) return er(lt,'نام کاربری/رمز را وارد کنید');
    if(U.toLowerCase()!=='admin') return er(lt,'فقط admin'); localStorage.setItem(LS,'1'); loginBox.classList.add('hidden'); dash.classList.remove('hidden'); ok(lt,'ورود موفق'); loadStats();}
  document.getElementById('btnLogin').onclick=doLogin;
  document.getElementById('btnHealth').onclick=async()=>{(await ping())?ok(lt,'API سالم است'):er(lt,'API در دسترس نیست')};

  const k={total:document.getElementById('k_total'),processing:document.getElementById('k_processing'),completed:document.getElementById('k_completed'),returned:document.getElementById('k_returned')};
  let chStatus=null, chDays=null;
  function groupBy(a,k){return a.reduce((m,x)=>{const v=(x[k]||'').toLowerCase();m[v]=(m[v]||0)+1;return m;},{})}
  function byDay(a){const m={};a.forEach(x=>{const d=(x.created_at||'').split(' ')[0]||'—';m[d]=(m[d]||0)+1});const days=Object.keys(m).sort().slice(-10);return {labels:days,values:days.map(d=>m[d])}}
  function renderCharts(adm){const st=groupBy(adm,'status');const lbls=Object.keys(st), vals=lbls.map(k=>st[k]);
    const c1=document.getElementById('chartStatus'), c2=document.getElementById('chartDays');
    if(chStatus)chStatus.destroy(); if(chDays)chDays.destroy();
    chStatus=new Chart(c1,{type:'bar',data:{labels:lbls,datasets:[{label:'تعداد',data:vals}]}}); const bd=byDay(adm);
    chDays=new Chart(c2,{type:'line',data:{labels:bd.labels,datasets:[{label:'پذیرشها',data:bd.values}]}});}
  function toCSV(adm){const head=['adm_code','status','first_name','last_name','national_id','created_at'];
    const rows=adm.map(a=>[a.adm_code||a.admission_code||'',a.status||'',a.first_name||'',a.last_name||'',a.national_id||'',a.created_at||'']);
    const csv=[head.join(','),...rows.map(r=>r.map(x=>`"${String(x).replace(/"/g,'""')}"`).join(','))].join('\n');
    const blob=new Blob([csv],{type:'text/csv;charset=utf-8;'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='lab24_admissions.csv';document.body.appendChild(a);a.click();a.remove();URL.revokeObjectURL(url)}
  async function fetchAll(n=500){const r=await fetch(API+'/admissions?'+new URLSearchParams({limit:String(n),offset:'0'}),{cache:'no-store'});const j=await r.json().catch(()=>({}));return j.admissions||[]}
  async function loadStats(){try{const list=await fetchAll(500);k.total.textContent=String(list.length);k.processing.textContent=String(list.filter(x=>x.status==='processing').length);k.completed.textContent=String(list.filter(x=>x.status==='completed').length);k.returned.textContent=String(list.filter(x=>x.status==='returned').length);renderCharts(list);ok(dt,'آمار بهروزرسانی شد');document.getElementById('btnCsv').onclick=()=>toCSV(list)}catch(e){er(dt,'خطا در دریافت آمار')}}
  document.getElementById('btnRefresh').onclick=loadStats;
  document.getElementById('btnStaffLogin').onclick=()=>{const su=(document.getElementById('su').value||'').trim();const sp=(document.getElementById('sp').value||'').trim();if(!su||!sp)return er(dt,'نام کاربری/رمز کارمند را وارد کنید');
    const tok=btoa(JSON.stringify({su:su,t:Date.now()}));sessionStorage.setItem('lab_staff_token',tok);window.open('/panel/staff-portal.html','_blank')};
  if(localStorage.getItem(LS)==='1'){loginBox.classList.add('hidden');dash.classList.remove('hidden');loadStats()}
})();
