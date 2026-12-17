// Map of the library location, built from OpenStreetMap raster tiles with a
// marker in the middle and zoom buttons. No API key, no WebGL, no library:
// the coordinates come from contacts.json.

const OSM = 'https://www.openstreetmap.org';
const TILE = 256; // px
const BOX = { width: 1280, height: 640 }; // area covered by tiles, centred on the marker
export const ZOOM = { min: 12, max: 18 };

// Web Mercator: latitude/longitude to world pixels at a zoom level.
export function project({ lat, lng }, zoom) {
  const size = TILE * 2 ** zoom;
  const sin = Math.sin((lat * Math.PI) / 180);
  return {
    x: ((lng + 180) / 360) * size,
    y: (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * size,
  };
}

export function tileUrl(zoom, x, y) {
  return `https://tile.openstreetmap.org/${zoom}/${x}/${y}.png`;
}

// Tiles covering BOX around the point; offsets are from the point, in px.
export function tilesFor(location, zoom) {
  const centre = project(location, zoom);
  const left = centre.x - BOX.width / 2;
  const top = centre.y - BOX.height / 2;
  const tiles = [];
  for (let y = Math.floor(top / TILE); y <= Math.floor((top + BOX.height) / TILE); y += 1) {
    for (let x = Math.floor(left / TILE); x <= Math.floor((left + BOX.width) / TILE); x += 1) {
      tiles.push({ url: tileUrl(zoom, x, y), dx: Math.round(x * TILE - centre.x), dy: Math.round(y * TILE - centre.y) });
    }
  }
  return tiles;
}

export function tilesHTML(location, zoom) {
  return tilesFor(location, zoom).map((tile) => `
    <img class="map__tile" src="${tile.url}" alt="" width="${TILE}" height="${TILE}"
      style="left: calc(50% + ${tile.dx}px); top: calc(50% + ${tile.dy}px)">`).join('');
}

export function mapLinkUrl({ lat, lng, zoom }) {
  return `${OSM}/?mlat=${lat}&mlon=${lng}#map=${zoom}/${lat}/${lng}`;
}

export function mapHTML(location, label) {
  return `
    <figure class="map">
      <div class="map__frame">
        <div class="map__tiles" role="img" aria-label="${label}" data-map-tiles>${tilesHTML(location, location.zoom)}</div>
        <span class="map__marker" aria-hidden="true"></span>
        <div class="map__zoom">
          <button class="map__button" type="button" data-zoom="1" aria-label="Zoom in">+</button>
          <button class="map__button" type="button" data-zoom="-1" aria-label="Zoom out">−</button>
        </div>
        <p class="map__error" data-map-error hidden>The map could not load. The address is next to it.</p>
      </div>
      <figcaption class="map__caption">
        Map data © <a class="map__link" href="${OSM}/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors.
        <a class="map__link" href="${mapLinkUrl(location)}" target="_blank" rel="noopener">Open a larger map</a>
      </figcaption>
    </figure>`;
}

// Zoom buttons and the message shown when the tiles cannot be loaded.
export function initMap(figure, location) {
  const tiles = figure.querySelector('[data-map-tiles]');
  const buttons = figure.querySelectorAll('[data-zoom]');
  let zoom = location.zoom;

  function setZoom(next) {
    zoom = Math.min(ZOOM.max, Math.max(ZOOM.min, next));
    tiles.innerHTML = tilesHTML(location, zoom);
    buttons[0].disabled = zoom === ZOOM.max;
    buttons[1].disabled = zoom === ZOOM.min;
  }

  buttons.forEach((button) => button.addEventListener('click', () => setZoom(zoom + Number(button.dataset.zoom))));
  // Image errors do not bubble, so listen in the capture phase.
  tiles.addEventListener('error', () => {
    figure.querySelector('[data-map-error]').hidden = false;
  }, true);

  setZoom(zoom);
  return {
    get zoom() {
      return zoom;
    },
    setZoom,
  };
}
