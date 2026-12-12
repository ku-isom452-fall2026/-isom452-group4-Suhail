var BEANS = {
  "Adham":      { roast: "Light",  body: "Light",  acidity: "High",   sweetness: "Medium", bitterness: "Low",    notes: ["Fruity", "Floral"] },
  "La Pradera": { roast: "Light",  body: "Medium", acidity: "Medium", sweetness: "High",   bitterness: "Low",    notes: ["Fruity", "Caramel"] },
  "Wafer":      { roast: "Medium", body: "Full",   acidity: "Low",    sweetness: "High",   bitterness: "Medium", notes: ["Chocolate", "Nutty", "Caramel"] },
  "Derwaza":    { roast: "Dark",   body: "Full",   acidity: "Low",    sweetness: "Medium", bitterness: "High",   notes: ["Chocolate", "Nutty", "Caramel"] },
  "Bounty":     { roast: "Medium", body: "Medium", acidity: "Medium", sweetness: "High",   bitterness: "Low",    notes: ["Chocolate", "Nutty"] },
  "Afnan":      { roast: "Light",  body: "Light",  acidity: "High",   sweetness: "High",   bitterness: "Low",    notes: ["Fruity", "Floral"] }
};

document.addEventListener("DOMContentLoaded", function () {
  updateBadge();
  setupForms();
  setupAddToCart();
  showRecommendations();
  setupShop();
  setupCartPage();
  setupCheckoutPage();
  setupAccountPage();
});

/* ---------- storage helpers ---------- */
function load(key, fallback) {
  try {
    var v = JSON.parse(localStorage.getItem(key));
    return v === null ? fallback : v;
  } catch (e) { return fallback; }
}
function save(key, value) { localStorage.setItem(key, JSON.stringify(value)); }

function beanInfo(name) {
  for (var key in BEANS) if (name.indexOf(key) !== -1) return BEANS[key];
  return null;
}
function parsePrice(text) { return parseFloat(text.replace(/[^\d.]/g, "")) || 0; }
function money(n) { return "KWD " + n.toFixed(3); }

/* ---------- cart ---------- */
function getCart() { return load("cart", []); }
function saveCart(cart) { save("cart", cart); updateBadge(); }
function cartTotal(cart) {
  return cart.reduce(function (sum, i) { return sum + i.price * i.qty; }, 0);
}

function addToCart(name, price, qty) {
  var cart = getCart();
  var item = cart.find(function (i) { return i.name === name; });
  if (item) item.qty += qty;
  else cart.push({ name: name, price: price, qty: qty });
  saveCart(cart);
}

function updateBadge() {
  var count = getCart().reduce(function (sum, i) { return sum + i.qty; }, 0);
  document.querySelectorAll(".badge-cart").forEach(function (b) { b.textContent = count; });
}

function showMessage(text) {
  var box = document.createElement("div");
  box.className = "alert alert-dark position-fixed bottom-0 end-0 m-3";
  box.style.zIndex = 2000;
  box.textContent = text;
  document.body.appendChild(box);
  setTimeout(function () { box.remove(); }, 2000);
}

function showFormMessage(form, text, type) {
  var old = form.querySelector(".form-msg");
  if (old) old.remove();
  var box = document.createElement("div");
  box.className = "form-msg alert alert-" + type + " mt-3";
  box.textContent = text;
  form.appendChild(box);
}

function findHeading(text) {
  var heads = document.querySelectorAll("h2, h3");
  for (var i = 0; i < heads.length; i++) {
    if (heads[i].textContent.trim() === text) return heads[i];
  }
  return null;
}

/* cart icon on every product card */
function setupAddToCart() {
  document.querySelectorAll('.product-card a[aria-label^="Add"]').forEach(function (link) {
    link.addEventListener("click", function (e) {
      e.preventDefault();
      var card = link.closest(".product-card");
      var name = card.querySelector(".small").textContent.trim();
      if (card.hasAttribute("data-soldout")) {
        showMessage(name + " is sold out");
        return;
      }
      var price = parsePrice(card.querySelector(".fw-semibold").textContent);
      addToCart(name, price, 1);
      showMessage(name + " added to cart");
    });
  });
}

/* ---------- forms: validation + submit ---------- */
function setupForms() {
  document.querySelectorAll("form").forEach(function (form) {
    if (form.querySelector('input[type="search"]')) return; // handled in setupShop
    form.noValidate = true; // show our own messages instead of the browser's

    var fields = form.querySelectorAll("input, select, textarea");

    fields.forEach(function (field) {
      field.addEventListener("blur", function () { validate(field, form); });
      field.addEventListener("input", function () {
        if (field.classList.contains("is-invalid")) validate(field, form);
      });
      field.addEventListener("change", function () {
        if (field.type === "radio") validate(field, form);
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

      if (form.querySelector("#qty")) addProductFromDetails(form);          // product page
      if (form.querySelector('input[name="body"]')) saveTasteProfile(form); // quiz
      if (form.querySelector("#addr")) placeOrder(e, form);                  // checkout

      // login / register: go to the next page without putting the password in the address bar
      if (form.querySelector('input[type="password"]')) {
        e.preventDefault();
        window.location.href = form.getAttribute("action");
      }
    });
  });
}

function validate(field, form) {
  if (/^(submit|button|reset|hidden)$/.test(field.type)) return true;
  if (field.type === "radio" && !field.required) return true; // the group is checked on its first radio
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

/* product details page: "Add to Cart" */
function addProductFromDetails(form) {
  var name = document.querySelector("h1").textContent.trim();
  var price = parsePrice(document.querySelector("p.fs-4").textContent);
  addToCart(name, price, parseInt(form.querySelector("#qty").value, 10));
}

/* ---------- taste profile quiz ---------- */
function saveTasteProfile(form) {
  var profile = { notes: [] };
  ["body", "acidity", "sweetness", "bitterness"].forEach(function (n) {
    profile[n] = form.querySelector('input[name="' + n + '"]:checked').value;
  });
  form.querySelectorAll('input[name="notes"]:checked').forEach(function (c) {
    profile.notes.push(c.value);
  });
  save("profile", profile);
  // the form then continues to coffee-beans.html where the matches are shown
}

function scoreBean(info, profile) {
  var score = 0;
  ["body", "acidity", "sweetness", "bitterness"].forEach(function (n) {
    if (info[n] === profile[n]) score++;
  });
  profile.notes.forEach(function (note) {
    if (info.notes.indexOf(note) !== -1) score++;
  });
  return score;
}

function showRecommendations() {
  var profile = load("profile", null);
  var grid = document.querySelector("main .row.row-cols-1");
  var title = document.querySelector("main h1");
  if (!profile || !grid || !title || title.textContent.trim() !== "Coffee Beans") return;

  var scored = [];
  grid.querySelectorAll(".product-card").forEach(function (card) {
    var info = beanInfo(card.querySelector(".small").textContent);
    if (info) scored.push({ col: card.parentElement, card: card, score: scoreBean(info, profile) });
  });
  scored.sort(function (a, b) { return a.score - b.score; });   // best ends up first below

  scored.forEach(function (s, i) {
    grid.insertBefore(s.col, grid.firstChild);
    if (i >= scored.length - 3 && s.score > 0) {
      var tag = document.createElement("span");
      tag.className = "badge bg-success position-absolute top-0 start-0 m-2";
      tag.textContent = "Recommended";
      s.card.appendChild(tag);
    }
  });

  var note = document.createElement("div");
  note.className = "alert alert-info";
  note.textContent = "Your best matches are shown first, based on your taste profile.";
  grid.parentNode.insertBefore(note, grid);
}

/* ---------- shop pages: search, roast and the "Filter and sort" side menu (HTML in the page) ---------- */
function setupShop() {
  var grid = document.querySelector("main .row.row-cols-1");
  if (!grid || !grid.querySelector(".product-card")) return;

  var cards = grid.querySelectorAll(".product-card");
  var original = Array.prototype.slice.call(grid.children);      // default order
  var search = document.querySelector('main input[type="search"]');
  var roast = document.querySelector("#roast");
  var committed = { inStock: false, outStock: false, from: null, to: null, sort: "default" };

  function priceOf(card) { return parsePrice(card.querySelector(".fw-semibold").textContent); }
  function nameOf(card) { return card.querySelector(".small").textContent.trim(); }
  function isSold(card) { return card.hasAttribute("data-soldout"); }

  /* "Sold out" label on cards marked with data-soldout */
  cards.forEach(function (card) {
    if (!isSold(card)) return;
    var tag = document.createElement("span");
    tag.className = "badge rounded-pill bg-dark position-absolute top-0 start-0 m-2";
    tag.textContent = "Sold out";
    card.appendChild(tag);
  });

  var prices = Array.prototype.map.call(cards, priceOf);
  var highest = Math.max.apply(null, prices);
  var soldCount = Array.prototype.filter.call(cards, isSold).length;

  /* the side menu is written in the page's HTML (id="filterMenu") */
  var menu = document.querySelector("#filterMenu");
  if (!menu) return;

  var empty = document.createElement("p");
  empty.className = "text-center";
  empty.textContent = "No products match your filters.";
  empty.hidden = true;
  grid.parentNode.appendChild(empty);

  var fIn = menu.querySelector("#fIn"), fOut = menu.querySelector("#fOut");
  var fFrom = menu.querySelector("#fFrom"), fTo = menu.querySelector("#fTo");
  var sortSel = menu.querySelector("#sort"), priceError = menu.querySelector("#priceError");
  menu.querySelector("#fInLabel").textContent = "In stock (" + (cards.length - soldCount) + ")";
  menu.querySelector("#fOutLabel").textContent = "Out of stock (" + soldCount + ")";
  menu.querySelector("#highestPrice").textContent = "The highest price is " + highest.toFixed(3);

  function num(input) { return input.value === "" ? null : parseFloat(input.value); }
  function readMenu() {
    return { inStock: fIn.checked, outStock: fOut.checked, from: num(fFrom), to: num(fTo), sort: sortSel.value };
  }

  function passes(card, f) {
    var text = search ? search.value.trim().toLowerCase() : "";
    var level = roast ? roast.value : "Any";
    var info = beanInfo(nameOf(card));
    var price = priceOf(card);
    if (text && card.textContent.toLowerCase().indexOf(text) === -1) return false;
    if (level !== "Any" && !(info && info.roast === level)) return false;
    if (f.inStock && !f.outStock && isSold(card)) return false;
    if (f.outStock && !f.inStock && !isSold(card)) return false;
    if (f.from !== null && price < f.from) return false;
    if (f.to !== null && price > f.to) return false;
    return true;
  }

  function count(f) {
    return Array.prototype.filter.call(cards, function (c) { return passes(c, f); }).length;
  }
  function showCount(f) {
    menu.querySelector("#filterCount").textContent = count(f) + " products";
  }

  function apply() {
    var cols = original.slice();
    switch (committed.sort) {
      case "price-asc":  cols.sort(function (a, b) { return priceOf(a.querySelector(".product-card")) - priceOf(b.querySelector(".product-card")); }); break;
      case "price-desc": cols.sort(function (a, b) { return priceOf(b.querySelector(".product-card")) - priceOf(a.querySelector(".product-card")); }); break;
      case "name-asc":   cols.sort(function (a, b) { return nameOf(a.querySelector(".product-card")).localeCompare(nameOf(b.querySelector(".product-card"))); }); break;
      case "name-desc":  cols.sort(function (a, b) { return nameOf(b.querySelector(".product-card")).localeCompare(nameOf(a.querySelector(".product-card"))); }); break;
    }
    var shown = 0;
    cols.forEach(function (col) {
      var ok = passes(col.querySelector(".product-card"), committed);
      col.style.display = ok ? "" : "none";
      if (ok) shown++;
      grid.appendChild(col);
    });
    empty.hidden = shown > 0;
    showCount(committed);
  }

  /* live count inside the menu while choosing */
  [fIn, fOut, fFrom, fTo].forEach(function (el) {
    el.addEventListener("input", function () { showCount(readMenu()); });
  });

  menu.querySelector("#fApply").addEventListener("click", function () {
    var f = readMenu();
    if (f.from !== null && f.to !== null && f.from > f.to) {
      priceError.textContent = "'From' cannot be higher than 'To'.";
      return;
    }
    if ((f.from !== null && f.from < 0) || (f.to !== null && f.to < 0)) {
      priceError.textContent = "Price cannot be negative.";
      return;
    }
    priceError.textContent = "";
    committed = f;
    apply();
    bootstrap.Offcanvas.getOrCreateInstance(menu).hide();
  });

  menu.querySelector("#fClear").addEventListener("click", function () {
    fIn.checked = fOut.checked = false;
    fFrom.value = fTo.value = "";
    sortSel.value = "default";
    priceError.textContent = "";
    committed = readMenu();
    apply();
  });

  /* the existing search box + roast list keep working with the menu */
  if (search) {
    search.addEventListener("input", apply);
    search.closest("form").addEventListener("submit", function (e) {
      e.preventDefault();
      apply();
    });
  }
  if (roast) roast.addEventListener("change", apply);

  apply();
}

/* ---------- cart page ---------- */
function setupCartPage() {
  var table = document.querySelector(".table-responsive table");
  if (!table) return;
  var body = table.querySelector("tbody");
  var totalEl = Array.prototype.find.call(document.querySelectorAll("p.fw-bold"), function (p) {
    return p.textContent.indexOf("Total") === 0;
  });

  function draw() {
    var cart = getCart();
    body.innerHTML = "";
    if (!cart.length) {
      body.innerHTML = '<tr><td colspan="4" class="text-center">Your cart is empty.</td></tr>';
    }
    cart.forEach(function (item, i) {
      var row = document.createElement("tr");
      var name = document.createElement("td");
      name.textContent = item.name;
      var price = document.createElement("td");
      price.textContent = money(item.price);
      var qtyCell = document.createElement("td");
      var qty = document.createElement("input");
      qty.className = "form-control";
      qty.type = "number";
      qty.min = 1;
      qty.value = item.qty;
      qty.setAttribute("aria-label", "Quantity for " + item.name);
      qty.addEventListener("input", function () {
        var n = parseInt(qty.value, 10);
        if (!(n >= 1)) return;                 // ignore empty / invalid while typing
        var c = getCart();
        c[i].qty = n;
        saveCart(c);
        totalEl.textContent = "Total: " + money(cartTotal(c));
      });
      qtyCell.appendChild(qty);
      var btnCell = document.createElement("td");
      var del = document.createElement("button");
      del.className = "btn btn-outline-dark";
      del.type = "button";
      del.textContent = "Remove";
      del.addEventListener("click", function () {
        var c = getCart();
        c.splice(i, 1);
        saveCart(c);
        draw();
      });
      btnCell.appendChild(del);
      row.append(name, price, qtyCell, btnCell);
      body.appendChild(row);
    });
    if (totalEl) totalEl.textContent = "Total: " + money(cartTotal(cart));
  }
  draw();
}

/* ---------- checkout page ---------- */
function drawOrderSummary() {
  var head = findHeading("Order summary");
  if (!head) return;
  var body = head.nextElementSibling.querySelector("tbody");
  var cart = getCart();
  body.innerHTML = "";
  if (!cart.length) {
    body.innerHTML = '<tr><td colspan="2">Your cart is empty.</td></tr>';
    return;
  }
  cart.forEach(function (item) {
    var row = document.createElement("tr");
    var a = document.createElement("td");
    a.textContent = item.name + " x" + item.qty;
    var b = document.createElement("td");
    b.textContent = (item.price * item.qty).toFixed(3);
    row.append(a, b);
    body.appendChild(row);
  });
  var total = document.createElement("tr");
  total.className = "fw-bold";
  total.innerHTML = "<td>Total</td><td></td>";
  total.cells[1].textContent = money(cartTotal(cart));
  body.appendChild(total);
}

function setupCheckoutPage() {
  if (!document.querySelector("#addr")) return;
  drawOrderSummary();
  var saved = load("address", null);   // fill in the details from the last order
  if (saved) {
    ["name", "phone", "email", "addr"].forEach(function (id) {
      document.querySelector("#" + id).value = saved[id] || "";
    });
  }
}

function placeOrder(e, form) {
  e.preventDefault();                  // stay on the page and confirm
  var cart = getCart();
  if (!cart.length) {
    showFormMessage(form, "Your cart is empty. Add some products first.", "danger");
    return;
  }
  var orders = load("orders", []);
  var id = 1001 + orders.length;
  orders.push({ id: id, date: new Date().toISOString().slice(0, 10), total: cartTotal(cart) });
  save("orders", orders);

  var address = {};
  ["name", "phone", "email", "addr"].forEach(function (f) {
    address[f] = form.querySelector("#" + f).value.trim();
  });
  save("address", address);

  saveCart([]);
  drawOrderSummary();
  showFormMessage(form, "Thank you! Order #" + id + " has been placed.", "success");
}

/* ---------- account page ---------- */
function setupAccountPage() {
  var profileHead = findHeading("Saved taste profile");
  var addressHead = findHeading("Saved address");
  var ordersHead = findHeading("Previous orders");
  if (!profileHead || !addressHead || !ordersHead) return;

  var profile = load("profile", null);
  if (profile) {
    var list = profileHead.nextElementSibling;
    list.innerHTML = "";
    [["Body", profile.body], ["Acidity", profile.acidity], ["Sweetness", profile.sweetness],
     ["Bitterness", profile.bitterness], ["Notes", profile.notes.join(", ") || "None"]
    ].forEach(function (pair) {
      var li = document.createElement("li");
      li.textContent = pair[0] + ": " + pair[1];
      list.appendChild(li);
    });
  }

  var address = load("address", null);
  if (address) addressHead.nextElementSibling.textContent = address.addr;

  var orders = load("orders", []);
  if (orders.length) {
    var body = ordersHead.nextElementSibling.querySelector("tbody");
    body.innerHTML = "";
    orders.slice().reverse().forEach(function (o) {
      var row = document.createElement("tr");
      ["#" + o.id, o.date, money(o.total)].forEach(function (text) {
        var td = document.createElement("td");
        td.textContent = text;
        row.appendChild(td);
      });
      body.appendChild(row);
    });
  }
}
