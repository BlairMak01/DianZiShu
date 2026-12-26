/* 拆书网页互动小实验：气温计、雨量器、云量、水的三态、溶解比赛、小球赛跑、运动路线、斜面能量 */
(function () {
  'use strict';

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  function setupCanvas(canvas, W, H) {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    canvas.style.aspectRatio = W + ' / ' + H;
    var ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return ctx;
  }

  function roundRect(ctx, x, y, w, h, r) {
    var rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  // =====================================================
  // 第一单元：气温计读数
  // =====================================================
  function initThermometer() {
    var root = $('#demo-thermometer');
    if (!root) return;
    var TMIN = -20, TMAX = 50;
    var liquid = $('#thermo-liquid', root);
    var bulb = $('#thermo-bulb', root);
    var ticksBox = $('#thermo-ticks', root);
    var range = $('#thermo-range', root);
    var tempEl = $('#thermo-temp', root);
    var readEl = $('#thermo-read', root);
    var quizBtn = $('#thermo-quiz', root);

    function cnNum(n) {
      var d = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
      if (n <= 10) return n === 10 ? '十' : d[n];
      if (n < 20) return '十' + d[n - 10];
      var tens = Math.floor(n / 10), ones = n % 10;
      return d[tens] + '十' + (ones ? d[ones] : '');
    }
    function readText(t) {
      if (t === 0) return '零摄氏度';
      if (t < 0) return '零下' + cnNum(-t) + '摄氏度';
      return cnNum(t) + '摄氏度';
    }
    function colors(t) {
      if (t < 0) return ['#38bdf8', '#0284c7'];
      if (t < 15) return ['#34d399', '#0d9488'];
      if (t < 30) return ['#fbbf24', '#f97316'];
      return ['#f87171', '#dc2626'];
    }
    function pctOf(t) { return (t - TMIN) / (TMAX - TMIN); }

    // 刻度
    for (var t = TMAX; t >= TMIN; t -= 10) {
      var tick = document.createElement('span');
      tick.className = 'thermo-tick' + (t < 0 ? ' neg' : '');
      tick.style.top = (6 + (1 - pctOf(t)) * 186) + 'px';
      tick.textContent = t + '℃';
      ticksBox.appendChild(tick);
    }

    function update(t) {
      t = Math.round(t);
      var pct = pctOf(t);
      var c = colors(t);
      liquid.style.height = (pct * 100) + '%';
      liquid.style.background = 'linear-gradient(180deg,' + c[0] + ',' + c[1] + ')';
      bulb.style.background = c[1];
      tempEl.textContent = t + ' ℃';
      tempEl.style.color = c[1];
      readEl.innerHTML = '读作：<b>' + readText(t) + '</b><br>写作：<b>' + t + ' ℃</b>';
    }

    range.addEventListener('input', function () { update(Number(range.value)); });
    quizBtn.addEventListener('click', function () {
      var t = Math.floor(Math.random() * 54) - 15; // -15 ~ 38
      range.value = t;
      update(t);
    });
    update(Number(range.value));
  }

  // =====================================================
  // 第一单元：雨量器模拟
  // =====================================================
  function initRain() {
    var root = $('#demo-rain');
    if (!root) return;
    var MAXMM = 80;
    var dropsBox = $('#rain-drops', root);
    var cloud = $('#rain-cloud', root);
    var water = $('#gauge-water', root);
    var valueEl = $('#gauge-value', root);
    var ticksBox = $('#gauge-ticks', root);
    var startBtn = $('#rain-start', root);
    var resetBtn = $('#rain-reset', root);
    var resultEl = $('#rain-result', root);

    // 刻度
    for (var mm = 0; mm <= MAXMM; mm += 10) {
      var s = document.createElement('span');
      s.style.bottom = (mm / MAXMM * 100) + '%';
      s.textContent = mm;
      ticksBox.appendChild(s);
    }
    // 雨滴
    for (var i = 0; i < 40; i++) {
      var d = document.createElement('div');
      d.className = 'rain-drop';
      d.style.left = (10 + Math.random() * 80) + '%';
      d.style.animationDelay = (Math.random() * 0.9).toFixed(2) + 's';
      d.style.animationDuration = (0.55 + Math.random() * 0.45).toFixed(2) + 's';
      dropsBox.appendChild(d);
    }

    function grade(v) {
      if (v < 10) return { name: '小雨', emoji: '🌦️', tip: '毛毛雨，出门带把伞就行。' };
      if (v < 25) return { name: '中雨', emoji: '🌧️', tip: '雨点变大了，路面会湿滑。' };
      if (v < 50) return { name: '大雨', emoji: '⛈️', tip: '雨很大，尽量待在室内。' };
      if (v < 100) return { name: '暴雨', emoji: '🌊', tip: '暴雨！注意看预警，不要外出。' };
      if (v < 250) return { name: '大暴雨', emoji: '🚨', tip: '雨非常大，要特别注意安全。' };
      return { name: '特大暴雨', emoji: '🆘', tip: '特大暴雨，一定要做好防护！' };
    }

    var timer = null;
    var raining = false;

    function paint(v) {
      var pct = Math.min(100, v / MAXMM * 100);
      water.style.height = pct + '%';
      valueEl.textContent = v.toFixed(1) + ' mm';
    }

    startBtn.addEventListener('click', function () {
      if (raining) return;
      raining = true;
      var target = 2 + Math.random() * 66; // 2 ~ 68 mm
      var current = 0;
      cloud.classList.add('raining');
      $$('.rain-drop', dropsBox).forEach(function (d) { d.classList.add('on'); });
      startBtn.disabled = true;
      startBtn.style.opacity = 0.5;
      resultEl.textContent = '🌧️ 正在下雨…雨水正在收集到雨量器里';
      paint(0);
      timer = setInterval(function () {
        current += target / 46 + Math.random() * 0.4;
        if (current >= target) {
          current = target;
          clearInterval(timer);
          timer = null;
          raining = false;
          cloud.classList.remove('raining');
          $$('.rain-drop', dropsBox).forEach(function (d) { d.classList.remove('on'); });
          startBtn.disabled = false;
          startBtn.style.opacity = 1;
          var g = grade(current);
          paint(current);
          resultEl.innerHTML = g.emoji + ' 24 小时降水量约 <b>' + current.toFixed(1) + ' 毫米</b>，是 <b>' + g.name + '</b>！' + g.tip;
        } else {
          paint(current);
          resultEl.textContent = '🌧️ 正在下雨…已经收集了 ' + current.toFixed(1) + ' 毫米';
        }
      }, 130);
    });

    resetBtn.addEventListener('click', function () {
      if (timer) { clearInterval(timer); timer = null; }
      raining = false;
      cloud.classList.remove('raining');
      $$('.rain-drop', dropsBox).forEach(function (d) { d.classList.remove('on'); });
      startBtn.disabled = false;
      startBtn.style.opacity = 1;
      paint(0);
      resultEl.textContent = '等待下雨… 点「开始下雨」，看看今天下多大的雨。';
    });

    resultEl.textContent = '等待下雨… 点「开始下雨」，看看今天下多大的雨。';
  }

  // =====================================================
  // 第一单元：云量与天气
  // =====================================================
  function initCloud() {
    var root = $('#demo-cloud');
    if (!root) return;
    var range = $('#cloud-range', root);
    var layer = $('#cloud-layer', root);
    var sun = $('#cloud-sun', root);
    var label = $('#cloud-label', root);

    function update(v) {
      var k = v / 100;
      layer.style.opacity = (0.12 + 0.88 * k).toFixed(2);
      layer.style.transform = 'translateY(' + (16 - 32 * k).toFixed(1) + 'px) scale(' + (0.9 + 0.18 * k).toFixed(2) + ')';
      layer.classList.toggle('dark', v > 68);
      sun.style.opacity = Math.max(0, 1 - v / 72).toFixed(2);
      sun.style.transform = 'translate(-50%, -50%) scale(' + (1 - 0.22 * k).toFixed(2) + ')';
      if (v <= 20) {
        label.innerHTML = '☀️ 晴<small>阳光明媚，只有少量的云</small>';
      } else if (v <= 70) {
        label.innerHTML = '⛅ 多云<small>云比较多，有时可以看到太阳</small>';
      } else {
        label.innerHTML = '☁️ 阴<small>云多而密，看不到太阳</small>';
      }
    }
    range.addEventListener('input', function () { update(Number(range.value)); });
    update(Number(range.value));
  }

  // =====================================================
  // 第二单元：水的三态分子动画
  // =====================================================
  function initStates() {
    var root = $('#demo-states');
    var canvas = $('#states-canvas');
    if (!root || !canvas) return;
    var W = 600, H = 300;
    var ctx = setupCanvas(canvas, W, H);
    var caption = $('#states-caption', root);
    var buttons = $$('[data-state]', root);

    var N = 54, cols = 9, rows = 6;
    var particles = [];
    var spacing = 43;
    var startX = (W - (cols - 1) * spacing) / 2;
    var startY = 64;
    var mode = 'ice';

    for (var i = 0; i < N; i++) {
      var tx = startX + (i % cols) * spacing;
      var ty = startY + Math.floor(i / cols) * spacing;
      particles.push({
        x: tx + (Math.random() - 0.5) * 30,
        y: ty + (Math.random() - 0.5) * 30,
        vx: 0, vy: 0,
        tx: tx, ty: ty,
        phase: Math.random() * Math.PI * 2
      });
    }

    function scramble(m) {
      particles.forEach(function (p) {
        if (m === 'water') {
          p.x = 30 + Math.random() * (W - 60);
          p.y = 120 + Math.random() * (H - 140);
          p.vx = (Math.random() - 0.5) * 2.4;
          p.vy = (Math.random() - 0.5) * 2.4;
        } else if (m === 'steam') {
          p.vx = (Math.random() - 0.5) * 9;
          p.vy = (Math.random() - 0.5) * 9;
          if (Math.abs(p.vx) < 2.5) p.vx = (p.vx < 0 ? -1 : 1) * (2.5 + Math.random() * 2);
          if (Math.abs(p.vy) < 2.5) p.vy = (p.vy < 0 ? -1 : 1) * (2.5 + Math.random() * 2);
        }
      });
    }

    function setMode(m) {
      mode = m;
      buttons.forEach(function (b) { b.classList.toggle('active', b.getAttribute('data-state') === m); });
      if (m === 'water' || m === 'steam') scramble(m);
      if (m === 'ice') {
        particles.forEach(function (p) {
          p.tx = startX + (particles.indexOf(p) % cols) * spacing;
          p.ty = startY + Math.floor(particles.indexOf(p) / cols) * spacing;
        });
      }
      var texts = {
        ice: '🧊 冰（固态）：水分子排列得整整齐齐，只能在原地微微振动，所以冰有固定的形状。',
        water: '💧 水（液态）：水分子挨得很近，但可以自由地滑来滑去，所以水会流动，形状随容器改变。',
        steam: '☁️ 水蒸气（气态）：水分子跑得又快又远，充满整个空间。水蒸气本身是看不见的哦！'
      };
      caption.textContent = texts[m];
    }

    buttons.forEach(function (b) {
      b.addEventListener('click', function () { setMode(b.getAttribute('data-state')); });
    });

    var time = 0;
    function frame() {
      time += 1;
      ctx.clearRect(0, 0, W, H);

      // 状态标题
      var titles = { ice: '🧊 冰（固态）  0℃ 以下', water: '💧 水（液态）  常温', steam: '☁️ 水蒸气（气态）  100℃' };
      ctx.font = 'bold 18px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillStyle = '#0369a1';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(titles[mode], 18, 14);

      if (mode === 'ice') {
        // 画出冰的“分子键”
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
        ctx.lineWidth = 2;
        for (var i = 0; i < N; i++) {
          var p = particles[i];
          if (i % cols !== cols - 1) {
            ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(particles[i + 1].x, particles[i + 1].y); ctx.stroke();
          }
          if (i + cols < N) {
            ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(particles[i + cols].x, particles[i + cols].y); ctx.stroke();
          }
        }
      }

      particles.forEach(function (p) {
        if (mode === 'ice') {
          p.x += (p.tx - p.x) * 0.12;
          p.y += (p.ty - p.y) * 0.12;
          p.x += Math.sin(time * 0.25 + p.phase) * 0.6;
          p.y += Math.cos(time * 0.2 + p.phase) * 0.6;
        } else if (mode === 'water') {
          p.vy += 0.05;
          p.vx += (Math.random() - 0.5) * 0.5;
          p.vy += (Math.random() - 0.5) * 0.3;
          p.vx *= 0.97; p.vy *= 0.97;
          p.x += p.vx; p.y += p.vy;
          var r = 11;
          if (p.x < 14 + r) { p.x = 14 + r; p.vx = Math.abs(p.vx); }
          if (p.x > W - 14 - r) { p.x = W - 14 - r; p.vx = -Math.abs(p.vx); }
          if (p.y < 96 + r) { p.y = 96 + r; p.vy = Math.abs(p.vy); }
          if (p.y > H - 12 - r) { p.y = H - 12 - r; p.vy = -Math.abs(p.vy) * 0.8; }
        } else {
          p.x += p.vx; p.y += p.vy;
          var rs = 11;
          if (p.x < 10 + rs) { p.x = 10 + rs; p.vx = Math.abs(p.vx); }
          if (p.x > W - 10 - rs) { p.x = W - 10 - rs; p.vx = -Math.abs(p.vx); }
          if (p.y < 76 + rs) { p.y = 76 + rs; p.vy = Math.abs(p.vy); }
          if (p.y > H - 10 - rs) { p.y = H - 10 - rs; p.vy = -Math.abs(p.vy); }
        }

        // 画一个水分子（一个大圆 + 两个小圆）
        var drawR = mode === 'ice' ? 10 : (mode === 'water' ? 10 : 8);
        if (mode === 'steam') {
          ctx.shadowColor = 'rgba(125, 211, 252, 0.9)';
          ctx.shadowBlur = 10;
        }
        ctx.beginPath();
        ctx.arc(p.x, p.y, drawR, 0, Math.PI * 2);
        if (mode === 'ice') {
          ctx.fillStyle = '#7dd3fc';
          ctx.strokeStyle = '#0284c7';
        } else if (mode === 'water') {
          ctx.fillStyle = '#38bdf8';
          ctx.strokeStyle = '#0369a1';
        } else {
          ctx.fillStyle = '#e0f2fe';
          ctx.strokeStyle = '#7dd3fc';
        }
        ctx.lineWidth = 2;
        ctx.fill();
        ctx.stroke();
        ctx.shadowBlur = 0;

        // 氢原子小耳朵
        ctx.beginPath();
        ctx.arc(p.x - drawR * 0.72, p.y + drawR * 0.55, drawR * 0.42, 0, Math.PI * 2);
        ctx.arc(p.x + drawR * 0.72, p.y + drawR * 0.55, drawR * 0.42, 0, Math.PI * 2);
        ctx.fillStyle = mode === 'ice' ? '#bae6fd' : 'rgba(255, 255, 255, 0.9)';
        ctx.fill();
      });

      requestAnimationFrame(frame);
    }

    setMode('ice');
    frame();
  }

  // =====================================================
  // 第二单元：溶解比赛
  // =====================================================
  function initDissolve() {
    var root = $('#demo-dissolve');
    var canvas = $('#dissolve-canvas');
    if (!root || !canvas) return;
    var W = 600, H = 280;
    var ctx = setupCanvas(canvas, W, H);
    var startBtn = $('#dissolve-start', root);
    var tempBtn = $('#dissolve-temp', root);
    var resultEl = $('#dissolve-result', root);

    var cups = [
      { x: 78, w: 186, top: 82, bottom: 242, label: '🥄 搅拌', stir: true, prog: 0, duration: 3.0 },
      { x: 336, w: 186, top: 82, bottom: 242, label: '😴 不搅拌', stir: false, prog: 0, duration: 7.2 }
    ];
    var hot = false;
    var running = false;
    var winner = null;
    var lastTs = 0;
    var rafId = null;

    cups.forEach(function (c) {
      c.grains = [];
      for (var i = 0; i < 26; i++) {
        c.grains.push({
          bx: c.x + 16 + Math.random() * (c.w - 32),
          by: c.bottom - 8 - Math.random() * 38,
          r: 2.4 + Math.random() * 2.2,
          seed: Math.random() * Math.PI * 2,
          speed: 0.6 + Math.random() * 0.8
        });
      }
    });

    function drawCup(c, idx, t) {
      var waterY = c.top + 30;

      // 杯身
      ctx.save();
      roundRect(ctx, c.x, c.top, c.w, c.bottom - c.top, 16);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.fill();
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 4;
      ctx.stroke();

      // 水
      ctx.save();
      roundRect(ctx, c.x + 5, waterY, c.w - 10, c.bottom - waterY - 5, 12);
      ctx.clip();
      var g = ctx.createLinearGradient(0, waterY, 0, c.bottom);
      if (hot) { g.addColorStop(0, 'rgba(251, 146, 60, 0.55)'); g.addColorStop(1, 'rgba(239, 68, 68, 0.45)'); }
      else { g.addColorStop(0, 'rgba(56, 189, 248, 0.55)'); g.addColorStop(1, 'rgba(2, 132, 199, 0.55)'); }
      ctx.fillStyle = g;
      ctx.fillRect(c.x, waterY, c.w, c.bottom - waterY);

      // 水面波纹
      ctx.beginPath();
      ctx.moveTo(c.x, waterY + 3);
      for (var wx = c.x; wx <= c.x + c.w; wx += 8) {
        ctx.lineTo(wx, waterY + 3 + Math.sin(wx * 0.08 + t * 3 + idx) * 2);
      }
      ctx.strokeStyle = hot ? 'rgba(254, 215, 170, 0.9)' : 'rgba(224, 242, 254, 0.95)';
      ctx.lineWidth = 3;
      ctx.stroke();

      // 盐粒
      c.grains.forEach(function (gr) {
        if (c.prog >= 1) return;
        var scale = 1 - c.prog * 0.85;
        var gx = gr.bx, gy = gr.by;
        if (c.stir) {
          // 搅拌时盐粒跟着水流转圈
          var amp = 10 + c.prog * 26;
          gx += Math.sin(t * 5 * gr.speed + gr.seed) * amp;
          gy += Math.cos(t * 4 * gr.speed + gr.seed) * amp * 0.55;
        } else {
          gx += Math.sin(t * 2 + gr.seed) * 1.2;
          gy += Math.cos(t * 2 + gr.seed) * 1.2;
        }
        gy = Math.max(waterY + 6, Math.min(c.bottom - 6, gy));
        ctx.beginPath();
        ctx.arc(gx, gy, gr.r * scale, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 255, 255, ' + Math.max(0.15, 0.95 - c.prog * 0.7).toFixed(2) + ')';
        ctx.strokeStyle = 'rgba(148, 163, 184, ' + Math.max(0.1, 0.8 - c.prog * 0.6).toFixed(2) + ')';
        ctx.lineWidth = 1;
        ctx.fill();
        ctx.stroke();
      });

      // 搅拌旋涡
      if (c.stir && running && c.prog < 1) {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(c.x + c.w / 2, waterY + 12, 62, 10, 0, t * 3, t * 3 + Math.PI * 1.2);
        ctx.stroke();
      }
      ctx.restore();

      // 标签 & 进度
      ctx.fillStyle = '#1e293b';
      ctx.font = 'bold 18px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(c.label, c.x + c.w / 2, 20);

      var barW = c.w - 40;
      var barX = c.x + 20;
      roundRect(ctx, barX, 56, barW, 12, 6);
      ctx.fillStyle = '#e2e8f0';
      ctx.fill();
      roundRect(ctx, barX, 56, Math.max(12, barW * c.prog), 12, 6);
      ctx.fillStyle = c.prog >= 1 ? '#22c55e' : '#38bdf8';
      ctx.fill();

      ctx.font = 'bold 14px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillStyle = c.prog >= 1 ? '#15803d' : '#0369a1';
      ctx.textAlign = 'right';
      ctx.fillText(c.prog >= 1 ? '✅ 溶解完！' : Math.round(c.prog * 100) + '%', c.x + c.w - 8, 262);
      ctx.restore();
    }

    function draw(t) {
      ctx.clearRect(0, 0, W, H);
      drawCup(cups[0], 0, t);
      drawCup(cups[1], 1, t);
    }

    function tick(ts) {
      if (!lastTs) lastTs = ts;
      var dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      var t = ts / 1000;
      var factor = hot ? 1.7 : 1;

      if (running) {
        var allDone = true;
        cups.forEach(function (c) {
          if (c.prog < 1) {
            c.prog = Math.min(1, c.prog + dt * factor / c.duration);
            if (c.prog >= 1 && !winner) {
              winner = c;
              resultEl.textContent = (hot ? '🔥 热水里溶解得更快！' : '') +
                (c.stir ? '🥄 搅拌的食盐先溶解完！搅拌能加快溶解。' : '😴 不搅拌的食盐先溶解完？');
            }
          }
          if (c.prog < 1) allDone = false;
        });
        if (allDone) {
          running = false;
          if (!hot) resultEl.textContent = '🥄 搅拌的食盐先溶解完！搅拌能加快溶解。';
        }
      }

      draw(t);
      if (running) {
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = null;
      }
    }

    function reset() {
      running = false;
      if (rafId) cancelAnimationFrame(rafId);
      rafId = null;
      lastTs = 0;
      winner = null;
      cups.forEach(function (c) { c.prog = 0; });
      resultEl.textContent = '点「开始比赛」，看看哪杯食盐先溶解完。';
      draw(0);
      rafId = requestAnimationFrame(function step(ts) {
        // 只画静止等待状态
        lastTs = 0;
        draw(ts / 1000);
        rafId = null;
      });
    }

    startBtn.addEventListener('click', function () {
      if (running) return;
      cups.forEach(function (c) { c.prog = 0; });
      winner = null;
      running = true;
      lastTs = 0;
      resultEl.textContent = '比赛开始！看看哪一杯里的食盐先溶解完…';
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(tick);
    });

    tempBtn.addEventListener('click', function () {
      hot = !hot;
      tempBtn.textContent = hot ? '🔥 热水（点击换常温水）' : '❄️ 常温水（点击换热水）';
      tempBtn.classList.toggle('active', hot);
      reset();
      resultEl.textContent = hot ? '换成热水啦！再点「开始比赛」试一试。' : '点「开始比赛」，看看哪杯食盐先溶解完。';
    });

    reset();
  }

  // =====================================================
  // 第三单元：小球赛跑（比快慢）
  // =====================================================
  function initRace() {
    var root = $('#demo-race');
    var canvas = $('#race-canvas');
    if (!root || !canvas) return;
    var W = 600, H = 280;
    var ctx = setupCanvas(canvas, W, H);
    var startBtn = $('#race-start', root);
    var resultEl = $('#race-result', root);
    var modeBtns = $$('[data-race-mode]', root);

    var startX = 84, finishX = 534, dist = finishX - startX; // 450
    var RED_D = 3.0, BLUE_D = 4.4, SAME_T = 3.0;
    var BLUE_SAME_T_DIST = 270;
    var mode = 'same-distance';
    var running = false;
    var started = false;
    var startTs = 0;
    var elapsed = 0;
    var rafId = null;
    var lastTs = 0;

    function drawBall(x, y, colorA, colorB) {
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(x, y + 16, 16, 5, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.18)';
      ctx.fill();
      var g = ctx.createRadialGradient(x - 5, y - 6, 2, x, y, 16);
      g.addColorStop(0, colorA);
      g.addColorStop(1, colorB);
      ctx.beginPath();
      ctx.arc(x, y, 15, 0, Math.PI * 2);
      ctx.fillStyle = g;
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.8)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x - 5, y - 5, 3.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    function drawLane(y, name, x, info, color) {
      // 跑道
      roundRect(ctx, 30, y - 24, W - 60, 48, 22);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
      ctx.lineWidth = 2;
      ctx.stroke();

      // 起点线
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(startX, y - 20);
      ctx.lineTo(startX, y + 20);
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 2;
      ctx.stroke();

      // 终点线
      ctx.beginPath();
      ctx.moveTo(finishX, y - 20);
      ctx.lineTo(finishX, y + 20);
      ctx.strokeStyle = '#ef4444';
      ctx.stroke();
      ctx.setLineDash([]);

      // 小球
      drawBall(x, y, color[0], color[1]);

      // 文字
      ctx.font = 'bold 15px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillStyle = '#334155';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'bottom';
      ctx.fillText(name + '  ' + info, 42, y - 28);
    }

    function getState(t) {
      if (mode === 'same-distance') {
        var redT = Math.min(t, RED_D);
        var blueT = Math.min(t, BLUE_D);
        var redX = startX + Math.min(1, t / RED_D) * dist;
        var blueX = startX + Math.min(1, t / BLUE_D) * dist;
        return {
          redX: redX, blueX: blueX,
          redInfo: redT >= RED_D ? '用时 3.0 秒 ✅' : '用时 ' + redT.toFixed(1) + ' 秒',
          blueInfo: blueT >= BLUE_D ? '用时 4.4 秒 ✅' : '用时 ' + blueT.toFixed(1) + ' 秒',
          limit: BLUE_D
        };
      } else {
        var usedT = Math.min(t, SAME_T);
        var rx = startX + (usedT / SAME_T) * dist;
        var bx = startX + (usedT / SAME_T) * BLUE_SAME_T_DIST;
        var over = t >= SAME_T;
        return {
          redX: rx, blueX: bx,
          redInfo: '跑了 ' + Math.round((rx - startX)) + ' 像素' + (over ? ' ✅' : ''),
          blueInfo: '跑了 ' + Math.round((bx - startX)) + ' 像素' + (over ? ' ✅' : ''),
          limit: SAME_T
        };
      }
    }

    function draw(t) {
      ctx.clearRect(0, 0, W, H);
      var st = getState(t);
      ctx.font = 'bold 17px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillStyle = '#c2410c';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(mode === 'same-distance' ? '🏁 相同距离，比谁用的时间短' : '⏱️ 相同时间，比谁跑的距离长', 30, 12);
      drawLane(100, '🔴 红球', st.redX, st.redInfo, ['#fca5a5', '#dc2626']);
      drawLane(206, '🔵 蓝球', st.blueX, st.blueInfo, ['#93c5fd', '#2563eb']);
    }

    function finish() {
      running = false;
      if (mode === 'same-distance') {
        resultEl.innerHTML = '相同距离（450 像素）：红球只用了 3.0 秒，蓝球用了 4.4 秒。<b>用的时间越短越快，所以红球更快！</b>';
      } else {
        resultEl.innerHTML = '相同时间（3 秒）：红球跑了 450 像素，蓝球只跑了 270 像素。<b>运动的距离越长越快，所以红球更快！</b>';
      }
      startBtn.disabled = false;
      startBtn.style.opacity = 1;
    }

    function tick(ts) {
      if (!lastTs) lastTs = ts;
      var dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      elapsed += dt;
      var limit = mode === 'same-distance' ? BLUE_D : SAME_T;
      draw(Math.min(elapsed, limit));
      if (elapsed >= limit) {
        finish();
        rafId = null;
        return;
      }
      rafId = requestAnimationFrame(tick);
    }

    function reset() {
      running = false;
      started = false;
      elapsed = 0;
      lastTs = 0;
      if (rafId) cancelAnimationFrame(rafId);
      rafId = null;
      draw(0);
      startBtn.disabled = false;
      startBtn.style.opacity = 1;
    }

    modeBtns.forEach(function (b) {
      b.addEventListener('click', function () {
        mode = b.getAttribute('data-race-mode');
        modeBtns.forEach(function (x) { x.classList.toggle('active', x === b); });
        reset();
        resultEl.textContent = mode === 'same-distance'
          ? '两个小球跑一样远，猜猜谁先到终点？点「开始比赛」！'
          : '两个小球跑一样久，猜猜谁跑得更远？点「开始比赛」！';
      });
    });

    startBtn.addEventListener('click', function () {
      if (running) return;
      reset();
      running = true;
      startBtn.disabled = true;
      startBtn.style.opacity = 0.5;
      resultEl.textContent = '比赛进行中…';
      rafId = requestAnimationFrame(tick);
    });

    draw(0);
    resultEl.textContent = '两个小球跑一样远，猜猜谁先到终点？点「开始比赛」！';
  }

  // =====================================================
  // 第三单元：运动路线（直线 / 曲线 / 桌面推出）
  // =====================================================
  function initPath() {
    var root = $('#demo-path');
    var canvas = $('#path-canvas');
    if (!root || !canvas) return;
    var W = 600, H = 270;
    var ctx = setupCanvas(canvas, W, H);
    var resultEl = $('#path-result', root);
    var modeBtns = $$('[data-path-mode]', root);

    var X0 = 76, X1 = 528, Y0 = 152;
    var mode = 'straight';
    var trail = [];
    var u = 0;
    var lastTs = 0;
    var holdUntil = 0;
    var rafId = null;

    function pathPoint(m, t) {
      if (m === 'straight') {
        return { x: X0 + (X1 - X0) * t, y: Y0 };
      }
      if (m === 'curve') {
        return { x: X0 + (X1 - X0) * t, y: Y0 + 52 * Math.sin(t * Math.PI * 2.6) };
      }
      // push：先在桌面直线，再沿曲线落下
      var u0 = 0.42;
      if (t <= u0) {
        return { x: X0 + (X1 - X0) * u0 * (t / u0), y: Y0 };
      }
      var v = (t - u0) / (1 - u0);
      var sx = X0 + (X1 - X0) * u0;
      return { x: sx + (X1 - sx) * v, y: Y0 + 104 * v * v };
    }

    function drawBackground() {
      // 起点
      ctx.fillStyle = '#22c55e';
      ctx.beginPath();
      ctx.arc(X0, Y0, 6, 0, Math.PI * 2);
      ctx.fill();
      // 终点旗（放在路线终点）
      var endP = pathPoint(mode, 1);
      var flagX = endP.x + 10, flagY = endP.y;
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(flagX, flagY - 26);
      ctx.lineTo(flagX, flagY + 8);
      ctx.stroke();
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.moveTo(flagX, flagY - 26);
      ctx.lineTo(flagX + 28, flagY - 17);
      ctx.lineTo(flagX, flagY - 8);
      ctx.closePath();
      ctx.fill();

      // 桌面（推出小球模式）
      if (mode === 'push') {
        var edgeX = X0 + (X1 - X0) * 0.42;
        ctx.fillStyle = '#d8b48a';
        ctx.fillRect(40, Y0 + 14, edgeX - 40, 14);
        ctx.fillStyle = '#b08253';
        ctx.fillRect(40, Y0 + 26, edgeX - 40, 5);
        ctx.fillRect(58, Y0 + 31, 8, 56);
        ctx.fillRect(edgeX - 20, Y0 + 31, 8, 56);
        ctx.font = 'bold 14px "PingFang SC", "Microsoft YaHei", sans-serif';
        ctx.fillStyle = '#92400e';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText('桌面', (40 + edgeX) / 2, Y0 + 40);
      }

      // 轨迹参考虚线
      ctx.setLineDash([4, 8]);
      ctx.strokeStyle = 'rgba(100, 116, 139, 0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (var i = 0; i <= 100; i++) {
        var p = pathPoint(mode, i / 100);
        if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.font = 'bold 17px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillStyle = '#c2410c';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      var names = { straight: '📏 直线轨道 → 直线运动', curve: '🌈 曲线轨道 → 曲线运动', push: '🎯 沿桌面推出小球' };
      ctx.fillText(names[mode], 26, 14);
    }

    function draw() {
      ctx.clearRect(0, 0, W, H);
      drawBackground();

      // 彩色轨迹
      if (trail.length > 1) {
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.lineWidth = 7;
        ctx.strokeStyle = 'rgba(249, 115, 22, 0.55)';
        ctx.beginPath();
        ctx.moveTo(trail[0].x, trail[0].y);
        for (var i = 1; i < trail.length; i++) ctx.lineTo(trail[i].x, trail[i].y);
        ctx.stroke();
      }

      // 小球
      var p = pathPoint(mode, u);
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(p.x, p.y + (mode === 'push' && u > 0.42 ? 8 : 12), 14, 4.5, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.16)';
      ctx.fill();
      var g = ctx.createRadialGradient(p.x - 5, p.y - 6, 2, p.x, p.y, 15);
      g.addColorStop(0, '#fdba74');
      g.addColorStop(1, '#ea580c');
      ctx.beginPath();
      ctx.arc(p.x, p.y, 14, 0, Math.PI * 2);
      ctx.fillStyle = g;
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }

    function frame(ts) {
      if (!lastTs) lastTs = ts;
      var dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;

      if (u < 1) {
        u = Math.min(1, u + dt / 2.4);
        trail.push(pathPoint(mode, u));
      } else {
        if (!holdUntil) holdUntil = ts + 1100;
        if (ts > holdUntil) {
          u = 0;
          trail = [];
          holdUntil = 0;
        }
      }
      draw();
      rafId = requestAnimationFrame(frame);
    }

    function setMode(m) {
      mode = m;
      u = 0;
      trail = [];
      holdUntil = 0;
      modeBtns.forEach(function (b) { b.classList.toggle('active', b.getAttribute('data-path-mode') === m); });
      var texts = {
        straight: '直线轨道：小球的运动路线是一条直线，这叫直线运动。',
        curve: '曲线轨道：小球的运动路线是一条弯弯的曲线，这叫曲线运动。',
        push: '用手沿桌面推出小球：它在桌面上做直线运动，离开桌面后向下落，路线变弯，变成曲线运动！'
      };
      resultEl.textContent = texts[m];
      draw();
    }

    modeBtns.forEach(function (b) {
      b.addEventListener('click', function () { setMode(b.getAttribute('data-path-mode')); });
    });

    setMode('straight');
    rafId = requestAnimationFrame(frame);
  }

  // =====================================================
  // 第三单元：斜面与能量
  // =====================================================
  function initSlope() {
    var root = $('#demo-slope');
    var canvas = $('#slope-canvas');
    if (!root || !canvas) return;
    var W = 600, H = 290;
    var ctx = setupCanvas(canvas, W, H);
    var range = $('#slope-range', root);
    var resultEl = $('#slope-result', root);
    var againBtn = $('#slope-again', root);

    var groundY = 246;
    var pts = 30; // 坡度 30 ~ 100
    var phase = 'idle'; // roll | floor | push | done
    var t = 0;
    var lastTs = 0;
    var rafId = null;
    var blockStartX = 392;
    var blockW = 48, blockH = 46;
    var ballR = 14;
    var slideDist = 0;

    function geometry() {
      var k = pts / 100;
      var topY = groundY - 10 - 200 * k;
      var top = { x: 64, y: topY };
      var bottom = { x: 268, y: groundY };
      return { top: top, bottom: bottom };
    }

    function resetAndRun() {
      phase = 'roll';
      t = 0;
      lastTs = 0;
      slideDist = 60 + (pts - 30) / 70 * 135;
      resultEl.textContent = '小球从斜面上滚下来啦，看看它能推动木块多远…';
      if (!rafId) rafId = requestAnimationFrame(loop);
    }

    function loop(ts) {
      if (!lastTs) lastTs = ts;
      var dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;

      if (phase === 'roll') {
        t += dt / 1.05;
        if (t >= 1) { t = 0; phase = 'floor'; }
      } else if (phase === 'floor') {
        t += dt / 0.32;
        if (t >= 1) { t = 0; phase = 'push'; }
      } else if (phase === 'push') {
        t += dt / 0.85;
        if (t >= 1) {
          t = 1;
          phase = 'done';
          resultEl.innerHTML = '坡度高度 ' + pts + '%：木块被撞后滑行了约 <b>' + Math.round(slideDist) + ' 像素</b>。<b>坡度越大，小球越快、能量越大！</b>';
        }
      }

      draw();
      if (phase !== 'done' || t < 1) {
        rafId = requestAnimationFrame(loop);
      } else {
        rafId = null;
      }
    }

    function draw() {
      ctx.clearRect(0, 0, W, H);
      var geo = geometry();
      var top = geo.top, bottom = geo.bottom;
      var dx = bottom.x - top.x, dy = bottom.y - top.y;
      var len = Math.sqrt(dx * dx + dy * dy);
      var nx = -dy / len, ny = dx / len; // 指向斜面上方

      // 地面
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(24, groundY, W - 48, 6);
      ctx.fillStyle = '#cbd5e1';
      for (var gx = 30; gx < W - 30; gx += 26) {
        ctx.fillRect(gx, groundY + 6, 14, 4);
      }

      // 斜面支架
      ctx.beginPath();
      ctx.moveTo(top.x, top.y);
      ctx.lineTo(bottom.x, groundY);
      ctx.lineTo(top.x, groundY);
      ctx.closePath();
      ctx.fillStyle = '#fed7aa';
      ctx.fill();
      ctx.strokeStyle = '#fb923c';
      ctx.lineWidth = 2;
      ctx.stroke();

      // 斜面轨道
      ctx.beginPath();
      ctx.moveTo(top.x, top.y);
      ctx.lineTo(bottom.x, groundY);
      ctx.strokeStyle = '#b45309';
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      ctx.stroke();

      // 高度标注
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(top.x - 16, top.y);
      ctx.lineTo(top.x - 16, groundY);
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.font = 'bold 13px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillStyle = '#64748b';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.save();
      ctx.translate(top.x - 30, (top.y + groundY) / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.fillText('高度 ' + pts + '%', 0, 0);
      ctx.restore();

      // 计算小球当前位置
      var bx, by;
      var floorY = groundY - ballR;
      if (phase === 'roll') {
        var e = Math.pow(t, 1.5);
        var px = top.x + dx * e;
        var py = top.y + dy * e;
        bx = px + nx * ballR;
        by = py + ny * ballR;
      } else if (phase === 'floor') {
        var startX = bottom.x + nx * ballR;
        var targetX = blockStartX - ballR;
        bx = startX + (targetX - startX) * t;
        by = floorY;
      } else {
        var startP = blockStartX - ballR;
        if (phase === 'push') {
          var e2 = 1 - Math.pow(1 - t, 2.2);
          bx = startP + slideDist * e2;
        } else {
          bx = startP + slideDist;
        }
        by = floorY;
      }

      // 木块
      var blockX = blockStartX;
      if (phase === 'push') blockX = blockStartX + slideDist * (1 - Math.pow(1 - t, 2.2));
      if (phase === 'done') blockX = blockStartX + slideDist;
      roundRect(ctx, blockX, groundY - blockH, blockW, blockH, 8);
      ctx.fillStyle = '#a16207';
      ctx.fill();
      ctx.strokeStyle = '#713f12';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.font = 'bold 14px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillStyle = '#fef3c7';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('木块', blockX + blockW / 2, groundY - blockH / 2);
      // 木块起始位置标记（小旗）
      if (phase === 'push' || phase === 'done') {
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(blockStartX, groundY);
        ctx.lineTo(blockStartX, groundY - blockH - 18);
        ctx.stroke();
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.moveTo(blockStartX, groundY - blockH - 18);
        ctx.lineTo(blockStartX + 16, groundY - blockH - 12);
        ctx.lineTo(blockStartX, groundY - blockH - 6);
        ctx.closePath();
        ctx.fill();
      }

      // 小球
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(bx, groundY - 2, 15, 4.5, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.15)';
      ctx.fill();
      var g = ctx.createRadialGradient(bx - 5, by - 6, 2, bx, by, ballR + 1);
      g.addColorStop(0, '#93c5fd');
      g.addColorStop(1, '#2563eb');
      ctx.beginPath();
      ctx.arc(bx, by, ballR, 0, Math.PI * 2);
      ctx.fillStyle = g;
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();

      // 能量条
      var barX = 360, barY = 46, barW = 200, barH = 18;
      ctx.font = 'bold 15px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillStyle = '#c2410c';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'bottom';
      ctx.fillText('⚡ 小球的能量', barX, barY - 6);
      roundRect(ctx, barX, barY, barW, barH, 9);
      ctx.fillStyle = '#ffedd5';
      ctx.fill();
      var k = (pts - 30) / 70;
      roundRect(ctx, barX, barY, Math.max(18, barW * (0.2 + 0.8 * k)), barH, 9);
      var grad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
      grad.addColorStop(0, '#fbbf24');
      grad.addColorStop(1, '#ef4444');
      ctx.fillStyle = grad;
      ctx.fill();

      // 标题
      ctx.font = 'bold 17px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillStyle = '#c2410c';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText('🎢 斜面越高，小球撞木块的能量越大', 26, 14);
    }

    range.addEventListener('input', function () {
      pts = Number(range.value);
      resetAndRun();
    });
    againBtn.addEventListener('click', resetAndRun);

    draw();
    resultEl.textContent = '拖动滑块改变斜面高度，看看木块能滑多远！';
    // 首次自动演示
    if (rafId) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(function startOnce(ts) {
      rafId = null;
      resetAndRun();
    });
  }

  // ================= 启动 =================
  initThermometer();
  initRain();
  initCloud();
  initStates();
  initDissolve();
  initRace();
  initPath();
  initSlope();
})();
