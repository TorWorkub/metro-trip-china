const OPEN_MAP_ATTRIBUTION = '<a href="https://openfreemap.org/">OpenFreeMap</a> · © <a href="https://openmaptiles.org/">OpenMapTiles</a> · © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';
const MAP_SOURCE = "openmaptiles";
const LABEL_LAYERS = ["street-names", "district-names", "city-names"];
const ENGLISH_FIELDS = ["name:en", "name:latin", "name_en"];
const HAN = /\p{Script=Han}/u;

// Thai names for the three metro areas and the landmarks used in the trip planner.
const LOCAL_NAMES = [
  [["南京", "南京市"], "หนานจิง", "Nanjing"],
  [["上海", "上海市"], "เซี่ยงไฮ้", "Shanghai"],
  [["杭州", "杭州市"], "หางโจว", "Hangzhou"],
  ["江宁区", "เขตเจียงหนิง", "Jiangning District"],
  ["秦淮区", "เขตฉินไหว", "Qinhuai District"],
  ["玄武区", "เขตเสวียนอู่", "Xuanwu District"],
  ["鼓楼区", "เขตกู่โหลว", "Gulou District"],
  ["建邺区", "เขตเจี้ยนเย่", "Jianye District"],
  ["雨花台区", "เขตอวี่ฮวาไถ", "Yuhuatai District"],
  ["栖霞区", "เขตชีเสีย", "Qixia District"],
  ["浦口区", "เขตผู่โข่ว", "Pukou District"],
  ["江北新区", "เขตใหม่เจียงเป่ย์", "Jiangbei New Area"],
  ["溧水区", "เขตลี่สุ่ย", "Lishui District"],
  ["禄口街道", "ลู่โข่ว", "Lukou"],
  ["秣陵街道", "โม่หลิง", "Moling"],
  ["东山街道", "ตงซาน", "Dongshan"],
  ["黄浦区", "เขตหวงผู่", "Huangpu District"],
  ["浦东新区", "เขตใหม่ผู่ตง", "Pudong New Area"],
  ["徐汇区", "เขตสวีฮุ่ย", "Xuhui District"],
  ["长宁区", "เขตฉางหนิง", "Changning District"],
  ["静安区", "เขตจิ้งอัน", "Jing’an District"],
  ["虹口区", "เขตหงโข่ว", "Hongkou District"],
  ["杨浦区", "เขตหยางผู่", "Yangpu District"],
  ["闵行区", "เขตหมิ่นหาง", "Minhang District"],
  ["普陀区", "เขตผู่ถัว", "Putuo District"],
  ["虹桥街道", "หงเฉียว", "Hongqiao"],
  ["陆家嘴街道", "ลู่เจียจุ่ย", "Lujiazui"],
  ["南京东路", "ถนนหนานจิงตะวันออก", "East Nanjing Road"],
  ["南京西路", "ถนนหนานจิงตะวันตก", "West Nanjing Road"],
  ["外滩", "เดอะบันด์", "The Bund"],
  ["上城区", "เขตซ่างเฉิง", "Shangcheng District"],
  ["拱墅区", "เขตก่งซู่", "Gongshu District"],
  ["西湖区", "เขตซีหู", "Xihu District"],
  ["滨江区", "เขตปินเจียง", "Binjiang District"],
  ["萧山区", "เขตเซียวซาน", "Xiaoshan District"],
  ["余杭区", "เขตอวี๋หาง", "Yuhang District"],
  ["临平区", "เขตหลินผิง", "Linping District"],
  ["钱塘区", "เขตเฉียนถัง", "Qiantang District"],
  ["湖滨街道", "หูปิน", "Hubin"],
  ["西湖", "ทะเลสาบซีหู", "West Lake"],
];

export function mapLabelExpression(language, romanized = new Map()) {
  const keys = language === "th" ? ["name:th", ...ENGLISH_FIELDS] : ENGLISH_FIELDS;
  const original = ["coalesce", ["get", "name"], ""];
  const lastResort = romanized.size ? ["match", original, ...[...romanized].flat(), ""] : "";
  const fallback = ["case", ...keys.flatMap(key => [
    ["all", ["has", key], ["!=", ["get", key], ""],
      ...(key === "name_en" ? [["!=", ["get", key], original]] : [])],
    ["get", key],
  ]), lastResort];
  const localIndex = language === "th" ? 1 : 2;
  return ["match", original, ...LOCAL_NAMES.flatMap(item => [item[0], item[localIndex]]), fallback];
}

function collectRomanizedLabels(renderer, cached) {
  const names = new Map();
  const romanize = window.pinyinPro?.pinyin;
  for (const layer of cityMapStyle.layers) {
    if (!LABEL_LAYERS.includes(layer.id) || renderer.getZoom() < layer.minzoom) continue;
    const features = renderer.querySourceFeatures(MAP_SOURCE, {
      sourceLayer: layer["source-layer"], filter: layer.filter,
    });
    for (const { properties } of features) {
      const name = properties.name;
      if (!name || names.has(name)
          || ENGLISH_FIELDS.some(key => properties[key] && !HAN.test(properties[key]))) continue;
      const romanized = cached.get(name) ?? (HAN.test(name)
        ? romanize?.(name, { toneType: "none", nonZh: "consecutive" })
          ?.replace(/(^|[\s/])\p{L}/gu, part => part.toUpperCase())
        : name);
      if (romanized && !HAN.test(romanized)) names.set(name, romanized);
    }
  }
  return names;
}

export function bindStreetLabels(renderer, language) {
  let activeLanguage = language;
  let romanized = new Map();
  const apply = () => {
    const expression = mapLabelExpression(activeLanguage, romanized);
    for (const id of LABEL_LAYERS) {
      if (renderer.getLayer(id)) renderer.setLayoutProperty(id, "text-field", expression);
    }
  };
  renderer.on("idle", () => {
    const next = collectRomanizedLabels(renderer, romanized);
    if (next.size === romanized.size && [...next.keys()].every(name => romanized.has(name))) return;
    romanized = next;
    apply();
  });
  return nextLanguage => {
    activeLanguage = nextLanguage;
    apply();
  };
}

function roadWidth(scale, casing = 0) {
  return ["interpolate", ["exponential", 1.3], ["zoom"],
    8, 0.45 * scale + casing,
    12, 1.9 * scale + casing,
    16, 7 * scale + casing,
    19, 24 * scale + casing];
}

function mapLayer(id, type, sourceLayer, paint, options = {}) {
  return { id, type, source: MAP_SOURCE, "source-layer": sourceLayer, paint, ...options };
}

const roadTiers = [
  { id: "local", kinds: ["minor", "service"], color: "#ffffff", border: "#d4d8dc", minzoom: 12 },
  { id: "secondary", kinds: ["secondary", "tertiary"], color: "#ffffff", border: "#c9cfd4", minzoom: 10 },
  { id: "main", kinds: ["primary", "trunk"], color: "#fff3c5", border: "#e6c987", minzoom: 8 },
  { id: "highway", kinds: ["motorway"], color: "#ffdc90", border: "#dcb169", minzoom: 7 },
];
const roadLayers = roadTiers.flatMap(({ id, kinds, color, border, minzoom }, index) => {
  const scale = 0.6 + index * 0.16;
  const options = {
    minzoom,
    filter: ["in", ["get", "class"], ["literal", kinds]],
    layout: { "line-cap": "round", "line-join": "round" },
  };
  return [
    mapLayer(`road-${id}-edge`, "line", "transportation", {
      "line-color": border,
      "line-width": roadWidth(scale, 0.85),
    }, options),
    mapLayer(`road-${id}`, "line", "transportation", {
      "line-color": color,
      "line-width": roadWidth(scale),
    }, options),
  ];
});

function mapLabel(id, sourceLayer, minzoom, size, options = {}) {
  return mapLayer(id, "symbol", sourceLayer, {
    "text-color": "#48545b", "text-halo-color": "#fff", "text-halo-width": 1.1,
  }, {
    minzoom,
    layout: {
      "text-field": mapLabelExpression("th"),
      "text-font": ["Noto Sans Regular"],
      "text-size": size,
      "text-max-width": 9,
      ...options.layout,
    },
    ...(options.filter ? { filter: options.filter } : {}),
  });
}

const cityMapStyle = {
  version: 8,
  name: "Metro Trip street map",
  glyphs: "https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf",
  sources: {
    [MAP_SOURCE]: { type: "vector", url: "https://tiles.openfreemap.org/backup_planet" },
  },
  layers: [
    { id: "land", type: "background", paint: { "background-color": "#f3f2ed" } },
    mapLayer("landcover", "fill", "landcover", {
      "fill-color": ["match", ["get", "class"], "wood", "#dae9cf", "grass", "#e0eddb", "farmland", "#ecefda", "#f0efe8"],
      "fill-opacity": 0.82,
    }),
    mapLayer("landuse", "fill", "landuse", {
      "fill-color": ["match", ["get", "class"], "residential", "#f0eeea", "industrial", "#eae8e9", "#eeeee8"],
      "fill-opacity": 0.75,
    }),
    mapLayer("parks", "fill", "park", { "fill-color": "#d5e9ce", "fill-opacity": 0.85 }, {
      filter: ["==", ["geometry-type"], "Polygon"],
    }),
    mapLayer("water", "fill", "water", { "fill-color": "#abd6ed" }),
    mapLayer("river", "line", "waterway", {
      "line-color": "#9bcce7",
      "line-width": ["interpolate", ["linear"], ["zoom"], 10, 0.7, 15, 2.2, 19, 8],
    }),
    mapLayer("buildings", "fill", "building", { "fill-color": "#e2ded9", "fill-outline-color": "#d5d0ca" }, { minzoom: 15 }),
    ...roadLayers,
    mapLabel("street-names", "transportation_name", 13, 11, {
      layout: { "symbol-placement": "line", "symbol-spacing": 230 },
      filter: ["in", ["get", "class"], ["literal", ["primary", "secondary", "tertiary", "trunk", "minor"]]],
    }),
    mapLabel("district-names", "place", 11, 12, {
      filter: ["in", ["get", "class"], ["literal", ["town", "suburb", "quarter", "neighbourhood"]]],
    }),
    mapLabel("city-names", "place", 5, 15, {
      filter: ["in", ["get", "class"], ["literal", ["city", "town"]]],
    }),
  ],
};

let mapLibraries;
let mapPinyin;
function loadMapScript(path) {
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = path;
    script.onload = resolve;
    script.onerror = reject;
    document.head.append(script);
  });
}

export async function createStreetMap(leaflet, map, language) {
  mapLibraries ??= loadMapScript("./vendor/maplibre-gl.js")
    .then(() => loadMapScript("./vendor/maplibre-gl-leaflet.js"));
  mapPinyin ??= loadMapScript("./vendor/pinyin-pro.js").catch(() => {});
  await Promise.all([mapLibraries, mapPinyin]);
  const layers = cityMapStyle.layers.map(layer => LABEL_LAYERS.includes(layer.id)
    ? { ...layer, layout: { ...layer.layout, "text-field": mapLabelExpression(language) } }
    : layer);
  return leaflet.maplibreGL({
    style: { ...cityMapStyle, layers },
    attribution: OPEN_MAP_ATTRIBUTION,
    interactive: false,
    padding: 0.06,
  }).addTo(map);
}
