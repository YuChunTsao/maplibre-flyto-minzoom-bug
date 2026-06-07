import type * as MapLibreType from 'maplibre-gl';

const INITIAL_CENTER: [number, number] = [121.23114571259566, 25.080522249700618];
const TARGET_CENTER: [number, number] = [139.77810166997398, 35.54834651156108];
const INITIAL_ZOOM = 13;
const BOUNDS_OFFSET = 0.05;
const STYLE = 'https://tiles.openfreemap.org/styles/bright';
const DEFAULT_MAP_MIN_ZOOM = 10;
const DEFAULT_DURATION = 10000;

type ML = typeof MapLibreType;
type MapInstance = MapLibreType.Map;

let mapBefore: MapInstance | null = null;
let mapAfter: MapInstance | null = null;
let mlBefore: ML | null = null;
let mlAfter: ML | null = null;
let pointsBefore: [number, number][] = [];
let pointsAfter: [number, number][] = [];
let flightsActive = 0;
let syncing = false;
let currentZoomSpan: HTMLSpanElement | null

function getMapMinZoom(): number {
  return parseFloat((document.getElementById('mapMinZoom') as HTMLInputElement).value);
}

function getDuration(): number {
  return parseInt((document.getElementById('duration') as HTMLInputElement).value, 10);
}

function emptyLine() {
  return {
    type: 'Feature' as const,
    geometry: { type: 'LineString' as const, coordinates: [] as [number, number][] },
    properties: {},
  };
}

function setupTrajectory(map: MapInstance, color: string): void {
  map.on('load', () => {
    map.addSource('trajectory', { type: 'geojson', data: emptyLine() });
    map.addLayer({
      id: 'trajectory-line',
      type: 'line',
      source: 'trajectory',
      paint: { 'line-color': color, 'line-width': 3 },
    });
  });
  // No move listener here — recording starts/stops with each flight
}

function setupMapSync(): void {
  const syncTo = (source: MapInstance, target: MapInstance) => {
    source.on('move', () => {
      if (syncing || flightsActive > 0) return;
      syncing = true;
      target.jumpTo({
        center: source.getCenter(),
        zoom: source.getZoom(),
        bearing: source.getBearing(),
        pitch: source.getPitch(),
      });
      syncing = false;
    });
  };
  syncTo(mapBefore!, mapAfter!);
  syncTo(mapAfter!, mapBefore!);
}

function startTrajectoryRecording(
  map: MapInstance,
  points: [number, number][],
  minZoom: number
): void {
  flightsActive++;
  map.setMinZoom(minZoom);
  points.length = 0;
  (map.getSource('trajectory') as MapLibreType.GeoJSONSource | undefined)?.setData(emptyLine());

  const moveHandler = () => {
    const { lng, lat } = map.getCenter();
    points.push([lng, lat]);
    (map.getSource('trajectory') as MapLibreType.GeoJSONSource | undefined)?.setData({
      type: 'Feature',
      geometry: { type: 'LineString', coordinates: points },
      properties: {},
    });
  };
  map.on('move', moveHandler);

  map.once('moveend', () => {
    map.off('move', moveHandler);
    map.setMinZoom(0);
    flightsActive--;
  });
}

function initMap(ml: ML, containerId: string): MapInstance {
  const map = new ml.Map({
    container: containerId,
    style: STYLE,
    center: INITIAL_CENTER,
    zoom: INITIAL_ZOOM,
    // no minZoom — applied transiently during each flight
  });
  map.addControl(new ml.NavigationControl(), 'top-right');

  map.on('load', () => {
    currentZoomSpan = document.getElementById('currentZoom') as HTMLElement
    currentZoomSpan.innerText = map.getZoom().toFixed(2).toString();
  })

  map.on('zoom', () => {
    currentZoomSpan!.innerText = map.getZoom().toFixed(2).toString();
  })

  return map;
}

function reinitMaps(): void {
  if (mapBefore) mapBefore.remove();
  if (mapAfter) mapAfter.remove();
  flightsActive = 0;
  pointsBefore = [];
  pointsAfter = [];

  mapBefore = initMap(mlBefore!, 'map-before');
  mapAfter = initMap(mlAfter!, 'map-after');

  setupTrajectory(mapBefore, '#ef4444');
  setupTrajectory(mapAfter, '#22c55e');
  setupMapSync();
}

function triggerFitBounds(): void {
  if (!mapBefore || !mapAfter) return;

  const duration = getDuration();
  const mapMinZoom = getMapMinZoom();

  startTrajectoryRecording(mapBefore, pointsBefore, mapMinZoom);
  startTrajectoryRecording(mapAfter, pointsAfter, mapMinZoom);

  const options: MapLibreType.FitBoundsOptions = {
    duration,
    padding: 40,
  };

  const [lng, lat] = TARGET_CENTER;
  const bounds: [MapLibreType.LngLatLike, MapLibreType.LngLatLike] = [
    [lng - BOUNDS_OFFSET, lat - BOUNDS_OFFSET],
    [lng + BOUNDS_OFFSET, lat + BOUNDS_OFFSET],
  ];

  mapBefore.fitBounds(bounds, options);
  mapAfter.fitBounds(bounds, options);
}

async function main(): Promise<void> {
  [mlBefore, mlAfter] = await Promise.all([
    import('./libs/before/maplibre-gl.mjs'),
    import('./libs/after/maplibre-gl.mjs'),
  ]) as [ML, ML];
  mlBefore.setWorkerUrl(import.meta.env.BASE_URL + 'before/maplibre-gl-worker.mjs');
  mlAfter.setWorkerUrl(import.meta.env.BASE_URL + 'after/maplibre-gl-worker.mjs');

  (document.getElementById('mapMinZoom') as HTMLInputElement).value = String(DEFAULT_MAP_MIN_ZOOM);
  (document.getElementById('duration') as HTMLInputElement).value = String(DEFAULT_DURATION);

  reinitMaps();

  document.getElementById('btnFitBounds')!.addEventListener('click', triggerFitBounds);
  document.getElementById('btnReset')!.addEventListener('click', reinitMaps);
}

main().catch(console.error);
