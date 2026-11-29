import { icon } from "./locale.js";
import { bindStreetLabels, createStreetMap } from "./basemap.js";
import { placeName } from "./places.js";

export class MetroMap {
  constructor(container, popup, { tiles }) {
    this.L = window.L;
    this.popup = popup;
    this.language = "th";
    this.useStreetMap = tiles;
    if (!this.L) return;
    this.container = document.getElementById(container);
    this.container.classList.add("schematic");
    this.map = this.L.map(container, {
      attributionControl: tiles,
      zoomControl: false,
      preferCanvas: true,
      minZoom: 4,
      maxZoom: 19,
    });
    this.map.attributionControl?.setPrefix(false);
    this.networkLayer = this.L.layerGroup().addTo(this.map);
    this.routeLayer = this.L.layerGroup().addTo(this.map);
    this.exploreLayer = this.L.layerGroup().addTo(this.map);
    this.savedLayer = this.L.layerGroup().addTo(this.map);
    this.selectionLayer = this.L.layerGroup().addTo(this.map);
  }

  showNetwork(city, network, places) {
    if (!this.map) return;
    this.network = network;
    this.center = city.center;
    this.map.closePopup();
    this.networkLayer.clearLayers();
    const lineSegments = new Map();
    const seen = new Set();
    for (const [from, to, line] of network.edges) {
      const fingerprint = `${Math.min(from, to)}-${Math.max(from, to)}-${line}`;
      if (seen.has(fingerprint)) continue;
      seen.add(fingerprint);
      if (!lineSegments.has(line)) lineSegments.set(line, []);
      lineSegments.get(line).push([point(network.stops[from]), point(network.stops[to])]);
    }
    this.networkLines = [];
    for (const [line, parts] of lineSegments) {
      const path = this.L.polyline(parts, {
        color: network.lines.get(line).color, weight: 3, opacity: .68, interactive: false,
      }).addTo(this.networkLayer);
      this.networkLines.push(path);
    }
    for (const place of places.filter(item => item.station !== undefined)) {
      const marker = this.L.circleMarker(point(place), {
        radius: 2.7, color: "#4f6660", weight: 1, fill: true, fillColor: "#fff", fillOpacity: 1,
      }).addTo(this.networkLayer);
      marker.bindPopup(() => this.popup(place), { offset: [0, -3] });
    }
    this.map.setView(city.center, 12);
    this.showStreetMap();
  }

  async showStreetMap() {
    if (!this.map || !this.useStreetMap || this.streetMapStarted || !this.container.clientWidth || !this.container.clientHeight) return;
    this.streetMapStarted = true;
    const note = document.getElementById("map-note");
    let layer;
    try {
      layer = await createStreetMap(this.L, this.map, this.language);
      const renderer = layer.getMaplibreMap();
      this.updateStreetLanguage = bindStreetLabels(renderer, this.language);
      const timeout = setTimeout(() => {
        this.updateStreetLanguage = null;
        this.map.removeLayer(layer);
        note.hidden = false;
      }, 12000);
      renderer.once("load", () => {
        clearTimeout(timeout);
        this.updateStreetLanguage?.(this.language);
        this.container.classList.remove("schematic");
        note.hidden = true;
      });
    } catch {
      this.updateStreetLanguage = null;
      if (layer) this.map.removeLayer(layer);
      note.hidden = false;
    }
  }

  setLanguage(language) {
    this.language = language;
    this.updateStreetLanguage?.(language);
    if (this.explorePlaces?.length) this.showExplore(this.explorePlaces);
  }

  marker(place, kind, label = "") {
    const className = kind === "to" ? "end" : kind === "saved" ? "saved" : "start";
    const size = kind === "saved" ? 23 : 27;
    const content = kind === "saved" ? icon("bookmark") : label;
    const name = placeName(place, this.language);
    const marker = this.L.marker(point(place), {
      title: name,
      alt: name,
      zIndexOffset: kind === "saved" ? 5 : 15,
      icon: this.L.divIcon({
        className: "",
        iconSize: [size, size],
        html: `<span class="map-marker ${className}" aria-hidden="true">${content}</span>`,
      }),
    });
    return marker.bindPopup(() => this.popup(place));
  }

  showSaved(places) {
    if (!this.map) return;
    this.savedLayer.clearLayers();
    for (const place of places) this.marker(place, "saved").addTo(this.savedLayer);
  }

  showExplore(places) {
    if (!this.map) return;
    this.explorePlaces = places;
    this.exploreLayer.clearLayers();
    for (const place of places) {
      const name = placeName(place, this.language);
      const marker = this.L.marker(point(place), {
        title: name,
        alt: name,
        icon: this.L.divIcon({
          className: "",
          iconSize: [29, 29],
          html: `<span class="map-marker explore-marker ${place.category}" aria-hidden="true">${icon(place.category)}</span>`,
        }),
      }).bindPopup(() => this.popup(place));
      marker.placeId = place.id;
      marker.addTo(this.exploreLayer);
    }
  }

  setExploreMode(enabled) {
    if (!this.map || this.isExploring === enabled) return;
    this.isExploring = enabled;
    for (const layer of [this.routeLayer, this.selectionLayer]) {
      if (enabled) layer.remove();
      else layer.addTo(this.map);
    }
    this.updateNetworkOpacity();
  }

  updateNetworkOpacity() {
    const opacity = this.hasRoute && !this.isExploring ? .29 : .65;
    for (const line of this.networkLines ?? []) line.setStyle({ opacity });
  }

  focusPlace(place) {
    if (!this.map) return;
    this.map.invalidateSize({ pan: false });
    this.map.setView(point(place), Math.max(this.map.getZoom(), 15));
    const marker = this.exploreLayer.getLayers().find(layer => layer.placeId === place.id);
    if (marker) marker.openPopup();
    else this.L.popup().setLatLng(point(place)).setContent(this.popup(place)).openOn(this.map);
  }

  fitPlaces(places) {
    if (!this.map || !places.length) return;
    this.map.invalidateSize({ pan: false });
    this.map.fitBounds(places.map(point), { padding: [38, 72], maxZoom: 15, animate: false });
  }

  showRoute(route, from, to, fit) {
    if (!this.map) return;
    this.hasRoute = Boolean(route);
    this.selectionLayer.clearLayers();
    this.routeLayer.clearLayers();
    this.boundsPoints = [];
    if (from) {
      this.marker(from, "from", "A").addTo(this.selectionLayer);
      this.boundsPoints.push(point(from));
    }
    if (to) {
      this.marker(to, "to", "B").addTo(this.selectionLayer);
      this.boundsPoints.push(point(to));
    }
    this.updateNetworkOpacity();
    if (route) {
      const { stops, lines } = this.network;
      for (const ride of route.rides) {
        const points = ride.path.map(id => point(stops[id]));
        this.boundsPoints.push(...points);
        this.L.polyline(points, { color: "#fff", weight: 9, opacity: .88, interactive: false }).addTo(this.routeLayer);
        this.L.polyline(points, { color: lines.get(ride.line).color, weight: 5.5, opacity: 1, interactive: false }).addTo(this.routeLayer);
        for (const pt of points) {
          this.L.circleMarker(pt, { radius: 3, color: "#fff", weight: 1.4, fillColor: "#173b32", fillOpacity: 1, interactive: false }).addTo(this.routeLayer);
        }
      }
      const access = [
        [from, stops[route.firstWalk.station]],
        [stops[route.lastWalk.station], to],
      ];
      for (const [start, end] of access) {
        this.L.polyline([point(start), point(end)], {
          color: "#254840", weight: 2.5, opacity: .88, dashArray: "4 6", interactive: false,
        }).addTo(this.routeLayer);
      }
    }
    if (fit && !this.isExploring) this.fit();
  }

  fit() {
    if (!this.map || !this.container.clientWidth || !this.container.clientHeight) return;
    if (this.isExploring) {
      if (this.explorePlaces?.length) this.fitPlaces(this.explorePlaces);
      else if (this.center) this.map.setView(this.center, 12);
      return;
    }
    if (this.boundsPoints?.length > 1) {
      this.map.fitBounds(this.boundsPoints, { paddingTopLeft: [33, 75], paddingBottomRight: [58, 50], maxZoom: 15, animate: false });
    } else if (this.boundsPoints?.length) {
      this.map.setView(this.boundsPoints[0], 14);
    } else if (this.center) {
      this.map.setView(this.center, 12);
    }
  }

  reveal() {
    this.map?.invalidateSize({ pan: false });
    this.fit();
    this.showStreetMap();
  }
}

function point(place) {
  return [place.lat, place.lon];
}
