// Removes the prerendered SEO block before first paint on every route:
// React renders the real page, crawlers without JS still read the static
// copy in the HTML. Users never see a flash of plain website text.
(function () {
  var el = document.getElementById('seo-static')
  if (el) el.remove()
})()
