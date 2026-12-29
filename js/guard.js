/* Inspect guard: on the live site, opening the browser's developer tools (Inspect) closes the page,
   and the usual ways in (right-click, F12, Ctrl+Shift+I/J/C, Ctrl+U) do nothing.
   Off when the site is opened from your own computer (file:// or localhost), so you can still work on it there.
   To try it locally anyway, open the page with ?guard at the end of the address. */
(function () {
  'use strict';
  var local = !/^https?:$/.test(location.protocol) || /^(localhost|127\.0\.0\.1|\[::1\]|0\.0\.0\.0)$/.test(location.hostname);
  if (local && !/[?&]guard\b/.test(location.search)) return;

  var gone = false;
  function leave() {
    if (gone) return;
    gone = true;
    try { document.documentElement.innerHTML = ''; } catch (e) { /* ignore */ }
    location.replace('about:blank');
  }

  // keys that open the tools or the page source
  addEventListener('keydown', function (e) {
    var k = (e.key || '').toUpperCase(), ctrl = e.ctrlKey || e.metaKey;
    if (k === 'F12' ||
        (ctrl && e.shiftKey && (k === 'I' || k === 'J' || k === 'C' || k === 'K')) ||
        (e.metaKey && e.altKey && (k === 'I' || k === 'J' || k === 'C')) ||
        (ctrl && (k === 'U' || k === 'S'))) {
      e.preventDefault(); e.stopPropagation();
    }
  }, true);
  addEventListener('contextmenu', function (e) { e.preventDefault(); }, true);

  // A `debugger` line does nothing while the tools are closed. While they are open, the browser stops on it,
  // so it takes far longer than it should: that is how an open Inspect window is noticed.
  // It runs from a throwaway function, so if the tools stop there they show only that one line.
  var trap = new Function('debugger');
  function check() {
    if (gone) return;
    var t = performance.now();
    trap();
    if (performance.now() - t > 200) leave();
  }
  setInterval(check, 1000);
  check();
})();
