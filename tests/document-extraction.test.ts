import assert from "node:assert/strict";
import test from "node:test";
import { sanitizeExtractionSuggestion } from "../src/lib/documentExtraction.ts";

test("AI extraction suggestions stay review-only and bounded", () => {
  const result = sanitizeExtractionSuggestion({
    status: "needs_review",
    fields: { brand: `  ${"A".repeat(300)}  `, purchasePrice: -10 },
    confidence: { brand: 4 },
  });
  assert.equal(result.status, "needs_review");
  assert.equal(result.fields.brand?.length, 240);
  assert.equal(result.fields.purchasePrice, undefined);
  assert.equal(result.confidence.brand, 1);
});
