document.getElementById('staff-login-form')?.addEventListener('submit', async (e)=>{
  e.preventDefault();
  const username = document.getElementById('username').value.trim();
  const password = document.getElementById('password').value;
  const btn = document.getElementById('login-btn');
  const err = document.getElementById('err');
  if(btn) btn.disabled = true;
  if(err) err.textContent = '';

  try {
    const res = await fetch('/api/v1/staff/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ username, password })
    });
    const data = await res.json();
    if (res.ok && data.access_token) {
      localStorage.setItem('staff_token', data.access_token);
      location.href = '/panel/staff-dashboard.html';
    } else {
      throw new Error((data && (data.detail || data.message)) || 'Login failed');
    }
  } catch (e) {
    if(err) err.textContent = e.message;
    console.error(e);
  } finally {
    if(btn) btn.disabled = false;
  }
});
