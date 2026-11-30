// Flowbite Pro shell on the full-screen displays (kiosk, vyveska): show and hide only.
// ES5 for old Smart TV browsers. The drawer itself is Flowbite's (data-drawer-* attributes);
// this file decides whether the shell is visible at all. The page's own stylesheet keeps
// .display-shell hidden until <body> has .shell-open.
(function () {
  var OPEN_CLASS = 'shell-open';
  var IDLE_MS = 60000;
  var body = document.body;
  var navbar = document.getElementById('display-navbar');
  var closeButton = document.getElementById('display-shell-close');
  var idleTimer = null;

  if (!body || !navbar) return;

  function isOpen() {
    return (' ' + body.className + ' ').indexOf(' ' + OPEN_CLASS + ' ') !== -1;
  }

  function hideDrawer() {
    var instances = window.FlowbiteInstances;
    var drawer = instances && instances.getInstance
      ? instances.getInstance('Drawer', 'display-sidebar') : null;
    if (drawer && drawer.isVisible && drawer.isVisible()) drawer.hide();
  }

  function inShell(el) {
    var sidebar = document.getElementById('display-sidebar');
    return !!el && (navbar.contains(el) || (sidebar && sidebar.contains(el)));
  }

  function close() {
    if (!isOpen()) return;
    hideDrawer();
    // Focus must not stay on a control that is about to be hidden.
    if (inShell(document.activeElement)) document.activeElement.blur();
    body.className = (' ' + body.className + ' ').replace(' ' + OPEN_CLASS + ' ', ' ')
      .replace(/^\s+|\s+$/g, '');
    if (idleTimer) clearTimeout(idleTimer);
    idleTimer = null;
  }

  function armIdle() {
    if (idleTimer) clearTimeout(idleTimer);
    idleTimer = setTimeout(close, IDLE_MS);
  }

  function open() {
    if (isOpen()) return;
    body.className = body.className ? body.className + ' ' + OPEN_CLASS : OPEN_CLASS;
    // A browser without cascade layers drops the Tailwind build, so the shell would render
    // unstyled over the beer list; keep the display clean there instead.
    if (window.getComputedStyle && window.getComputedStyle(navbar).position !== 'fixed') {
      close();
      return;
    }
    var toggle = document.getElementById('display-shell-toggle');
    if (toggle) toggle.focus();
    armIdle();
  }

  document.addEventListener('keydown', function (e) {
    var key = e.key || '';
    if (key === 'm' || key === 'M' || e.keyCode === 77) {
      if (isOpen()) close(); else open();
    } else if (key === 'Escape' || e.keyCode === 27) {
      close();
    } else if (isOpen()) {
      armIdle();
    }
  });

  document.addEventListener('mousemove', function () { if (isOpen()) armIdle(); });
  document.addEventListener('touchstart', function () { if (isOpen()) armIdle(); });
  if (closeButton) closeButton.addEventListener('click', close);

  if (/[?&]shell=1(&|$)/.test(window.location.search)) open();

  window.displayShell = { open: open, close: close, isOpen: isOpen };
})();
