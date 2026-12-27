import * as XLSX from "https://cdn.sheetjs.com/xlsx-0.20.2/package/xlsx.mjs";

function formatDate(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function exportInspectionsToExcel(rows = [], filename = "rapport-desc.xlsx") {
  const data = rows.map((r, index) => ({
    الرقم: index + 1,
    المعرف: r.pairId || "",
    النوع: r.stage || "قبل",
    التاريخ_والساعة: formatDate(r.timestamp),
    العنوان: r.address || "",
    خط_العرض: r.lat ?? "",
    خط_الطول: r.lng ?? "",
    المصلحة: r.service || "Service de l'environnement",
    اسم_الصورة: r.photoName || "",
    اسم_الصوت: r.audioName || "",
    مدة_الصوت_ثانية: r.audioDurationSec ?? "",
    التفريغ_النصي: r.transcript || "",
  }));

  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Inspections");
  XLSX.writeFile(wb, filename);
}

export async function exportMediaBundleZip(rows = [], filename = "medias-desc.zip") {
  const { default: JSZip } = await import("https://cdn.jsdelivr.net/npm/jszip@3.10.1/+esm");
  const zip = new JSZip();

  rows.forEach((r, idx) => {
    const prefix = `${String(idx + 1).padStart(2, "0")}_${r.pairId || "item"}_${r.stage || "note"}`;
    if (r.photoBlob) {
      zip.file(`photos/${r.photoName || `${prefix}.jpg`}`, r.photoBlob);
    }
    if (r.audioBlob) {
      zip.file(`audio/${r.audioName || `${prefix}.webm`}`, r.audioBlob);
    }
  });

  const blob = await zip.generateAsync({ type: "blob" });
  downloadBlob(blob, filename);
}

function groupByPair(rows = []) {
  const map = new Map();
  rows.forEach((r, i) => {
    const key = r.pairId && r.pairId.trim() ? r.pairId.trim() : `SINGLE-${i + 1}`;
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(r);
  });
  return Array.from(map.entries());
}

export function buildReportHTML(rows = [], meta = {}) {
  const author = meta.author || "Jaouad El Alami";
  const title = meta.title || "Rapport S.O.S AL BAYDA";
  const service = meta.service || "Service de l'environnement";
  const generatedAt = formatDate(new Date().toISOString());
  const pairs = groupByPair(rows);

  const cardsHtml = pairs
    .map(([pairId, items], idx) => {
      const before = items.find((x) => (x.stage || "").toLowerCase().includes("avant") || x.stage === "قبل") || items[0];
      const after = items.find((x) => (x.stage || "").toLowerCase().includes("après") || x.stage === "بعد");

      const renderSlot = (item, label, badgeClass) => {
        if (!item) {
          return `<div class="slot empty">لا توجد صورة (${label})</div>`;
        }
        const imgUrl = item.photoBlob ? URL.createObjectURL(item.photoBlob) : "";
        const audioUrl = item.audioBlob ? URL.createObjectURL(item.audioBlob) : "";
        return `
          <div class="slot">
            <div class="slot-head">
              <span class="badge ${badgeClass}">${label}</span>
              <span>${formatDate(item.timestamp)}</span>
            </div>
            ${imgUrl ? `<img src="${imgUrl}" alt="${label}" />` : ""}
            <div class="meta">
              <div><strong>العنوان:</strong> ${item.address || "—"}</div>
              <div><strong>GPS:</strong> ${item.lat ?? "—"}, ${item.lng ?? "—"}</div>
              ${item.transcript ? `<div><strong>ملاحظة:</strong> ${item.transcript}</div>` : ""}
              ${audioUrl ? `<audio controls src="${audioUrl}"></audio>` : ""}
            </div>
          </div>
        `;
      };

      return `
        <section class="comparison">
          <h3>مقارنة ${idx + 1} — ${pairId}</h3>
          <div class="grid">
            ${renderSlot(before, "قبل / Avant", "avant")}
            ${renderSlot(after, "بعد / Après", "apres")}
          </div>
        </section>
      `;
    })
    .join("");

  return `<!doctype html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="utf-8" />
  <title>${title}</title>
  <style>
    body { font-family: system-ui, sans-serif; margin: 24px; color: #0f172a; }
    header { display: flex; justify-content: space-between; border-bottom: 3px solid #facc15; padding-bottom: 12px; margin-bottom: 20px; }
    .comparison { border: 1px solid #cbd5e1; border-radius: 10px; padding: 14px; margin-bottom: 18px; page-break-inside: avoid; }
    .grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 14px; }
    .slot { border: 1px solid #e2e8f0; border-radius: 8px; padding: 10px; background: #f8fafc; }
    .slot img { width: 100%; height: 260px; object-fit: cover; border-radius: 6px; }
    .slot-head { display: flex; justify-content: space-between; margin-bottom: 8px; font-size: 13px; }
    .badge { padding: 2px 8px; border-radius: 6px; color: #fff; font-weight: 700; }
    .avant { background: #dc2626; }
    .apres { background: #16a34a; }
    .meta { margin-top: 8px; font-size: 13px; line-height: 1.5; }
    audio { width: 100%; margin-top: 8px; }
    @media print { .no-print { display: none; } }
  </style>
</head>
<body>
  <header>
    <div>
      <h1>${title}</h1>
      <div>${service}</div>
    </div>
    <div style="text-align:left">
      <div><strong>إعداد:</strong> ${author}</div>
      <div>${generatedAt}</div>
    </div>
  </header>
  <button class="no-print" onclick="window.print()">طباعة / حفظ PDF</button>
  ${cardsHtml || "<p>لا توجد عناصر مسجلة.</p>"}
</body>
</html>`;
}

export function openPrintableReport(rows = [], meta = {}) {
  const html = buildReportHTML(rows, meta);
  const win = window.open("", "_blank");
  if (!win) return;
  win.document.open();
  win.document.write(html);
  win.document.close();
}
