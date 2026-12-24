/**
 * Renderer grafik garis HiDPI berbasis HTML5 Canvas (tanpa library eksternal,
 * 100% berjalan offline di localhost) untuk memvisualisasikan perbandingan
 * Selection Sort vs Quick Sort pada ukuran data n.
 */

/**
 * Menggambar grafik garis benchmark pada elemen <canvas>.
 * @param {HTMLCanvasElement} canvas
 * @param {{
 *   rows: Array<Object>,
 *   metric: "time"|"comparisons",
 *   scenario: string,
 *   trials: number
 * }} config
 */
export function renderBenchmarkChart(canvas, config) {
  if (!canvas || !config || !Array.isArray(config.rows) || config.rows.length === 0) {
    return;
  }

  const ctx = canvas.getContext("2d");
  const dpr = window.devicePixelRatio || 1;
  const displayWidth = canvas.clientWidth || 760;
  const displayHeight = canvas.clientHeight || 360;

  canvas.width = Math.round(displayWidth * dpr);
  canvas.height = Math.round(displayHeight * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const width = displayWidth;
  const height = displayHeight;
  const pad = { top: 44, right: 28, bottom: 52, left: 76 };
  const plotW = Math.max(120, width - pad.left - pad.right);
  const plotH = Math.max(120, height - pad.top - pad.bottom);

  // Background bersih
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, height);

  const rows = config.rows;
  const isTime = config.metric === "time";

  const selectionValues = rows.map((r) =>
    isTime
      ? r.results["selection-sort"].avgTimeMs
      : r.results["selection-sort"].comparisons
  );
  const quickValues = rows.map((r) =>
    isTime
      ? r.results["quick-sort"].avgTimeMs
      : r.results["quick-sort"].comparisons
  );

  let maxVal = 0;
  for (let i = 0; i < rows.length; i++) {
    if (selectionValues[i] > maxVal) maxVal = selectionValues[i];
    if (quickValues[i] > maxVal) maxVal = quickValues[i];
  }
  if (maxVal <= 0) {
    maxVal = isTime ? 1 : 10;
  } else {
    maxVal = maxVal * 1.15;
  }

  const minN = rows[0].n;
  const maxN = rows[rows.length - 1].n;
  const nSpan = Math.max(1, maxN - minN);

  const xForIndex = (idx, nVal) => {
    if (rows.length === 1) return pad.left + plotW / 2;
    if (maxN === minN) return pad.left + (idx / (rows.length - 1)) * plotW;
    return pad.left + ((nVal - minN) / nSpan) * plotW;
  };

  const yForValue = (val) => {
    return pad.top + plotH - (val / maxVal) * plotH;
  };

  // Judul grafik
  ctx.fillStyle = "#0f172a";
  ctx.font = "600 14px Inter, Segoe UI, system-ui, sans-serif";
  ctx.textAlign = "left";
  const metricLabel = isTime
    ? "Waktu Eksekusi Inti (ms)"
    : "Jumlah Perbandingan (Comparisons)";
  ctx.fillText(
    `${metricLabel} vs Ukuran Data (n) — ${formatScenarioName(config.scenario)}`,
    pad.left,
    24
  );

  // Grid horizontal & label sumbu Y
  const yTicks = 5;
  ctx.font = "11px Inter, Segoe UI, system-ui, sans-serif";
  for (let i = 0; i <= yTicks; i++) {
    const ratio = i / yTicks;
    const val = maxVal * ratio;
    const y = yForValue(val);

    ctx.strokeStyle = i === 0 ? "#94a3b8" : "#e2e8f0";
    ctx.lineWidth = i === 0 ? 1.2 : 1;
    ctx.beginPath();
    ctx.moveTo(pad.left, y);
    ctx.lineTo(pad.left + plotW, y);
    ctx.stroke();

    ctx.fillStyle = "#475569";
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    const formattedTick = isTime
      ? val < 1 && val > 0
        ? val.toFixed(3)
        : val.toFixed(2)
      : formatCompactNumber(Math.round(val));
    ctx.fillText(formattedTick, pad.left - 10, y);
  }

  // Garis sumbu Y
  ctx.strokeStyle = "#94a3b8";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(pad.left, pad.top);
  ctx.lineTo(pad.left, pad.top + plotH);
  ctx.stroke();

  // Label sumbu X & grid vertikal tipis
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  for (let i = 0; i < rows.length; i++) {
    const x = xForIndex(i, rows[i].n);
    ctx.strokeStyle = "#f1f5f9";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, pad.top);
    ctx.lineTo(x, pad.top + plotH);
    ctx.stroke();

    ctx.fillStyle = "#475569";
    ctx.font = "11px Inter, Segoe UI, system-ui, sans-serif";
    ctx.fillText(`n=${rows[i].n}`, x, pad.top + plotH + 10);
  }

  // Caption sumbu X & Y
  ctx.fillStyle = "#334155";
  ctx.font = "600 12px Inter, Segoe UI, system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("Ukuran Data (n)", pad.left + plotW / 2, height - 18);

  ctx.save();
  ctx.translate(18, pad.top + plotH / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText(isTime ? "Waktu (ms)" : "Comparisons", 0, 0);
  ctx.restore();

  // Gambar kurva masing-masing algoritma
  const seriesList = [
    {
      label: "Selection Sort (Iteratif)",
      color: "#dc2626",
      fill: "rgba(220, 38, 38, 0.12)",
      values: selectionValues,
    },
    {
      label: "Quick Sort (Rekursif)",
      color: "#0a66c2",
      fill: "rgba(10, 102, 194, 0.12)",
      values: quickValues,
    },
  ];

  for (let s = 0; s < seriesList.length; s++) {
    const series = seriesList[s];
    const points = rows.map((r, idx) => ({
      x: xForIndex(idx, r.n),
      y: yForValue(series.values[idx]),
      val: series.values[idx],
      n: r.n,
    }));

    // Garis
    ctx.strokeStyle = series.color;
    ctx.lineWidth = 2.6;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.beginPath();
    for (let p = 0; p < points.length; p++) {
      if (p === 0) ctx.moveTo(points[p].x, points[p].y);
      else ctx.lineTo(points[p].x, points[p].y);
    }
    ctx.stroke();

    // Titik & label nilai ringkas
    for (let p = 0; p < points.length; p++) {
      const pt = points[p];
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 4.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = series.color;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 4.5, 0, Math.PI * 2);
      ctx.stroke();

      // Label angka di atas titik
      ctx.fillStyle = series.color;
      ctx.font = "600 10px Inter, Segoe UI, system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "bottom";
      const valText = isTime
        ? `${pt.val < 1 && pt.val > 0 ? pt.val.toFixed(3) : pt.val.toFixed(2)}`
        : formatCompactNumber(Math.round(pt.val));
      const yOffset = s === 0 ? -8 : 16;
      if (s === 1) ctx.textBaseline = "top";
      ctx.fillText(valText, pt.x, Math.max(pad.top + 8, Math.min(pad.top + plotH - 12, pt.y + yOffset)));
    }
  }

  // Legenda di pojok kanan atas
  const legendX = pad.left + plotW - 220;
  const legendY = 12;
  ctx.fillStyle = "rgba(248, 250, 252, 0.94)";
  ctx.strokeStyle = "#cbd5e1";
  ctx.lineWidth = 1;
  ctx.fillRect(legendX, legendY, 218, 46);
  ctx.strokeRect(legendX, legendY, 218, 46);

  for (let s = 0; s < seriesList.length; s++) {
    const ly = legendY + 14 + s * 18;
    ctx.strokeStyle = seriesList[s].color;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(legendX + 10, ly);
    ctx.lineTo(legendX + 28, ly);
    ctx.stroke();

    ctx.fillStyle = "#1e293b";
    ctx.font = "500 11px Inter, Segoe UI, system-ui, sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(seriesList[s].label, legendX + 36, ly);
  }
}

function formatScenarioName(scenario) {
  if (scenario === "best") return "Best Case";
  if (scenario === "worst") return "Worst Case";
  return "Average Case";
}

function formatCompactNumber(num) {
  if (num >= 1000000) return `${(num / 1000000).toFixed(2)}M`;
  if (num >= 1000) return `${(num / 1000).toFixed(1)}k`;
  return String(num);
}
