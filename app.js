import { createNetwork, distanceMeters, planRoute } from "./metro.js";
import { translations, icon } from "./locale.js?v=11";
import { amapLink, amapSearchLink, cities, cityPlaces, findLocal, geocodePlaces, mergePlaceResults, nearbyMetro, otherCityHighlights, placeName } from "./places.js";
import { MetroMap } from "./map.js?v=11";
import { amapPlaceAt, findAmapMatches, parseAmapLink, parseAmapPosition } from "./amap-import.js";
import { addSavedList, isSavedBackup, mergeSaved, placeLists, restoreSaved, savedPlaces, setPlaceLists } from "./saved.js";

const storeKey = "metro-trip-china:v1";
const savedStoreKey = "metro-trip-china:saved:v1";
const offline = document.documentElement.hasAttribute("data-offline");
const $ = selector => document.querySelector(selector);
const make = (tag, className = "", content) => {
  const node = document.createElement(tag);
  node.className = className;
  if (content !== undefined) node.textContent = content;
  return node;
};
const pictogram = name => {
  const node = make("span");
  node.innerHTML = icon(name);
  return node;
};

function readStorage(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
}

const defaults = readStorage(storeKey) ?? {};
const storedLibrary = readStorage(savedStoreKey);
const networks = new Map();
const suggestions = { from: [], to: [] };
const selected = { from: null, to: null };
const fields = {
  from: { input: $("#start"), list: $("#from-options") },
  to: { input: $("#destination"), list: $("#to-options") },
};
let lang = defaults.language === "en" ? "en" : "th";
let t = translations[lang];
let cityKey = Object.hasOwn(cities, defaults.city) ? defaults.city : "nanjing";
const library = restoreSaved(storedLibrary ?? defaults.library, defaults.saved);
let activeSavedList = "all";
let dialogPlace;
let network;
let places = [];
let exploreCategory = "all";
let exploreExpanded = "";
let exploreResults = [];
const explorePageSize = 18;
let exploreLimit = explorePageSize;
let exploreSearch;
let exploreSearchTimer;
let route;
let exampleRoute = false;
let status;
let statusError = false;
let cityRequest = 0;
let searchPane = null;
let activeOption = -1;
let pendingSearch;
let searchTimeout;
let bannerTimeout;
let feedback;
let feedbackError = false;
let amapImportRun;
let amapImportLink;
const map = new MetroMap("map", popup, { tiles: !offline });

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

function persist() {
  return writeStorage(storeKey, { ...readStorage(storeKey), language: lang, city: cityKey });
}

function setLabel(node, label) {
  node.title = label;
  node.setAttribute("aria-label", label);
}

function updateStatus(message, error = false) {
  status = message;
  statusError = error;
  renderStatus();
}

function announcePlaceAction(message, error = false) {
  clearTimeout(bannerTimeout);
  feedback = message;
  feedbackError = error;
  renderStatus();
  bannerTimeout = setTimeout(() => {
    feedback = "";
    renderStatus();
  }, error ? 6500 : 3200);
}

function renderStatus() {
  const node = $("#route-status");
  node.textContent = t[feedback || status] ?? "";
  node.classList.toggle("error", feedback ? feedbackError : statusError);
  $("#place-feedback").textContent = t[feedback] ?? "";
}

function localize() {
  document.documentElement.lang = lang;
  map.setLanguage(lang);
  document.querySelectorAll("[data-t]").forEach(node => { node.textContent = t[node.dataset.t]; });
  document.querySelectorAll("[data-language]").forEach(button => {
    button.setAttribute("aria-pressed", String(button.dataset.language === lang));
  });
  $("#city-picker").setAttribute("aria-label", t.cities);
  $("#amap-import-url").placeholder = t.amapLinkLabel;
  $(".planner").setAttribute("aria-label", t.plannerLabel);
  $("#planner-tabs").setAttribute("aria-label", t.views);
  $("#mobile-dock").setAttribute("aria-label", t.views);
  $("#route-result").setAttribute("aria-label", t.route);
  $("#map-section").setAttribute("aria-label", t.map);
  setLabel($("#swap"), t.swap);
  setLabel($("#fit-map"), t.mapFocus);
  setLabel($("#zoom-in"), t.zoomIn);
  setLabel($("#zoom-out"), t.zoomOut);
  for (const side of Object.keys(fields)) {
    fields[side].input.placeholder = t.placeholder;
    fields[side].list.setAttribute("aria-label", t.suggestion);
    if (selected[side]) fields[side].input.value = placeName(selected[side], lang);
  }
  renderPicker();
  renderExploreFilters();
  renderExplore();
  renderSaved();
  renderFields();
  renderStatus();
  renderRoute();
  map.showRoute(route, selected.from, selected.to, false);
  refreshSavedMarkers();
}

function selectView(view, scroll = true, focusPlace) {
  const previous = document.body.dataset.view;
  closeSuggestions();
  document.body.dataset.view = view;
  for (const button of document.querySelectorAll("[data-view-target]")) {
    button.setAttribute("aria-pressed", String(button.dataset.viewTarget === view));
  }
  if (scroll) {
    window.scrollTo(0, 0);
    $(".planner").scrollTop = 0;
  }
  const exploring = view === "explore" || (view === "map" && map.isExploring);
  map.setExploreMode(exploring);
  if (view === "explore") renderExplore(true);
  else if (!exploring) map.showExplore([]);
  if (view === "route" && previous !== "route") map.fit();
  if (view === "map") requestAnimationFrame(() => {
    map.reveal();
    if (focusPlace) map.focusPlace(focusPlace);
    else if (previous === "explore") map.fitPlaces(exploreResults);
  });
}

async function loadNetwork(key) {
  const contents = $(`#metro-data-${key}`);
  if (contents) return JSON.parse(contents.textContent);
  const response = await fetch(`./data/${key}.json`);
  if (!response.ok) throw new Error("Metro data response was not successful");
  return response.json();
}

async function loadPlaceIndex(key) {
  const contents = $(`#place-index-${key}`);
  if (contents) return JSON.parse(contents.textContent).places;
  const response = await fetch(`./data/${key}-places.json`);
  if (!response.ok) throw new Error("Place index response was not successful");
  return (await response.json()).places;
}

function loadCityData(key) {
  if (!networks.has(key)) {
    const ready = Promise.all([loadNetwork(key), loadPlaceIndex(key).catch(() => [])]).then(([data, index]) => {
      const cityNetwork = createNetwork(data);
      return { network: cityNetwork, places: cityPlaces(key, cityNetwork, index).all };
    }).catch(error => {
      networks.delete(key);
      throw error;
    });
    networks.set(key, ready);
  }
  return networks.get(key);
}

function renderPicker() {
  const previous = document.activeElement?.dataset.city;
  $("#city-picker").replaceChildren(...Object.entries(cities).map(([key, value]) => {
    const button = make("button");
    const chinese = make("span", "city-chinese", value.zh);
    chinese.lang = "zh-Hans";
    button.append(make("span", "city-name", value[lang]), chinese);
    button.type = "button";
    button.dataset.city = key;
    button.setAttribute("aria-pressed", String(cityKey === key));
    button.addEventListener("click", () => chooseCity(key));
    return button;
  }));
  if (previous) $(`[data-city="${previous}"]`)?.focus();
  const city = cities[cityKey];
  $("#map-city").replaceChildren(make("strong", "", city[lang]));
}

async function chooseCity(key, preset) {
  if (key === cityKey && network && !preset) return;
  ++cityRequest;
  const request = cityRequest;
  cityKey = key;
  network = null;
  places = [];
  exploreExpanded = "";
  resetExploreSearch();
  $("#explore-search").value = "";
  route = null;
  exampleRoute = !preset;
  closeSuggestions();
  fillField("from", null);
  fillField("to", null);
  renderPicker();
  renderExplore();
  map.showExplore([]);
  persist();
  renderFields();
  renderRoute();
  updateStatus("loading");
  try {
    const data = await loadCityData(key);
    if (request !== cityRequest) return;
    ({ network, places } = data);
    map.showNetwork(cities[key], network, places);
    const [first, second] = cities[key].example.map(index => places.find(place => place.id === `${key}-place-${index}`));
    fillField("from", preset ? null : first);
    fillField("to", preset ? null : second);
    if (preset) fillField(preset.side, preset.place);
    renderFields();
    refreshSavedMarkers();
    calculateRoute(true);
    renderExplore(true);
  } catch {
    if (request === cityRequest) {
      updateStatus("loadError", true);
      renderExplore();
    }
  }
}

function fillField(side, place) {
  const known = place && places.find(item => item.id === place.id);
  const current = known && place.amapUrl ? { ...known, amapId: place.amapId, amapUrl: place.amapUrl } : known ?? place;
  selected[side] = current ?? null;
  fields[side].input.value = current ? placeName(current, lang) : "";
}

function usePlace(side, place) {
  exampleRoute = false;
  closeSuggestions();
  if (document.body.dataset.view !== "route") selectView("route");
  if (place.city && place.city !== cityKey && Object.hasOwn(cities, place.city)) {
    chooseCity(place.city, { side, place });
    return;
  }
  fillField(side, place);
  calculateRoute(true);
  if (!selected.from || !selected.to) fields[side === "from" ? "to" : "from"].input.focus();
}

function useDiscoveredPlace(side, place) {
  if (exampleRoute) {
    fillField("from", null);
    fillField("to", null);
  }
  usePlace(side, place);
  const needsOrigin = side === "to" && !selected.from;
  if (needsOrigin || !selected.to) {
    updateStatus(needsOrigin ? "pickOrigin" : "pickDestination");
    return;
  }
  const result = $("#route-result");
  if (result.childElementCount) {
    result.focus({ preventScroll: true });
    result.scrollIntoView({ block: "start" });
  }
}

function closeSuggestions() {
  pendingSearch?.abort();
  pendingSearch = null;
  clearTimeout(searchTimeout);
  searchPane = null;
  activeOption = -1;
  for (const field of Object.values(fields)) {
    field.list.hidden = true;
    field.input.setAttribute("aria-expanded", "false");
    field.input.removeAttribute("aria-activedescendant");
  }
}

function renderSuggestions(side, items, note = "", offerSearch = true) {
  const { input, list } = fields[side];
  list.replaceChildren();
  suggestions[side] = [];
  activeOption = -1;
  input.removeAttribute("aria-activedescendant");
  const add = (name, detail, action) => {
    const index = suggestions[side].length;
    const entry = make("div", "suggestion");
    entry.id = `${side}-choice-${index}`;
    entry.setAttribute("role", "option");
    entry.setAttribute("aria-selected", "false");
    const text = make("span", "", name);
    if (detail) text.append(make("small", "", detail));
    entry.append(text);
    entry.addEventListener("pointerdown", event => event.preventDefault());
    entry.addEventListener("click", action);
    list.append(entry);
    suggestions[side].push({ entry, action });
  };
  for (const place of items) {
    const title = placeName(place, lang);
    const chinese = place.zh !== title ? place.zh : "";
    const otherCity = place.city && place.city !== cityKey ? cities[place.city]?.[lang] : "";
    add(title, [chinese, otherCity, place.area || (place.kind === "station" ? t.station : place.category && t[place.category] || t.place)].filter(Boolean).join(" · "), () => usePlace(side, place));
  }
  if (note) {
    const message = make("div", "search-note", t[note]);
    message.setAttribute("aria-hidden", "true");
    list.append(message);
  }
  $("#search-announcement").textContent = t[note] ?? "";
  const value = input.value.trim();
  if (!selected[side] && value.length >= 2) {
    if (!offline && offerSearch) add(t.searchMore, "", () => searchChina(side, value, items));
    add(t.searchAmap, "", () => {
      window.open(amapSearchLink(value, cities[cityKey]), "_blank", "noopener");
      closeSuggestions();
    });
  }
  list.hidden = !list.childElementCount;
  input.setAttribute("aria-expanded", String(!list.hidden));
}

function showLocal(side) {
  closeSuggestions();
  searchPane = side;
  const query = selected[side] ? "" : fields[side].input.value;
  const localPins = savedPlaces(library).filter(place => place.city === cityKey);
  const knownIds = new Set(places.map(place => place.id));
  const unique = [...places, ...localPins.filter(place => !knownIds.has(place.id))];
  const matches = findLocal(unique, query);
  const known = matches.length ? matches : otherCityHighlights(cityKey, query);
  renderSuggestions(side, known, offline && query && !known.length ? "offlineNoMatches" : "", !selected[side]);
  if (!offline && network && !known.length && query.trim().length >= 2) {
    searchTimeout = setTimeout(() => searchChina(side, query.trim()), 650);
  }
}

async function searchChina(side, query, local = []) {
  pendingSearch?.abort();
  clearTimeout(searchTimeout);
  const controller = new AbortController();
  pendingSearch = controller;
  searchPane = side;
  renderSuggestions(side, local, "searching", false);
  searchTimeout = setTimeout(() => controller.abort("timeout"), 9000);
  try {
    const results = await geocodePlaces(query, cities[cityKey], controller.signal);
    if (pendingSearch === controller && searchPane === side && fields[side].input.value.trim() === query) {
      const matches = mergePlaceResults(local, results).slice(0, 14);
      renderSuggestions(side, matches, matches.length ? "" : "noMatches", false);
    }
  } catch {
    if (pendingSearch === controller && searchPane === side) renderSuggestions(side, local, "searchError");
  } finally {
    if (pendingSearch === controller) clearTimeout(searchTimeout);
  }
}

function handleKeys(event, side) {
  const { input, list } = fields[side];
  if (event.key === "Escape") {
    closeSuggestions();
    return;
  }
  if (event.key === "Tab") {
    closeSuggestions();
    return;
  }
  if (event.key === "ArrowDown" && list.hidden) showLocal(side);
  if (list.hidden) return;
  const options = suggestions[side];
  if (event.key === "ArrowDown" || event.key === "ArrowUp") {
    event.preventDefault();
    if (!options.length) return;
    const change = event.key === "ArrowDown" ? 1 : -1;
    activeOption = (activeOption < 0 && change < 0 ? options.length - 1 : activeOption + change + options.length) % options.length;
    options.forEach(({ entry }, index) => entry.setAttribute("aria-selected", String(index === activeOption)));
    const current = options[activeOption].entry;
    input.setAttribute("aria-activedescendant", current.id);
    current.scrollIntoView({ block: "nearest" });
  }
  if (event.key === "Enter" && (activeOption >= 0 || !selected[side])) {
    event.preventDefault();
    if (options[activeOption]) options[activeOption].action();
    else if (options[0]) options[0].action();
  }
}

function isSaved(place) {
  return placeLists(library, place.id).length > 0;
}

function listName(list) {
  return list.name || t[list.id];
}

function updateLibrary(message) {
  const persisted = writeStorage(savedStoreKey, library);
  renderFields();
  renderSaved();
  for (const button of $("#explore-list").querySelectorAll("[data-explore-save]")) {
    const place = exploreResults.find(item => item.id === button.dataset.exploreSave);
    const saved = isSaved(place);
    button.lastChild.textContent = saved ? t.editSaved : t.pin;
    button.classList.toggle("is-saved", saved);
  }
  refreshSavedMarkers();
  const statusKey = persisted ? message : "localStorageError";
  $("#saved-status").textContent = t[statusKey];
  announcePlaceAction(statusKey, !persisted);
}

function showSaveDialog(place = null) {
  closeSuggestions();
  dialogPlace = place;
  const previous = place ? placeLists(library, place.id) : [];
  $("#save-heading").textContent = place ? (previous.length ? t.editSaved : t.pin) : t.createList;
  const names = $("#save-place-name");
  names.hidden = !place;
  names.textContent = place ? placeName(place, lang) : "";
  if (place?.zh && place.zh !== names.textContent) {
    const original = make("small", "", place.zh);
    original.lang = "zh-Hans";
    names.append(original);
  }
  $("#save-choices").hidden = !place;
  $("#inline-new-list").hidden = !place;
  $("#inline-new-list").setAttribute("aria-expanded", "false");
  $("#new-list-field").hidden = !!place;
  const nameInput = $("#new-list-name");
  nameInput.value = "";
  nameInput.required = !place;
  $("#save-list-choices").replaceChildren(...library.lists.map(list => {
    const label = make("label", "save-list-choice");
    const checkbox = make("input");
    checkbox.type = "checkbox";
    checkbox.value = list.id;
    checkbox.checked = previous.length ? previous.includes(list.id) : list.id === "starred";
    label.append(checkbox, make("span", "", listName(list)));
    return label;
  }));
  $("#save-dialog").showModal();
  if (!place) nameInput.focus();
}

function renderFields() {
  for (const side of Object.keys(fields)) {
    const place = selected[side];
    const button = $(`[data-pin="${side}"]`);
    const chinese = $(`[data-name-copy="${side}"]`);
    const pinned = !!place && isSaved(place);
    button.hidden = !place;
    button.dataset.saved = String(pinned);
    setLabel(button, pinned ? t.editSaved : t.pin);
    chinese.hidden = !place?.zh;
    chinese.firstElementChild.textContent = place?.zh ?? "";
    setLabel(chinese, place?.zh ? `${t.copy} ${place.zh}` : t.copy);
  }
}

function refreshSavedMarkers() {
  map.showSaved(savedPlaces(library, activeSavedList));
}

function action(label, effect, glyph, className = "text-button") {
  const button = make("button", className);
  button.type = "button";
  if (glyph) button.append(pictogram(glyph));
  if (className.includes("icon-button")) setLabel(button, label);
  else button.append(document.createTextNode(label));
  button.addEventListener("click", effect);
  return button;
}

function amapButton(label, from, to, mode, small = false) {
  const link = make("a", small ? "icon-button copy-control" : "text-button amap-action");
  link.href = amapLink(from, to, mode);
  link.rel = "external";
  link.append(pictogram("map"));
  if (small) setLabel(link, label);
  else link.append(document.createTextNode(label));
  return link;
}

function amapOriginal(url) {
  const link = make("a", "text-button amap-original", t.amapOriginal);
  link.href = url;
  link.target = "_blank";
  link.rel = "noopener";
  return link;
}

function renderAmapImport(matches, status) {
  $("#amap-import-status").textContent = t[status] ?? "";
  $("#amap-import-status").classList.toggle("error", status === "amapBadLink" || status === "amapBadPosition");
  $("#amap-import-results").replaceChildren(...matches.map(place => {
    const item = make("li", "amap-import-result");
    const name = placeName(place, lang);
    item.append(make("strong", "", name));
    if (place.zh && place.zh !== name) {
      const chinese = make("small", "", place.zh);
      chinese.lang = "zh-Hans";
      item.append(chinese);
    }
    const area = [place.city && cities[place.city][lang], place.area].filter(Boolean).join(" · ");
    if (area) item.append(make("small", "", area));
    const actions = make("div", "amap-result-actions");
    for (const [side, label] of [["to", t.useTo], ["from", t.useFrom]]) {
      actions.append(action(label, () => {
        $("#amap-import-dialog").close();
        useDiscoveredPlace(side, place);
      }));
    }
    actions.append(action(isSaved(place) ? t.editSaved : t.pin, () => {
      $("#amap-import-dialog").close();
      showSaveDialog(place);
    }, "bookmark"));
    item.append(actions);
    return item;
  }));
}

function resetAmapImport() {
  amapImportRun?.abort();
  amapImportRun = null;
  amapImportLink = null;
  $("#submit-amap-import").disabled = false;
  $("#amap-import-manual").hidden = true;
  $("#amap-import-source").hidden = true;
  $("#amap-import-position").value = "";
  renderAmapImport([], "");
}

function showAmapImport(value = "") {
  resetAmapImport();
  const dialog = $("#amap-import-dialog");
  const textBox = $("#amap-import-url");
  textBox.value = value;
  if (!dialog.open) dialog.showModal();
  textBox.focus();
  if (value) {
    textBox.setSelectionRange(0, 0);
    textBox.scrollTop = 0;
    resolveAmapImport();
  }
}

function openAmapImportFromHash() {
  const link = new URLSearchParams(location.hash.slice(1)).get("amap");
  if (link && parseAmapLink(link)) showAmapImport(link);
}

async function resolveAmapImport() {
  resetAmapImport();
  const link = parseAmapLink($("#amap-import-url").value);
  if (!link) {
    renderAmapImport([], "amapBadLink");
    return;
  }
  amapImportLink = link;
  const original = $("#amap-import-source");
  original.href = link.url;
  original.hidden = false;
  if (link.point) {
    renderAmapImport([amapPlaceAt(link, link.point, t.amapUnnamed)], "amapChoose");
    return;
  }
  if (link.short) {
    renderAmapImport([], "amapShortLink");
    $("#amap-import-manual").hidden = false;
    return;
  }
  const controller = new AbortController();
  amapImportRun = controller;
  $("#submit-amap-import").disabled = true;
  renderAmapImport([], "amapLooking");
  const orderedCities = [cityKey, ...Object.keys(cities).filter(key => key !== cityKey)];
  const catalogs = await Promise.all(orderedCities.map(key => loadCityData(key).then(data => data.places, () => [])));
  if (controller.signal.aborted) return;
  let matches = findAmapMatches(link, [...catalogs.flat(), ...savedPlaces(library)]);
  if (!matches.length && link.name && !offline) {
    const timeout = setTimeout(() => controller.abort("timeout"), 8000);
    try {
      const results = await geocodePlaces(link.name, cities[orderedCities[0]], controller.signal);
      matches = findAmapMatches(link, results.map(place => ({
        ...place, city: amapPlaceAt(link, place, t.amapUnnamed).city,
      })));
    } catch {
      matches = [];
    } finally {
      clearTimeout(timeout);
    }
  }
  if (amapImportRun !== controller) return;
  $("#submit-amap-import").disabled = false;
  $("#amap-import-manual").hidden = Boolean(matches.length);
  renderAmapImport(matches, matches.length > 1 ? "amapMultiple" : matches.length ? "amapChoose" : "amapNotFound");
}

function applyAmapPosition() {
  const point = parseAmapPosition($("#amap-import-position").value);
  if (!point || !amapImportLink) {
    renderAmapImport([], "amapBadPosition");
    return;
  }
  renderAmapImport([amapPlaceAt(amapImportLink, point, t.amapUnnamed)], "amapChoose");
  $("#amap-import-manual").hidden = true;
}

async function copyChinese(value, event) {
  try {
    if (!navigator.clipboard?.writeText) throw new Error("Clipboard is unavailable");
    await navigator.clipboard.writeText(value);
  } catch {
    const control = make("textarea");
    control.value = value;
    control.style.position = "fixed";
    control.style.opacity = "0";
    document.body.append(control);
    control.select();
    const copied = document.execCommand("copy");
    control.remove();
    event?.target.closest("button")?.focus();
    if (!copied) {
      announcePlaceAction("copyError", true);
      return;
    }
  }
  announcePlaceAction("copied");
}

function copyButton(value) {
  return action(t.copy, event => copyChinese(value, event), "copy", "icon-button copy-control");
}

function renderExploreFilters() {
  const filters = $("#explore-filters");
  filters.setAttribute("aria-label", t.exploreCategories);
  filters.replaceChildren(...["all", "sight", "stay", "food", "shop"].map(category => {
    const button = action(t[category === "all" ? "allPlaces" : category], () => {
      exploreCategory = category;
      exploreLimit = explorePageSize;
      renderExplore(true);
    }, null, "explore-filter");
    button.dataset.category = category;
    return button;
  }));
}

function resetExploreSearch() {
  clearTimeout(exploreSearchTimer);
  exploreSearch?.controller.abort();
  exploreSearch = undefined;
  exploreLimit = explorePageSize;
}

async function searchExplore() {
  clearTimeout(exploreSearchTimer);
  const query = $("#explore-search").value.trim();
  if (offline || !network || query.length < 2 || exploreSearch?.state === "searching") return;
  const city = cityKey;
  const controller = new AbortController();
  const request = { controller, results: [], state: "searching" };
  exploreSearch = request;
  renderExplore();
  const timeout = setTimeout(() => controller.abort(), 9000);
  try {
    const results = await geocodePlaces(query, cities[city], controller.signal, true);
    request.results = results.map(place => ({ ...place, city }));
    request.state = "done";
  } catch {
    request.state = "searchError";
  } finally {
    clearTimeout(timeout);
  }
  if (exploreSearch === request) renderExplore(true);
}

function renderExplore(fit = false) {
  $("#explore-title").textContent = t.exploreTitle(cities[cityKey][lang]);
  const search = $("#explore-search");
  search.placeholder = t.exploreSearch;
  const query = search.value.trim();
  const inCategory = place => place.category && (exploreCategory === "all" || place.category === exploreCategory);
  const catalog = places.filter(inCategory);
  const local = query ? findLocal(catalog, query, catalog.length) : catalog;
  const matches = mergePlaceResults(local, exploreSearch?.results.filter(inCategory) ?? []);
  exploreResults = matches.slice(0, exploreLimit);
  for (const button of $("#explore-filters").children) {
    button.setAttribute("aria-pressed", String(button.dataset.category === exploreCategory));
  }
  const note = exploreSearch?.state;
  $("#explore-count").textContent = !network ? t[status === "loadError" ? "loadError" : "loading"]
    : note === "searching" || (!matches.length && note === "searchError") ? t[note]
    : matches.length ? t.placeCount(exploreResults.length, matches.length) : t.exploreEmpty;
  $("#explore-list").replaceChildren(...exploreResults.map(exploreItem));
  $("#explore-more").hidden = matches.length <= exploreResults.length;
  const showSearch = Boolean(network && query.length >= 2);
  $("#explore-search-actions").hidden = !showSearch;
  $("#explore-online").hidden = !showSearch || offline || note === "done";
  $("#explore-online").disabled = note === "searching";
  const amap = $("#explore-amap");
  amap.hidden = !showSearch;
  if (showSearch) amap.href = amapSearchLink(query, cities[cityKey]);
  const otherCities = showSearch && !local.length
    ? [...new Set(otherCityHighlights(cityKey, query).filter(inCategory).map(place => place.city))] : [];
  $("#explore-other-cities").replaceChildren(...otherCities.map(key => action(t.lookInCity(cities[key][lang]), async () => {
    await chooseCity(key);
    if (cityKey !== key || search.value) return;
    search.value = query;
    renderExplore(true);
  })));
  if (map.isExploring) {
    map.showExplore(exploreResults);
    if (fit) map.fitPlaces(exploreResults);
  }
}

function exploreItem(place) {
  const item = make("li", "explore-item");
  const heading = make("h3");
  const title = make("button", "explore-item-title");
  title.type = "button";
  title.dataset.explorePlace = place.id;
  const label = make("span", "explore-item-name");
  const name = placeName(place, lang);
  label.append(make("span", "", name));
  if (place.zh && place.zh !== name) {
    const chinese = make("small", "", place.zh);
    chinese.lang = "zh-Hans";
    label.append(chinese);
  }
  const category = pictogram(place.category);
  category.className = `place-category ${place.category}`;
  category.title = t[place.category];
  title.append(category, label, make("span", "explore-chevron"));
  heading.append(title);
  item.append(heading);

  const access = nearbyMetro(network, place);
  const details = make("div", "explore-details");
  details.id = `detail-${place.id}`;
  if (access && (access.meters < 2600 || access.recommended)) {
    const badges = make("span", "explore-metro-lines");
    for (const line of access.lines) {
      const badge = make("span", "explore-line", t.line(line.label));
      badge.style.setProperty("--route-color", line.color);
      badges.append(badge);
    }
    const station = make("span", "explore-station-name");
    station.append(make("span", "visually-hidden", `${access.recommended ? t.recommendedMetro : t.nearMetro} `),
      document.createTextNode(stopLabel(access.stop)));
    const row = make("div", "explore-metro");
    row.append(pictogram("train"), station, badges);
    item.append(row);
    const accessNote = make("p", "explore-access-note", t.straightDistance(metric(access.meters)));
    if (place.exit?.label && access.stop.zh === place.exit.station) {
      accessNote.prepend(document.createTextNode(`${t.exit(place.exit.label)} · `));
    }
    const stationChinese = make("span", "explore-station-chinese", access.stop.zh);
    stationChinese.lang = "zh-Hans";
    accessNote.append(stationChinese);
    details.append(accessNote);
  }
  if (place.note) details.append(make("p", "", place.note[lang]));
  if (place.area) details.append(make("p", "explore-access-note", place.area));
  const directions = action(t.routeTo, () => useDiscoveredPlace("to", place), "route", "primary-button");
  const actions = make("div", "explore-actions");
  const saved = isSaved(place);
  const bookmark = action(saved ? t.editSaved : t.pin, () => showSaveDialog(place), "bookmark");
  bookmark.dataset.exploreSave = place.id;
  bookmark.classList.toggle("is-saved", saved);
  bookmark.setAttribute("aria-haspopup", "dialog");
  actions.append(action(t.useFrom, () => useDiscoveredPlace("from", place)), bookmark, action(t.mapLink, () => {
    if (matchMedia("(max-width: 760px)").matches) selectView("map", true, place);
    else map.focusPlace(place);
  }, "map"));
  if (place.zh) actions.append(copyButton(place.zh));
  details.append(directions, actions);
  if (place.source) {
    const source = make("a", "explore-source", t.detailsSource);
    source.href = place.source;
    source.target = "_blank";
    source.rel = "noopener";
    details.append(source);
  }
  details.hidden = exploreExpanded !== place.id;
  title.setAttribute("aria-expanded", String(!details.hidden));
  title.setAttribute("aria-controls", details.id);
  title.addEventListener("click", () => {
    const current = $("#explore-list [aria-expanded='true']");
    if (current && current !== title) {
      current.setAttribute("aria-expanded", "false");
      document.getElementById(current.getAttribute("aria-controls")).hidden = true;
    }
    details.hidden = !details.hidden;
    exploreExpanded = details.hidden ? "" : place.id;
    title.setAttribute("aria-expanded", String(!details.hidden));
  });
  item.append(details);
  return item;
}

function renderSaved() {
  const filtered = savedPlaces(library, activeSavedList);
  const total = library.entries.length;
  $("#saved-count").textContent = String(total);
  const tabLabel = total ? `${t.pinsTab} (${total})` : t.pinsTab;
  document.querySelectorAll("[data-t='pinsTab']").forEach(node => { node.textContent = tabLabel; });
  const options = [{ id: "all", name: t.allLists }, ...library.lists];
  $("#saved-filter").replaceChildren(...options.map(option => {
    const node = make("option", "", listName(option));
    node.value = option.id;
    return node;
  }));
  $("#saved-filter").value = activeSavedList;
  $("#view-saved-map").disabled = !filtered.length;
  $("#export-saved").disabled = !total && library.lists.length === 2;
  const list = $("#saved-list");
  list.replaceChildren();
  if (!filtered.length) {
    list.append(make("li", "route-note", activeSavedList === "all" ? t.noPins : t.emptyList));
    return;
  }
  for (const place of filtered) {
    const item = make("li");
    const row = make("div", "saved-place");
    const names = make("span");
    const title = placeName(place, lang);
    names.append(make("strong", "", title));
    if (place.zh && place.zh !== title) names.append(make("small", "", place.zh));
    const edit = action(t.editSaved, () => showSaveDialog(place), "bookmark", "icon-button copy-control");
    edit.setAttribute("aria-haspopup", "dialog");
    row.append(names, edit);
    const memberships = make("div", "saved-memberships");
    for (const id of placeLists(library, place.id)) {
      const entry = library.lists.find(list => list.id === id);
      memberships.append(make("span", "", listName(entry)));
    }
    const actions = make("div", "saved-actions");
    actions.append(action(t.useFrom, () => usePlace("from", place)), action(t.useTo, () => usePlace("to", place)));
    if (place.zh) actions.append(copyButton(place.zh));
    if (place.amapUrl) actions.append(amapOriginal(place.amapUrl));
    item.append(row, memberships, actions);
    list.append(item);
  }
}

function popup(place) {
  const body = make("div", "map-popup");
  body.append(make("strong", "", placeName(place, lang)));
  if (place.zh) body.append(make("small", "", place.zh));
  const use = side => {
    map.map.closePopup();
    if (place.category) useDiscoveredPlace(side, place);
    else usePlace(side, place);
  };
  body.append(action(t.useFrom, () => use("from")));
  body.append(action(place.category ? t.routeTo : t.useTo, () => use("to")));
  const save = action(isSaved(place) ? t.editSaved : t.pin, () => showSaveDialog(place), "bookmark");
  save.setAttribute("aria-haspopup", "dialog");
  body.append(save);
  if (place.zh) body.append(copyButton(place.zh));
  if (place.amapUrl) body.append(amapOriginal(place.amapUrl));
  return body;
}

function calculateRoute(fit) {
  route = null;
  const { from, to } = selected;
  if (!network || !from || !to) {
    if (network) updateStatus("");
  } else if (from.id === to.id || distanceMeters(from, to) < 25) {
    updateStatus("same", true);
  } else {
    const closeDestinations = !from.shuttle && !to.shuttle && (from.category || to.category) && distanceMeters(from, to) <= 750;
    const walkNearby = closeDestinations
      && nearbyMetro(network, from)?.stop.id === nearbyMetro(network, to)?.stop.id;
    if (!walkNearby) route = planRoute(network, from, to);
    updateStatus(walkNearby ? "walkNearby" : route ? "" : "noRoute", !walkNearby && !route);
  }
  renderFields();
  renderRoute();
  map.showRoute(route, from, to, fit);
}

function downloadLists() {
  const blob = new Blob([JSON.stringify(library, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const download = document.createElement("a");
  download.href = url;
  download.download = "metro-trip-lists.json";
  download.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function importLists(event) {
  const input = event.currentTarget;
  const file = input.files[0];
  input.value = "";
  if (!file) return;
  try {
    if (file.size > 2000000) throw new Error("List import too large");
    const contents = JSON.parse(await file.text());
    if (!isSavedBackup(contents)) throw new Error("Unrecognized list file");
    mergeSaved(library, contents);
    activeSavedList = "all";
    updateLibrary("imported");
  } catch {
    $("#saved-status").textContent = t.importError;
  }
}

const minutes = seconds => Math.max(1, Math.round(seconds / 60));
const metric = meters => meters >= 1000 ? `${(meters / 1000).toFixed(1)} km` : `${Math.round(meters / 10) * 10} m`;
const stopLabel = stop => {
  const known = places.find(place => place.station === stop.id);
  return known ? placeName(known, lang) : placeName(stop, lang);
};

function renderRoute() {
  const target = $("#route-result");
  target.replaceChildren();
  const { from, to } = selected;
  if (!from || !to || status === "same") return;
  const actions = make("div", "route-actions");
  if (status === "walkNearby") {
    actions.append(amapButton(t.walkingDirections, from, to, "walk"));
    target.append(make("p", "route-note", t.straightDistance(metric(distanceMeters(from, to)))), actions);
    return;
  }
  actions.append(amapButton(t.amap, from, to, "bus"));
  const showMap = action(t.mapLink, () => {
    selectView("map");
    $("#fit-map").focus({ preventScroll: true });
  }, "map", "text-button map-shortcut");
  actions.append(showMap);
  if (!route) {
    if (status === "noRoute") target.append(actions);
    return;
  }
  const summary = make("div", "route-head");
  const top = make("div", "route-head-top");
  const duration = make("h3", "route-duration");
  const usesShuttle = route.firstWalk.mode === "shuttle" || route.lastWalk.mode === "shuttle";
  if (!route.seconds && usesShuttle) duration.append(make("span", "time-unit", t.shuttle));
  else {
    duration.setAttribute("aria-label", t.duration(minutes(route.seconds)));
    duration.append(
      make("span", "estimate-label", t.estimate),
      make("span", "route-minutes", minutes(route.seconds)),
      make("span", "time-unit", t.minuteUnit),
    );
  }
  const context = make("div", "route-context");
  if (exampleRoute) context.append(make("small", "example-label", t.example));
  if (route.rides.length) context.append(make("small", "transfer-label", t.changes(route.rides.length - 1)));
  top.append(duration, context);
  const badges = make("div", "route-lines");
  for (const { line } of route.rides) {
    const { label, color } = network.lines.get(line);
    const badge = make("span", "route-line", t.line(label));
    badge.style.setProperty("--route-color", color);
    badges.append(badge);
  }
  summary.append(top, badges, actions);
  const steps = make("ol", "timeline");
  const stage = ({ title, details, chinese, glyph, link, color }) => {
    const item = make("li");
    if (color) item.style.setProperty("--stage-color", color);
    const marker = make("span", `stage-icon ${color ? "ride" : ""}`);
    marker.append(pictogram(glyph));
    const body = make("div");
    body.append(make("strong", "", title));
    for (const detail of details.filter(Boolean)) body.append(make("small", "", detail));
    if (chinese) {
      const local = make("small", "", chinese);
      local.lang = "zh-Hans";
      body.append(local);
    }
    const controls = make("div", "stage-controls");
    if (chinese) controls.append(copyButton(chinese));
    if (link) controls.append(amapButton(t.openStep, ...link, true));
    item.append(marker, body, controls);
    steps.append(item);
  };

  const firstStop = network.stops[route.firstWalk.station];
  if (route.firstWalk.mode === "shuttle") {
    stage({ title: t.shuttleFrom(stopLabel(firstStop)), chinese: firstStop.zh, glyph: "shuttle",
      details: [from.note?.[lang]], link: [from, firstStop, "bus"] });
  } else if (route.firstWalk.meters >= 50) {
    const exit = from.exit?.station === firstStop.zh ? t.exit(from.exit.label) : "";
    stage({
      title: t.walk(stopLabel(firstStop)), chinese: firstStop.zh, glyph: "walk",
      details: [exit, t.walkEstimate(t.times(minutes(route.firstWalk.seconds)), metric(route.firstWalk.meters))],
      link: [from, firstStop, "walk"],
    });
  }
  for (const [index, ride] of route.rides.entries()) {
    const { label, color } = network.lines.get(ride.line);
    const start = network.stops[ride.path[0]];
    const end = network.stops[ride.path.at(-1)];
    const terminal = ride.terminal && (cities[cityKey].terminals[label]?.[ride.terminal.zh] || ride.terminal.zh);
    const heading = terminal ? t.towards(terminal) : t.next(ride.next.zh);
    const endLabel = stopLabel(end);
    const endName = endLabel === end.zh ? endLabel : `${endLabel} (${end.zh})`;
    stage({
      title: (index ? t.transfer : t.ride)(t.line(label), stopLabel(start)),
      details: [heading, `${t.getOff(endName, ride.path.length - 1)} · ${t.times(minutes(ride.seconds))}`],
      chinese: start.zh, glyph: "train", link: [start, end, "bus"], color,
    });
  }
  const lastStop = network.stops[route.lastWalk.station];
  if (route.lastWalk.mode === "shuttle") {
    stage({ title: t.shuttleTo(placeName(to, lang)), chinese: to.zh, glyph: "shuttle",
      details: [to.note?.[lang]], link: [lastStop, to, "bus"] });
  } else {
    const exit = to.exit?.station === lastStop.zh ? to.exit.label : "";
    const finalDetails = [
      exit ? t.exit(exit) : "",
      route.lastWalk.meters >= 50 ? t.walkEstimate(t.times(minutes(route.lastWalk.seconds)), metric(route.lastWalk.meters)) : "",
    ];
    stage({
      title: (route.lastWalk.meters >= 50 ? t.finalWalk : t.arrive)(placeName(to, lang)),
      details: finalDetails, chinese: to.zh, glyph: route.lastWalk.meters >= 50 ? "walk" : "pin",
      link: route.lastWalk.meters >= 50 ? [lastStop, to, "walk"] : null,
    });
  }

  const note = usesShuttle ? t.shuttleNotIncluded : offline ? t.onlineAmap : t.routeNote;
  target.append(summary, steps, make("p", "route-note", note));
}

$("#offline-download").hidden = offline;
$("#offline-flag").hidden = !offline;
$("#offline-guide").hidden = offline;
$("#map-note").hidden = !offline;
document.querySelectorAll("[data-icon]").forEach(node => { node.innerHTML = icon(node.dataset.icon); });
document.querySelectorAll("[data-view-target]").forEach(button => {
  button.addEventListener("click", () => selectView(button.dataset.viewTarget));
});
$("#explore-search").addEventListener("input", () => {
  resetExploreSearch();
  renderExplore();
  if (!offline && !exploreResults.length) exploreSearchTimer = setTimeout(searchExplore, 650);
});
$("#explore-search").addEventListener("keydown", event => {
  if (event.key === "Enter") searchExplore();
});
$("#explore-online").addEventListener("click", searchExplore);
document.querySelectorAll("[data-amap-import]").forEach(button => {
  button.addEventListener("click", () => showAmapImport());
});
for (const input of [fields.from.input, fields.to.input, $("#explore-search")]) {
  input.addEventListener("paste", event => {
    const text = event.clipboardData?.getData("text") || "";
    if (!parseAmapLink(text)) return;
    event.preventDefault();
    closeSuggestions();
    showAmapImport(text);
  });
}
$("#amap-import-form").addEventListener("submit", event => {
  event.preventDefault();
  resolveAmapImport();
});
$("#amap-import-url").addEventListener("input", resetAmapImport);
$("#close-amap-import").addEventListener("click", () => $("#amap-import-dialog").close());
$("#amap-import-dialog").addEventListener("close", resetAmapImport);
$("#apply-amap-position").addEventListener("click", applyAmapPosition);
$("#explore-more").addEventListener("click", () => {
  const next = exploreResults.length;
  exploreLimit += explorePageSize;
  renderExplore();
  $("#explore-list").children[next]?.querySelector("button")?.focus();
});
document.querySelectorAll("[data-language]").forEach(button => button.addEventListener("click", () => {
  if (button.dataset.language === lang) return;
  lang = button.dataset.language;
  t = translations[lang];
  closeSuggestions();
  persist();
  localize();
}));

for (const [side, { input }] of Object.entries(fields)) {
  input.addEventListener("focus", () => showLocal(side));
  input.addEventListener("input", () => {
    exampleRoute = false;
    selected[side] = null;
    calculateRoute(false);
    showLocal(side);
  });
  input.addEventListener("keydown", event => handleKeys(event, side));
  $(`[data-pin="${side}"]`).addEventListener("click", () => {
    if (selected[side]) showSaveDialog(selected[side]);
  });
  $(`[data-name-copy="${side}"]`).addEventListener("click", event => {
    if (selected[side]?.zh) copyChinese(selected[side].zh, event);
  });
}
$("#create-list").addEventListener("click", () => showSaveDialog());
$("#saved-filter").addEventListener("change", event => {
  activeSavedList = event.target.value;
  renderSaved();
  refreshSavedMarkers();
});
$("#view-saved-map").addEventListener("click", () => {
  if (matchMedia("(max-width: 760px)").matches) selectView("map");
  requestAnimationFrame(() => map.fitPlaces(savedPlaces(library, activeSavedList)));
});
$("#export-saved").addEventListener("click", downloadLists);
$("#trigger-import").addEventListener("click", () => $("#import-saved").click());
$("#import-saved").addEventListener("change", importLists);
$("#inline-new-list").addEventListener("click", event => {
  const input = $("#new-list-name");
  const field = $("#new-list-field");
  field.hidden = !field.hidden;
  input.required = !field.hidden;
  if (field.hidden) input.value = "";
  else input.focus();
  event.currentTarget.setAttribute("aria-expanded", String(!field.hidden));
});
$("#cancel-save").addEventListener("click", () => $("#save-dialog").close());
$("#save-form").addEventListener("submit", event => {
  event.preventDefault();
  const listInput = $("#new-list-name");
  const name = listInput.value.trim();
  if (listInput.required && !name) {
    listInput.value = "";
    listInput.reportValidity();
    return;
  }
  const addedList = name ? addSavedList(library, name) : null;
  const memberships = [...document.querySelectorAll("#save-list-choices input:checked")].map(input => input.value);
  if (addedList) memberships.push(addedList);
  if (dialogPlace) setPlaceLists(library, dialogPlace, memberships);
  if (!dialogPlace && addedList) activeSavedList = addedList;
  $("#save-dialog").close();
  updateLibrary(dialogPlace && !memberships.length ? "removed" : "added");
});
document.addEventListener("pointerdown", event => {
  if (searchPane && !event.target.closest(`[data-field="${searchPane}"]`)) closeSuggestions();
});
$("#route-form").addEventListener("submit", event => {
  event.preventDefault();
  closeSuggestions();
  if (!selected.from || !selected.to) {
    updateStatus("choose", true);
    fields[selected.from ? "to" : "from"].input.focus();
    return;
  }
  calculateRoute(true);
  if (route && matchMedia("(max-width: 760px)").matches) {
    const result = $("#route-result");
    result.focus({ preventScroll: true });
    result.scrollIntoView({ block: "start" });
  }
});
$("#swap").addEventListener("click", () => {
  exampleRoute = false;
  closeSuggestions();
  const { from, to } = selected;
  fillField("from", to);
  fillField("to", from);
  calculateRoute(true);
});
$("#fit-map").addEventListener("click", () => {
  if (map.isExploring && exploreResults.length) map.fitPlaces(exploreResults);
  else map.fit();
});
$("#zoom-in").addEventListener("click", () => map.map?.zoomIn());
$("#zoom-out").addEventListener("click", () => map.map?.zoomOut());

window.addEventListener("storage", event => {
  if (event.key !== savedStoreKey) return;
  Object.assign(library, restoreSaved(readStorage(savedStoreKey)));
  if (!library.lists.some(list => list.id === activeSavedList)) activeSavedList = "all";
  renderFields();
  renderSaved();
  refreshSavedMarkers();
});
if (!isSavedBackup(storedLibrary) && (defaults.library || library.entries.length)) {
  writeStorage(savedStoreKey, library);
}
localize();
chooseCity(cityKey);
openAmapImportFromHash();
window.addEventListener("hashchange", openAmapImportFromHash);
if (!offline && "serviceWorker" in navigator && window.isSecureContext) {
  navigator.serviceWorker.register("./sw.js").catch(() => {});
}
