import assert from "node:assert/strict";
import test from "node:test";
import { resolveLanguage } from "../src/lib/language.ts";

test("uses a saved supported language before browser preferences", () => {
  assert.equal(resolveLanguage(["es-ES"], "en"), "en");
});

test("detects regional English and Spanish browser languages", () => {
  assert.equal(resolveLanguage(["en-GB"], null), "en");
  assert.equal(resolveLanguage(["es-MX"], null), "es");
});

test("selects the first supported language in the browser preference list", () => {
  assert.equal(resolveLanguage(["fr-FR", "es-ES", "en-US"], null), "es");
});

test("falls back to Turkish when no supported browser language exists", () => {
  assert.equal(resolveLanguage(["de-DE", "fr-FR"], null), "tr");
});
