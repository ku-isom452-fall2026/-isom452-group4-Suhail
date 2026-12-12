document.addEventListener("DOMContentLoaded", function () {
  updateBadge();
  setupForms();
  setupAddToCart();
  setupFilter();
  setupCartPage();
});

function getCount() {
  return parseInt(localStorage.getItem("cartCount"), 10) || 0;
}

function setCount(n) {
  localStorage.setItem("cartCount", n);
  updateBadge();
}

function updateBadge() {
  document.querySelectorAll(".badge-cart").forEach(function (b) {
    b.textContent = getCount();
  });
}

function showMessage(text) {
  var box = document.createElement("div");
  box.className = "alert alert-dark position-fixed bottom-0 end-0 m-3";
  box.style.zIndex = 2000;
  box.textContent = text;
  document.body.appendChild(box);
  setTimeout(function () { box.remove(); }, 2000);
}

function setupForms() {
  document.querySelectorAll("form").forEach(function (form) {
    if (form.querySelector('input[type="search"]')) return; 
    form.noValidate = true;
    
    var fields = form.querySelectorAll("input, select, textarea");

    fields.forEach(function (field) {
      field.addEventListener("blur", function () { validate(field, form); });
      field.addEventListener("input", function () {
        if (field.classList.contains("is-invalid")) validate(field, form);
      });
    });

    form.addEventListener("submit", function (e) {
      var firstBad = null;
      fields.forEach(function (field) {
        if (!validate(field, form) && !firstBad) firstBad = field;
      });

      if (firstBad) {
        e.preventDefault();          
        firstBad.focus();
        return;
      }

      var qty = form.querySelector("#qty");
      if (qty) setCount(getCount() + parseInt(qty.value, 10));

      if (form.getAttribute("action") === "#") {
        e.preventDefault();
        setCount(0);
        form.reset();
        var ok = document.createElement("div");
        ok.className = "alert alert-success mt-3";
        ok.textContent = "Thank you! Your order has been placed.";
        form.appendChild(ok);
      }
    });
  });
}

function validate(field, form) {
  if (/^(submit|button|reset|hidden)$/.test(field.type)) return true;
  var msg = getError(field, form);
  showError(field, msg);
  return msg === "";
}

function getError(field, form) {
  var value = field.value.trim();
  var label = form.querySelector('label[for="' + field.id + '"]');
  var name = label ? label.textContent.replace("*", "").trim() : "This field";

  if (field.type === "radio") {
    if (!field.required) return "";
    var picked = form.querySelectorAll('input[name="' + field.name + '"]:checked');
    return picked.length ? "" : "Please choose an option.";
  }
  if (field.type === "checkbox") return "";

  if (field.required && value === "") return name + " is required.";
  if (value === "") return "";

  if (field.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
    return "Enter a valid email, e.g. name@example.com.";
  }
  if (field.type === "tel" && !/^\d{8}$/.test(value)) {
    return "Phone number must be 8 digits.";
  }
  if (field.minLength > 0 && value.length < field.minLength) {
    return name + " must be at least " + field.minLength + " characters.";
  }
  if (field.type === "number" && field.min !== "" && Number(value) < Number(field.min)) {
    return name + " must be at least " + field.min + ".";
  }
  if (field.id === "confirm" && value !== form.querySelector("#password").value) {
    return "Passwords do not match.";
  }
  return "";
}

function showError(field, msg) {
  var holder = field.type === "radio" ? field.closest("fieldset") : field.parentElement;
  var err = holder.querySelector(".error-msg");
  if (!err) {
    err = document.createElement("div");
    err.className = "error-msg text-danger small mt-1";
    holder.appendChild(err);
  }
  err.textContent = msg;
  if (field.type !== "radio") field.classList.toggle("is-invalid", msg !== "");
}

function setupAddToCart() {
  document.querySelectorAll('.product-card a[aria-label^="Add"]').forEach(function (link) {
    link.addEventListener("click", function (e) {
      e.preventDefault();
      setCount(getCount() + 1);
      showMessage("Added to cart");
    });
  });
}

function setupFilter() {
  var search = document.querySelector('input[type="search"]');
  if (!search) return;
  var roast = document.querySelector("#roast");
  var cards = document.querySelectorAll(".product-card");

  function apply() {
    var text = search.value.trim().toLowerCase();
    var level = roast ? roast.value : "Any";
    cards.forEach(function (card) {
      var matchText = card.textContent.toLowerCase().indexOf(text) !== -1;
      var cardRoast = card.dataset.roast;
      var matchRoast = level === "Any" || !cardRoast || cardRoast === level;
      card.parentElement.style.display = matchText && matchRoast ? "" : "none";
    });
  }

  search.addEventListener("input", apply);
  if (roast) roast.addEventListener("change", apply);
  search.closest("form").addEventListener("submit", function (e) {
    e.preventDefault();
    apply();
  });
}

function setupCartPage() {
  var table = document.querySelector("table.table-responsive, .table-responsive table");
  if (!table) return;
  var totalEl = Array.prototype.find.call(document.querySelectorAll("p.fw-bold"), function (p) {
    return p.textContent.indexOf("Total") === 0;
  });

  function recalc() {
    var total = 0;
    table.querySelectorAll("tbody tr").forEach(function (row) {
      var price = parseFloat(row.cells[1].textContent.replace(/[^\d.]/g, ""));
      total += price * parseInt(row.querySelector("input").value, 10);
    });
    if (totalEl) totalEl.textContent = "Total: KWD " + total.toFixed(3);
  }

  table.querySelectorAll("tbody tr").forEach(function (row) {
    var qty = row.querySelector("input");
    qty.addEventListener("input", function () {
      if (!(parseInt(qty.value, 10) >= 1)) qty.value = 1;
      recalc();
    });
    row.querySelector("button").addEventListener("click", function () {
      row.remove();
      recalc();
      if (!table.querySelector("tbody tr")) {
        table.querySelector("tbody").innerHTML =
          '<tr><td colspan="4" class="text-center">Your cart is empty.</td></tr>';
      }
    });
  });
}
