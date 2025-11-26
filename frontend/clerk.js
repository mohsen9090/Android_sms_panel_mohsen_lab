// ---- Load test list dynamically ----
document.addEventListener("DOMContentLoaded", () => {
  const container = document.querySelector("#tests-container");
  if (!container) return;
  fetch("https://api.lab.claude24.com/api/v1/tests")
    .then(r => r.json())
    .then(data => {
      data.tests.forEach(test => {
        const label = document.createElement("label");
        label.className = "test-item";
        label.innerHTML = `
          <input type="checkbox" name="tests" value="${test.name}">
          ${test.name}
        `;
        container.appendChild(label);
      });
    })
    .catch(err => console.error("Failed to load tests:", err));
});

// ---- Download Persian PDF Receipt ----
document.addEventListener("DOMContentLoaded", () => {
  const btn = document.querySelector("#download-pdf-fa");
  if (!btn) return;

  btn.addEventListener("click", async () => {
    const code = document.querySelector("#admission-code")?.value?.trim();
    if (!code) {
      alert("کد پذیرش یافت نشد ❗");
      return;
    }

    const url = `https://api.lab.claude24.com/api/v1/receipt_fa/${code}`;
    btn.innerText = "در حال ساخت PDF...";
    btn.disabled = true;

    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error("خطا در دریافت PDF");
      const blob = await res.blob();
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `${code}_فیش.pdf`;
      a.click();
      URL.revokeObjectURL(a.href);
      btn.innerText = "دانلود قبض فارسی";
    } catch (err) {
      alert("مشکلی در ساخت PDF رخ داد ⚠️");
      console.error(err);
      btn.innerText = "دانلود قبض فارسی";
    } finally {
      btn.disabled = false;
    }
  });
});

// ---- Download Persian PDF Receipt ----
document.addEventListener("DOMContentLoaded", () => {
  const btn = document.querySelector("#download-pdf-fa");
  if (!btn) return;

  btn.addEventListener("click", async () => {
    const code = document.querySelector("#admission-code")?.value?.trim();
    if (!code) {
      alert("کد پذیرش یافت نشد ❗");
      return;
    }

    const url = `https://api.lab.claude24.com/api/v1/receipt_fa/${code}`;
    btn.innerText = "در حال ساخت PDF...";
    btn.disabled = true;

    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error("خطا در دریافت PDF");
      const blob = await res.blob();
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `${code}_فیش.pdf`;
      a.click();
      URL.revokeObjectURL(a.href);
      btn.innerText = "دانلود قبض فارسی";
    } catch (err) {
      alert("مشکلی در ساخت PDF رخ داد ⚠️");
      console.error(err);
      btn.innerText = "دانلود قبض فارسی";
    } finally {
      btn.disabled = false;
    }
  });
});

// ---- Download Persian PDF Receipt ----
document.addEventListener("DOMContentLoaded", () => {
  const btn = document.querySelector("#download-pdf-fa");
  if (!btn) return;

  btn.addEventListener("click", async () => {
    const code = document.querySelector("#admission-code")?.value?.trim();
    if (!code) {
      alert("کد پذیرش یافت نشد ❗");
      return;
    }

    const url = `https://api.lab.claude24.com/api/v1/receipt_fa/${code}`;
    btn.innerText = "در حال ساخت PDF...";
    btn.disabled = true;

    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error("خطا در دریافت PDF");
      const blob = await res.blob();
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `${code}_فیش.pdf`;
      a.click();
      URL.revokeObjectURL(a.href);
      btn.innerText = "دانلود قبض فارسی";
    } catch (err) {
      alert("مشکلی در ساخت PDF رخ داد ⚠️");
      console.error(err);
      btn.innerText = "دانلود قبض فارسی";
    } finally {
      btn.disabled = false;
    }
  });
});
// ---- Load test list dynamically ----
document.addEventListener("DOMContentLoaded", () => {
  const container = document.querySelector("#tests-container");
  if (!container) return;
  fetch("https://api.lab.claude24.com/api/v1/tests")
    .then(r => r.json())
    .then(data => {
      data.tests.forEach(test => {
        const label = document.createElement("label");
        label.className = "test-item";
        label.innerHTML = `
          <input type="checkbox" name="tests" value="${test.name}">
          ${test.name}
        `;
        container.appendChild(label);
      });
    })
    .catch(err => console.error("Failed to load tests:", err));
});
// ---- Load test list dynamically ----
document.addEventListener("DOMContentLoaded", () => {
  const container = document.querySelector("#tests-container");
  if (!container) return;
  fetch("https://api.lab.claude24.com/api/v1/tests")
    .then(r => r.json())
    .then(data => {
      data.tests.forEach(test => {
        const label = document.createElement("label");
        label.className = "test-item";
        label.innerHTML = `
          <input type="checkbox" name="tests" value="${test.name}">
          ${test.name}
        `;
        container.appendChild(label);
      });
    })
    .catch(err => console.error("Failed to load tests:", err));
});

// ---- Download Persian PDF Receipt ----
document.addEventListener("DOMContentLoaded", () => {
  const btn = document.querySelector("#download-pdf-fa");
  if (!btn) return;

  btn.addEventListener("click", async () => {
    const code = document.querySelector("#admission-code")?.value?.trim();
    if (!code) {
      alert("کد پذیرش یافت نشد ❗");
      return;
    }

    const url = `https://api.lab.claude24.com/api/v1/receipt_fa/${code}`;
    btn.innerText = "در حال ساخت PDF...";
    btn.disabled = true;

    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error("خطا در دریافت PDF");
      const blob = await res.blob();
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `${code}_فیش.pdf`;
      a.click();
      URL.revokeObjectURL(a.href);
      btn.innerText = "دانلود قبض فارسی";
    } catch (err) {
      alert("مشکلی در ساخت PDF رخ داد ⚠️");
      console.error(err);
      btn.innerText = "دانلود قبض فارسی";
    } finally {
      btn.disabled = false;
    }
  });
});
// ---- Load test list dynamically ----
document.addEventListener("DOMContentLoaded", () => {
  const container = document.querySelector("#tests-container");
  if (!container) return;
  fetch("https://api.lab.claude24.com/api/v1/tests")
    .then(res => res.json())
    .then(data => {
      data.tests.forEach(test => {
        const label = document.createElement("label");
        label.className = "checkbox-label";
        label.style = "display:flex; align-items:center; gap:5px;";
        label.innerHTML = `
          <input type="checkbox" name="tests" value="${test.name}">
          ${test.name}
        `;
        container.appendChild(label);
      });
    })
    .catch(err => console.error("❌ خطا در بارگذاری آزمایشها:", err));
});

// ---- Download Persian PDF Receipt ----
document.addEventListener("DOMContentLoaded", () => {
  const btn = document.querySelector("#download-pdf-fa");
  if (!btn) return;

  btn.addEventListener("click", async () => {
    const code = document.querySelector("#admission-code")?.value?.trim();
    if (!code) {
      alert("کد پذیرش یافت نشد ❗");
      return;
    }

    const url = `https://api.lab.claude24.com/api/v1/receipt_fa/${code}`;
    btn.innerText = "در حال ساخت PDF...";
    btn.disabled = true;

    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error("خطا در دریافت PDF");
      const blob = await res.blob();
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `${code}_فیش.pdf`;
      a.click();
      URL.revokeObjectURL(a.href);
      btn.innerText = "دانلود قبض فارسی";
    } catch (err) {
      alert("مشکلی در ساخت PDF رخ داد ⚠️");
      console.error(err);
      btn.innerText = "دانلود قبض فارسی";
    } finally {
      btn.disabled = false;
    }
  });
});
// ---- Load test list dynamically ----
document.addEventListener("DOMContentLoaded", () => {
  const container = document.querySelector("#tests-container");
  if (!container) return;
  fetch("https://api.lab.claude24.com/api/v1/tests")
    .then(r => r.json())
    .then(data => {
      data.tests.forEach(test => {
        const label = document.createElement("label");
        label.className = "test-item";
        label.innerHTML = `
          <input type="checkbox" name="tests" value="${test.name}">
          ${test.name}
        `;
        container.appendChild(label);
      });
    })
    .catch(err => console.error("Failed to load tests:", err));
});

// ---- Download Persian PDF Receipt ----
document.addEventListener("DOMContentLoaded", () => {
  const btn = document.querySelector("#download-pdf-fa");
  if (!btn) return;

  btn.addEventListener("click", async () => {
    const code = document.querySelector("#admission-code")?.value?.trim();
    if (!code) {
      alert("کد پذیرش یافت نشد ❗");
      return;
    }

    const url = `https://api.lab.claude24.com/api/v1/receipt_fa/${code}`;
    btn.innerText = "در حال ساخت PDF...";
    btn.disabled = true;

    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error("خطا در دریافت PDF");
      const blob = await res.blob();
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `${code}_فیش.pdf`;
      a.click();
      URL.revokeObjectURL(a.href);
      btn.innerText = "دانلود قبض فارسی";
    } catch (err) {
      alert("مشکلی در ساخت PDF رخ داد ⚠️");
      console.error(err);
      btn.innerText = "دانلود قبض فارسی";
    } finally {
      btn.disabled = false;
    }
  });
});
// ---- Load test list dynamically ----
document.addEventListener("DOMContentLoaded", () => {
  const container = document.querySelector("#tests-container");
  if (!container) return;
  fetch("https://api.lab.claude24.com/api/v1/tests")
    .then(res => res.json())
    .then(data => {
      data.tests.forEach(test => {
        const label = document.createElement("label");
        label.className = "checkbox-label";
        label.style = "display:flex; align-items:center; gap:5px;";
        label.innerHTML = `
          <input type="checkbox" name="tests" value="${test.name}">
          ${test.name}
        `;
        container.appendChild(label);
      });
    })
    .catch(err => console.error("❌ خطا در بارگذاری آزمایشها:", err));
});

// ---- Download Persian PDF Receipt ----
document.addEventListener("DOMContentLoaded", () => {
  const btn = document.querySelector("#download-pdf-fa");
  if (!btn) return;

  btn.addEventListener("click", async () => {
    const code = document.querySelector("#admission-code")?.value?.trim();
    if (!code) {
      alert("کد پذیرش یافت نشد ❗");
      return;
    }

    const url = `https://api.lab.claude24.com/api/v1/receipt_fa/${code}`;
    btn.innerText = "در حال ساخت PDF...";
    btn.disabled = true;

    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error("خطا در دریافت PDF");
      const blob = await res.blob();
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `${code}_فیش.pdf`;
      a.click();
      URL.revokeObjectURL(a.href);
      btn.innerText = "دانلود قبض فارسی";
    } catch (err) {
      alert("مشکلی در ساخت PDF رخ داد ⚠️");
      console.error(err);
      btn.innerText = "دانلود قبض فارسی";
    } finally {
      btn.disabled = false;
    }
  });
});
