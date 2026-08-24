const pageData = {
  "/tr": {
    language: "tr",
    name: "Subly — Evinizin Dijital Hafızası",
    description: "Ürün, garanti, belge, bakım, fatura ve aboneliklerinizi tek bir dijital ev hafızasında takip edin.",
  },
  "/en": {
    language: "en",
    name: "Subly — Your Digital Home Memory",
    description: "Track products, warranties, documents, maintenance, bills and subscriptions in one digital home memory.",
  },
  "/es": {
    language: "es",
    name: "Subly — La memoria digital de tu hogar",
    description: "Organiza productos, garantías, documentos, mantenimientos, facturas y suscripciones en un solo lugar.",
  },
  "/tr/ev-envanteri": { language: "tr", name: "Ev Envanteri Nasıl Hazırlanır?", description: "Oda oda ev envanteri hazırlamak, ürün bilgilerini ve belgeleri düzenlemek için pratik rehber.", section: "Rehber" },
  "/tr/garanti-takibi": { language: "tr", name: "Garanti Takibi Nasıl Yapılır?", description: "Garanti tarihlerini, faturaları, seri numaralarını ve servis geçmişini düzenli takip etmek için rehber.", section: "Rehber" },
  "/en/home-inventory": { language: "en", name: "How to Create a Useful Home Inventory", description: "A practical room-by-room guide to organizing product details, receipts, values and serial numbers.", section: "Guides" },
  "/en/warranty-tracker": { language: "en", name: "How to Track Product Warranties", description: "A practical guide to keeping warranty dates, receipts, serial numbers and service history organized.", section: "Guides" },
  "/es/inventario-hogar": { language: "es", name: "Cómo Crear un Inventario Útil del Hogar", description: "Guía práctica para organizar por habitaciones los productos, recibos, valores y números de serie.", section: "Guías" },
  "/es/control-garantias": { language: "es", name: "Cómo Controlar las Garantías de Productos", description: "Guía para organizar fechas de garantía, recibos, números de serie e historial de reparaciones.", section: "Guías" },
};

const normalizedPath = window.location.pathname.replace(/\/index\.html$/, "").replace(/\/$/, "") || "/";
const current = pageData[normalizedPath];

if (current) {
  const isGuide = Boolean(current.section);
  const graph = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": "https://setsubly.com/#organization",
        name: "Subly",
        url: "https://setsubly.com/",
        logo: "https://setsubly.com/icons/icon.svg",
      },
      {
        "@type": "WebSite",
        "@id": "https://setsubly.com/#website",
        url: "https://setsubly.com/",
        name: "Subly",
        publisher: { "@id": "https://setsubly.com/#organization" },
        inLanguage: ["tr", "en", "es"],
      },
      {
        "@type": "SoftwareApplication",
        "@id": `https://setsubly.com${normalizedPath}#app`,
        name: "Subly",
        applicationCategory: "LifestyleApplication",
        operatingSystem: "Web",
        url: `https://setsubly.com${normalizedPath}`,
        description: current.description,
        inLanguage: current.language,
        offers: { "@type": "Offer", price: "0", priceCurrency: "TRY" },
        publisher: { "@id": "https://setsubly.com/#organization" },
      },
      {
        "@type": isGuide ? "Article" : "WebPage",
        "@id": `https://setsubly.com${normalizedPath}#webpage`,
        url: `https://setsubly.com${normalizedPath}`,
        name: current.name,
        description: current.description,
        inLanguage: current.language,
        isPartOf: { "@id": "https://setsubly.com/#website" },
        about: { "@id": `https://setsubly.com${normalizedPath}#app` },
        ...(isGuide ? { datePublished: "2026-08-06", dateModified: "2026-08-06", author: { "@id": "https://setsubly.com/#organization" } } : {}),
      },
      ...(isGuide ? [{
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Subly", item: `https://setsubly.com/${current.language}` },
          { "@type": "ListItem", position: 2, name: current.name },
        ],
      }] : []),
    ],
  };
  const script = document.createElement("script");
  script.type = "application/ld+json";
  script.textContent = JSON.stringify(graph);
  document.head.appendChild(script);
}
