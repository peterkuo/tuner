'use strict';

// Keep website-only services out of the portable file.
// Each direct language link identifies its own page for search engines.
const canonical = document.querySelector('link[rel="canonical"]');
function updateCanonical() {
  const lang = new URLSearchParams(location.search).get('lang');
  const alternate = [...document.querySelectorAll('link[hreflang]')].find(link =>
    link.hreflang === (Object.hasOwn(messages,lang) ? lang : 'x-default'));
  canonical.href = alternate.href;
}
updateCanonical();
document.getElementById('language').addEventListener('change',updateCanonical);
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('./sw.js', {updateViaCache:'none'})
    .catch(error => console.warn('Offline cache unavailable', error));
}
