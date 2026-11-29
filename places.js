import { cityMetroNames, discovery, featuredPlaces } from "./discover.js";
import { distanceMeters } from "./metro.js";
import { translations } from "./locale.js";

export const cities = {
  nanjing: {
    th: "หนานจิง", en: "Nanjing", zh: "南京", center: [32.045, 118.79],
    bbox: "118.46,31.70,119.05,32.35",
    examples: [
      { station: "禄口机场", zh: "南京禄口国际机场", th: "สนามบินหนานจิงลู่โข่ว", en: "Nanjing Lukou International Airport", aliases: ["สนามบินหนานจิง", "สนามบินลู่โค่ว", "Lukou Airport", "NKG"] },
      { station: "南京南站", zh: "南京南站", th: "สถานีรถไฟหนานจิงใต้", en: "Nanjing South Railway Station", aliases: ["หนานจิงใต้", "Nanjingnan"] },
      { station: "南京站", zh: "南京站", th: "สถานีรถไฟหนานจิง", en: "Nanjing Railway Station" },
      { station: "新街口", zh: "新街口", th: "ซินเจียโข่ว", en: "Xinjiekou" },
      { zh: "夫子庙景区", th: "วัดขงจื๊อหนานจิง", en: "Nanjing Confucius Temple (Fuzimiao)", lat: 32.02274, lon: 118.78360, aliases: ["ฟูจื่อเมี่ยว", "ฟู่จื่อเมี่ยว", "Fuzimiao", "Fu Zi Miao", "Nanjing Fuzimiao", "Confucius Temple", "夫子庙", "南京夫子庙"], exit: { station: "夫子庙", label: "2" } },
      { zh: "南京博物院", th: "พิพิธภัณฑ์หนานจิง", en: "Nanjing Museum", lat: 32.04080, lon: 118.82694 },
    ],
    example: [0, 4],
    terminals: { "3": { "林场": "林场", "秣周东路": "秣陵" } },
  },
  shanghai: {
    th: "เซี่ยงไฮ้", en: "Shanghai", zh: "上海", center: [31.2317, 121.4706],
    bbox: "121.00,30.96,121.90,31.46",
    examples: [
      { station: "虹桥火车站", zh: "虹桥火车站", th: "สถานีรถไฟเซี่ยงไฮ้หงเฉียว", en: "Shanghai Hongqiao Railway Station", aliases: ["เซี่ยงไฮ้หงเฉียว", "หงเฉียว", "Hongqiao Railway Station"] },
      { zh: "外滩", th: "เดอะบันด์", en: "The Bund", lat: 31.24016, lon: 121.48932, aliases: ["บันด์", "ไว่ทาน", "Shanghai Bund", "Waitan"], exit: { station: "南京东路", label: "2" } },
      { station: "人民广场", zh: "人民广场", th: "จัตุรัสประชาชน", en: "People's Square" },
      { station: "陆家嘴", zh: "陆家嘴", th: "ลู่เจียจุ่ย", en: "Lujiazui" },
      { station: "迪士尼", zh: "上海迪士尼度假区", th: "เซี่ยงไฮ้ดิสนีย์แลนด์", en: "Shanghai Disney Resort", aliases: ["ดิสนีย์แลนด์", "Disneyland"] },
      { zh: "豫园", th: "สวนอวี้หยวน", en: "Yu Garden", lat: 31.22715, lon: 121.48780, aliases: ["สวนหยู่หยวน", "Yuyuan Garden"] },
      { station: "浦东1号2号航站楼", zh: "上海浦东国际机场", th: "สนามบินเซี่ยงไฮ้ผู่ตง", en: "Shanghai Pudong International Airport", aliases: ["สนามบินผู่ตง", "Pudong Airport", "PVG", "浦东国际机场"] },
    ],
    example: [0, 1],
    terminals: { "2": { "浦东国际机场": "浦东1号2号航站楼", "徐泾东": "蟠祥路·国家会计学院" } },
  },
  hangzhou: {
    th: "หางโจว", en: "Hangzhou", zh: "杭州", center: [30.260, 120.161],
    bbox: "119.88,30.10,120.48,30.48",
    examples: [
      { station: "火车东站", zh: "杭州东站", th: "สถานีรถไฟหางโจวตะวันออก", en: "Hangzhou East Railway Station", aliases: ["หางโจวตะวันออก", "Hangzhoudong"] },
      { zh: "湖滨步行街", th: "ริมทะเลสาบซีหู (หูปิน)", en: "West Lake Hubin Promenade", lat: 30.25560, lon: 120.15710, aliases: ["ทะเลสาบตะวันตก", "ทะเลสาบซีหู", "ซีหู", "West Lake", "Xihu", "Hubin"], exit: { station: "龙翔桥", label: "C" } },
      { station: "龙翔桥", zh: "龙翔桥", th: "หลงเสียงเฉียว", en: "Longxiangqiao" },
      { station: "武林广场", zh: "武林广场", th: "จัตุรัสอู่หลิน", en: "Wulin Square" },
      { station: "萧山国际机场", zh: "杭州萧山国际机场", th: "สนามบินหางโจวเซียวซาน", en: "Hangzhou Xiaoshan International Airport", aliases: ["สนามบินหางโจว", "Xiaoshan Airport", "HGH"] },
    ],
    example: [0, 1],
    terminals: {},
  },
};

const osmTypes = { N: "node", W: "way", R: "relation" };
const nameCache = new WeakMap();

function osmSource(id) {
  const [type, number] = id.split("-");
  return osmTypes[type] && /^\d+$/.test(number) ? `https://www.openstreetmap.org/${osmTypes[type]}/${number}` : "";
}

export function cityPlaces(key, network, index = []) {
  const { examples, th, en, zh } = cities[key];
  const stations = network.stops.map(stop => ({
    ...stop, ...cityMetroNames[key][stop.zh], aliases: [stop.en], id: `${key}-station-${stop.id}`, station: stop.id, city: key, kind: "station",
  }));
  const curated = examples.flatMap((example, index) => {
    const stop = stations.find(item => item.zh === example.station);
    if (!stop && example.station) return [];
    return [{ ...stop, ...example, ...featuredPlaces[key][example.zh], station: stop?.station, id: `${key}-place-${index}`, city: key, kind: stop ? "station" : "place" }];
  });
  const discovered = discovery[key].map(place => ({ ...place, id: `${key}-poi-${place.id}`, city: key, kind: "place" }));
  const highlights = [...curated, ...discovered];
  const namedHighlights = highlights.filter(place => place.category);
  const indexedPlaces = index.flatMap(([osm, category, zh, en, lat, lon, th, aliases, area]) => {
    const place = { id: `osm-${osm}`, category, zh, en, lat, lon, th, aliases, area, kind: "place", city: key, source: osmSource(osm) };
    const duplicate = namedHighlights.some(known => known.category === category && Math.abs(lat - known.lat) < .006
      && Math.abs(lon - known.lon) < .006 && samePlaceName(known, place));
    return duplicate ? [] : [{ ...place, indexed: true }];
  });
  const curatedStations = new Set(curated.filter(place => place.station !== undefined).map(place => place.station));
  return {
    curated,
    all: [...highlights, ...stations.filter(place => !curatedStations.has(place.station)), ...indexedPlaces]
      .map(place => ({ ...place, cityName: { th, en, zh } })),
  };
}

export function placeName(place, lang) {
  const name = place[lang] || place.en || place.zh;
  return place.status === "temporarilyClosed" && lang !== "zh"
    ? `${name} (${(translations[lang] ?? translations.en).temporarilyClosed})`
    : name;
}

function fold(value) {
  return value?.normalize("NFKD").toLowerCase().replace(/[\u0300-\u036f]/g, "").replace(/[\s\p{P}\p{S}]/gu, "") ?? "";
}

function foldedNames(place) {
  if (!nameCache.has(place)) {
    nameCache.set(place, [place.th, place.en, place.zh, ...(place.aliases ?? [])].filter(Boolean).map(fold));
  }
  return nameCache.get(place);
}

function samePlaceName(a, b) {
  const primary = place => [place.zh, place.th, place.en].filter(Boolean).map(fold).filter(name => name.length >= 3);
  return primary(b).some(name => foldedNames(a).includes(name))
    || primary(a).some(name => foldedNames(b).includes(name));
}

export function mergePlaceResults(local, remote) {
  if (!remote.length) return local;
  const ids = new Set(local.map(place => place.id));
  return [...local, ...remote.filter(place => !ids.has(place.id)
    && !local.some(known => Math.abs(known.lat - place.lat) < .001 && Math.abs(known.lon - place.lon) < .001 && samePlaceName(known, place)))];
}

export function otherCityHighlights(currentCity, query) {
  if (fold(query).length < 3) return [];
  return Object.entries(cities).filter(([key]) => key !== currentCity).flatMap(([key, city]) => {
    const examples = city.examples.flatMap((place, i) => Number.isFinite(place.lat) && featuredPlaces[key][place.zh]
      ? [{ ...place, category: "sight", city: key, id: `${key}-place-${i}` }] : []);
    const highlights = discovery[key].map(place => ({ ...place, city: key, id: `${key}-poi-${place.id}` }));
    return findLocal([...examples, ...highlights], query, 2);
  });
}

export function findLocal(places, value, limit = 7) {
  const query = fold(value);
  const alternative = fold(value?.trim().replace(/^(?:โรงแรม|ร้านอาหาร|คาเฟ่)\s*(?=\S)/u, ""));
  if (!query) return places.slice(0, 6);
  return places.flatMap(place => {
    const names = foldedNames(place);
    const score = names.some(name => name === query) ? 3
      : names.some(name => name.startsWith(query)) ? 2
      : names.some(name => name.includes(query)) ? 1
      : alternative !== query && alternative.length > 2 && names.some(name => name.includes(alternative)) ? .5 : 0;
    return score ? [{ place, score }] : [];
  }).sort((a, b) => b.score - a.score).slice(0, limit).map(result => result.place);
}

export function nearbyMetro(network, place) {
  const recommended = network.stops.find(stop => stop.zh === (place.shuttle || place.exit?.station || place.metro));
  const attached = network.stops[place.station];
  const stop = recommended ?? attached ?? network.stops.reduce((nearest, candidate) => (
    !nearest || distanceMeters(place, candidate) < distanceMeters(place, nearest) ? candidate : nearest
  ), null);
  if (!stop) return null;
  const lines = [...new Set(network.adjacency[stop.id].map(([, line]) => line))]
    .map(line => network.lines.get(line))
    .sort((a, b) => a.label.localeCompare(b.label, undefined, { numeric: true }));
  return { stop, lines, recommended: Boolean(recommended), meters: distanceMeters(place, stop) };
}

function osmCategory(key, value) {
  if (key === "tourism") return /^(hotel|hostel|guest_house|motel|apartment)$/.test(value) ? "stay" : "sight";
  if (key === "amenity" && /^(restaurant|cafe|fast_food|food_court|ice_cream|bar|pub)$/.test(value)) return "food";
  if (key === "shop") return "shop";
  if (["historic", "leisure"].includes(key) || (key === "amenity" && value === "place_of_worship")) return "sight";
  return "pin";
}

export async function geocodePlaces(value, city, signal, cityOnly = false) {
  let query = value;
  if (/\p{Script=Thai}/u.test(value) && !/\p{Script=Han}/u.test(value)) {
    const translate = new URL("https://api.mymemory.translated.net/get");
    translate.search = new URLSearchParams({ q: value, langpair: "th|en" });
    try {
      const response = await fetch(translate, { signal });
      const data = response.ok ? await response.json() : null;
      if (data?.responseStatus === 200 && data.responseData?.translatedText) query = data.responseData.translatedText;
    } catch (error) {
      if (error.name === "AbortError") throw error;
    }
  }
  const geocode = async lang => {
    const url = new URL("https://photon.komoot.io/api/");
    url.search = new URLSearchParams({
      q: query, lang, bbox: cityOnly ? city.bbox : "73.4,18.1,135.1,53.6",
      lat: city.center[0], lon: city.center[1], limit: 15,
    });
    const response = await fetch(url, { signal });
    if (!response.ok) throw new Error("Place search unavailable");
    const data = await response.json();
    return data.features ?? [];
  };
  const [local, translated] = await Promise.allSettled([geocode("default"), geocode("en")]);
  if (local.status === "rejected" && translated.status === "rejected") throw local.reason;
  const keyOf = feature => `${feature.properties.osm_type}-${feature.properties.osm_id}`;
  const native = new Map((local.value ?? []).map(feature => [keyOf(feature), feature]));
  const english = new Map((translated.value ?? []).map(feature => [keyOf(feature), feature]));
  const results = new Map([...english, ...native]);
  return [...results].flatMap(([id, feature]) => {
    const { name, countrycode, city: municipality, state, district, street, housenumber, osm_key, osm_value } = feature.properties;
    const [lon, lat] = feature.geometry.coordinates;
    if (countrycode !== "CN" || !name || !Number.isFinite(lon) || !Number.isFinite(lat)) return [];
    const regions = [state, municipality, english.get(id)?.properties.state, english.get(id)?.properties.city];
    if (regions.some(region => /^(?:Hong Kong|Macao|Macau|Taiwan)(?: SAR)?$|香港|澳門|澳门|臺灣|台灣/i.test(region ?? ""))) return [];
    const zh = /\p{Script=Han}/u.test(name) ? name : "";
    const englishName = english.get(id)?.properties.name;
    const romanized = zh && globalThis.pinyinPro?.pinyin(zh, { toneType: "none", nonZh: "consecutive" });
    return [{
      id: `osm-${id}`, zh, en: englishName && !/\p{Script=Han}/u.test(englishName) ? englishName : romanized || name, lat, lon,
      area: [...new Set([[street, housenumber].filter(Boolean).join(" "), district, municipality, state].filter(Boolean))].join(" · "),
      kind: "place", category: osmCategory(osm_key, osm_value), source: osmSource(id),
    }];
  });
}

export function amapSearchLink(keyword, city) {
  const params = new URLSearchParams({ keyword, city: city.zh, view: "list", src: "metro-trip-china", callnative: "1" });
  return `https://uri.amap.com/search?${params}`;
}

export function toGcj02(place) {
  const rad = Math.PI / 180;
  const x = place.lon - 105;
  const y = place.lat - 35;
  const common = (20 * Math.sin(6 * x * Math.PI) + 20 * Math.sin(2 * x * Math.PI)) * 2 / 3;
  const latDelta = -100 + 2 * x + 3 * y + 0.2 * y * y + 0.1 * x * y + 0.2 * Math.sqrt(Math.abs(x))
    + common + (20 * Math.sin(y * Math.PI) + 40 * Math.sin(y / 3 * Math.PI)) * 2 / 3
    + (160 * Math.sin(y / 12 * Math.PI) + 320 * Math.sin(y * Math.PI / 30)) * 2 / 3;
  const lonDelta = 300 + x + 2 * y + 0.1 * x * x + 0.1 * x * y + 0.1 * Math.sqrt(Math.abs(x))
    + common + (20 * Math.sin(x * Math.PI) + 40 * Math.sin(x / 3 * Math.PI)) * 2 / 3
    + (150 * Math.sin(x / 12 * Math.PI) + 300 * Math.sin(x / 30 * Math.PI)) * 2 / 3;
  const latitude = place.lat * rad;
  const magic = 1 - 0.006693421622965943 * Math.sin(latitude) ** 2;
  const root = Math.sqrt(magic);
  return [
    place.lon + lonDelta / (6378245 / root * Math.cos(latitude) * rad),
    place.lat + latDelta / (6378245 * (1 - 0.006693421622965943) / (magic * root) * rad),
  ];
}

export function amapLink(from, to, mode = "bus") {
  const endpoint = place => [...toGcj02(place).map(value => value.toFixed(6)),
    (place.zh || place.en).replaceAll(",", " ")].join(",");
  const params = new URLSearchParams({
    from: endpoint(from), to: endpoint(to), mode, policy: "0", src: "metro-trip-china", callnative: "1",
  });
  return `https://uri.amap.com/navigation?${params}`;
}
