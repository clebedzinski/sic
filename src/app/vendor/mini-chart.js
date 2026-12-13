/* SIC mini-chart: a tiny offline stand-in for the one Chart.js feature the app uses (a doughnut with a bottom legend).
   API subset: new Chart(ctx, {type:'doughnut', data:{labels, datasets:[{data, backgroundColor[], borderColor}]},
   options:{plugins:{legend:{labels:{color, font:{size}}}}}}) and chart.destroy(). */
(function () {
  'use strict';
  function Chart(ctx, cfg) {
    this.ctx = ctx;
    this.cfg = cfg || {};
    this.canvas = ctx.canvas;
    var self = this;
    this._draw = function () { self.draw(); };
    window.addEventListener('resize', this._draw);
    if (typeof ResizeObserver === 'function' && this.canvas.parentNode) {
      this._ro = new ResizeObserver(this._draw);
      this._ro.observe(this.canvas.parentNode);
    }
    this.draw();
  }

  Chart.prototype.destroy = function () {
    window.removeEventListener('resize', this._draw);
    if (this._ro) { this._ro.disconnect(); this._ro = null; }
    var c = this.canvas, g = this.ctx;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, c.width, c.height);
  };

  Chart.prototype.draw = function () {
    var cv = this.canvas, g = this.ctx, cfg = this.cfg;
    var box = cv.parentNode.getBoundingClientRect();
    var W = Math.floor(box.width), H = Math.floor(box.height);
    if (W < 20 || H < 20) return;                       // hidden tab: ResizeObserver redraws when it becomes visible
    var dpr = window.devicePixelRatio || 1;
    cv.style.width = W + 'px';
    cv.style.height = H + 'px';
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);

    var data = cfg.data || {};
    var ds = (data.datasets && data.datasets[0]) || { data: [] };
    var labels = data.labels || [];
    var vals = ds.data || [];
    var colors = ds.backgroundColor || [];
    var legend = (cfg.options && cfg.options.plugins && cfg.options.plugins.legend) || {};
    var lab = legend.labels || {};
    var textColor = lab.color || '#ffffff';
    var fs = (lab.font && lab.font.size) || 12;

    // ---- legend (wrapped rows, centred, at the bottom)
    g.font = fs + 'px sans-serif';
    g.textBaseline = 'middle';
    var box12 = fs + 2, gap = 14, items = [], rowW = 0, rows = [[]];
    for (var i = 0; i < labels.length; i++) {
      var w = box12 + 6 + g.measureText(String(labels[i])).width;
      if (rowW + w > W - 8 && rows[rows.length - 1].length) { rows.push([]); rowW = 0; }
      rows[rows.length - 1].push({ i: i, w: w });
      rowW += w + gap;
    }
    var rowH = fs + 8, legendH = rows.length * rowH + 4;
    var y = H - legendH + rowH / 2;
    rows.forEach(function (row) {
      var total = row.reduce(function (a, it) { return a + it.w; }, 0) + gap * (row.length - 1);
      var x = (W - total) / 2;
      row.forEach(function (it) {
        g.fillStyle = colors[it.i % (colors.length || 1)] || '#888';
        g.fillRect(x, y - box12 / 2 + 1, box12, box12 - 2);
        g.fillStyle = textColor;
        g.textAlign = 'left';
        g.fillText(String(labels[it.i]), x + box12 + 6, y);
        x += it.w + gap;
      });
      y += rowH;
    });

    // ---- doughnut
    var area = H - legendH - 8;
    var R = Math.max(10, Math.min(W - 16, area) / 2);
    var cx = W / 2, cy = 4 + area / 2, r0 = R * 0.5;
    var sum = vals.reduce(function (a, b) { return a + (+b || 0); }, 0);
    if (sum <= 0) {
      g.beginPath();
      g.arc(cx, cy, (R + r0) / 2, 0, Math.PI * 2);
      g.lineWidth = R - r0;
      g.strokeStyle = 'rgba(128,128,128,0.18)';
      g.stroke();
      return;
    }
    var a0 = -Math.PI / 2;
    for (var k = 0; k < vals.length; k++) {
      var v = +vals[k] || 0;
      if (v <= 0) continue;
      var a1 = a0 + (v / sum) * Math.PI * 2;
      g.beginPath();
      g.arc(cx, cy, R, a0, a1, false);
      g.arc(cx, cy, r0, a1, a0, true);
      g.closePath();
      g.fillStyle = colors[k % (colors.length || 1)] || '#888';
      g.fill();
      g.lineWidth = 2;
      g.strokeStyle = ds.borderColor || '#000';
      g.stroke();
      a0 = a1;
    }
  };

  window.Chart = Chart;
})();
