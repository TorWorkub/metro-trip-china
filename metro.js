const TRANSFER_SECONDS = 240;
const MAX_WALK_METERS = 2500;

class MinQueue {
  items = [];

  push(priority, value) {
    const entry = { priority, value };
    let index = this.items.length;
    while (index > 0) {
      const parent = Math.floor((index - 1) / 2);
      if (this.items[parent].priority <= priority) break;
      this.items[index] = this.items[parent];
      index = parent;
    }
    this.items[index] = entry;
  }

  pop() {
    const first = this.items[0];
    const last = this.items.pop();
    if (!this.items.length) return first;
    let index = 0;
    while (index * 2 + 1 < this.items.length) {
      let child = index * 2 + 1;
      if (this.items[child + 1]?.priority < this.items[child].priority) child++;
      if (last.priority <= this.items[child].priority) break;
      this.items[index] = this.items[child];
      index = child;
    }
    this.items[index] = last;
    return first;
  }
}

export function distanceMeters(a, b) {
  const radians = Math.PI / 180;
  const latitude = (b.lat - a.lat) * radians / 2;
  const longitude = (b.lon - a.lon) * radians / 2;
  const h = Math.sin(latitude) ** 2 + Math.cos(a.lat * radians) * Math.cos(b.lat * radians) * Math.sin(longitude) ** 2;
  return 12742000 * Math.asin(Math.sqrt(Math.min(1, h)));
}

export function createNetwork(data) {
  const stops = data.stops.map(([zh, en, lat, lon], id) => ({ id, zh, en, lat, lon }));
  const lines = new Map(Object.entries(data.lines).map(([id, [zh, en, label, color, loop]]) => [
    Number(id), { zh, en, label, color, loop },
  ]));
  const direct = stops.map(() => []);
  const adjacency = stops.map(() => []);
  for (const [start, ...ride] of data.rides) direct[start].push(ride);
  for (const [start, ...link] of data.adjacent) adjacency[start].push(link);
  return { stops, lines, direct, adjacency, edges: data.adjacent };
}

function walkOptions(network, place) {
  if (place.station !== undefined) {
    return [{ station: place.station, meters: 0, seconds: 0 }];
  }
  const accessStation = place.shuttle || place.exit?.station;
  const reference = accessStation && network.stops.find(stop => stop.zh === accessStation);
  if (reference) {
    const meters = distanceMeters(place, reference);
    if (place.shuttle) return [{ station: reference.id, meters, seconds: 0, mode: "shuttle" }];
    return [{ station: reference.id, meters, seconds: Math.round(meters * 1.25 / 1.2) }];
  }
  const candidates = network.stops
    .map(stop => ({ station: stop.id, meters: distanceMeters(place, stop) }))
    .filter(option => option.meters < MAX_WALK_METERS)
    .sort((a, b) => a.meters - b.meters);
  const nearest = candidates[0]?.meters ?? 0;
  return candidates
    .slice(0, 6)
    .filter(option => option.meters <= nearest + 650)
    .map(option => ({ ...option, seconds: Math.round(option.meters * 1.25 / 1.2) }));
}

function bestPath(network, origin, destination, line) {
  const queue = new MinQueue();
  const costs = new Map([[origin, 0]]);
  const parents = new Map();
  // Some data edges summarize several stops. When their duration ties the
  // individual edges, keep the itinerary with all of its intermediate stops.
  const secondsWeight = network.stops.length + 1;
  queue.push(0, origin);
  while (queue.items.length) {
    const { priority, value } = queue.pop();
    if (priority !== costs.get(value)) continue;
    if (value === destination) break;
    for (const [next, edgeLine, seconds] of network.adjacency[value]) {
      if (edgeLine !== line) continue;
      const cost = priority + seconds * secondsWeight - 1;
      if (cost >= (costs.get(next) ?? Infinity)) continue;
      costs.set(next, cost);
      parents.set(next, value);
      queue.push(cost, next);
    }
  }
  if (!costs.has(destination)) return [];
  const stops = [destination];
  while (stops.at(-1) !== origin) stops.push(parents.get(stops.at(-1)));
  return stops.reverse();
}

function headingFor(network, line, path) {
  const firstNext = network.stops[path[1]];
  if (network.lines.get(line).loop) return { next: firstNext };
  const seen = new Set(path);
  const terminals = new Set();
  const remaining = [[path.at(-1), path.at(-2)]];
  while (remaining.length) {
    const [stop, previous] = remaining.pop();
    const onward = network.adjacency[stop].filter(([next, edgeLine]) => next !== previous && edgeLine === line);
    if (!onward.length) terminals.add(stop);
    for (const [next] of onward) {
      if (seen.has(next)) continue;
      seen.add(next);
      remaining.push([next, stop]);
    }
  }
  return { next: firstNext, terminal: terminals.size === 1 ? network.stops[[...terminals][0]] : null };
}

export function planRoute(network, from, to) {
  const starts = walkOptions(network, from);
  const ends = new Map(walkOptions(network, to).map(option => [option.station, option]));
  if (!starts.length || !ends.size) return null;

  const count = network.stops.length;
  const queue = new MinQueue();
  const costs = Array(count * 2).fill(Infinity);
  const steps = Array(count * 2);
  for (const start of starts) {
    costs[start.station] = start.seconds;
    steps[start.station] = { walk: start };
    queue.push(start.seconds, start.station);
  }

  let bestCost = Infinity;
  let finish;
  while (queue.items.length) {
    const { priority, value: state } = queue.pop();
    if (priority >= bestCost) break;
    if (priority !== costs[state]) continue;
    const station = state % count;
    const boarded = state >= count;
    const lastWalk = ends.get(station);
    const connectsShuttle = steps[state].walk?.mode === "shuttle" || lastWalk?.mode === "shuttle";
    if ((boarded || connectsShuttle) && lastWalk && priority + lastWalk.seconds < bestCost) {
      bestCost = priority + lastWalk.seconds;
      finish = state;
    }
    for (const [next, line, seconds, wait] of network.direct[station]) {
      const nextState = next + count;
      const cost = priority + seconds + wait + (boarded ? TRANSFER_SECONDS : 0);
      if (cost >= costs[nextState]) continue;
      costs[nextState] = cost;
      steps[nextState] = { previous: state, line, seconds, wait };
      queue.push(cost, nextState);
    }
  }
  if (finish === undefined) return null;

  const rides = [];
  let state = finish;
  while (!steps[state].walk) {
    const { previous, line, seconds, wait } = steps[state];
    const path = bestPath(network, previous % count, state % count, line);
    rides.push({ line, seconds, wait, path, ...headingFor(network, line, path) });
    state = previous;
  }
  return {
    rides: rides.reverse(),
    firstWalk: steps[state].walk,
    lastWalk: ends.get(finish % count),
    seconds: bestCost,
    transferSeconds: TRANSFER_SECONDS,
  };
}
