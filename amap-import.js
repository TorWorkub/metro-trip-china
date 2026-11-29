import { cities, toGcj02 } from "./places.js";
import { distanceMeters } from "./metro.js";

const amapHosts = new Set(["amap.com", "www.amap.com", "ditu.amap.com", "m.amap.com", "uri.amap.com", "surl.amap.com"]);
const amapPoiId = /^[A-Za-z0-9]{8,20}$/;
const amapNameKey = value => value?.normalize("NFKC").toLowerCase().replace(/[\s\p{P}\p{S}]/gu, "") ?? "";

function isAmapUrl(url) {
  return url.protocol === "https:" && !url.port && !url.username && !url.password && amapHosts.has(url.hostname);
}

export function parseAmapPosition(text, coordinate = "gaode") {
  const match = /^\s*(\d{2,3}(?:\.\d+)?)\s*[,，]\s*(\d{1,2}(?:\.\d+)?)\s*$/.exec(text ?? "");
  if (!match) return null;
  const lon = Number(match[1]), lat = Number(match[2]);
  if (lon < 73 || lon > 135.2 || lat < 18 || lat > 54) return null;
  const point = { lon, lat };
  if (coordinate === "wgs84") return point;
  for (let iteration = 0; iteration < 4; iteration++) {
    const [projectedLon, projectedLat] = toGcj02(point);
    point.lon += lon - projectedLon;
    point.lat += lat - projectedLat;
  }
  return point;
}

export function parseAmapLink(text) {
  const urls = text.replaceAll("\\&", "&").match(/https:\/\/[^\s<>"，。]+/gi) ?? [];
  for (const candidate of urls) {
    let url;
    try { url = new URL(candidate); } catch { continue; }
    if (!isAmapUrl(url)) continue;
    if (url.hostname === "surl.amap.com" && /^\/[a-z\d]{3,}/i.test(url.pathname)) {
      return { url: url.href, short: true, id: "", name: "", point: null };
    }
    const [, idFromPath] = /^\/(?:ssr\/)?(?:place|detail)\/([a-z\d]+)\/?$/i.exec(url.pathname) ?? [];
    const marker = url.pathname === "/marker" && url.hostname === "uri.amap.com";
    if (!idFromPath && !marker) continue;
    const rawId = idFromPath || url.searchParams.get("poiid") || url.searchParams.get("id") || "";
    const id = amapPoiId.test(rawId) ? rawId.toUpperCase() : "";
    const name = url.searchParams.get("name")?.trim().slice(0, 150) || "";
    const position = url.searchParams.get("position");
    const coordinate = url.searchParams.get("coordinate")?.toLowerCase();
    const point = !coordinate || coordinate === "gaode" || coordinate === "wgs84"
      ? parseAmapPosition(position, coordinate) : null;
    if (!id && !point) continue;
    return { url: url.href, id, name, point };
  }
  return null;
}

export function amapPlaceAt(link, point, fallbackName) {
  const city = Object.entries(cities).find(([, profile]) => {
    const [west, south, east, north] = profile.bbox.split(",").map(Number);
    return point.lon >= west && point.lon <= east && point.lat >= south && point.lat <= north;
  })?.[0];
  const name = link.name || fallbackName;
  const zh = /\p{Script=Han}/u.test(name) ? name : "";
  return {
    ...point, city, zh, en: name, kind: "place", category: "pin",
    id: link.id ? `amap-${link.id}` : `amap-${point.lon.toFixed(6)},${point.lat.toFixed(6)}`,
    amapId: link.id, amapUrl: link.url,
  };
}

export function findAmapMatches(link, places) {
  const byId = link.id && places.find(place => place.amapId === link.id);
  if (byId) return [{ ...byId, amapUrl: link.url }];
  const key = amapNameKey(link.name);
  if (key.length < 2) return [];
  const matches = [];
  for (const place of places) {
    if (place.kind === "station" || ![place.zh, place.en, place.th].some(name => amapNameKey(name) === key)) continue;
    if (matches.some(match => match.id === place.id || distanceMeters(match, place) < 65)) continue;
    matches.push({ ...place, amapId: link.id, amapUrl: link.url });
    if (matches.length === 6) break;
  }
  return matches;
}
