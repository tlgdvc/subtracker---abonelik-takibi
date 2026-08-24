import type { HomeAsset, Household, Lang } from "../types";

const copy = {
  tr: { title: "Subly Ev Envanteri", generated: "Oluşturulma", product: "Ürün", location: "Konum", value: "Değer", warranty: "Garanti", empty: "Kayıt yok" },
  en: { title: "Subly Home Inventory", generated: "Generated", product: "Product", location: "Location", value: "Value", warranty: "Warranty", empty: "No records" },
  es: { title: "Inventario del hogar Subly", generated: "Creado", product: "Producto", location: "Ubicación", value: "Valor", warranty: "Garantía", empty: "Sin registros" },
} as const;

export async function exportInventoryPdf(
  home: Household | undefined,
  assets: HomeAsset[],
  lang: Lang,
) {
  const { jsPDF } = await import("jspdf");
  const text = copy[lang];
  const locale = lang === "tr" ? "tr-TR" : lang === "es" ? "es-ES" : "en-US";
  const rowsPerPage = 12;
  const pages = Math.max(1, Math.ceil(assets.length / rowsPerPage));
  const pdf = new jsPDF({ unit: "mm", format: "a4", orientation: "portrait" });
  for (let page = 0; page < pages; page += 1) {
    if (page > 0) pdf.addPage();
    const canvas = document.createElement("canvas");
    canvas.width = 1240;
    canvas.height = 1754;
    const context = canvas.getContext("2d");
    if (!context) continue;
    context.fillStyle = "#f8fafc";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = "#0f172a";
    context.font = "700 54px system-ui, sans-serif";
    context.fillText(text.title, 86, 112);
    context.font = "700 28px system-ui, sans-serif";
    context.fillStyle = "#4f46e5";
    context.fillText(home?.name ?? "Subly", 86, 164);
    context.font = "24px system-ui, sans-serif";
    context.fillStyle = "#64748b";
    context.fillText(`${text.generated}: ${new Intl.DateTimeFormat(locale, { dateStyle: "long" }).format(new Date())}`, 86, 208);
    const pageAssets = assets.slice(page * rowsPerPage, (page + 1) * rowsPerPage);
    if (pageAssets.length === 0) {
      context.font = "28px system-ui, sans-serif";
      context.fillText(text.empty, 86, 320);
    }
    pageAssets.forEach((asset, index) => {
      const y = 284 + index * 112;
      context.fillStyle = "#ffffff";
      context.fillRect(70, y - 48, 1100, 92);
      context.fillStyle = "#0f172a";
      context.font = "700 27px system-ui, sans-serif";
      context.fillText(`${text.product}: ${asset.name}`.slice(0, 58), 92, y - 8);
      context.font = "21px system-ui, sans-serif";
      context.fillStyle = "#64748b";
      const identity = [asset.brand, asset.model, asset.room ? `${text.location}: ${asset.room}` : ""].filter(Boolean).join(" · ");
      context.fillText(identity.slice(0, 78), 92, y + 25);
      const value = asset.purchasePrice === undefined ? "—" : new Intl.NumberFormat(locale, { style: "currency", currency: asset.currency, maximumFractionDigits: 0 }).format(asset.purchasePrice);
      context.fillText(`${text.value}: ${value}   ·   ${text.warranty}: ${asset.warrantyEndDate ?? "—"}`, 650, y - 8);
    });
    context.fillStyle = "#94a3b8";
    context.font = "20px system-ui, sans-serif";
    context.fillText(`Subly · ${page + 1}/${pages}`, 86, 1680);
    pdf.addImage(canvas.toDataURL("image/jpeg", 0.86), "JPEG", 0, 0, 210, 297, undefined, "FAST");
  }
  pdf.save(`subly-envanter-${new Date().toISOString().slice(0, 10)}.pdf`);
}
