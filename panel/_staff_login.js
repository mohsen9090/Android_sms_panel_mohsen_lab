// login handler for staff portal
const API = "https://admin.lab.khoongironline.com/api/v1";

document.addEventListener("DOMContentLoaded", () => {
  const form = document.querySelector("form");
  const u = document.getElementById("user");
  const p = document.getElementById("pass");
  const msg = document.getElementById("msg");

  form.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    msg.textContent = "در حال بررسی...";
    try {
      const fd = new FormData();
      fd.append("username", u.value.trim());
      fd.append("password", p.value.trim());
      const r = await fetch(API + "/staff/login", {
        method: "POST",
        body: fd,
      });
      const j = await r.json();
      if (r.ok && j.access_token) {
        sessionStorage.setItem("lab_staff_token", j.access_token);
        msg.textContent = "ورود موفق ✅ در حال انتقال...";
        setTimeout(() => {
          window.location.href =
            "/panel/staff-uploader.html?v=" + Date.now();
        }, 800);
      } else {
        msg.textContent = "ورود نامعتبر ❌";
      }
    } catch (e) {
      msg.textContent = "خطا در ارتباط با سرور!";
    }
  });
});
