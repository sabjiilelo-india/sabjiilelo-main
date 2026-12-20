/**
 * A tiny self-contained Leaflet + OpenStreetMap page used to pick a delivery location by moving the map
 * under a fixed centre pin. It runs inside a WebView on mobile and an iframe on web, and reports the
 * pin position to the host app with postMessage:
 *   { type: 'ready' } once the map is up
 *   { type: 'move', lat, lng } whenever the map stops moving (drag, zoom or tap)
 * No API key is needed. Map tiles are served by OpenStreetMap, so keep the attribution on the map.
 */
export interface MapPickerOptions {
  lat: number;
  lng: number;
  zoom?: number;
}

export interface MapPickerMessage {
  type: 'ready' | 'move';
  lat?: number;
  lng?: number;
}

export function mapPickerHtml({ lat, lng, zoom = 17 }: MapPickerOptions): string {
  const start = JSON.stringify({ lat, lng, zoom });
  return `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" />
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" integrity="sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=" crossorigin="" />
<style>
  html, body, #map { height: 100%; margin: 0; padding: 0; background: #eef3ea; }
  #pin { position: absolute; left: 50%; top: 50%; width: 36px; height: 48px; margin: -46px 0 0 -18px; z-index: 1000; pointer-events: none; transition: transform .15s ease; }
  #pin.lift { transform: translateY(-8px); }
  #shadow { position: absolute; left: 50%; top: 50%; width: 12px; height: 5px; margin: -2px 0 0 -6px; border-radius: 50%; background: rgba(0,0,0,.28); z-index: 999; pointer-events: none; }
  #err { position: absolute; inset: 0; display: none; align-items: center; justify-content: center; text-align: center; padding: 24px; font: 14px sans-serif; color: #555; z-index: 2000; background: #f7f5ee; }
</style>
</head>
<body>
<div id="map"></div>
<div id="shadow"></div>
<svg id="pin" viewBox="0 0 36 48" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <path d="M18 0C8.06 0 0 8.06 0 18c0 13.5 18 30 18 30s18-16.5 18-30C36 8.06 27.94 0 18 0z" fill="#1f7a3d"/>
  <circle cx="18" cy="18" r="7" fill="#fff"/>
</svg>
<div id="err">The map could not load. Check your internet connection, or enter your pincode instead.</div>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js" integrity="sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=" crossorigin=""></script>
<script>
(function () {
  var start = ${start};
  function send(msg) {
    var s = JSON.stringify(msg);
    if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(s);
    else if (window.parent !== window) window.parent.postMessage(s, '*');
  }
  if (!window.L) { document.getElementById('err').style.display = 'flex'; return; }
  var map = L.map('map', { zoomControl: true, attributionControl: true }).setView([start.lat, start.lng], start.zoom);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
  }).addTo(map);
  var pin = document.getElementById('pin');
  map.on('movestart', function () { pin.classList.add('lift'); });
  map.on('moveend', function () {
    pin.classList.remove('lift');
    var c = map.getCenter();
    send({ type: 'move', lat: c.lat, lng: c.lng });
  });
  // Tapping the map moves the pin there.
  map.on('click', function (e) { map.panTo(e.latlng); });
  send({ type: 'ready' });
  var c0 = map.getCenter();
  send({ type: 'move', lat: c0.lat, lng: c0.lng });
})();
</script>
</body>
</html>`;
}

/** Parses a postMessage payload from the map page; returns null for anything else. */
export function parseMapMessage(raw: unknown): MapPickerMessage | null {
  try {
    const m = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (m && typeof m === 'object' && ((m as MapPickerMessage).type === 'ready' || (m as MapPickerMessage).type === 'move')) return m as MapPickerMessage;
  } catch {
    /* not ours */
  }
  return null;
}
