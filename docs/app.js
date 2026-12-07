// Fresher job feed: load fresher.json, filter by city + search, show one card per job.
// The data is already cleaned and sorted newest first by build_feed.py.

const state = {
  jobs: [],      // every fresher job
  city: "All",   // selected city chip
  query: "",     // text in the search box
};

const els = {
  total: document.getElementById("total-count"),
  search: document.getElementById("search"),
  chips: document.getElementById("city-chips"),
  count: document.getElementById("result-count"),
  list: document.getElementById("job-list"),
  empty: document.getElementById("empty-state"),
  emptyText: document.getElementById("empty-text"),
  clear: document.getElementById("clear-filters"),
  cardTemplate: document.getElementById("job-card-template"),
};

// Logo colours: each company gets its own (assigned in alphabetical order of company name)
const LOGO_COLOURS = ["#2B3FD6", "#0F7B6C", "#B4386B", "#6B4BD1", "#1D6FA3", "#8A5A00", "#3F4A5C", "#A23E2A"];
const logoColourByCompany = new Map();

init();

async function init() {
  readFiltersFromUrl();

  try {
    const res = await fetch("fresher.json");
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    state.jobs = await res.json();
  } catch (err) {
    console.error(err);
    els.count.textContent =
      "The job list didn't load. Open this page through a web server (for example VS Code Live Server), not by double-clicking the file.";
    return;
  }

  els.total.textContent = state.jobs.length;
  assignLogoColours();
  buildCityChips();
  els.search.value = state.query;

  els.search.addEventListener("input", (e) => {
    state.query = e.target.value;
    render();
  });
  els.chips.addEventListener("change", (e) => {
    state.city = e.target.value;
    render();
  });
  els.clear.addEventListener("click", clearFilters);

  render();
}

// ---------- Filtering ----------

function matchesSearch(job, q) {
  if (!q) return true;
  return job.title.toLowerCase().includes(q) || job.company.toLowerCase().includes(q);
}

function render() {
  const q = state.query.trim().toLowerCase();
  const bySearch = state.jobs.filter((job) => matchesSearch(job, q));
  const visible = state.city === "All" ? bySearch : bySearch.filter((job) => job.city === state.city);

  updateChipCounts(bySearch);
  renderCards(visible);
  renderCount(visible.length);
  renderEmptyState(visible.length, q);
  writeFiltersToUrl();
}

// ---------- City chips (built once, counts update as you type) ----------

function buildCityChips() {
  const cities = [...new Set(state.jobs.map((job) => job.city))].sort();
  if (!cities.includes(state.city)) state.city = "All";

  ["All", ...cities].forEach((city, i) => {
    const id = `city-${i}`;
    const input = document.createElement("input");
    input.type = "radio";
    input.className = "btn-check";
    input.name = "city";
    input.id = id;
    input.value = city;
    input.checked = city === state.city;

    const label = document.createElement("label");
    label.className = "btn city-chip";
    label.htmlFor = id;
    label.append(city === "All" ? "All cities" : city);

    const count = document.createElement("span");
    count.className = "chip-count";
    count.dataset.city = city;
    label.append(count);

    els.chips.append(input, label);
  });

  // On phones the chip row scrolls sideways: bring the selected city into view
  // (after the web font loads, because the font changes how wide the chips are)
  const selected = els.chips.querySelector("input:checked + label");
  document.fonts.ready.then(() => selected.scrollIntoView({ block: "nearest", inline: "center" }));
}

function updateChipCounts(jobs) {
  els.chips.querySelectorAll(".chip-count").forEach((span) => {
    const city = span.dataset.city;
    span.textContent = city === "All" ? jobs.length : jobs.filter((job) => job.city === city).length;
  });
}

// ---------- Cards ----------

function renderCards(jobs) {
  const cards = jobs.map(createCard);
  els.list.replaceChildren(...cards);
}

function createCard(job) {
  const card = els.cardTemplate.content.firstElementChild.cloneNode(true);

  const logo = card.querySelector(".company-logo");
  logo.textContent = initials(job.company);
  logo.style.setProperty("--logo-bg", logoColourByCompany.get(job.company));

  card.querySelector(".company-name").textContent = job.company;
  card.querySelector(".job-title").textContent = toTitleCase(job.title);
  card.querySelector(".city-name").textContent = job.city;

  const badge = card.querySelector(".exp-badge");
  badge.textContent = formatExperience(job.experience);
  badge.classList.add(experienceClass(job.experience));

  const time = card.querySelector("time");
  time.dateTime = job.posted_on;
  time.textContent = formatDate(job.posted_on);

  const link = card.querySelector(".view-link");
  link.href = job.url;
  link.setAttribute("aria-label", `View ${toTitleCase(job.title)} at ${job.company} (opens in a new tab)`);

  return card;
}

function renderCount(shown) {
  const total = state.jobs.length;
  els.count.textContent = shown === total ? `Showing all ${total} jobs` : `Showing ${shown} of ${total} jobs`;
}

function renderEmptyState(shown, q) {
  els.empty.hidden = shown > 0;
  if (shown > 0) return;
  const where = state.city === "All" ? "" : ` in ${state.city}`;
  const what = q ? ` for "${state.query.trim()}"` : "";
  els.emptyText.textContent = `Nothing${what}${where} right now. Try another role or city.`;
}

function clearFilters() {
  state.query = "";
  state.city = "All";
  els.search.value = "";
  els.chips.querySelector('input[value="All"]').checked = true;
  render();
  els.search.focus();
}

// ---------- URL (?city=Pune&q=analyst), so a filtered view can be shared ----------

function readFiltersFromUrl() {
  const params = new URLSearchParams(location.search);
  state.city = params.get("city") || "All";
  state.query = params.get("q") || "";
}

function writeFiltersToUrl() {
  const params = new URLSearchParams();
  if (state.city !== "All") params.set("city", state.city);
  if (state.query.trim()) params.set("q", state.query.trim());
  const qs = params.toString();
  history.replaceState(null, "", qs ? `?${qs}` : location.pathname);
}

// ---------- Small helpers ----------

function initials(name) {
  return name.split(/\s+/).map((word) => word[0]).join("").slice(0, 2).toUpperCase();
}

function assignLogoColours() {
  const companies = [...new Set(state.jobs.map((job) => job.company))].sort();
  companies.forEach((company, i) => logoColourByCompany.set(company, LOGO_COLOURS[i % LOGO_COLOURS.length]));
}

// Some titles in the data are ALL CAPS ("DATA ANALYST"); show them like the rest
function toTitleCase(text) {
  if (text !== text.toUpperCase()) return text;
  return text.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
}

// "0-2 yrs" -> "0–2 years", "0 to 1 year" -> "0–1 year"
function formatExperience(text) {
  return text.replace(/(\d)\s*(?:-|to)\s*(\d)/i, "$1–$2").replace(/\byrs\b/i, "years");
}

function experienceClass(text) {
  const t = text.toLowerCase();
  if (t.includes("intern")) return "is-intern";
  if (t.includes("fresher")) return "is-fresher";
  return "is-years";
}

// "2026-11-22" -> "22 Nov"
function formatDate(isoDate) {
  const [y, m, d] = isoDate.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}
