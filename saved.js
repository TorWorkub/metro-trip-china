import { parseAmapLink } from "./amap-import.js";

const BUILTIN_LISTS = ["starred", "want"];
const FORMAT = "metro-trip-saved-places";

function validPlace(place) {
  return typeof place?.id === "string" && place.id.length > 0 && place.id.length <= 160
    && Number.isFinite(place.lat) && Math.abs(place.lat) <= 85
    && Number.isFinite(place.lon) && Math.abs(place.lon) <= 180
    && [place.th, place.en, place.zh].some(name => typeof name === "string" && name.trim());
}

function cleanPlace(place) {
  const result = { id: place.id, lat: place.lat, lon: place.lon };
  for (const key of ["th", "en", "zh", "area", "city", "kind"]) {
    if (typeof place[key] === "string") result[key] = place[key].slice(0, 250);
  }
  if (typeof place.exit?.station === "string" && typeof place.exit?.label === "string") {
    result.exit = { station: place.exit.station.slice(0, 80), label: place.exit.label.slice(0, 16) };
  }
  if (place.status === "temporarilyClosed") result.status = place.status;
  if (typeof place.amapUrl === "string" && place.amapUrl.length <= 2400) {
    const link = parseAmapLink(place.amapUrl);
    if (link) {
      result.amapUrl = link.url;
      if (link.id) result.amapId = link.id;
    }
  }
  return result;
}

function cleanName(name) {
  return typeof name === "string" ? name.trim().slice(0, 60) : "";
}

export function isSavedBackup(value) {
  return value?.format === FORMAT && value.version === 1 && Array.isArray(value.lists)
    && Array.isArray(value.entries);
}

export function restoreSaved(value, legacy = []) {
  const library = {
    format: FORMAT, version: 1,
    lists: BUILTIN_LISTS.map(id => ({ id })),
    entries: [],
  };
  if (!isSavedBackup(value)) {
    for (const place of Array.isArray(legacy) ? legacy : []) setPlaceLists(library, place, ["starred"]);
    return library;
  }
  const used = new Set(BUILTIN_LISTS);
  for (const list of value.lists) {
    const name = cleanName(list?.name);
    if (!name || !/^list-[\w-]{1,70}$/.test(list?.id) || used.has(list.id)) continue;
    used.add(list.id);
    library.lists.push({ id: list.id, name });
  }
  for (const entry of value.entries) {
    if (!validPlace(entry?.place) || !Array.isArray(entry.listIds)) continue;
    const memberships = new Set([...(placeLists(library, entry.place.id)), ...entry.listIds]);
    setPlaceLists(library, entry.place, [...memberships].filter(id => used.has(id)));
  }
  return library;
}

export function addSavedList(library, input) {
  const name = cleanName(input);
  if (!name) return null;
  const key = name.normalize("NFKC").toLowerCase();
  const existing = library.lists.find(list => list.name?.normalize("NFKC").toLowerCase() === key);
  if (existing) return existing.id;
  const id = `list-${Array.from(crypto.getRandomValues(new Uint32Array(3)), word => word.toString(36)).join("-")}`;
  library.lists.push({ id, name });
  return id;
}

export function placeLists(library, id) {
  return library.entries.find(entry => entry.place.id === id)?.listIds ?? [];
}

export function savedPlaces(library, listId = "all") {
  return library.entries.filter(entry => listId === "all" || entry.listIds.includes(listId)).map(entry => entry.place);
}

export function setPlaceLists(library, place, listIds) {
  if (!validPlace(place)) return;
  const memberships = [...new Set(listIds)].filter(id => library.lists.some(list => list.id === id));
  const index = library.entries.findIndex(entry => entry.place.id === place.id);
  if (!memberships.length) {
    if (index >= 0) library.entries.splice(index, 1);
    return;
  }
  const entry = { place: cleanPlace(place), listIds: memberships };
  if (index >= 0) library.entries[index] = entry;
  else library.entries.push(entry);
}

export function mergeSaved(library, imported) {
  const backup = restoreSaved(imported);
  const listIds = new Map(backup.lists.map(list => [
    list.id, list.name ? addSavedList(library, list.name) : list.id,
  ]));
  for (const { place, listIds: memberships } of backup.entries) {
    setPlaceLists(library, place, [
      ...placeLists(library, place.id),
      ...memberships.map(id => listIds.get(id)),
    ]);
  }
}
