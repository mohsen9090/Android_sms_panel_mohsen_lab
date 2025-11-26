console.log("🚀 LaunchPanel Logic Engine Loaded");

// API base
const API_BASE = "https://api.lab.claude24.com/api/v1";

// 🧠 Helper: API Request Wrapper
async function apiCall(endpoint, method = "GET", body = null) {
  try {
    const res = await fetch(`${API_BASE}${endpoint}`, {
      method,
      headers: { "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : null
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (err) {
    console.error("API Error:", err);
    alert("❌ خطا در ارتباط با سرور");
    return null;
  }
}

// ⚙️ Dynamic UI Logic
document.addEventListener("DOMContentLoaded", () => {
  const content = document.getElementById("app-content");
  if (!content) return;

  // Load default dashboard
  loadDashboard();

  // Attach event listeners
  document.querySelectorAll(".btn").forEach(btn => {
    btn.addEventListener("click", e => {
      const action = e.target.dataset.action;
      handleAction(action);
    });
  });
});

// 🌐 Actions
async function handleAction(action) {
  switch (action) {
    case "dashboard":
      loadDashboard();
      break;
    case "tests":
      loadTests();
      break;
    case "patients":
      loadPatients();
      break;
    case "reports":
      loadReports();
      break;
    default:
      alert("❓ عملکرد ناشناخته: " + action);
  }
}

// 🧩 Loaders
async function loadDashboard() {
  const app = document.getElementById("app-content");
  app.innerHTML = "<h2>📊 داشبورد سیستم در حال بارگذاری...</h2>";
  const data = await apiCall("/health");
  if (data) {
    app.innerHTML = `
      <div class="card">
        <h2>وضعیت API</h2>
        <p>وضعیت: ${data.status}</p>
        <p>نسخه: ${data.version}</p>
        <p>زمان: ${data.timestamp}</p>
      </div>`;
  }
}

async function loadTests() {
  const app = document.getElementById("app-content");
  app.innerHTML = "<h2>🔬 لیست آزمایشها در حال بارگذاری...</h2>";
  const data = await apiCall("/tests");
  if (data && data.tests) {
    app.innerHTML = `
      <table>
        <tr><th>کد</th><th>نام</th><th>وضعیت</th></tr>
        ${data.tests.map(t => `
          <tr><td>${t.id}</td><td>${t.name}</td><td>${t.status}</td></tr>
        `).join('')}
      </table>`;
  } else {
    app.innerHTML = "<p>هیچ آزمایشی یافت نشد</p>";
  }
}

async function loadPatients() {
  const app = document.getElementById("app-content");
  app.innerHTML = "<h2>🧍 لیست بیماران در حال بارگذاری...</h2>";
  const data = await apiCall("/patients");
  if (data && data.patients) {
    app.innerHTML = data.patients.map(p => `
      <div class="card">
        <b>${p.name}</b> – ${p.age} سال
      </div>`).join('');
  } else {
    app.innerHTML = "<p>هیچ بیماری ثبت نشده است.</p>";
  }
}

async function loadReports() {
  const app = document.getElementById("app-content");
  app.innerHTML = "<h2>📑 گزارشات...</h2>";
  const data = await apiCall("/reports");
  if (data && data.reports) {
    app.innerHTML = data.reports.map(r => `
      <div class="card">
        <b>${r.title}</b> <br>
        <small>${r.date}</small>
      </div>`).join('');
  } else {
    app.innerHTML = "<p>گزارشی وجود ندارد.</p>";
  }
}
