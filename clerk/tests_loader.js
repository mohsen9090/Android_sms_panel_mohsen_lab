(() => {
  const API_URL = 'https://api.lab.claude24.com/api/v1/tests';

  function ensureContainer() {
    let box = document.querySelector('#tests-section');
    if (!box) {
      const form = document.querySelector('form');
      box = document.createElement('div');
      box.id = 'tests-section';
      box.innerHTML = `
        <div style="margin-top:16px;background:#141b2d;padding:14px;border-radius:10px;">
          <h3 style="color:#6c3bff;margin:0 0 10px">لیست آزمایشها</h3>
          <div id="tests-loading" style="color:#aaa">در حال بارگذاری…</div>
          <div id="tests-error"   style="display:none;color:#ff6b6b"></div>
          <div id="tests-container" style="display:none"></div>
        </div>`;
      if (form && form.parentElement) form.parentElement.insertBefore(box, form);
      else document.body.appendChild(box);
    }
  }

  function render(tests) {
    const cont = document.getElementById('tests-container');
    const loading = document.getElementById('tests-loading');
    const err = document.getElementById('tests-error');

    if (!Array.isArray(tests) || tests.length === 0) {
      err.textContent = 'هیچ آزمایشی یافت نشد';
      err.style.display = 'block';
      loading.style.display = 'none';
      cont.style.display = 'none';
      return;
    }

    const grouped = {};
    for (const t of tests) {
      const cat = t.category || 'سایر';
      (grouped[cat] ||= []).push(t);
    }

    let html = '';
    Object.keys(grouped).sort((a,b)=>a.localeCompare(b,'fa')).forEach(cat=>{
      html += `<div style="margin:12px 0">
        <h4 style="color:#8cf;margin:0 0 8px">${cat}</h4>
        <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:10px">`;
      grouped[cat].forEach(t=>{
        const priceTxt = (t.price!=null && t.price!=='')
          ? ` — ${(Number(t.price)||0).toLocaleString('fa-IR')} تومان`
          : '';
        html += `<label style="display:flex;align-items:center;background:#1f2a57;padding:10px;border-radius:8px;cursor:pointer">
          <input type="checkbox" name="tests" value="${t.name}" style="margin-left:10px;accent-color:#22c55e">
          <span style="flex:1">${t.name}${priceTxt}</span>
        </label>`;
      });
      html += `</div></div>`;
    });

    cont.innerHTML = html;
    cont.style.display = 'block';
    loading.style.display = 'none';
    err.style.display = 'none';
  }

  async function load() {
    ensureContainer();
    const loading = document.getElementById('tests-loading');
    const err = document.getElementById('tests-error');
    try {
      const res = await fetch(API_URL, {headers:{'Accept':'application/json'}});
      if (!res.ok) throw new Error('HTTP '+res.status);
      const data = await res.json();
      render(data?.tests ?? data ?? []);
    } catch (e) {
      console.error('[tests_loader] fetch failed:', e);
      // پیام خطا + fallback تا UI قرمز نمونه
      err.textContent = 'خطا در بارگذاری لیست آزمایشها';
      err.style.display = 'block';
      loading.style.display = 'none';
      render([
        {category:'General', name:'CBC'},
        {category:'General', name:'ESR'},
        {category:'Biochemistry', name:'FBS'},
      ]);
    }
  }

  if (document.readyState==='loading') document.addEventListener('DOMContentLoaded', load);
  else load();
})();
