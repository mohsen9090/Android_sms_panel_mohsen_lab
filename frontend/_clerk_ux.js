document.addEventListener("DOMContentLoaded", () => {
  const grid = document.querySelector("#tests-grid") || document.querySelector("#tests-container");
  if (!grid) return;

  // نوار ابزار
  const toolbar = document.createElement("div");
  toolbar.className = "tests-toolbar";
  toolbar.innerHTML = `
    <input id="test-filter" class="form-control" placeholder="جستجوی آزمایش…">
    <div class="tests-chips" id="tests-chips"></div>
    <div style="margin-right:auto"></div>
    <span style="color:#9fb0c3">انتخابشده: <b id="selected-count">0</b></span>
    <button id="clear-tests" type="button" class="btn-text">پاکسازی</button>`;
  grid.parentNode.insertBefore(toolbar, grid);

  // hidden input برای ارسال انتخابها
  const hidden = document.createElement("input");
  hidden.type = "hidden"; hidden.name = "tests_selected"; hidden.id = "tests-selected";
  grid.parentNode.appendChild(hidden);

  const chipsBox = document.getElementById("tests-chips");
  const selectedCount = document.getElementById("selected-count");

  function update() {
    const selected = [...grid.querySelectorAll('input[name="tests"]:checked')].map(i=>i.value);
    selectedCount.textContent = selected.length;
    chipsBox.innerHTML = "";
    selected.forEach(name => {
      const chip = document.createElement("button");
      chip.type = "button"; chip.className = "chip"; chip.textContent = name; chip.title = "حذف";
      chip.onclick = () => {
        const cb = grid.querySelector(`input[name="tests"][value="${name}"]`);
        if (cb){ cb.checked = false; update(); }
      };
      chipsBox.appendChild(chip);
    });
    hidden.value = selected.join(",");
  }

  grid.addEventListener("change", (e) => {
    if (e.target && e.target.name === "tests") update();
  });

  document.getElementById("test-filter").addEventListener("input", (e)=>{
    const q = e.target.value.trim().toLowerCase();
    [...grid.querySelectorAll("label")].forEach(lbl=>{
      const txt = lbl.textContent.toLowerCase();
      lbl.style.display = txt.includes(q) ? "flex" : "none";
    });
  });

  document.getElementById("clear-tests").addEventListener("click", ()=>{
    grid.querySelectorAll('input[name="tests"]:checked').forEach(i=>i.checked=false);
    update();
  });

  update();
});
