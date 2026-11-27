// Dieline calculator: draws a simple tuck-end carton dieline (SVG) from L x W x H.
// Plain JS, no dependencies. The geometry is a rough starting point, not a production die.
(function (root) {
  'use strict';

  var FA = '۰۱۲۳۴۵۶۷۸۹';

  function fa(n) {
    var r = Math.round(n * 10) / 10;
    var s = String(r);
    return s.replace(/\d/g, function (d) { return FA.charAt(+d); }).replace('.', '٫');
  }

  function r1(n) { return Math.round(n * 100) / 100; }

  // Accepts Persian/Arabic digits and a comma or Arabic decimal separator.
  function parseNum(v) {
    var s = String(v == null ? '' : v).trim();
    s = s.replace(/[۰-۹]/g, function (d) { return FA.indexOf(d); })
         .replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); })
         .replace(/[٫,،]/g, '.');
    if (!/^\d+(\.\d+)?$/.test(s)) return NaN;
    return parseFloat(s);
  }

  // p = {L, W, H, t, style}; L, W, H are inside dimensions in mm.
  function geometry(p) {
    var t = p.t;
    var l = p.L + t;          // panel width of the long sides
    var w = p.W + t;          // panel width of the short sides
    var h = p.H + 2 * t;      // body height
    var g = Math.min(15, w * 0.6);               // glue flap width
    var tk = Math.min(20, Math.max(10, w * 0.3)); // tuck insertion length
    var F = w + tk;                              // total length of a tuck flap
    var dd = w * 0.5;                            // dust flap length
    var ds = Math.min(dd * 0.4, w / 3);          // dust flap corner cut
    var tc = tk * 0.45;                          // tuck corner cut
    var gs = Math.min(8, h / 4);                 // glue flap corner cut

    var a0 = g, a1 = a0 + l, a2 = a1 + w, a3 = a2 + l, a4 = a3 + w;
    var yT = F, yB = F + h;
    var width = a4, height = h + 2 * F;

    // tuck panels: top always on the back panel (3rd); bottom on the front (1st) for
    // reverse tuck end, or on the back panel for straight tuck end.
    var topTuck = [a2, a3];
    var botTuck = p.style === 'ste' ? [a2, a3] : [a0, a1];

    var pts = [];
    function pt(x, y) { pts.push([x, y]); }
    function dust(x1, x2, y, dir, forward) {
      var seq = [[x1, y], [x1 + ds, y + dir * dd], [x2 - ds, y + dir * dd], [x2, y]];
      if (!forward) seq.reverse();
      seq.forEach(function (q) { pt(q[0], q[1]); });
    }
    function tuck(x1, x2, y, dir, forward) {
      var seq = [[x1, y], [x1, y + dir * w], [x1 + tc, y + dir * F],
                 [x2 - tc, y + dir * F], [x2, y + dir * w], [x2, y]];
      if (!forward) seq.reverse();
      seq.forEach(function (q) { pt(q[0], q[1]); });
    }

    // start at the top of the glue flap, go down, along the bottom, up, back along the top
    pt(a0, yT); pt(0, yT + gs); pt(0, yB - gs); pt(a0, yB);
    if (botTuck[0] === a0) tuck(a0, a1, yB, 1, true); else pt(a1, yB);
    dust(a1, a2, yB, 1, true);
    if (botTuck[0] === a2) tuck(a2, a3, yB, 1, true); else pt(a3, yB);
    dust(a3, a4, yB, 1, true);
    pt(a4, yT);
    dust(a3, a4, yT, -1, false);
    tuck(a2, a3, yT, -1, false);
    dust(a1, a2, yT, -1, false);
    pt(a0, yT);

    var outline = 'M' + pts.map(function (q) { return r1(q[0]) + ' ' + r1(q[1]); }).join(' L') + 'Z';

    var folds = [];
    function seg(x1, y1, x2, y2) { folds.push('M' + r1(x1) + ' ' + r1(y1) + ' L' + r1(x2) + ' ' + r1(y2)); }
    [a0, a1, a2, a3].forEach(function (x) { seg(x, yT, x, yB); });
    seg(a1, yT, a2, yT); seg(a2, yT, a3, yT); seg(a3, yT, a4, yT);
    seg(a1, yB, a2, yB); seg(a3, yB, a4, yB);
    seg(botTuck[0], yB, botTuck[1], yB);
    seg(topTuck[0], yT - w, topTuck[1], yT - w);
    seg(botTuck[0], yB + w, botTuck[1], yB + w);

    return {
      l: l, w: w, h: h, g: g, F: F, tk: tk, dd: dd,
      xs: [0, a0, a1, a2, a3, a4], width: width, height: height,
      outline: outline, folds: folds.join(' '), yT: yT, yB: yB
    };
  }

  // Screen version with dimension lines; Persian digits in labels.
  function drawing(geo) {
    var fs = Math.max(geo.width, geo.height) / 36;
    var pad = fs * 1.2;
    var m1 = fs * 1.6, m2 = fs * 3.4;
    var vx = geo.width + fs * 1.8;
    var x0 = -pad, y0 = -pad;
    var vw = geo.width + fs * 3.2 + pad * 2;
    var vh = geo.height + m2 + fs * 1.2 + pad * 2;
    var xs = geo.xs, yD1 = geo.height + m1, yD2 = geo.height + m2;
    var out = '';
    out += '<path class="dl-panel" d="' + geo.outline + '"/>';
    out += '<path class="dl-fold" d="' + geo.folds + '"/>';
    out += '<path class="dl-cut" d="' + geo.outline + '"/>';
    out += '<path class="dl-hit" d="' + geo.outline + '"/>';
    // dimensions
    out += '<g class="dl-dim" style="font-size:' + fs + 'px">';
    var d = '';
    for (var i = 1; i < xs.length; i++) {
      d += 'M' + r1(xs[i]) + ' ' + r1(yD1 - fs * 0.4) + ' V' + r1(yD1 + fs * 0.4);
    }
    d += 'M0 ' + r1(yD1) + ' H' + r1(geo.width);
    d += 'M0 ' + r1(yD2 - fs * 0.4) + ' V' + r1(yD2 + fs * 0.4) + ' M' + r1(geo.width) + ' ' + r1(yD2 - fs * 0.4) + ' V' + r1(yD2 + fs * 0.4) + ' M0 ' + r1(yD2) + ' H' + r1(geo.width);
    d += 'M' + r1(vx - fs * 0.4) + ' 0 H' + r1(vx + fs * 0.4) + ' M' + r1(vx - fs * 0.4) + ' ' + r1(geo.height) + ' H' + r1(vx + fs * 0.4) + ' M' + r1(vx) + ' 0 V' + r1(geo.height);
    out += '<path d="' + d + '"/>';
    var vals = [geo.g, geo.l, geo.w, geo.l, geo.w];
    for (var j = 0; j < 5; j++) {
      var cx = (xs[j] + xs[j + 1]) / 2;
      if (vals[j] * 1 > fs * 1.8) {
        out += '<text x="' + r1(cx) + '" y="' + r1(yD1 - fs * 0.5) + '" text-anchor="middle">' + fa(vals[j]) + '</text>';
      }
    }
    out += '<text x="' + r1(geo.width / 2) + '" y="' + r1(yD2 + fs * 1.3) + '" text-anchor="middle">' + fa(geo.width) + ' میلی‌متر</text>';
    out += '<text transform="translate(' + r1(vx + fs * 1.3) + ' ' + r1(geo.height / 2) + ') rotate(90)" text-anchor="middle">' + fa(geo.height) + ' میلی‌متر</text>';
    out += '</g>';
    return '<svg class="dieline" viewBox="' + r1(x0) + ' ' + r1(y0) + ' ' + r1(vw) + ' ' + r1(vh) + '" role="img" aria-label="' +
      'دایلاین جعبه به ابعاد ورق ' + fa(geo.width) + ' در ' + fa(geo.height) + ' میلی‌متر" xmlns="http://www.w3.org/2000/svg">' + out + '</svg>';
  }

  // Standalone file in real millimetres (cut + fold layers, no text).
  function fileSVG(geo, title) {
    var m = 5, w = geo.width + 2 * m, h = geo.height + 2 * m;
    return '<?xml version="1.0" encoding="UTF-8"?>\n' +
      '<svg xmlns="http://www.w3.org/2000/svg" width="' + r1(w) + 'mm" height="' + r1(h) + 'mm" viewBox="0 0 ' + r1(w) + ' ' + r1(h) + '">\n' +
      '<title>' + title + '</title>\n' +
      '<g transform="translate(' + m + ' ' + m + ')" fill="none" stroke-linejoin="round" stroke-linecap="round">\n' +
      '<path id="fold" d="' + geo.folds + '" stroke="#fe8501" stroke-width="0.3" stroke-dasharray="3 2"/>\n' +
      '<path id="cut" d="' + geo.outline + '" stroke="#0b3a78" stroke-width="0.3"/>\n' +
      '</g>\n</svg>\n';
  }

  function stats(geo) {
    var area = geo.width * geo.height / 100; // cm2
    var rows = [
      ['عرض ورق باز', fa(geo.width) + ' میلی‌متر'],
      ['ارتفاع ورق باز', fa(geo.height) + ' میلی‌متر'],
      ['طول هر زبانه‌ی درب', fa(geo.F) + ' میلی‌متر'],
      ['پهنای زبانه‌ی چسب', fa(geo.g) + ' میلی‌متر'],
      ['مساحت مستطیل ورق', fa(area) + ' سانتی‌مترمربع']
    ];
    return rows.map(function (r) { return '<div><dt>' + r[0] + '</dt><dd>' + r[1] + '</dd></div>'; }).join('');
  }

  var api = { parseNum: parseNum, geometry: geometry, drawing: drawing, fileSVG: fileSVG, stats: stats, fa: fa };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; }

  // ---- page wiring ----
  if (typeof document === 'undefined') return;
  var form = document.getElementById('dl-form');
  if (!form) return;
  var canvas = document.getElementById('dl-canvas');
  var statsEl = document.getElementById('dl-stats');
  var errEl = document.getElementById('dl-err');
  var btn = document.getElementById('dl-download');
  var inputs = ['dl-L', 'dl-W', 'dl-H', 'dl-t'].map(function (id) { return document.getElementById(id); });
  var last = null, pending = false;

  function showError(msg, bad) {
    inputs.forEach(function (i) { i.removeAttribute('aria-invalid'); });
    if (!msg) { errEl.hidden = true; errEl.textContent = ''; return; }
    errEl.textContent = msg; errEl.hidden = false;
    (bad || []).forEach(function (i) { i.setAttribute('aria-invalid', 'true'); });
  }

  function render() {
    pending = false;
    var L = parseNum(inputs[0].value), W = parseNum(inputs[1].value), H = parseNum(inputs[2].value);
    var tRaw = String(inputs[3].value).trim();
    var t = tRaw === '' ? 0 : parseNum(tRaw);
    var bad = [];
    [L, W, H].forEach(function (v, i) { if (!(v >= 5 && v <= 1000)) bad.push(inputs[i]); });
    if (!(t >= 0 && t <= 5)) bad.push(inputs[3]);
    if (bad.length) {
      var dimBad = bad.some(function (i) { return i !== inputs[3]; });
      showError(dimBad ? 'طول، عرض و ارتفاع را به‌صورت عدد و بین ۵ تا ۱۰۰۰ میلی‌متر وارد کنید.' : 'ضخامت مقوا باید عددی بین ۰ تا ۵ میلی‌متر باشد.', bad);
      return;
    }
    showError('');
    var geo = geometry({ L: L, W: W, H: H, t: t, style: form.elements.style.value });
    last = { geo: geo, name: 'dieline-' + [L, W, H].join('x') + '.svg' };
    canvas.innerHTML = drawing(geo);
    statsEl.innerHTML = stats(geo);
    btn.disabled = false;
  }

  function schedule() {
    if (pending) return;
    pending = true;
    (window.requestAnimationFrame || setTimeout)(render);
  }

  form.addEventListener('input', schedule);
  form.addEventListener('change', schedule);
  form.addEventListener('submit', function (e) { e.preventDefault(); render(); });
  btn.addEventListener('click', function () {
    if (!last) return;
    var svg = fileSVG(last.geo, 'Dieline ' + last.name);
    var blob = new Blob([svg], { type: 'image/svg+xml' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = last.name;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  });
  render();
})(this);
