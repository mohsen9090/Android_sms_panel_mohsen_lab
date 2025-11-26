document.addEventListener('DOMContentLoaded', () => {
  const form = document.querySelector('form');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const data = new FormData(form);
    const selectedTests = Array.from(document.querySelectorAll('input[name="tests"]:checked')).map(i => i.value);
    data.append('tests', JSON.stringify(selectedTests));

    const btn = form.querySelector('button');
    const resultEl = document.querySelector('#result-message') || (() => {
      const span = document.createElement('div');
      span.id = 'result-message';
      span.style.marginTop = '10px';
      form.appendChild(span);
      return span;
    })();

    btn.disabled = true;
    resultEl.textContent = '⏳ در حال ثبت پذیرش...';
    resultEl.style.color = '#aaa';

    try {
      const res = await fetch('https://api.lab.claude24.com/api/v1/register', {
        method: 'POST',
        body: data
      });
      const json = await res.json();

      if (json.ok) {
        resultEl.textContent = `✅ پذیرش ثبت شد: ${json.admission_code}`;
        resultEl.style.color = '#3f3';
        form.reset();

        // ✅ بعد از ثبت، PDF خودکار باز شود
        setTimeout(() => {
          window.open(`https://api.lab.claude24.com/api/v1/receipt_fa/${json.admission_code}`, '_blank');
        }, 1000);
      } else {
        resultEl.textContent = `❌ خطا: ${json.error || 'پاسخ نامعتبر'}`;
        resultEl.style.color = '#f55';
      }
    } catch (err) {
      console.error('Form submission error:', err);
      resultEl.textContent = `❌ خطا در ارسال دادهها`;
      resultEl.style.color = '#f55';
    } finally {
      btn.disabled = false;
    }
  });
});
