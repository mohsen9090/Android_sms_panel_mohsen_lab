(()=> {
  const API_BASE = "https://api.lab.claude24.com";
  const $  = (q,r)=> (r||document).querySelector(q);
  const $$ = (q,r)=> Array.from((r||document).querySelectorAll(q));
  const pick = (...sels)=> sels.map(s=>$(s)).find(Boolean);

  function collectTests(){
    return $$('input[name="tests"]:checked').map(i=>i.value.trim()).filter(Boolean);
  }
  function val(...sels){
    for(const s of sels){ const el=$(s); if(el){ return (el.value||'').trim(); } }
    return '';
  }
  function calcAgeFromDOB(str){
    if(!str) return '';
    const d = new Date(str);
    if(Number.isNaN(+d)) return '';
    const now = new Date();
    let age = now.getFullYear() - d.getFullYear();
    const m = now.getMonth() - d.getMonth();
    if (m < 0 || (m === 0 && now.getDate() < d.getDate())) age--;
    return age >= 0 ? String(age) : '';
  }

  function mapRequired(fd){
    // national_id
    const national = val('#national_id','input[name="national_id"]','#national_code','input[name="national_code"]');
    if(national) fd.set('national_id', national);

    // base_insurance
    const baseIns  = val('#base_insurance','select[name="base_insurance"]','#insurance','select[name="insurance"]');
    if(baseIns) fd.set('base_insurance', baseIns);

    // age: اول مستقیم، اگر نبود از DOB محاسبه
    let age = val('#age','input[name="age"]');
    if(!age){
      const dob = val('#dob','input[name="dob"]','input[name="birth_date"]','input[name="birthday"]','input[name="birthdate"]');
      age = calcAgeFromDOB(dob);
    }
    if(age) fd.set('age', age);
  }

  function attach(){
    const f = $('form') || document.body.appendChild(document.createElement('form'));
    f.method = f.method || 'post';
    f.action = f.action || (API_BASE + '/api/v1/admissions');

    if(f.dataset.submitHooked==='1') return;
    f.dataset.submitHooked='1';

    const btn = pick('#register-btn','#submit','#submit-btn','button[type="submit"]');
    if(btn && !btn.dataset.hooked){
      btn.dataset.hooked="1";
      btn.addEventListener('click', (e)=>{
        if((btn.type||'').toLowerCase()!=='submit'){ e.preventDefault(); f.requestSubmit(); }
      });
    }

    f.addEventListener('submit', async (e)=>{
      e.preventDefault();
      const fd = new FormData(f);

      // تستها به CSV
      fd.set('tests', collectTests().join(','));
      // فیلدهای لازم
      mapRequired(fd);

      if(btn){ btn.disabled=true; btn.textContent='در حال ثبت...'; }
      try{
        const res  = await fetch(f.action, { method:'POST', body:fd, credentials:'omit', cache:'no-store' });
        const text = await res.text();
        console.log('admission submit ->', res.status, text);
        if(!res.ok){ alert('ثبت نشد ('+res.status+')'); return; }
        let j=null; try{ j=JSON.parse(text); }catch{}
        alert('✅ ثبت شد' + (j&&j.admission_code ? (' - کد: '+j.admission_code) : ''));
        try{
          const lst = await fetch(API_BASE+'/api/v1/admissions',{credentials:'omit'}).then(r=>r.json());
          console.log('admissions after submit:', lst);
        }catch{}
        f.reset();
      }catch(err){
        console.error('submit error', err);
        alert('خطای شبکه در ثبت');
      }finally{
        if(btn){ btn.disabled=false; btn.textContent='ثبت پذیرش'; }
      }
    });
  }

  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', attach);
  else attach();
})();
