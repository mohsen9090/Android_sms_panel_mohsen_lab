document.addEventListener('DOMContentLoaded', () => {
  const root = document.getElementById('content-root');
  // اگر قبلا لاگین شده
  if (sessionStorage.getItem('patient_ok') === '1') {
    if (root) root.style.display = '';
    return;
  }
  // ساخت فرم
  const gate = document.createElement('div');
  gate.id = 'gate';
  gate.style.cssText = 'max-width:480px;margin:40px auto;padding:16px;border:1px solid #334;border-radius:12px;background:#0b1220;color:#dfe6f9;direction:rtl;font-family:inherit';
  gate.innerHTML = `
    <h3 style="margin-top:0">ورود بیمار</h3>
    <p style="opacity:.8">کد ملی (۱۰ رقم) و کُد پذیرش (مثل ADM0048) را وارد کنید.</p>
    <label>کد ملی:
      <input id="nid" minlength="10" maxlength="10" inputmode="numeric" style="width:100%;padding:10px;margin:6px 0">
    </label>
    <label>کُد پذیرش:
      <input id="adm" placeholder="ADM0000" style="width:100%;padding:10px;margin:6px 0">
    </label>
    <button id="loginBtn" style="padding:10px 14px;border:0;border-radius:8px;background:#1f9d55;color:white">ورود</button>
    <div id="msg" style="margin-top:10px;color:#ffb4b4"></div>
  `;
  document.body.prepend(gate);

  async function verify(nid, adm) {
    const u = new URL('/api/v1/admissions', window.location.origin);
    u.searchParams.set('q', adm);
    const r = await fetch(u, {credentials: 'same-origin'});
    if (!r.ok) throw new Error('server');
    const data = await r.json();
    const rec = Array.isArray(data) ? data.find(x =>
      ((x.admission_code||x.code||x.id||'')+'').toUpperCase() === adm.toUpperCase()
    ) : null;
    if (!rec) return false;
    const got = (rec.national_id || rec.nid || '').toString();
    return got && got === nid;
  }

  document.getElementById('loginBtn').addEventListener('click', async () => {
    const msg = document.getElementById('msg');
    msg.textContent = '';
    const nid = (document.getElementById('nid').value||'').trim();
    const adm = (document.getElementById('adm').value||'').trim();
    if (!/^\d{10}$/.test(nid) || !/^ADM\d+/i.test(adm)) {
      msg.textContent = 'فرمت کدملی یا کُد پذیرش صحیح نیست.';
      return;
    }
    try {
      const ok = await verify(nid, adm);
      if (ok) {
        sessionStorage.setItem('patient_ok', '1');
        if (document.getElementById('content-root')) {
          document.getElementById('content-root').style.display = '';
        }
        gate.remove();
      } else {
        msg.textContent = 'اطلاعات یافت نشد یا تطبیق ندارد.';
      }
    } catch(e) {
      msg.textContent = 'خطای سرور. بعداً تلاش کنید.';
    }
  });
});
