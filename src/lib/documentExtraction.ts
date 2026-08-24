export type ExtractedProductFields = Partial<{
  name: string;
  brand: string;
  model: string;
  serialNumber: string;
  purchaseDate: string;
  purchasePrice: number;
  warrantyEndDate: string;
}>;

export interface ExtractionSuggestion {
  status: "needs_review";
  fields: ExtractedProductFields;
  confidence: Partial<Record<keyof ExtractedProductFields, number>>;
}

export const sanitizeExtractionSuggestion = (
  suggestion: ExtractionSuggestion,
): ExtractionSuggestion => ({
  status: "needs_review",
  fields: Object.fromEntries(
    Object.entries(suggestion.fields)
      .filter(([, value]) => typeof value === "string" || (typeof value === "number" && Number.isFinite(value) && value >= 0))
      .map(([key, value]) => [key, typeof value === "string" ? value.trim().slice(0, 240) : value]),
  ) as ExtractedProductFields,
  confidence: Object.fromEntries(
    Object.entries(suggestion.confidence).map(([key, value]) => [key, Math.max(0, Math.min(1, Number(value) || 0))]),
  ) as ExtractionSuggestion["confidence"],
});
