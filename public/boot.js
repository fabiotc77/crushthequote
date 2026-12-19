// Removes the prerendered marketing block before first paint where the
// React app is NOT the marketing site (app dashboard root, auth, proposal
// links), so users never see a flash of website copy. On marketing routes
// the static content stays until React mounts and replaces #root.
(function () {
  var host = window.location.hostname.toLowerCase()
  var path = window.location.pathname
  var isAppRoot = (host === 'app.crushthequote.com' || host === 'localhost' || host === '127.0.0.1') && path === '/'
  var isAppRoute = path === '/login' || path === '/join' || path.indexOf('/p/') === 0
  if (isAppRoot || isAppRoute) {
    var el = document.getElementById('seo-static')
    if (el) el.remove()
  }
})()
