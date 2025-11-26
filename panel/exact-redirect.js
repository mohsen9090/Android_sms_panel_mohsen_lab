/* CLEAN VERSION — FIXED BY AI (NO AUTO REDIRECTS) */

console.log("Exact Redirect Loaded (CLEAN MODE)");

function redirectToExactUrl() {
    const url = window.location.href;

    // جلوگیری از redirect های اشتباه
    if (url.includes("index.html") || url.includes("panel/")) {
        return;
    }

    // فقط اگر واقعا صفحه اشتباه باشد ری‌دایرکت کن
    if (!url.endsWith("/panel/lab-next.html")) {
        const cleanUrl = "/panel/lab-next.html";
        console.log("Redirecting to:", cleanUrl);
        window.location.replace(cleanUrl);
    }
}

document.addEventListener("DOMContentLoaded", () => {
    try {
        redirectToExactUrl();
    } catch (e) {
        console.error("Redirect error:", e);
    }
});
