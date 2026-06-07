const Chart = {
  tooltip: null,

  colors: ['#00d4aa', '#00aaff', '#ff6644', '#ffcc00', '#aa66ff', '#ff44aa', '#44ddff', '#88dd00'],

  init() {
    this.tooltip = document.createElement('div');
    this.tooltip.className = 'chart-tooltip hidden';
    document.body.appendChild(this.tooltip);
  },

  showTooltip(e, html) {
    const t = this.tooltip;
    t.innerHTML = html;
    t.classList.remove('hidden');
    const rect = t.getBoundingClientRect();
    let x = e.clientX + 12;
    let y = e.clientY - rect.height - 10;
    if (x + rect.width > window.innerWidth) x = e.clientX - rect.width - 12;
    if (y < 0) y = e.clientY + 12;
    t.style.left = x + 'px';
    t.style.top = y + 'px';
  },

  hideTooltip() {
    this.tooltip.classList.add('hidden');
  },

  // === Line Chart: cumulative XP over time ===
  drawLineChart(svgId, data) {
    const svg = document.getElementById(svgId);
    if (!svg || !data.length) return;

    const W = 800, H = 400;
    const pad = { top: 20, right: 30, bottom: 50, left: 60 };
    const innerW = W - pad.left - pad.right;
    const innerH = H - pad.top - pad.bottom;

    svg.innerHTML = '';

    const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
    defs.innerHTML = `
      <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#00d4aa" stop-opacity="0.3"/>
        <stop offset="100%" stop-color="#00d4aa" stop-opacity="0.02"/>
      </linearGradient>
    `;
    svg.appendChild(defs);

    let running = 0;
    const points = data.map(d => {
      running += d.amount;
      return { date: new Date(d.createdAt), xp: running, label: d.path.split('/').pop() };
    });

    const minDate = points[0].date.getTime();
    const maxDate = points[points.length - 1].date.getTime();
    const maxXp = Math.max(...points.map(p => p.xp));
    const yMax = Math.ceil(maxXp * 1.1 / 1000) * 1000 || 1000;

    const xScale = (t) => pad.left + ((t - minDate) / (maxDate - minDate)) * innerW;
    const yScale = (v) => pad.top + innerH - (v / yMax) * innerH;

    const yTicks = 5;
    for (let i = 0; i <= yTicks; i++) {
      const val = (yMax / yTicks) * i;
      const y = yScale(val);
      const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      line.setAttribute('x1', pad.left);
      line.setAttribute('y1', y);
      line.setAttribute('x2', W - pad.right);
      line.setAttribute('y2', y);
      line.classList.add('chart-grid-line');
      svg.appendChild(line);

      const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      text.setAttribute('x', pad.left - 8);
      text.setAttribute('y', y + 4);
      text.classList.add('chart-text');
      text.setAttribute('text-anchor', 'end');
      text.textContent = this.formatXp(val);
      svg.appendChild(text);
    }

    const xLabels = 6;
    for (let i = 0; i < xLabels; i++) {
      const idx = Math.floor((points.length - 1) * (i / (xLabels - 1)));
      const p = points[idx];
      const x = xScale(p.date.getTime());
      const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      text.setAttribute('x', x);
      text.setAttribute('y', H - pad.bottom + 18);
      text.classList.add('chart-label');
      text.textContent = p.date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
      svg.appendChild(text);
    }

    const xAxis = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    xAxis.setAttribute('x1', pad.left);
    xAxis.setAttribute('y1', pad.top + innerH);
    xAxis.setAttribute('x2', W - pad.right);
    xAxis.setAttribute('y2', pad.top + innerH);
    xAxis.classList.add('chart-axis');
    svg.appendChild(xAxis);

    const yAxis = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    yAxis.setAttribute('x1', pad.left);
    yAxis.setAttribute('y1', pad.top);
    yAxis.setAttribute('x2', pad.left);
    yAxis.setAttribute('y2', pad.top + innerH);
    yAxis.classList.add('chart-axis');
    svg.appendChild(yAxis);

    if (points.length > 1) {
      const areaParts = points.map((p, i) => {
        const x = xScale(p.date.getTime());
        const y = yScale(p.xp);
        return `${i === 0 ? 'M' : 'L'}${x},${y}`;
      });
      const bottomY = pad.top + innerH;
      areaParts.push(`L${xScale(points[points.length - 1].date.getTime())},${bottomY}`);
      areaParts.push(`L${xScale(points[0].date.getTime())},${bottomY}Z`);
      const areaPath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      areaPath.setAttribute('d', areaParts.join(' '));
      areaPath.classList.add('chart-area');
      svg.appendChild(areaPath);
    }

    if (points.length > 1) {
      const lineParts = points.map((p, i) => {
        const x = xScale(p.date.getTime());
        const y = yScale(p.xp);
        return `${i === 0 ? 'M' : 'L'}${x},${y}`;
      });
      const linePath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      linePath.setAttribute('d', lineParts.join(' '));
      linePath.classList.add('chart-line');
      svg.appendChild(linePath);
    }

    points.forEach((p) => {
      const cx = xScale(p.date.getTime());
      const cy = yScale(p.xp);
      const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      dot.setAttribute('cx', cx);
      dot.setAttribute('cy', cy);
      dot.setAttribute('r', 4);
      dot.classList.add('chart-dot');
      dot.style.cursor = 'pointer';
      const dateStr = p.date.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
      dot.addEventListener('mouseenter', (e) => {
        Chart.showTooltip(e, `<strong>${Chart.formatXp(p.xp)}</strong><br>${dateStr}<br>${p.label}`);
      });
      dot.addEventListener('mousemove', (e) => Chart.showTooltip(e, `<strong>${Chart.formatXp(p.xp)}</strong><br>${dateStr}<br>${p.label}`));
      dot.addEventListener('mouseleave', () => Chart.hideTooltip());
      svg.appendChild(dot);
    });

    const yLabel = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    yLabel.setAttribute('x', 14);
    yLabel.setAttribute('y', pad.top + innerH / 2);
    yLabel.classList.add('chart-label');
    yLabel.setAttribute('transform', `rotate(-90, 14, ${pad.top + innerH / 2})`);
    yLabel.textContent = 'XP';
    svg.appendChild(yLabel);
  },

  // === Bar Chart: XP by project ===
  drawBarChart(svgId, data) {
    const svg = document.getElementById(svgId);
    if (!svg || !data.length) return;

    const grouped = {};
    data.forEach(d => {
      const name = d.path.split('/').pop() || d.path;
      grouped[name] = (grouped[name] || 0) + d.amount;
    });

    const items = Object.entries(grouped)
      .map(([name, amount]) => ({ name, amount }))
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 12);

    if (!items.length) return;

    const W = 800, H = 400;
    const pad = { top: 20, right: 30, bottom: 120, left: 60 };
    const innerW = W - pad.left - pad.right;
    const innerH = H - pad.top - pad.bottom;

    svg.innerHTML = '';

    const maxVal = Math.max(...items.map(i => i.amount));
    const yMax = Math.ceil(maxVal * 1.1 / 100) * 100 || 100;
    const barW = Math.min(40, innerW / items.length * 0.6);
    const gap = innerW / items.length;

    const yScale = (v) => pad.top + innerH - (v / yMax) * innerH;

    const yTicks = 5;
    for (let i = 0; i <= yTicks; i++) {
      const val = (yMax / yTicks) * i;
      const y = yScale(val);
      const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      line.setAttribute('x1', pad.left);
      line.setAttribute('y1', y);
      line.setAttribute('x2', W - pad.right);
      line.setAttribute('y2', y);
      line.classList.add('chart-grid-line');
      svg.appendChild(line);

      const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      text.setAttribute('x', pad.left - 8);
      text.setAttribute('y', y + 4);
      text.classList.add('chart-text');
      text.setAttribute('text-anchor', 'end');
      text.textContent = this.formatXp(val);
      svg.appendChild(text);
    }

    const xAxis = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    xAxis.setAttribute('x1', pad.left);
    xAxis.setAttribute('y1', pad.top + innerH);
    xAxis.setAttribute('x2', W - pad.right);
    xAxis.setAttribute('y2', pad.top + innerH);
    xAxis.classList.add('chart-axis');
    svg.appendChild(xAxis);

    const yAxis = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    yAxis.setAttribute('x1', pad.left);
    yAxis.setAttribute('y1', pad.top);
    yAxis.setAttribute('x2', pad.left);
    yAxis.setAttribute('y2', pad.top + innerH);
    yAxis.classList.add('chart-axis');
    svg.appendChild(yAxis);

    items.forEach((item, i) => {
      const x = pad.left + i * gap + (gap - barW) / 2;
      const barH = yScale(0) - yScale(item.amount);
      const y = yScale(item.amount);

      const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      rect.setAttribute('x', x);
      rect.setAttribute('y', y);
      rect.setAttribute('width', barW);
      rect.setAttribute('height', barH);
      rect.setAttribute('rx', 2);
      rect.style.fill = this.colors[i % this.colors.length];

      rect.addEventListener('mouseenter', (e) => {
        Chart.showTooltip(e, `<strong>${item.name}</strong><br>${Chart.formatXp(item.amount)}`);
      });
      rect.addEventListener('mousemove', (e) => {
        Chart.showTooltip(e, `<strong>${item.name}</strong><br>${Chart.formatXp(item.amount)}`);
      });
      rect.addEventListener('mouseleave', () => Chart.hideTooltip());
      svg.appendChild(rect);

      const label = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      label.setAttribute('x', x + barW / 2);
      label.setAttribute('y', pad.top + innerH + 14);
      label.classList.add('chart-label');
      const displayName = item.name.length > 14 ? item.name.slice(0, 12) + '..' : item.name;
      label.textContent = displayName;
      label.setAttribute('transform', `rotate(35, ${x + barW / 2}, ${pad.top + innerH + 14})`);
      svg.appendChild(label);
    });

    const yLabel = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    yLabel.setAttribute('x', 14);
    yLabel.setAttribute('y', pad.top + innerH / 2);
    yLabel.classList.add('chart-label');
    yLabel.setAttribute('transform', `rotate(-90, 14, ${pad.top + innerH / 2})`);
    yLabel.textContent = 'XP';
    svg.appendChild(yLabel);
  },

  // === Donut Chart ===
  drawDonutChart(svgId, segments) {
    const svg = document.getElementById(svgId);
    if (!svg || !segments.length) return;

    svg.innerHTML = '';

    const W = 400, H = 400;
    const cx = W / 2, cy = H / 2;
    const outerR = 150, innerR = 90;

    const total = segments.reduce((s, seg) => s + seg.value, 0);
    if (total === 0) return;

    // Legend
    const legendX = 20;
    let legendY = 320;
    const legendGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    segments.forEach((seg, i) => {
      const y = legendY + i * 22;
      const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      rect.setAttribute('x', legendX);
      rect.setAttribute('y', y);
      rect.setAttribute('width', 12);
      rect.setAttribute('height', 12);
      rect.setAttribute('rx', 2);
      rect.style.fill = seg.color || this.colors[i % this.colors.length];
      legendGroup.appendChild(rect);

      const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      text.setAttribute('x', legendX + 18);
      text.setAttribute('y', y + 11);
      text.classList.add('chart-text');
      text.textContent = `${seg.label}: ${seg.value} (${total > 0 ? Math.round(seg.value / total * 100) : 0}%)`;
      legendGroup.appendChild(text);
    });
    svg.appendChild(legendGroup);

    // Center text
    const centerText = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    centerText.setAttribute('x', cx);
    centerText.setAttribute('y', cy + 5);
    centerText.setAttribute('text-anchor', 'middle');
    centerText.style.fill = 'var(--accent)';
    centerText.style.fontSize = '24px';
    centerText.style.fontWeight = '700';
    centerText.textContent = segments[0] ? `${Math.round(segments[0].value / total * 100)}%` : '';
    svg.appendChild(centerText);

    const smallText = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    smallText.setAttribute('x', cx);
    smallText.setAttribute('y', cy + 24);
    smallText.setAttribute('text-anchor', 'middle');
    smallText.classList.add('chart-text');
    smallText.textContent = 'pass rate';
    svg.appendChild(smallText);

    // Draw segments
    let currentAngle = -Math.PI / 2;
    segments.forEach((seg, i) => {
      const sliceAngle = (seg.value / total) * 2 * Math.PI;
      if (sliceAngle === 0) return;

      const startAngle = currentAngle;
      const endAngle = currentAngle + sliceAngle;
      currentAngle = endAngle;

      const x1 = cx + outerR * Math.cos(startAngle);
      const y1 = cy + outerR * Math.sin(startAngle);
      const x2 = cx + outerR * Math.cos(endAngle);
      const y2 = cy + outerR * Math.sin(endAngle);

      const ix1 = cx + innerR * Math.cos(endAngle);
      const iy1 = cy + innerR * Math.sin(endAngle);
      const ix2 = cx + innerR * Math.cos(startAngle);
      const iy2 = cy + innerR * Math.sin(startAngle);

      const largeArc = sliceAngle > Math.PI ? 1 : 0;

      const d = [
        `M ${x1} ${y1}`,
        `A ${outerR} ${outerR} 0 ${largeArc} 1 ${x2} ${y2}`,
        `L ${ix1} ${iy1}`,
        `A ${innerR} ${innerR} 0 ${largeArc} 0 ${ix2} ${iy2}`,
        'Z'
      ].join(' ');

      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('d', d);
      path.style.fill = seg.color || this.colors[i % this.colors.length];

      path.addEventListener('mouseenter', (e) => {
        Chart.showTooltip(e, `<strong>${seg.label}</strong><br>${seg.value} (${Math.round(seg.value / total * 100)}%)`);
      });
      path.addEventListener('mousemove', (e) => {
        Chart.showTooltip(e, `<strong>${seg.label}</strong><br>${seg.value} (${Math.round(seg.value / total * 100)}%)`);
      });
      path.addEventListener('mouseleave', () => Chart.hideTooltip());
      svg.appendChild(path);
    });
  },

  // === Monthly Bar Chart: XP per month ===
  drawMonthlyBarChart(svgId, data) {
    const svg = document.getElementById(svgId);
    if (!svg || !data.length) return;

    // Group XP by month
    const grouped = {};
    data.forEach(d => {
      const date = new Date(d.createdAt);
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      grouped[key] = (grouped[key] || 0) + d.amount;
    });

    const items = Object.entries(grouped)
      .map(([month, amount]) => ({ month, amount }))
      .sort((a, b) => a.month.localeCompare(b.month));

    if (!items.length) return;

    const W = 800, H = 400;
    const pad = { top: 20, right: 30, bottom: 60, left: 60 };
    const innerW = W - pad.left - pad.right;
    const innerH = H - pad.top - pad.bottom;

    svg.innerHTML = '';

    const maxVal = Math.max(...items.map(i => i.amount));
    const yMax = Math.ceil(maxVal * 1.1 / 100) * 100 || 100;
    const barW = Math.min(50, innerW / items.length * 0.7);
    const gap = innerW / items.length;

    const yScale = (v) => pad.top + innerH - (v / yMax) * innerH;

    const yTicks = 5;
    for (let i = 0; i <= yTicks; i++) {
      const val = (yMax / yTicks) * i;
      const y = yScale(val);
      const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      line.setAttribute('x1', pad.left);
      line.setAttribute('y1', y);
      line.setAttribute('x2', W - pad.right);
      line.setAttribute('y2', y);
      line.classList.add('chart-grid-line');
      svg.appendChild(line);

      const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      text.setAttribute('x', pad.left - 8);
      text.setAttribute('y', y + 4);
      text.classList.add('chart-text');
      text.setAttribute('text-anchor', 'end');
      text.textContent = this.formatXp(val);
      svg.appendChild(text);
    }

    const xAxis = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    xAxis.setAttribute('x1', pad.left);
    xAxis.setAttribute('y1', pad.top + innerH);
    xAxis.setAttribute('x2', W - pad.right);
    xAxis.setAttribute('y2', pad.top + innerH);
    xAxis.classList.add('chart-axis');
    svg.appendChild(xAxis);

    const yAxis = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    yAxis.setAttribute('x1', pad.left);
    yAxis.setAttribute('y1', pad.top);
    yAxis.setAttribute('x2', pad.left);
    yAxis.setAttribute('y2', pad.top + innerH);
    yAxis.classList.add('chart-axis');
    svg.appendChild(yAxis);

    items.forEach((item, i) => {
      const x = pad.left + i * gap + (gap - barW) / 2;
      const barH = yScale(0) - yScale(item.amount);
      const y = yScale(item.amount);

      const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      rect.setAttribute('x', x);
      rect.setAttribute('y', y);
      rect.setAttribute('width', barW);
      rect.setAttribute('height', barH);
      rect.setAttribute('rx', 2);
      rect.style.fill = this.colors[i % this.colors.length];

      rect.addEventListener('mouseenter', (e) => {
        Chart.showTooltip(e, `<strong>${item.month}</strong><br>${Chart.formatXp(item.amount)}`);
      });
      rect.addEventListener('mousemove', (e) => {
        Chart.showTooltip(e, `<strong>${item.month}</strong><br>${Chart.formatXp(item.amount)}`);
      });
      rect.addEventListener('mouseleave', () => Chart.hideTooltip());
      svg.appendChild(rect);

      const label = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      label.setAttribute('x', x + barW / 2);
      label.setAttribute('y', pad.top + innerH + 16);
      label.classList.add('chart-label');
      const parts = item.month.split('-');
      const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
      label.textContent = `${months[parseInt(parts[1]) - 1]} ${parts[0].slice(2)}`;
      svg.appendChild(label);
    });

    const yLabel = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    yLabel.setAttribute('x', 14);
    yLabel.setAttribute('y', pad.top + innerH / 2);
    yLabel.classList.add('chart-label');
    yLabel.setAttribute('transform', `rotate(-90, 14, ${pad.top + innerH / 2})`);
    yLabel.textContent = 'XP';
    svg.appendChild(yLabel);
  },

  formatXp(val) {
    if (val >= 1000000) return (val / 1000000).toFixed(1) + ' MB';
    if (val >= 1000) return (val / 1000).toFixed(1) + ' kB';
    return val + ' B';
  },
};
