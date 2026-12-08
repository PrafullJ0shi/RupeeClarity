/* Sections rise and fade in once as they scroll into view. Only runs when the
   visitor has not asked for reduced motion; otherwise everything is already shown. */
(function () {
  "use strict";
  var items = document.querySelectorAll(".reveal");
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce || !("IntersectionObserver" in window)) {
    Array.prototype.forEach.call(items, function (el) { el.classList.add("in"); });
    return;
  }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
    });
  }, { rootMargin: "0px 0px -8% 0px", threshold: 0.02 });
  Array.prototype.forEach.call(items, function (el) { io.observe(el); });
  /* A link to a section further down must never land on a blank section. */
  window.addEventListener("hashchange", function () {
    var t = document.querySelector(location.hash || "#none");
    if (t && t.classList) t.classList.add("in");
  });
})();
