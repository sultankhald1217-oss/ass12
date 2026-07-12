document.addEventListener("DOMContentLoaded", () => {
  const selects = document.querySelectorAll(".custom-select");

  function closeAllSelects(exceptSelect) {
    selects.forEach((select) => {
      if (select !== exceptSelect) select.classList.remove("open");
    });
  }

  selects.forEach((select) => {
    const trigger = select.querySelector(".custom-select-trigger");
    const options = select.querySelectorAll(".custom-select-option");
    const textEl = select.querySelector(".custom-select-text");
    const iconEl = select.querySelector(".custom-select-icon i");
    const hiddenInput = select.nextElementSibling;

    trigger.addEventListener("click", (e) => {
      e.stopPropagation();
      const isOpen = select.classList.contains("open");
      closeAllSelects();
      select.classList.toggle("open", !isOpen);
    });

    options.forEach((option) => {
      option.addEventListener("click", () => {
        options.forEach((o) => o.classList.remove("selected"));
        option.classList.add("selected");

        const value = option.dataset.value;
        const label = option.textContent.trim();
        const iconClass = option.querySelector("i").className;

        textEl.textContent = label;
        iconEl.className = iconClass;
        select.dataset.value = value;

        if (hiddenInput && hiddenInput.tagName === "INPUT") {
          hiddenInput.value = value;
        }

        select.classList.remove("open");
      });
    });
  });

  document.addEventListener("click", () => closeAllSelects());

  /* ---------------- Number Stepper ---------------- */
  const numberInput = document.getElementById("questionsNumber");
  const numberButtons = document.querySelectorAll(".number-btn");

  numberButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const min = parseInt(numberInput.min, 10);
      const max = parseInt(numberInput.max, 10);
      let value = parseInt(numberInput.value, 10);
      if (isNaN(value)) value = min;

      if (btn.dataset.action === "increment") {
        value = Math.min(max, value + 1);
      } else {
        value = Math.max(min, value - 1);
      }

      numberInput.value = value;
    });
  });
});
