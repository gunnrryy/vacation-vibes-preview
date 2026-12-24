/* Marks the section being read in the country pages' contents list.
   Browsers with scroll-target-group do the visual part in CSS; the others use an IntersectionObserver. */
(function () {
  'use strict';
  var links = document.querySelectorAll('.spy a');
  if (!links.length) return;
  function mark(current) {
    links.forEach(function (a) {
      if (a === current) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
  }
  if (CSS.supports('scroll-target-group: auto')) {
    // Two frames, because the browser updates :target-current after the scroll event.
    var sync = function () { requestAnimationFrame(function () { requestAnimationFrame(function () { mark(document.querySelector('.spy a:target-current')); }); }); };
    sync();
    document.addEventListener('scrollend', sync);
    addEventListener('hashchange', sync);
    return;
  }
  var seen = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) { if (e.isIntersecting) mark(document.querySelector('.spy a[href="#' + e.target.id + '"]')); });
  }, { rootMargin: '-40% 0px -55% 0px' });
  links.forEach(function (a) { var s = document.querySelector(a.getAttribute('href')); if (s) seen.observe(s); });
})();
