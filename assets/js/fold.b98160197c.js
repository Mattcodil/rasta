// Fallback for browsers without CSS scroll-driven animations (e.g. Firefox).
// Where CSS supports them, this file does nothing and the fold runs in pure CSS.
(function () {
  var fold = document.querySelector('.fold');
  if (!fold) return;
  if (window.CSS && CSS.supports && CSS.supports('animation-timeline', 'view()')) return;
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var stage = fold.querySelector('.fold__stage');
  var ticking = false;
  fold.classList.add('fold--js');
  function update() {
    ticking = false;
    var r = fold.getBoundingClientRect();
    var span = r.height - window.innerHeight;
    var p = span > 0 ? Math.min(1, Math.max(0, -r.top / span)) : 1;
    stage.style.setProperty('--p', p.toFixed(4));
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  update();
})();
