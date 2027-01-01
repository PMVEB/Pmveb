/* Sends each event from the browser (Pixel) and the server (Conversions API) with one shared ID. */
!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
fbq('set', 'autoConfig', false, '1479195984427763');
fbq('init', '1479195984427763');

(function () {
  function cookie(n) { var m = document.cookie.match('(?:^|; )' + n + '=([^;]*)'); return m ? m[1] : ''; }
  function keep(n, v) { document.cookie = n + '=' + v + '; max-age=7776000; path=/; SameSite=Lax; Secure'; }
  var click = new URLSearchParams(location.search).get('fbclid');
  if (click && !cookie('_fbc')) keep('_fbc', 'fb.1.' + Date.now() + '.' + click);
  if (!cookie('_fbp')) keep('_fbp', 'fb.1.' + Date.now() + '.' + Math.floor(Math.random() * 1e10));

  window.track = function (name, data) {
    // Send each event only once per visit, even after a refresh, back button or double tap.
    var key = 'sent_' + name + (name === 'PageView' ? location.pathname : '');
    try { if (sessionStorage.getItem(key)) return; sessionStorage.setItem(key, '1'); } catch (e) {}
    var id = name + '.' + Date.now() + '.' + Math.random().toString(36).slice(2, 10);
    var custom = name === 'OrderNowClick';
    fbq(custom ? 'trackCustom' : 'track', name, data || {}, { eventID: id });
    fetch('/api/event', {
      method: 'POST', keepalive: true,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ event_name: name, event_id: id, url: location.href, fbp: cookie('_fbp'), fbc: cookie('_fbc') })
    }).catch(function () {});
  };
  track('PageView');
})();
