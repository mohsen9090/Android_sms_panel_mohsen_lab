/* Tiny utils shared across panels */
export const $ = (sel, root=document)=>root.querySelector(sel);
export const $$ = (sel, root=document)=>Array.from(root.querySelectorAll(sel));
export const qs = () => new URLSearchParams(location.search);
export const API = '/api/v1';
export const fmtJalali = (sqlOrIso) => {
  try{
    const s = String(sqlOrIso||'').trim();
    if(!s) return '—';
    // accept "YYYY-MM-DD HH:mm:ss"
    const date = new Date(s.includes('T')? s : s.replace(' ', 'T'));
    const fmt = new Intl.DateTimeFormat('fa-IR-u-ca-persian',{year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'});
    return fmt.format(date);
  }catch{ return sqlOrIso||'—'; }
};
export const toast = (el, msg, ok=true) => {
  el.className = 'toast show ' + (ok? 'okmsg':'errmsg');
  el.textContent = msg; setTimeout(()=>el.classList.remove('show'), 1800);
};
export const fetchJSON = (url, opt={}) => fetch(url, {cache:'no-store', ...opt}).then(r=>r.json());
export function modal(html){
  let m = $('#__modal'); if(!m){ m=document.createElement('div'); m.id='__modal'; m.className='modal'; document.body.appendChild(m); }
  m.innerHTML = `<div class="panel"><header><div>تایملاین</div><button class="btn ghost" id="mclose">بستن</button></header><div class="body"></div></div>`;
  $('.body',m).innerHTML = html || '';
  $('#mclose',m).onclick = ()=> m.classList.remove('show');
  m.onclick = (e)=>{ if(e.target===m) m.classList.remove('show'); };
  m.classList.add('show');
  return m;
}
export const tlHTML = (items=[]) => items.map(it=>{
  const when = fmtJalali(it.created_at);
  if(it.type==='file'){
    return `<div class="thread-item">📎 ${it.role} — ${it.kind||'file'}<small>${when}</small><div><a class="link" target="_blank" href="/${it.file_path}">دانلود</a></div></div>`;
  }else{
    return `<div class="thread-item">💬 ${it.role}<small>${when}</small><div>${(it.text||'').replaceAll('<','&lt;')}</div></div>`;
  }
}).join('') || '<div class="thread-item">—</div>';

export const themeInit = ()=>{
  const preferred = localStorage.getItem('theme') || 'dark';
  document.documentElement.setAttribute('data-theme', preferred);
  const sw = $('#themeSwitch'); if(sw){ sw.checked = preferred==='light'; sw.onchange = ()=>{const t=sw.checked?'light':'dark';document.documentElement.setAttribute('data-theme',t);localStorage.setItem('theme',t);} }
};
