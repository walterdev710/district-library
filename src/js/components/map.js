// Map of the library location: an OpenStreetMap embed with a marker.
// No API key and no extra library; the coordinates come from contacts.json.

const OSM = 'https://www.openstreetmap.org';

// A box around the point; the span shrinks by half for every zoom level.
export function bbox({ lat, lng, zoom }) {
  const span = 360 / 2 ** zoom;
  const round = (n) => n.toFixed(5);
  return [lng - span, lat - span / 2, lng + span, lat + span / 2].map(round).join(',');
}

export function mapEmbedUrl(location) {
  return `${OSM}/export/embed.html?bbox=${bbox(location)}&layer=mapnik&marker=${location.lat},${location.lng}`;
}

export function mapLinkUrl({ lat, lng, zoom }) {
  return `${OSM}/?mlat=${lat}&mlon=${lng}#map=${zoom}/${lat}/${lng}`;
}

export function mapHTML(location, title) {
  return `
    <figure class="map">
      <iframe class="map__frame" src="${mapEmbedUrl(location)}" title="${title}" loading="lazy"></iframe>
      <figcaption class="map__caption">
        <a class="map__link" href="${mapLinkUrl(location)}" target="_blank" rel="noopener">Open a larger map</a>
      </figcaption>
    </figure>`;
}
