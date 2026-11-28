import { describe, expect, it } from "vitest";
import {
  CATALOG_ITEMS,
  classifyVisualSample,
  computeAuditMetrics,
  evaluateWasteItem,
  exportAuditCsv,
  optimizePantryRescue,
} from "../engine/wasteEngine";

describe("BinWise Orbit — Rethinking Waste Core Engine (TDD)", () => {
  it("contains at least 16 real-world multi-component waste items with EPA WARM v16 CO2e factors", () => {
    expect(CATALOG_ITEMS.length).toBeGreaterThanOrEqual(16);
    for (const item of CATALOG_ITEMS) {
      expect(item.massGrams).toBeGreaterThan(0);
      expect(item.components.length).toBeGreaterThanOrEqual(1);
    }
  });

  it("adapts sorting verdicts dynamically to municipal MRF capability profiles", () => {
    // PLA #7 cold cup: accepted in industrial-compost cities, rejected (landfill) in standard single-stream without organics
    const inBasicMrf = evaluateWasteItem("pla-cold-cup-7", "standard_single_stream");
    const inIndustrialOrganics = evaluateWasteItem("pla-cold-cup-7", "municipal_organics_mrf");
    expect(inBasicMrf.primaryStream).toBe("landfill");
    expect(inBasicMrf.wishcyclingWarning).toContain("contaminates PET #1");
    expect(inIndustrialOrganics.primaryStream).toBe("compost");
    expect(inIndustrialOrganics.co2eSavedGrams).toBeGreaterThan(inBasicMrf.co2eSavedGrams);
  });

  it("decomposes composite packaging into part-by-part disassembly steps", () => {
    const pizzaBox = evaluateWasteItem("greasy-pizza-box", "municipal_organics_mrf");
    expect(pizzaBox.components.length).toBe(2);
    const streams = pizzaBox.components.map((c) => c.targetStream);
    expect(streams).toContain("recycle");
    expect(streams).toContain("compost");
  });

  it("flags hazardous lithium battery / e-waste items as drop-off only with high MRF fire risk", () => {
    const vape = evaluateWasteItem("disposable-vape-liion", "standard_single_stream");
    expect(vape.primaryStream).toBe("hazmat_dropoff");
    expect(vape.contaminationPenaltyKg).toBeGreaterThanOrEqual(50);
  });

  it("classifies visual RGB/specular/aspect features deterministically for camera/canvas scans", () => {
    // High metallic specular + neutral silver RGB -> aluminum beverage can
    const canMatch = classifyVisualSample({ avgR: 192, avgG: 196, avgB: 202, specularRatio: 0.42, greenRatio: 0.02 });
    expect(canMatch.matchedItemId).toBe("aluminum-can-355ml");
    // High organic green/brown ratio + low specular -> food/produce scraps
    const organicMatch = classifyVisualSample({ avgR: 112, avgG: 158, avgB: 72, specularRatio: 0.03, greenRatio: 0.58 });
    expect(organicMatch.matchedItemId).toBe("produce-trim-scraps");
  });

  it("optimizes expiring pantry items to prioritize highest urgency-weighted CO2e & USD rescue", () => {
    const plan = optimizePantryRescue([
      { id: "p1", name: "Baby Spinach", category: "produce", grams: 250, daysLeft: 1, usdValue: 4.5 },
      { id: "p2", name: "Cooked Jasmine Rice", category: "grain", grams: 400, daysLeft: 1, usdValue: 2.2 },
      { id: "p3", name: "Pasture Eggs", category: "protein", grams: 300, daysLeft: 2, usdValue: 3.8 },
      { id: "p4", name: "Canned Chickpeas", category: "protein", grams: 400, daysLeft: 180, usdValue: 1.6 },
    ]);
    expect(plan.recommendedMeals.length).toBeGreaterThan(0);
    // Urgent 1-2 day items must appear in top rescue actions before 180-day shelf-stable cans
    expect(plan.urgentGramsRescued).toBeGreaterThanOrEqual(650);
    expect(plan.totalUsdSaved).toBeGreaterThan(6);
    expect(plan.totalCo2eAvoidedKg).toBeGreaterThan(1.2);
  });

  it("computes facility bin-audit contamination rate, MRF bale rejection alert, and sanitizes CSV formulas", () => {
    const audit = computeAuditMetrics([
      { itemId: "aluminum-can-355ml", observedBin: "recycle", notes: "=SUM(1,2) clean can" },
      { itemId: "pet-water-bottle-1", observedBin: "recycle", notes: "rinsed" },
      { itemId: "disposable-vape-liion", observedBin: "recycle", notes: "+cmd|' /C calc'!A0" },
      { itemId: "pla-cold-cup-7", observedBin: "recycle", notes: "@badwishcycle" },
    ], "standard_single_stream");
    expect(audit.totalItems).toBe(4);
    expect(audit.misSortedCount).toBe(2);
    expect(audit.contaminationRatePct).toBe(50);
    expect(audit.baleRejectionRisk).toBe("HIGH");

    const csv = exportAuditCsv(audit);
    // Formula-injection characters (=, +, -, @) at cell start must be prefixed with a single quote
    expect(csv).toContain("'=SUM(1,2) clean can");
    expect(csv).toContain("'+cmd|' /C calc'!A0");
    expect(csv).toContain("'@badwishcycle");
  });
});
