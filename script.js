/* RFC Live — shared script for index, gym, pool and trends pages.
   ALL NUMBERS HERE ARE SAMPLE / DEMO DATA. Nothing is connected to RFC systems. */
(function () {
  'use strict';

  /* ---------- Clean up any old service worker / cache from earlier versions ---------- */
  try {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.getRegistrations()
        .then(function (rs) { rs.forEach(function (r) { r.unregister(); }); })
        .catch(function () {});
    }
    if (window.caches && caches.keys) {
      caches.keys().then(function (ks) { ks.forEach(function (k) { caches.delete(k); }); }).catch(function () {});
    }
  } catch (e) { /* ignore */ }

  /* ---------- Sample data ---------- */
  var HOURS = [6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22]; // 6 AM … 10 PM
  var DAY_ABBR = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  var DAY_FULL = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  var DEMO_DATA = {
    totalPoolLanes: 6,
    defaultLanesAvailable: [true, true, true, true, false, false], // true = available
    week: [ // estimated people inside, hourly, 6 AM … 10 PM (SAMPLE)
      [20, 34, 48, 42, 40, 46, 60, 58, 52, 58, 68, 78, 82, 72, 56, 36, 22],
      [22, 36, 50, 44, 42, 46, 58, 56, 52, 58, 66, 78, 85, 74, 58, 38, 24],
      [20, 32, 46, 40, 38, 44, 56, 54, 50, 56, 66, 76, 80, 70, 54, 34, 20],
      [18, 30, 44, 38, 36, 42, 52, 50, 46, 52, 60, 70, 74, 64, 48, 30, 18],
      [16, 26, 38, 34, 32, 38, 44, 42, 38, 42, 48, 54, 56, 48, 36, 24, 14],
      [8, 12, 20, 26, 32, 38, 42, 40, 36, 34, 34, 32, 30, 26, 20, 14, 8],
      [6, 10, 16, 22, 28, 34, 40, 42, 40, 38, 40, 44, 48, 46, 38, 24, 12]
    ]
  };

  /* ---------- Small helpers ---------- */
  function $(id) { return document.getElementById(id); }
  var store = {
    get: function (k, d) { try { var v = sessionStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set: function (k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* ignore */ } },
    del: function (k) { try { sessionStorage.removeItem(k); } catch (e) { /* ignore */ } }
  };
  function clone(a) { return JSON.parse(JSON.stringify(a)); }
  function max(a) { return Math.max.apply(null, a); }
  function hourLabel(h) { var s = h >= 12 ? 'PM' : 'AM'; var n = h % 12 || 12; return n + ' ' + s; }
  function rangeLabel(h1, h2) { // "6–7 PM" or "11 AM – 12 PM"
    var s1 = h1 % 24 >= 12 ? 'PM' : 'AM', s2 = h2 % 24 >= 12 ? 'PM' : 'AM';
    var n1 = h1 % 12 || 12, n2 = h2 % 12 || 12;
    return s1 === s2 ? n1 + '–' + n2 + ' ' + s1 : n1 + ' ' + s1 + ' – ' + n2 + ' ' + s2;
  }
  function round5(n) { return Math.round(n / 5) * 5; }
  function level(v) { return v >= 70 ? 'busy' : v >= 40 ? 'moderate' : 'quiet'; }
  function todayIndex() { return (new Date().getDay() + 6) % 7; }

  /* ---------- Week data (default example, or a random sample stored for this tab session) ---------- */
  function validWeek(w) {
    return Array.isArray(w) && w.length === 7 && w.every(function (d) {
      return Array.isArray(d) && d.length === HOURS.length && d.every(function (n) { return typeof n === 'number' && isFinite(n); });
    });
  }
  function getWeek() {
    var w = store.get('rfc.week', null);
    return validWeek(w) ? w : clone(DEMO_DATA.week);
  }
  function weekSource() { return store.get('rfc.source', 'default'); }
  function randomWeek() {
    return DEMO_DATA.week.map(function (day) {
      var noise = day.map(function () { return (Math.random() - 0.5) * 0.36; });
      var smooth = noise.map(function (n, i) {
        var a = noise[i - 1] === undefined ? n : noise[i - 1], b = noise[i + 1] === undefined ? n : noise[i + 1];
        return 0.25 * a + 0.5 * n + 0.25 * b;
      });
      var dayScale = 0.88 + Math.random() * 0.24;
      return day.map(function (v, i) { return Math.max(4, Math.min(100, Math.round(v * dayScale * (1 + smooth[i])))); });
    });
  }

  /* ---------- Stats derived from the sample data ---------- */
  function dayStats(vals) {
    var pk = max(vals), pi = vals.indexOf(pk);
    var mid = vals.slice(4, 15); // 10 AM … 8 PM
    var mean = mid.reduce(function (a, b) { return a + b; }, 0) / mid.length;
    var lo = Math.max(0, round5(mean - 10)), hi = round5(mean + 10);
    var q = quietest(vals);
    return { peak: pk, peakHour: HOURS[pi], peakIdx: pi, range: lo + '–' + hi, quietStart: q };
  }
  function quietest(vals) { // lowest 3-hour average, starting 8 AM … 5 PM
    var best = 8, bestAvg = Infinity;
    for (var h = 8; h <= 17; h++) {
      var i = h - 6, avg = (vals[i] + vals[i + 1] + vals[i + 2]) / 3;
      if (avg < bestAvg) { bestAvg = avg; best = h; }
    }
    return best;
  }
  function weekdayQuietWindow(week) {
    var avg = HOURS.map(function (_, i) { return (week[0][i] + week[1][i] + week[2][i] + week[3][i] + week[4][i]) / 5; });
    var s = quietest(avg);
    return rangeLabel(s, s + 3);
  }
  function weeklyPeak(week) { return max(week.map(max)); }

  /* ---------- Shared page bits ---------- */
  function updateGreeting() {
    var el = $('greeting'); if (!el) return;
    var hour = new Date().getHours();
    el.textContent = hour < 12 ? 'Good morning, Zags.' : hour < 17 ? 'Good afternoon, Zags.' : 'Good evening, Zags.';
  }
  function updateClock() {
    var el = $('clock'); if (!el) return;
    el.textContent = new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }).replace(/\s?[AP]M$/i, '');
  }
  function renderShared(week) {
    var wp = $('weekly-peak'); if (wp) wp.textContent = '≈ ' + weeklyPeak(week) + ' people';
    var qw = $('quiet-window'); if (qw) qw.textContent = weekdayQuietWindow(week);
  }

  /* ---------- Gym chart (SVG built from the data so dots, peak line and labels always agree) ---------- */
  var X0 = 58, X1 = 620, YB = 188, YT = 20;
  function px(i, n) { return X0 + i * (X1 - X0) / (n - 1); }
  function py(v) { return YB - (Math.min(100, Math.max(0, v)) / 100) * (YB - YT); }
  function clampY(y) { return Math.min(YB, Math.max(YT, y)); }
  function smoothPath(pts) {
    var d = 'M' + pts[0][0].toFixed(1) + ' ' + pts[0][1].toFixed(1);
    for (var i = 0; i < pts.length - 1; i++) {
      var p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      var c1x = p1[0] + (p2[0] - p0[0]) / 6, c1y = clampY(p1[1] + (p2[1] - p0[1]) / 6);
      var c2x = p2[0] - (p3[0] - p1[0]) / 6, c2y = clampY(p2[1] - (p3[1] - p1[1]) / 6);
      d += 'C' + c1x.toFixed(1) + ' ' + c1y.toFixed(1) + ' ' + c2x.toFixed(1) + ' ' + c2y.toFixed(1) + ' ' + p2[0].toFixed(1) + ' ' + p2[1].toFixed(1);
    }
    return d;
  }
  function drawGymChart(vals, dayName) {
    var host = $('chart-content'); if (!host) return;
    var n = vals.length, st = dayStats(vals);
    var pts = vals.map(function (v, i) { return [px(i, n), py(v)]; });
    var line = smoothPath(pts);
    var grid = [0, 25, 50, 75, 100].map(function (g) { return 'M' + X0 + ' ' + py(g).toFixed(1) + 'H' + X1; }).join(' ');
    var ylab = [0, 25, 50, 75, 100].map(function (g) { return '<text class="y" x="48" y="' + (py(g) + 5).toFixed(1) + '">' + g + '</text>'; }).join('');
    var xl = [[0, '6AM'], [4, '10AM'], [8, '2PM'], [12, '6PM'], [16, '10PM']].map(function (t) {
      return '<text class="x" x="' + px(t[0], n).toFixed(1) + '" y="220">' + t[1] + '</text>';
    }).join('');
    var dots = vals.map(function (v, i) {
      return i % 2 === 0 && i !== st.peakIdx ? '<circle class="dot-' + level(v) + '" cx="' + pts[i][0].toFixed(1) + '" cy="' + pts[i][1].toFixed(1) + '" r="7"/>' : '';
    }).join('');
    var pk = pts[st.peakIdx];
    host.innerHTML =
      '<g class="gridlines"><path d="' + grid + '"/></g>' +
      '<path class="area" d="' + line + 'L' + X1 + ' ' + YB + 'L' + X0 + ' ' + YB + 'Z"/>' +
      '<path class="line" d="' + line + '"/>' +
      '<path class="peak-line" d="M' + pk[0].toFixed(1) + ' ' + pk[1].toFixed(1) + 'V' + YB + '"/>' +
      '<g class="dots">' + dots + '</g>' +
      '<circle class="peak-dot" cx="' + pk[0].toFixed(1) + '" cy="' + pk[1].toFixed(1) + '" r="10"/>' +
      '<g class="axis">' + ylab + xl + '</g>';
    var label = $('peak-label');
    if (label) {
      label.innerHTML = 'Peak: ~' + st.peak + '<br><b>' + rangeLabel(st.peakHour, st.peakHour + 1) + '</b>';
      var pct = Math.min(86, Math.max(14, pk[0] / 650 * 100));
      label.style.left = pct + '%';
    }
    var svg = $('chart');
    if (svg) svg.setAttribute('aria-label', 'Sample gym occupancy for ' + dayName + ': about ' + st.peak + ' people at the busiest hour, ' + rangeLabel(st.peakHour, st.peakHour + 1));
  }

  /* ---------- Home + Gym: estimate text ---------- */
  function renderEstimate(week, idx) {
    var st = dayStats(week[idx]);
    var e = $('estimate'); if (e) e.textContent = st.range;
    var l = $('estimate-label');
    if (l) l.textContent = idx === todayIndex() ? 'throughout today' : 'typical ' + DAY_FULL[idx];
  }

  /* ---------- Gym page ---------- */
  function initGym() {
    var daysEl = $('days'); if (!daysEl) return;
    var week = getWeek();
    var now = new Date(), monday = new Date(now);
    monday.setDate(now.getDate() - todayIndex());
    var tIdx = todayIndex(), selected = tIdx;
    var dates = DAY_ABBR.map(function (_, i) {
      var d = new Date(monday); d.setDate(monday.getDate() + i);
      return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    });

    daysEl.innerHTML = DAY_ABBR.map(function (name, i) {
      return '<button type="button" class="day" data-day="' + i + '" aria-pressed="false">' + name + '<small>' + dates[i] + '</small>' +
        (i === tIdx ? '<span class="today">Today</span>' : '') + '</button>';
    }).join('');

    var rows = $('week-rows');
    rows.innerHTML = DAY_ABBR.map(function (_, i) {
      var st = dayStats(week[i]);
      return '<tr data-row="' + i + '"><td>' + DAY_FULL[i] + ' <small>' + dates[i] + (i === tIdx ? ' · Today' : '') + '</small></td><td>' + st.range +
        '</td><td>≈ ' + st.peak + ' at ' + rangeLabel(st.peakHour, st.peakHour + 1) + '</td><td>' + rangeLabel(st.quietStart, st.quietStart + 3) + '</td></tr>';
    }).join('');

    function select(i) {
      selected = i;
      daysEl.querySelectorAll('.day').forEach(function (b) {
        var on = Number(b.dataset.day) === i;
        b.classList.toggle('selected', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      rows.querySelectorAll('tr').forEach(function (r) { r.classList.toggle('is-selected', Number(r.dataset.row) === i); });
      renderEstimate(week, i);
      drawGymChart(week[i], DAY_FULL[i]);
    }
    daysEl.addEventListener('click', function (ev) {
      var b = ev.target.closest('.day'); if (b) select(Number(b.dataset.day));
    });

    var toggle = $('week-toggle'), detail = $('week-detail');
    toggle.addEventListener('click', function () {
      var open = detail.hasAttribute('hidden');
      if (open) detail.removeAttribute('hidden'); else detail.setAttribute('hidden', '');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      toggle.textContent = open ? 'Hide Full Week ↑' : 'View Full Week →';
    });

    renderShared(week);
    select(selected);
  }

  /* ---------- Pool (shared by home = read-only, pool page = interactive) ---------- */
  function getLanes() {
    var l = store.get('rfc.lanes', null);
    return Array.isArray(l) && l.length === DEMO_DATA.totalPoolLanes ? l.map(Boolean) : DEMO_DATA.defaultLanesAvailable.slice();
  }
  function renderLanes(interactive) {
    var host = $('lanes'); if (!host) return;
    var lanes = getLanes();
    var free = lanes.filter(Boolean).length;
    var c = $('lane-count'); if (c) c.textContent = free + ' / ' + DEMO_DATA.totalPoolLanes;
    host.innerHTML = lanes.map(function (open, i) {
      var dot = '<span class="lane-dot' + (open ? ' open' : '') + '"></span><span>' + (i + 1) + '</span>';
      return interactive
        ? '<button type="button" class="lane" data-lane="' + i + '" aria-pressed="' + (open ? 'true' : 'false') + '" aria-label="Lane ' + (i + 1) + ': ' + (open ? 'available' : 'occupied') + '. Select to toggle.">' + dot + '</button>'
        : '<div class="lane">' + dot + '</div>';
    }).join('');
  }
  function initPool() {
    var host = $('lanes'), reset = $('reset-lanes'); if (!host || !reset) return;
    renderLanes(true);
    host.addEventListener('click', function (ev) {
      var b = ev.target.closest('.lane'); if (!b) return;
      var lanes = getLanes(), i = Number(b.dataset.lane);
      lanes[i] = !lanes[i];
      store.set('rfc.lanes', lanes);
      renderLanes(true);
      var nb = host.querySelector('[data-lane="' + i + '"]'); if (nb) nb.focus();
    });
    reset.addEventListener('click', function () { store.del('rfc.lanes'); renderLanes(true); });
  }

  /* ---------- Trends page ---------- */
  function drawTrends(week) {
    var host = $('trend-content'); if (!host) return;
    var peaks = week.map(max), n = 7, slot = (X1 - X0) / n, bw = Math.min(56, slot * 0.62), t = todayIndex();
    var grid = [0, 25, 50, 75, 100].map(function (g) { return 'M' + X0 + ' ' + py(g).toFixed(1) + 'H' + X1; }).join(' ');
    var ylab = [0, 25, 50, 75, 100].map(function (g) { return '<text class="y" x="48" y="' + (py(g) + 5).toFixed(1) + '">' + g + '</text>'; }).join('');
    var bars = peaks.map(function (v, i) {
      var cx = X0 + slot * (i + 0.5), top = py(v);
      return '<rect class="bar dot-' + level(v) + (i === t ? ' bar-today' : '') + '" x="' + (cx - bw / 2).toFixed(1) + '" y="' + top.toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + (YB - top).toFixed(1) + '" rx="8"><title>' + DAY_FULL[i] + ': about ' + v + ' people at peak (sample)</title></rect>' +
        '<text class="bar-value" x="' + cx.toFixed(1) + '" y="' + (top - 8).toFixed(1) + '">' + v + '</text>' +
        '<text class="x" x="' + cx.toFixed(1) + '" y="220">' + DAY_ABBR[i] + '</text>';
    }).join('');
    host.innerHTML = '<g class="gridlines"><path d="' + grid + '"/></g>' + bars + '<g class="axis">' + ylab + '</g>';
    var bi = peaks.indexOf(max(peaks)), qi = peaks.indexOf(Math.min.apply(null, peaks));
    var s = dayStats(week[bi]);
    $('busiest-day').textContent = DAY_ABBR[bi] + ' · ' + rangeLabel(s.peakHour, s.peakHour + 1);
    $('quietest-day').textContent = DAY_FULL[qi];
    $('best-time').textContent = weekdayQuietWindow(week);
    renderShared(week);
  }
  function trendStatus(count) {
    var el = $('trend-status'); if (!el) return;
    el.textContent = weekSource() === 'random'
      ? 'Randomly generated sample #' + count + ' (not real RFC data).'
      : 'Showing the default example week.';
  }
  function initTrends() {
    var btn = $('refresh-sample'); if (!btn) return;
    var count = store.get('rfc.count', 0);
    drawTrends(getWeek()); trendStatus(count);
    btn.addEventListener('click', function () {
      var w = randomWeek();
      store.set('rfc.week', w); store.set('rfc.source', 'random');
      count += 1; store.set('rfc.count', count);
      drawTrends(w); trendStatus(count);
    });
  }

  /* ---------- Home ---------- */
  function initHome() {
    if (!$('explore-gym')) return;
    var week = getWeek();
    renderEstimate(week, todayIndex());
    renderShared(week);
    renderLanes(false);
  }

  /* ---------- Start ---------- */
  function start() {
    updateGreeting(); updateClock(); setInterval(updateClock, 30000);
    var page = document.body.getAttribute('data-page');
    if (page === 'home') initHome();
    if (page === 'gym') initGym();
    if (page === 'pool') { initPool(); renderShared(getWeek()); }
    if (page === 'trends') initTrends();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
