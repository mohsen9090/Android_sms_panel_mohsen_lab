(async ()=>{
  const API = "https://api.lab.claude24.com/api/v1/admissions/list";
  const table = document.querySelector("table");
  if (!table) return;

  async function refresh(){
    const r = await fetch(API);
    const d = await r.json();
    const list = d.admissions || [];
    const tbody = table.querySelector("tbody");
    tbody.innerHTML = "";
    list.forEach((a,i)=>{
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>${i+1}</td>
        <td>${a.admission_code||"-"}</td>
        <td>${a.first_name} ${a.last_name}</td>
        <td>${a.age||"-"}</td>
        <td>${a.base_insurance||"-"}</td>
        <td>${a.tests||"-"}</td>
        <td>${a.idcard_path ? '<a href="'+a.idcard_path+'" target="_blank">🪪</a>' : '-'}</td>
        <td>${a.receipt_path ? '<a href="'+a.receipt_path+'" target="_blank">📄</a>' : '-'}</td>
        <td>${a.created.split(' ')[0]}</td>
      `;
      tbody.appendChild(tr);
    });
  }
  setInterval(refresh, 6000);
  refresh();
})();
