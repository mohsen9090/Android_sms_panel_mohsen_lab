async function checkPanel(panel, url) {
  const el = document.getElementById(`status-${panel}`);
  el.innerText = "⏳ Checking...";
  try {
    const res = await fetch(url, { method: 'GET', cache: 'no-cache' });
    if (res.ok) {
      el.innerText = "✅ OK (200)";
      el.style.color = "#00ff99";
    } else {
      el.innerText = "❌ DOWN (" + res.status + ")";
      el.style.color = "#ff4444";
    }
  } catch (err) {
    el.innerText = "❌ Unreachable";
    el.style.color = "#ff4444";
  }
}

async function refreshAll() {
  const panels = {
    admin: "https://admin.lab.claude24.com",
    clerk: "https://clerk.lab.claude24.com",
    lab: "https://lab.lab.claude24.com",
    phleb: "https://phleb.lab.claude24.com",
    patient: "https://patient.lab.claude24.com",
    api: "https://api.lab.claude24.com/api/v1/health"
  };

  for (const [name, url] of Object.entries(panels)) {
    checkPanel(name, url);
  }

  const time = new Date().toLocaleTimeString();
  document.getElementById("last-check").innerText = `آخرین بررسی: ${time}`;
}

document.addEventListener("DOMContentLoaded", () => {
  refreshAll();
  setInterval(refreshAll, 30000);
});
