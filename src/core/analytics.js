// Provider-agnostic analytics layer. Components call track(name, props);
// providers decide where events go. Swap ConsoleProvider for GA4, Segment,
// PostHog, or a first-party endpoint without touching the UI.
//
// Event names used by the app:
// space_viewed, scene_viewed, hotspot_clicked, material_viewed, product_viewed,
// favourite_added, favourite_removed, external_link_clicked, document_opened,
// guided_tour_started, guided_tour_step, compare_opened, map_opened,
// library_filtered, link_copied

const providers = [];
const buffer = [];

export const ConsoleProvider = {
  name: 'console',
  send(evt) { if (window.__TOUR_DEBUG__) console.info('[analytics]', evt.name, evt.props); }
};

export function registerProvider(p) { providers.push(p); }

export function track(name, props = {}) {
  const evt = { name, props, ts: new Date().toISOString() };
  buffer.push(evt);
  if (buffer.length > 500) buffer.shift();
  providers.forEach((p) => { try { p.send(evt); } catch (_) { /* never break UI */ } });
}

export const getEventBuffer = () => buffer.slice();
window.__tourEvents = getEventBuffer;
