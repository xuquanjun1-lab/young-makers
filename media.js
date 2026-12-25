/* Request offscreen media near the viewport, rather than several screens early. */
(() => {
  const observer = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const image = entry.target;
      image.src = image.dataset.src;
      delete image.dataset.src;
      observer.unobserve(image);
    }
  }, {rootMargin: '240px 0px'}) : null;
  function defer(image, src) {
    image.decoding = 'async';
    if (!observer) { image.src = src; return; }
    image.dataset.src = src;
    image.src = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
    observer.observe(image);
  }
  window.SiteMedia = {defer, observe(root = document) {
    root.querySelectorAll('img[data-src]').forEach(image => defer(image, image.dataset.src));
  }};
})();
