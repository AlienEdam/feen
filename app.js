const $ = (s, r = document) => r.querySelector(s);
const main = $("#main");
const item = (id) => ITEMS.find((x) => x.id === id);

/* ---------- Memory: chosen city and saved list ---------- */
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem("feen-" + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem("feen-" + k, JSON.stringify(v)); } catch { /* still works, just not remembered */ } }
};
let city = store.get("city", "cairo");
if (city !== "all" && !CITIES[city]) city = "cairo";
const savedRaw = store.get("saved", []);
let saved = Array.isArray(savedRaw) ? savedRaw.filter(item) : [];
const setCity = (c) => { city = c; store.set("city", c); };

/* ---------- Dates ---------- */
const day = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
const today = () => { const n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate()); };
const upcoming = (e) => day(e.end || e.start) >= today();
const fmt = (d, o) => d.toLocaleDateString("en-GB", o);
const low = (t) => t[0].toLowerCase() + t.slice(1); // "Sunrise" reads as "sunrise" mid-sentence, "Fridays" keeps its capital
const long = (e) => {
  const o = { weekday: "short", day: "numeric", month: "long", year: "numeric" };
  return (e.status === "moon" ? "Around " : "") + fmt(day(e.start), o) + (e.end ? ` to ${fmt(day(e.end), o)}` : "");
};
const STATUS = { confirmed: "Date confirmed", moon: "Set by the moon, so it can move by a day or so", check: "Listed online. Check with the venue before you go" };

/* ---------- Finding things ---------- */
const inCity = (x, c = city) => c === "all" || x.city === c || x.city === "all";
const live = () => ITEMS.filter((x) => x.kind !== "events" || upcoming(x));
const of = (kind, c = city) => live().filter((x) => x.kind === kind && inCity(x, c))
  .sort((a, b) => (kind === "events" ? day(a.start) - day(b.start) : 0));
const cityName = (x) => (x.city === "all" ? "All over Egypt" : CITIES[x.city].name);
const where = (c) => (c === "all" ? "Egypt" : CITIES[c].name.replace(/^The /, "the "));

function km([a, b], [c, d]) {
  const r = Math.PI / 180, h = Math.sin((c - a) * r / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin((d - b) * r / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}
const mapsLink = (x) => "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(
  [x.name.replace(/^(Eat|Watch|Sail|Visit|Learn|Fly|Climb|Sleep|Snorkel) .*/, ""), x.where || x.facts?.Where, x.city === "all" ? "" : CITIES[x.city].name, "Egypt"].filter(Boolean).join(", "));

/* ---------- Pieces ---------- */
const src = (key, w) => `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(PHOTOS[key][0])}?width=${w}`;
const alt = (x) => (x.kind === "events" ? `Photo of the setting for ${x.name}` : `Photo: ${x.name}, ${cityName(x)}`);
const pic = (x, w = 960, eager) => x.photo
  ? `<div class="pic"><img src="${src(x.photo, w)}" ${w === 960 ? `srcset="${src(x.photo, 500)} 500w, ${src(x.photo, 960)} 960w" sizes="(max-width: 560px) 92vw, 45vw"` : ""} alt="${alt(x)}" ${eager ? `fetchpriority="high"` : `loading="lazy"`} decoding="async"></div>`
  : `<div class="pic word" aria-hidden="true"><span ${x.ar ? `lang="ar"` : ""}>${x.ar || x.name}</span></div>`;
const saveBtn = (x) => { const on = saved.includes(x.id); return `<button type="button" class="save" data-save="${x.id}" aria-pressed="${on}" aria-label="${on ? "Remove" : "Save"} ${x.name}">${on ? "Saved" : "Save"}</button>`; };
const link = (x) => `<a href="#/see/${x.id}">${x.name}</a>`;

const tile = (x) => `<li class="tile">${pic(x)}<h3>${link(x)}</h3><p>${x.line}</p>${saveBtn(x)}</li>`;
const row = (x, note) => `<li class="row">${pic(x, 500)}<div><p class="city">${note || cityName(x)}</p><h3>${link(x)}</h3><p>${x.line}</p>${saveBtn(x)}</div></li>`;

function eventRow(e) {
  const s = day(e.start), t = today(), on = s < t, now = s.getTime() === t.getTime();
  const big = on ? "Now" : now ? (/pm/.test(e.time || "") ? "Tonight" : "Today") : s.getDate();
  const small = on ? `until ${fmt(day(e.end), { day: "numeric", month: "short" })}` : now ? (e.time || "") : `${fmt(s, { weekday: "short" })}, ${fmt(s, { month: "short" })}`;
  return `<li class="ev"><div class="when" ${isNaN(big) ? `style="font-size:1.8rem"` : ""}>${big}<small>${e.status === "moon" && !on ? "around " : ""}${small}</small></div>
    <div><h3>${link(e)}</h3><p>${e.where}${e.city !== "all" && city === "all" ? `, ${cityName(e)}` : ""}${e.time && !now ? `, ${low(e.time)}` : ""}${e.cost ? `. ${e.cost}` : ""}</p></div>${saveBtn(e)}</li>`;
}

const gymRow = (g) => `<li class="gym"><div><h3>${g.name}</h3><p>${g.where}${city === "all" && !g.where.includes(cityName(g)) && g.city === "cairo" ? ", Cairo" : ""}</p></div>
  <div class="cost">${g.price ? `${g.price} EGP<small>${g.unit || "day pass"}</small>` : g.was ? `<small>Ask first. Was<br>${g.was} EGP, ${g.checked}</small>` : `<small>Ask for the<br>day price</small>`}</div>
  <div class="foot">${g.tags.length ? `<span>${g.tags.join(", ")}</span>` : ""}<a href="${mapsLink(g)}" target="_blank" rel="noopener">Open in Maps</a><a href="${g.src[1]}" target="_blank" rel="noopener">${g.src[0]}, ${g.checked}</a>${saveBtn(g)}</div></li>`;

const listOf = (kind, xs) => kind === "events" ? `<ul>${xs.map(eventRow).join("")}</ul>` : kind === "gyms" ? `<ul class="gyms">${xs.map(gymRow).join("")}</ul>` : `<ul>${xs.map((x) => row(x)).join("")}</ul>`;

/* ---------- Home: one sentence, then the whole page is that city ---------- */
let want = "places";
function home() {
  const opts = Object.entries(CITIES).map(([k, c]) => `<option value="${k}">${c.name}</option>`).join("");
  main.innerHTML = `<section class="hero"><img alt="" id="heropic">
      <form id="finder"><h1>I’m in <select id="hcity" aria-label="Where are you?">${opts}<option value="all">Egypt</option></select> and I want <select id="hwant" aria-label="What do you want?">${Object.entries(KINDS).map(([k, v]) => `<option value="${k}">${v.want}</option>`).join("")}</select></h1>
      <button class="btn">Show me where</button></form></section><div id="citypage"></div>`;
  $("#hcity").value = city;
  $("#hwant").value = want;
  const paint = () => { $("#heropic").src = src(city === "all" ? "giza" : CITIES[city].photo, 1280); $("#citypage").innerHTML = cityPage(); };
  $("#hcity").addEventListener("change", (e) => {
    setCity(e.target.value);
    const p = $("#heropic");
    p.style.opacity = 0;
    p.onload = p.onerror = () => { p.style.opacity = 1; };
    paint();
  });
  $("#hwant").addEventListener("change", (e) => { want = e.target.value; });
  $("#finder").addEventListener("submit", (e) => { e.preventDefault(); location.hash = "#/" + want; });
  paint();
}

function cityPage() {
  const n = where(city);
  const head = (t, k, l) => `<div class="head"><h2>${t}</h2><a href="#/${k}">${l}</a></div>`;
  const wall = (k, t, max, l) => {
    let xs = of(k);
    if (city === "all") xs = Object.keys(CITIES).map((c) => xs.find((x) => x.city === c)).filter(Boolean); // one from each region
    xs = xs.slice(0, max);
    return xs.length ? `<section class="band">${head(t, k, l)}<ul class="wall">${xs.map(tile).join("")}</ul></section>` : "";
  };
  const evs = of("events"), running = (e) => day(e.start) < today();
  const ev = [...evs.filter((e) => !running(e)).slice(0, 5), ...evs.filter(running).slice(0, 2)], gyms = of("gyms").slice(0, 3);
  return wall("places", `See ${n}`, 5, "All places")
    + (ev.length ? `<section class="band night">${head("Coming up", "events", "All events")}<ul>${ev.map(eventRow).join("")}</ul></section>` : "")
    + wall("activities", "Get out and do something", 3, "All activities")
    + wall("hotels", "Stay somewhere special", 3, "All hotels")
    + (gyms.length ? `<section class="band">${head("Train while you travel", "gyms", "All gyms")}<ul class="gyms">${gyms.map(gymRow).join("")}</ul></section>` : "");
}

/* ---------- Listing with filters and map ---------- */
const filter = { q: "", tag: "" };
function listing(kind) {
  want = kind;
  filter.q = filter.tag = "";
  main.innerHTML = `<div class="listing"><div class="tools"><h1>${KINDS[kind].title}</h1>
      <div class="fields"><label>Where<select id="lcity"><option value="all">All of Egypt</option>${Object.entries(CITIES).map(([k, c]) => `<option value="${k}">${c.name}</option>`).join("")}</select></label>
      <label>Search by name<input id="q" type="search" autocomplete="off"></label></div><div class="chips" id="chips" role="group" aria-label="Filter"></div></div>
    <div class="results" id="results" aria-live="polite"></div><div class="map" id="map" role="region" aria-label="Map of these listings"></div></div>`;
  $("#lcity").value = city;
  const draw = () => {
    const all = of(kind), tags = [...new Set(all.flatMap((x) => x.tags))];
    if (!tags.includes(filter.tag)) filter.tag = "";
    const q = filter.q.trim().toLowerCase();
    const xs = all.filter((x) => (!filter.tag || x.tags.includes(filter.tag)) && (!q || [x.name, x.ar, x.where, x.line, cityName(x)].join(" ").toLowerCase().includes(q)));
    $("#chips").innerHTML = tags.length > 1 ? ["", ...tags].map((t) => `<button type="button" data-tag="${t}" aria-pressed="${t === filter.tag}">${t || "All"}</button>`).join("") : "";
    $("#results").innerHTML = xs.length ? listOf(kind, xs) : all.length
      ? `<div class="empty"><h2>Nothing matches that</h2><p>Try another word, or clear the filters.</p><button type="button" class="btn" data-clear>Clear filters</button></div>`
      : `<div class="empty"><h2>No ${KINDS[kind].name.toLowerCase()} here yet</h2><p>We haven’t added any for ${where(city)}. See what’s listed in the rest of Egypt.</p><button type="button" class="btn" data-anywhere>Show all of Egypt</button></div>`;
    const placed = xs.filter((x) => x.at), pins = kind === "events" && placed.length < 3 ? [] : placed; // a map of one event out of many misleads
    $(".listing").classList.toggle("nomap", !pins.length);
    $("#map").hidden = !pins.length;
    $("#map").setAttribute("aria-label", `Map showing ${pins.length} of ${xs.length} listings. The same listings are in the list.`);
    drawMap(pins);
  };
  $("#lcity").addEventListener("change", (e) => { setCity(e.target.value); draw(); });
  $("#q").addEventListener("input", (e) => { filter.q = e.target.value; draw(); });
  $(".listing").addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if ("tag" in b.dataset) { filter.tag = b.dataset.tag; draw(); $(`[data-tag="${filter.tag}"]`)?.focus(); }
    if ("clear" in b.dataset) { filter.q = filter.tag = $("#q").value = ""; draw(); $("#q").focus(); }
    if ("anywhere" in b.dataset) { setCity("all"); $("#lcity").value = "all"; draw(); $("#lcity").focus(); }
  });
  draw();
}

let map, pinLayer;
function drawMap(xs) {
  const el = $("#map");
  if (!el || !xs.length) return;
  if (!window.L) { el.innerHTML = `<p style="padding:1.5rem">The map couldn’t load. Each listing still has its own map link.</p>`; return; }
  if (!map || map.getContainer() !== el) {
    map?.remove();
    map = L.map(el, { scrollWheelZoom: false });
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 18, attribution: `© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>` }).addTo(map);
    pinLayer = L.layerGroup().addTo(map);
  }
  map.invalidateSize();
  pinLayer.clearLayers();
  const icon = L.divIcon({ className: "", html: `<div class="pin" style="width:24px;height:24px"></div>`, iconSize: [24, 24], iconAnchor: [12, 28], popupAnchor: [0, -26] });
  xs.forEach((x) => L.marker(x.at, { icon, title: x.name, alt: x.name }).bindPopup(link(x)).addTo(pinLayer));
  map.fitBounds(xs.map((x) => x.at), { padding: [45, 45], maxZoom: 14, animate: false });
}

/* ---------- One listing ---------- */
function detail(x) {
  const facts = { ...(x.start ? { When: long(x) + (x.time ? `, ${low(x.time)}` : ""), Venue: x.where, "How sure is the date?": STATUS[x.status] } : {}), ...(x.cost ? { Cost: x.cost } : {}), ...(x.where && !x.start ? { Where: x.where } : {}), ...x.facts };
  if (x.src) facts.Source = `<a href="${x.src[1]}" target="_blank" rel="noopener">${x.src[0]}</a>${x.checked ? `, read ${x.checked}` : ""}`;
  const near = x.at ? live().filter((y) => y.at && y.id !== x.id).map((y) => [y, km(x.at, y.at)]).filter(([, d]) => d < 40).sort((a, b) => a[1] - b[1]).slice(0, 4) : [];
  const out = x.link || (x.kind === "hotels" ? ["Check rooms on Booking.com", "https://www.booking.com/searchresults.html?ss=" + encodeURIComponent(`${x.name}, ${cityName(x)}`)] : null);
  main.innerHTML = `<article class="detail"><div class="cover">${pic(x.photo || x.ar || x.city === "all" ? x : { ...x, ar: CITIES[x.city].ar }, 1280, true)}</div>
    <div class="body"><div><p><a href="#/${x.kind}">${KINDS[x.kind].name}</a> in ${x.city === "all" ? "Egypt" : where(x.city)}</p><h1>${x.name}</h1>
      <p class="line">${x.line || ""}</p><p class="about">${x.about || ""}</p>
      <div class="acts">${x.city === "all" ? "" : `<a class="btn" href="${mapsLink(x)}" target="_blank" rel="noopener">Open in Google Maps</a>`}${out ? `<a class="btn light" href="${out[1]}" target="_blank" rel="noopener">${out[0]}</a>` : ""}${saveBtn(x)}</div></div>
      <dl class="facts">${Object.entries(facts).map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("")}</dl></div>
    ${near.length ? `<section class="band near"><div class="head"><h2>Close by</h2></div><ul>${near.map(([y, d]) => row(y, `${KINDS[y.kind].name}, ${d < 0.3 ? "right here" : `about ${d < 10 ? d.toFixed(1) : Math.round(d)} km away`}`)).join("")}</ul></section>` : ""}</article>`;
}

/* ---------- Saved, credits ---------- */
function savedView() {
  const xs = saved.map(item);
  if (!xs.length) {
    main.innerHTML = `<div class="listing nomap"><div class="empty"><h1>Nothing saved yet</h1><p style="margin-top:1rem">Press Save on anything you like and it will wait for you here, on this device.</p><a class="btn" href="#/places">Find a place</a></div></div>`;
    return;
  }
  main.innerHTML = `<div class="listing"><div class="tools"><h1>Your saved list</h1></div><div class="results">${Object.keys(KINDS).map((k) => { const s = xs.filter((x) => x.kind === k); return s.length ? `<section style="margin-bottom:2.5rem"><h2 style="margin-bottom:1rem">${KINDS[k].name}</h2>${listOf(k, s)}</section>` : ""; }).join("")}</div><div class="map" id="map" role="region" aria-label="Map of these listings"></div></div>`;
  const pins = xs.filter((x) => x.at);
  if (pins.length) drawMap(pins);
  else { $("#map").remove(); $(".listing").classList.add("nomap"); }
}

function credits() {
  main.innerHTML = `<div class="credits"><h1>Photo credits</h1><p style="margin-top:1rem">All photos come from Wikimedia Commons and are shown under their open licences.</p><ul>${Object.values(PHOTOS).map(([f, by, l]) => `<li><a href="https://commons.wikimedia.org/wiki/File:${encodeURIComponent(f)}" target="_blank" rel="noopener"><bdi>${f}</bdi></a> by ${by}, ${l}</li>`).join("")}</ul></div>`;
}

/* ---------- Saving ---------- */
let toastTimer;
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-save]");
  if (!b) return;
  const x = item(b.dataset.save), on = !saved.includes(x.id);
  saved = on ? [...saved, x.id] : saved.filter((i) => i !== x.id);
  store.set("saved", saved);
  document.querySelectorAll(`[data-save="${x.id}"]`).forEach((n) => { n.outerHTML = saveBtn(x); });
  $("#count").textContent = saved.length;
  if (location.hash === "#/saved") { savedView(); main.focus({ preventScroll: true }); } else $(`[data-save="${x.id}"]`)?.focus({ preventScroll: true });
  const t = $("#toast");
  t.textContent = on ? `${x.name} saved` : `${x.name} removed`;
  t.classList.add("on");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("on"), 2000);
});

/* ---------- Router ---------- */
$("#nav").innerHTML = Object.entries(KINDS).map(([k, v]) => `<a href="#/${k}" data-nav="${k}">${v.name}</a>`).join("");
$("#count").textContent = saved.length;
function route(first) {
  const [, view = "", id] = location.hash.split("/"), x = view === "see" && item(id);
  if (KINDS[view]) listing(view);
  else if (x) detail(x);
  else if (view === "saved") savedView();
  else if (view === "credits") credits();
  else home();
  const cur = x ? x.kind : view;
  document.querySelectorAll("[data-nav]").forEach((a) => a.dataset.nav === cur ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"));
  document.title = `${x ? x.name : KINDS[view]?.title || { saved: "Saved", credits: "Photo credits" }[view] || "Where to go in Egypt"} | Feen`;
  if (first !== true) { scrollTo(0, 0); main.focus({ preventScroll: true }); }
}
$(".skip").addEventListener("click", (e) => { e.preventDefault(); main.focus(); });
addEventListener("hashchange", route);
route(true);
