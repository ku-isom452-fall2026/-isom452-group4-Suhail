document.addEventListener("DOMContentLoaded", function () {
  showCartCount();
  setupForms();
  setupSoldOut();
  setupCartIcons();
  setupCartPage();
  setupShop(); setupQuiz();
  setupHeaderSearch();
});

/* "Sold out" label on any card that has the data-soldout attribute */
function setupSoldOut() {
  document.querySelectorAll(".product-card[data-soldout]").forEach(function (card) {
    var tag = document.createElement("span");
    tag.className = "badge rounded-pill bg-dark position-absolute top-0 start-0 m-2";
    tag.textContent = "Sold out";
    card.appendChild(tag);
  });
}

/* ---------- cart counter (saved in the browser) ---------- */
function getCount() { return parseInt(localStorage.getItem("cartCount"), 10) || 0; }
function setCount(n) { localStorage.setItem("cartCount", n); showCartCount(); }
function showCartCount() {
  document.querySelectorAll(".badge-cart").forEach(function (b) { b.textContent = getCount(); });
}

/* small Bootstrap alert at the bottom of the screen */
function notify(text) {
  var box = document.createElement("div");
  box.className = "alert alert-dark position-fixed bottom-0 end-0 m-3";
  box.style.zIndex = 2000;
  box.textContent = text;
  document.body.appendChild(box);
  setTimeout(function () { box.remove(); }, 2000);
}

function setupCartIcons() {
  document.querySelectorAll('.product-card a[aria-label^="Add"]').forEach(function (link) {
    link.addEventListener("click", function (e) {
      e.preventDefault();
      if (link.closest(".product-card").hasAttribute("data-soldout")) return notify("Sold out");
      setCount(getCount() + 1);
      notify("Added to cart");
    });
  });
}

/* ---------- forms: Bootstrap validation + our messages ---------- */
function setupForms() {
  document.querySelectorAll("form").forEach(function (form) {
    if (form.querySelector('input[type="search"]')) return;   // search forms need no validation
    form.noValidate = true;                                    // we show Bootstrap messages instead

    form.addEventListener("submit", function (e) {
      var valid = check(form);
      form.classList.add("was-validated");                     // Bootstrap shows red / green
      if (!valid) { e.preventDefault(); return; }

      if (form.querySelector("#qty")) setCount(getCount() + parseInt(form.querySelector("#qty").value, 10));

      if (form.querySelector("#addr")) {                       // checkout: confirm the order
        e.preventDefault();
        setCount(0);
        form.reset();
        form.classList.remove("was-validated");
        var ok = document.createElement("div");
        ok.className = "alert alert-success mt-3";
        ok.textContent = "Thank you! Your order has been placed.";
        form.appendChild(ok);
      } else if (form.querySelector('input[type="password"]')) {  // login / register
        e.preventDefault();
        window.location.href = form.getAttribute("action");
      }
    });

    form.addEventListener("input", function () { if (form.classList.contains("was-validated")) check(form); });
    form.addEventListener("change", function () { if (form.classList.contains("was-validated")) check(form); });
  });
}

function check(form) {
  var phone = form.querySelector("#phone"), pass = form.querySelector("#password"), confirm = form.querySelector("#confirm");
  if (phone) phone.setCustomValidity(!phone.value || /^\d{8}$/.test(phone.value) ? "" : "Phone number must be 8 digits.");
  if (confirm) confirm.setCustomValidity(confirm.value === pass.value ? "" : "Passwords do not match.");

  form.querySelectorAll("input, select").forEach(function (field) {
    var holder = field.type === "radio" ? field.closest("fieldset") : field.parentElement;
    var msg = holder.querySelector(".invalid-feedback");
    if (!msg) {
      msg = document.createElement("div");
      msg.className = "invalid-feedback";
      holder.appendChild(msg);
    }
    if (field.type === "radio") msg.classList.toggle("d-block", !field.validity.valid);
    if (!field.validity.valid) msg.textContent = field.validationMessage;
  });
  return form.checkValidity();
}

/* ---------- cart page: remove a row, change quantity, update the total ---------- */
function setupCartPage() {
  var table = document.querySelector(".table-responsive table");
  var total = Array.prototype.find.call(document.querySelectorAll("p.fw-bold"), function (p) {
    return p.textContent.indexOf("Total") === 0;
  });
  if (!table || !total) return;

  function update() {
    var sum = 0;
    table.querySelectorAll("tbody tr").forEach(function (row) {
      sum += parseFloat(row.cells[1].textContent.replace(/[^\d.]/g, "")) * (parseInt(row.querySelector("input").value, 10) || 1);
    });
    total.textContent = "Total: KWD " + sum.toFixed(3);
  }
  table.querySelectorAll("tbody tr").forEach(function (row) {
    row.querySelector("input").addEventListener("input", update);
    row.querySelector("button").addEventListener("click", function () { row.remove(); update(); });
  });
}

/* ---------- shop pages: search, roast, and the "Filter and sort" side menu ---------- */
function setupShop() {
  var grid = document.querySelector("main .row.row-cols-1");
  var menu = document.querySelector("#filterMenu");
  if (!grid || !menu || !grid.querySelector(".product-card")) return;

  var cols = Array.prototype.slice.call(grid.children);        // default order
  var search = document.querySelector('main input[type="search"]');
  var roast = document.querySelector("#roast");
  var typed = new URLSearchParams(window.location.search).get("q");   // from the header search
  if (typed && search) search.value = typed;

  var f = {};                                                  // the menu fields
  ["fIn", "fOut", "fFrom", "fTo", "sort", "priceError", "filterCount"].forEach(function (id) {
    f[id] = menu.querySelector("#" + id);
  });

  function card(col) { return col.querySelector(".product-card"); }
  function name(col) { return col.querySelector(".small").textContent.trim(); }
  function price(col) { return parseFloat(col.querySelector(".fw-semibold").textContent.replace(/[^\d.]/g, "")); }

  function apply() {
    var words = (search ? search.value : typed || "").toLowerCase().split(/\s+/).filter(Boolean);
    var from = f.fFrom.value === "" ? 0 : parseFloat(f.fFrom.value);
    var to = f.fTo.value === "" ? Infinity : parseFloat(f.fTo.value);
    var sort = f.sort.value;

    var list = cols.slice();
    if (sort === "price-asc") list.sort(function (a, b) { return price(a) - price(b); });
    if (sort === "price-desc") list.sort(function (a, b) { return price(b) - price(a); });
    if (sort === "name-asc") list.sort(function (a, b) { return name(a).localeCompare(name(b)); });
    if (sort === "name-desc") list.sort(function (a, b) { return name(b).localeCompare(name(a)); });

    var shown = 0;
    list.forEach(function (col) {
      var text = col.textContent.toLowerCase();
      var sold = card(col).hasAttribute("data-soldout");
      var ok = words.every(function (w) { return text.indexOf(w) !== -1; }) &&
               price(col) >= from && price(col) <= to &&
               !(f.fIn.checked && !f.fOut.checked && sold) &&
               !(f.fOut.checked && !f.fIn.checked && !sold) &&
               (!roast || roast.value === "Any" || card(col).dataset.roast === roast.value);
      col.style.display = ok ? "" : "none";
      if (ok) shown++;
      grid.appendChild(col);
    });
    f.filterCount.textContent = shown + " products";
  }

  menu.querySelector("#fApply").addEventListener("click", function () {
    if (parseFloat(f.fFrom.value) > parseFloat(f.fTo.value)) {
      f.priceError.textContent = "'From' cannot be higher than 'To'.";
      return;
    }
    f.priceError.textContent = "";
    apply();
    bootstrap.Offcanvas.getOrCreateInstance(menu).hide();
  });

  menu.querySelector("#fClear").addEventListener("click", function () {
    f.fIn.checked = f.fOut.checked = false;
    f.fFrom.value = f.fTo.value = "";
    f.sort.value = "default";
    f.priceError.textContent = "";
    apply();
  });

  if (search) {
    search.addEventListener("input", apply);
    search.closest("form").addEventListener("submit", function (e) { e.preventDefault(); apply(); });
  }
  if (roast) roast.addEventListener("change", apply);
  apply();
}

/* ---------- header search: opens the page that has the product ---------- */
// add the names of new products here
var CATALOG = {
  "coffee-beans.html": [
    "BlackKnight - Adham Ethiopia 250G", "Soil - La Pradera Colombia 250G", "Ash - Wafer Brazil 250G",
    "Jebla - Derwaza Brazil 250G", "Ro - Bounty Colombia 250G", "StockRoom - Afnan Yemen 250G"
  ],
  "coffee-tools.html": [
    "Xbloom - Midnight", "Rocket - Espresso R58 TUNE", "Xbloom - Moonlight",
    "Subminimal - Subscale digital Coffee Dosing Cup", "Xbloom- Paper Filter 100pcs", "Varia - AURA Smart Kettle 0.8L"
  ]
};

function setupHeaderSearch() {
  var bar = document.querySelector("#searchBar");
  if (!bar) return;
  var form = bar.querySelector("form"), input = bar.querySelector("input");
  var msg = document.createElement("div");                     // message under the search box
  msg.className = "container-xl text-danger small pb-2";
  bar.appendChild(msg);

  bar.addEventListener("shown.bs.collapse", function () { input.focus(); });
  input.addEventListener("input", function () { msg.textContent = ""; });

  function has(page, words) {                                  // every word must be in one product name
    return CATALOG[page].some(function (n) {
      return words.every(function (w) { return n.toLowerCase().indexOf(w) !== -1; });
    });
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();                                        // stay on this page unless found
    var q = input.value.trim();
    var words = q.toLowerCase().split(/\s+/).filter(Boolean);
    if (!q) { msg.textContent = "Please type what you are looking for."; return; }

    var beans = has("coffee-beans.html", words), tools = has("coffee-tools.html", words);
    if (!beans && !tools) { msg.textContent = "No products found for \u201c" + q + "\u201d."; return; }

    var page = beans && tools ? "bestseller.html" : beans ? "coffee-beans.html" : "coffee-tools.html";
    var folder = form.getAttribute("action").replace("coffee-beans.html", "");   // "" or "Pages/"
    window.location.href = folder + page + "?q=" + encodeURIComponent(q);
  });
}

/* ---------- taste quiz: show the best matching beans (on coffee-beans.html) ---------- */
var PROFILES = [   // edit these values to match your real beans
  { key: "adham",    body: "Full",  acidity: "Medium",   sweetness: "High", bitterness: "Low",    notes: ["Caramel", "Nutty"], methods: ["Espresso", "Filter"]},
  { key: "pradera",  body: "Medium", acidity: "Medium", sweetness: "High",   bitterness: "Low",    notes: ["Fruity"], methods: ["Filter"] },
  { key: "wafer",    body: "Full",   acidity: "Low",    sweetness: "High", bitterness: "Low", notes: ["Chocolate", "Nutty", "Caramel"], methods: ["Espresso", "Filter"]},
  { key: "derwaza",  body: "Medium",   acidity: "Medium",    sweetness: "Medium",    bitterness: "High",   notes: ["Caramel", "Nutty", "Fruity", "Chocolate"], methods: ["Espresso", "Filter"] },
  { key: "bounty",   body: "Full", acidity: "Low",   sweetness: "High",   bitterness: "Low",    notes: ["Chocolate", "Nutty"], methods: ["Espresso", "Filter"] },
  { key: "afnan",    body: "Medium", acidity: "High", sweetness: "High", bitterness: "Low", notes: ["Fruity", "Floral"], methods: ["Filter"] }
];

function setupQuiz() {
  var q = new URLSearchParams(window.location.search);
  var grid = document.querySelector("main .row.row-cols-1");
  if (!grid || !q.get("body") || !grid.querySelector(".product-card")) return;

  var picked = q.getAll("notes");
  var scored = Array.prototype.slice.call(grid.children).map(function (col) {
    var text = col.textContent.toLowerCase();
    var p = PROFILES.find(function (x) { return text.indexOf(x.key) !== -1; });
    var score = 0;
    if (p) {
      ["body", "acidity", "sweetness", "bitterness"].forEach(function (k) { if (p[k] === q.get(k)) score++; });
      picked.forEach(function (n) { if (p.notes.indexOf(n) !== -1) score++; });
    }
    return { col: col, score: score };
  });
  scored.sort(function (a, b) { return b.score - a.score; });

  scored.forEach(function (item, i) {
    item.col.style.display = i < 3 && item.score > 0 ? "" : "none";
    grid.appendChild(item.col);
  });

  var info = document.createElement("div");
  info.className = "alert alert-success d-flex justify-content-between align-items-center";
  info.innerHTML = "<span>Your top matches based on your taste profile.</span>" +
                   '<a class="btn btn-sm btn-outline-dark" href="coffee-beans.html">Show all beans</a>';
  grid.parentNode.insertBefore(info, grid);
}