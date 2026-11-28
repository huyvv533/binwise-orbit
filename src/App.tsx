import React, { useMemo, useRef, useState } from "react";
import {
  AuditEntryInput,
  CATALOG_ITEMS,
  classifyVisualSample,
  computeAuditMetrics,
  evaluateWasteItem,
  exportAuditCsv,
  MUNICIPAL_PROFILES,
  MunicipalProfileId,
  optimizePantryRescue,
  PantryItem,
  StreamType,
  VisualSampleFeatures,
} from "./engine/wasteEngine";

const STREAM_BADGE: Record<StreamType, { label: string; bg: string; fg: string }> = {
  recycle: { label: "♻️ Curbside Recycle", bg: "#e0f2fe", fg: "#0369a1" },
  compost: { label: "🌱 Industrial Organics", bg: "#dcfce7", fg: "#047857" },
  landfill: { label: "🗑️ Landfill Residue", bg: "#f1f5f9", fg: "#334155" },
  hazmat_dropoff: { label: "⚡ HHW / Battery Drop-Off", bg: "#fef2f2", fg: "#b91c1c" },
  glass_dropoff: { label: "🍾 Glass Depot Drop-Off", bg: "#fef3c7", fg: "#b45309" },
};

const VISUAL_PRESETS: { name: string; cue: string; sample: VisualSampleFeatures }[] = [
  {
    name: "Brushed Beverage Can",
    cue: "RGB(194,198,204) • Specular 42%",
    sample: { avgR: 194, avgG: 198, avgB: 204, specularRatio: 0.42, greenRatio: 0.02 },
  },
  {
    name: "Wilted Leafy Produce",
    cue: "RGB(108,156,70) • Chlorophyll 58%",
    sample: { avgR: 108, avgG: 156, avgB: 70, specularRatio: 0.03, greenRatio: 0.58 },
  },
  {
    name: "Carbon-Black Takeout Tray",
    cue: "RGB(28,30,34) • NIR-Absorbing",
    sample: { avgR: 28, avgG: 30, avgB: 34, specularRatio: 0.14, greenRatio: 0.01 },
  },
  {
    name: "Kraft Pizza Cardboard",
    cue: "RGB(172,134,82) • Matte Fiber",
    sample: { avgR: 172, avgG: 134, avgB: 82, specularRatio: 0.04, greenRatio: 0.04 },
  },
];

const PANTRY_PRESETS: Record<string, PantryItem[]> = {
  family_fridge: [
    { id: "f1", name: "Baby Spinach Clamshell", category: "produce", grams: 240, daysLeft: 1, usdValue: 4.49 },
    { id: "f2", name: "Cooked Jasmine Rice", category: "grain", grams: 420, daysLeft: 1, usdValue: 2.1 },
    { id: "f3", name: "Pasture-Raised Eggs (6 ct)", category: "protein", grams: 310, daysLeft: 2, usdValue: 3.9 },
    { id: "f4", name: "Sourdough Loaf Half", category: "bakery", grams: 280, daysLeft: 2, usdValue: 3.5 },
    { id: "f5", name: "Greek Yogurt Tub", category: "dairy", grams: 350, daysLeft: 3, usdValue: 4.2 },
  ],
  cafe_closing: [
    { id: "c1", name: "Day-Old Croissants & Baguettes", category: "bakery", grams: 1400, daysLeft: 1, usdValue: 18.5 },
    { id: "c2", name: "Prepped Kale & Herb Mix", category: "produce", grams: 950, daysLeft: 1, usdValue: 11.2 },
    { id: "c3", name: "Steamed Barista Oat/Dairy Pitchers", category: "dairy", grams: 800, daysLeft: 1, usdValue: 6.4 },
    { id: "c4", name: "Roasted Chickpea & Chicken Prep", category: "protein", grams: 1100, daysLeft: 2, usdValue: 16.0 },
  ],
};

const INITIAL_AUDIT: AuditEntryInput[] = [
  { itemId: "aluminum-can-355ml", observedBin: "recycle", notes: "Clean empty soda can" },
  { itemId: "pet-water-bottle-1", observedBin: "recycle", notes: "Cap attached, empty" },
  { itemId: "pla-cold-cup-7", observedBin: "recycle", notes: "Wish-cycled PLA #7 smoothie cup" },
  { itemId: "plastic-grocery-film-4", observedBin: "recycle", notes: "Loose LDPE #4 grocery bag" },
  { itemId: "greasy-pizza-box", observedBin: "recycle", notes: "Whole box with greasy cheese base" },
  { itemId: "disposable-vape-liion", observedBin: "recycle", notes: "Rechargeable vape tossed in blue bin" },
];

export default function App() {
  const [tab, setTab] = useState<"sorter" | "pantry" | "audit">("sorter");
  const [profileId, setProfileId] = useState<MunicipalProfileId>("standard_single_stream");
  const [selectedItemId, setSelectedItemId] = useState<string>("pla-cold-cup-7");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [visualCue, setVisualCue] = useState<string | null>(null);

  const [pantryItems, setPantryItems] = useState<PantryItem[]>(PANTRY_PRESETS.family_fridge);
  const [newFoodName, setNewFoodName] = useState("");
  const [newFoodCat, setNewFoodCat] = useState<PantryItem["category"]>("produce");
  const [newFoodGrams, setNewFoodGrams] = useState(250);
  const [newFoodDays, setNewFoodDays] = useState(1);
  const [newFoodUsd, setNewFoodUsd] = useState(3.5);

  const [auditEntries, setAuditEntries] = useState<AuditEntryInput[]>(INITIAL_AUDIT);
  const [auditItemPick, setAuditItemPick] = useState<string>("black-pp-takeout-5");
  const [auditObservedPick, setAuditObservedPick] = useState<StreamType>("recycle");
  const [auditNote, setAuditNote] = useState<string>("");
  const [csvPreview, setCsvPreview] = useState<string>("");

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const filteredCatalog = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return CATALOG_ITEMS;
    return CATALOG_ITEMS.filter(
      (i) =>
        i.name.toLowerCase().includes(q) ||
        (i.resinCode ?? "").toLowerCase().includes(q) ||
        i.category.toLowerCase().includes(q),
    );
  }, [searchQuery]);

  const evaluation = useMemo(
    () => evaluateWasteItem(selectedItemId, profileId),
    [selectedItemId, profileId],
  );

  const rescuePlan = useMemo(() => optimizePantryRescue(pantryItems), [pantryItems]);

  const auditSummary = useMemo(
    () => computeAuditMetrics(auditEntries, profileId),
    [auditEntries, profileId],
  );

  function runVisualPreset(preset: (typeof VISUAL_PRESETS)[number]) {
    const res = classifyVisualSample(preset.sample);
    setSelectedItemId(res.matchedItemId);
    setVisualCue(`${preset.name} (${res.confidencePct}% match): ${res.materialCue}`);
  }

  function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const img = new Image();
    img.onload = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      canvas.width = 96;
      canvas.height = 96;
      ctx.drawImage(img, 0, 0, 96, 96);
      const { data } = ctx.getImageData(0, 0, 96, 96);
      let rSum = 0, gSum = 0, bSum = 0, specCount = 0, greenCount = 0;
      const total = data.length / 4;
      for (let i = 0; i < data.length; i += 4) {
        const r = data[i], g = data[i + 1], b = data[i + 2];
        rSum += r; gSum += g; bSum += b;
        if (r > 225 && g > 225 && b > 225) specCount++;
        if (g > r * 1.15 && g > b * 1.15) greenCount++;
      }
      const res = classifyVisualSample({
        avgR: rSum / total,
        avgG: gSum / total,
        avgB: bSum / total,
        specularRatio: specCount / total,
        greenRatio: greenCount / total,
      });
      setSelectedItemId(res.matchedItemId);
      setVisualCue(`Image Scan (${res.confidencePct}% match): ${res.materialCue}`);
    };
    img.src = URL.createObjectURL(file);
  }

  function addPantryRow(e: React.FormEvent) {
    e.preventDefault();
    if (!newFoodName.trim()) return;
    setPantryItems((prev) => [
      ...prev,
      {
        id: `custom-${Date.now()}`,
        name: newFoodName.trim(),
        category: newFoodCat,
        grams: Number(newFoodGrams) || 200,
        daysLeft: Number(newFoodDays) || 1,
        usdValue: Number(newFoodUsd) || 3,
      },
    ]);
    setNewFoodName("");
  }

  function addAuditSample(e: React.FormEvent) {
    e.preventDefault();
    setAuditEntries((prev) => [
      ...prev,
      { itemId: auditItemPick, observedBin: auditObservedPick, notes: auditNote.trim() },
    ]);
    setAuditNote("");
  }

  function handleDownloadCsv() {
    const csv = exportAuditCsv(auditSummary);
    setCsvPreview(csv);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `binwise-mrf-audit-${profileId}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="app-shell">
      <header className="top-bar">
        <div className="container bar-inner">
          <div className="brand">
            <div className="brand-badge">BW</div>
            <div>
              <strong>BinWise Orbit</strong>
              <span>Municipal MRF Decomposer • Food-Rescue Solver • Bale Contamination Auditor</span>
            </div>
          </div>
          <div className="profile-selector">
            <label htmlFor="mrf-select">Municipal MRF Ruleset:</label>
            <select
              id="mrf-select"
              value={profileId}
              onChange={(e) => setProfileId(e.target.value as MunicipalProfileId)}
            >
              {Object.values(MUNICIPAL_PROFILES).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </header>

      <main className="container">
        <section className="hero-banner">
          <div>
            <p className="eyebrow">ARBITER HACKS V1 • RETHINKING WASTE TRACK • EPA WARM v16</p>
            <h1>Stop wish-cycling at the bin and rescue food before it spoils.</h1>
            <p className="subtitle">
              68% of well-intentioned "wish-cycled" plastics contaminate clean municipal MRF bales, while 24% of landfill mass comes from preventable kitchen spoilage. BinWise Orbit adapts component-level disassembly to your city's exact MRF equipment, optimizes expiring groceries by urgency-weighted CO₂e, and audits facility contamination rates.
            </p>
          </div>
          <div className="kpi-grid">
            <div className="kpi-card">
              <span>Active City Profile</span>
              <strong>{MUNICIPAL_PROFILES[profileId].baleRejectionThresholdPct}% Max Bale Limit</strong>
              <small>${MUNICIPAL_PROFILES[profileId].tippingFeeUsdPerTon}/ton landfill tipping fee</small>
            </div>
            <div className="kpi-card">
              <span>Pantry Rescue Impact</span>
              <strong>{rescuePlan.totalCo2eAvoidedKg} kg CO₂e Saved</strong>
              <small>${rescuePlan.totalUsdSaved.toFixed(2)} grocery value rescued</small>
            </div>
            <div className="kpi-card">
              <span>Facility Bin Audit</span>
              <strong data-risk={auditSummary.baleRejectionRisk}>
                {auditSummary.contaminationRatePct}% Contamination ({auditSummary.baleRejectionRisk})
              </strong>
              <small>{auditSummary.ruinedCleanRecyclablesKg} kg clean recyclables at risk</small>
            </div>
          </div>
        </section>

        <nav className="mode-tabs" aria-label="BinWise Orbit Modules">
          <button
            type="button"
            id="tab-sorter"
            className={tab === "sorter" ? "tab-btn active" : "tab-btn"}
            onClick={() => setTab("sorter")}
          >
            1. Smart Packaging Decomposer &amp; Spectral Scan
          </button>
          <button
            type="button"
            id="tab-pantry"
            className={tab === "pantry" ? "tab-btn active" : "tab-btn"}
            onClick={() => setTab("pantry")}
          >
            2. Pantry Food-Waste Rescue Optimizer
          </button>
          <button
            type="button"
            id="tab-audit"
            className={tab === "audit" ? "tab-btn active" : "tab-btn"}
            onClick={() => setTab("audit")}
          >
            3. Facility MRF Contamination Auditor
          </button>
        </nav>

        {tab === "sorter" && (
          <section className="split-grid" aria-label="Smart Packaging Decomposer">
            <div className="card">
              <div className="card-head">
                <h2>Select Packaging or Run Optical Specimen Scan</h2>
                <input
                  id="catalog-search"
                  type="search"
                  placeholder="Filter 16 items (#1, #5, #7 PLA, pizza, vape…)"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>

              <div className="scanner-strip">
                <div className="scanner-row">
                  <strong>1-Click Optical Spectral Swatches:</strong>
                  {VISUAL_PRESETS.map((p) => (
                    <button
                      key={p.name}
                      type="button"
                      className="chip-btn"
                      onClick={() => runVisualPreset(p)}
                    >
                      {p.name}
                    </button>
                  ))}
                  <label className="upload-chip">
                    📷 Scan Photo
                    <input type="file" accept="image/*" onChange={handleImageUpload} hidden />
                  </label>
                </div>
                <canvas ref={canvasRef} hidden />
                {visualCue && <p className="visual-cue">{visualCue}</p>}
              </div>

              <div className="item-list">
                {filteredCatalog.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    data-item-id={item.id}
                    className={item.id === selectedItemId ? "item-row selected" : "item-row"}
                    onClick={() => setSelectedItemId(item.id)}
                  >
                    <div>
                      <strong>{item.name}</strong>
                      <small>
                        {item.massGrams}g • {item.category.replace("_", " ")}
                      </small>
                    </div>
                    {item.resinCode && <span className="resin-pill">{item.resinCode}</span>}
                  </button>
                ))}
              </div>
            </div>

            <div className="card verdict-card">
              <p className="eyebrow">MUNICIPAL DISASSEMBLY VERDICT</p>
              <h2>{evaluation.item.name}</h2>
              <p className="muted-desc">{evaluation.profile.description}</p>

              <div
                className="verdict-banner"
                style={{
                  background: STREAM_BADGE[evaluation.primaryStream].bg,
                  color: STREAM_BADGE[evaluation.primaryStream].fg,
                }}
              >
                <strong>Primary Destination: {STREAM_BADGE[evaluation.primaryStream].label}</strong>
                <span>
                  Net EPA WARM Impact: <strong>{evaluation.co2eSavedGrams} g CO₂e</strong> avoided • Mis-sort penalty:{" "}
                  <strong>{evaluation.contaminationPenaltyKg} kg</strong> bale risk
                </span>
              </div>

              {evaluation.wishcyclingWarning && (
                <div className="warning-callout" role="alert">
                  <strong>⚠️ Wish-Cycling Contamination Alert:</strong> {evaluation.wishcyclingWarning}
                </div>
              )}

              <h3>Component-by-Component Disassembly</h3>
              <div className="component-stack">
                {evaluation.components.map((comp) => {
                  const badge = STREAM_BADGE[comp.targetStream];
                  return (
                    <div key={comp.partName} className="comp-card">
                      <div className="comp-top">
                        <strong>{comp.partName}</strong>
                        <span className="stream-pill" style={{ background: badge.bg, color: badge.fg }}>
                          {badge.label}
                        </span>
                      </div>
                      <small className="comp-mat">Material: {comp.material}</small>
                      <p>{comp.prepInstruction}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {tab === "pantry" && (
          <section className="split-grid" aria-label="Pantry Food-Waste Rescue Optimizer">
            <div className="card">
              <div className="card-head">
                <h2>Expiring Inventory</h2>
                <div className="preset-row">
                  <button
                    type="button"
                    className="chip-btn"
                    onClick={() => setPantryItems(PANTRY_PRESETS.family_fridge)}
                  >
                    Load Family Fridge
                  </button>
                  <button
                    type="button"
                    id="preset-cafe-btn"
                    className="chip-btn"
                    onClick={() => setPantryItems(PANTRY_PRESETS.cafe_closing)}
                  >
                    Load Cafe Closing Surplus
                  </button>
                </div>
              </div>

              <ul className="pantry-list">
                {pantryItems.map((item) => (
                  <li key={item.id}>
                    <div>
                      <strong>{item.name}</strong>
                      <small>
                        {item.grams}g • {item.category} • ${item.usdValue.toFixed(2)}
                      </small>
                    </div>
                    <div className="pantry-right">
                      <span className={item.daysLeft <= 2 ? "urgent-tag" : "safe-tag"}>
                        {item.daysLeft}d left
                      </span>
                      <button
                        type="button"
                        className="remove-btn"
                        onClick={() => setPantryItems((p) => p.filter((x) => x.id !== item.id))}
                      >
                        ×
                      </button>
                    </div>
                  </li>
                ))}
              </ul>

              <form onSubmit={addPantryRow} className="inline-form">
                <input
                  type="text"
                  placeholder="Ingredient (e.g. Ripe Avocados)"
                  value={newFoodName}
                  onChange={(e) => setNewFoodName(e.target.value)}
                />
                <select
                  value={newFoodCat}
                  onChange={(e) => setNewFoodCat(e.target.value as PantryItem["category"])}
                >
                  <option value="produce">Produce</option>
                  <option value="protein">Protein</option>
                  <option value="dairy">Dairy</option>
                  <option value="grain">Grain</option>
                  <option value="bakery">Bakery</option>
                </select>
                <input
                  type="number"
                  min={20}
                  max={5000}
                  value={newFoodGrams}
                  onChange={(e) => setNewFoodGrams(Number(e.target.value))}
                  aria-label="Grams"
                />
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={newFoodDays}
                  onChange={(e) => setNewFoodDays(Number(e.target.value))}
                  aria-label="Days left"
                />
                <input
                  type="number"
                  min={0.5}
                  step={0.5}
                  value={newFoodUsd}
                  onChange={(e) => setNewFoodUsd(Number(e.target.value))}
                  aria-label="USD value"
                />
                <button type="submit" className="primary-btn">
                  + Add Item
                </button>
              </form>
            </div>

            <div className="card">
              <p className="eyebrow">URGENCY-WEIGHTED RESCUE SCHEDULE</p>
              <h2>Zero-Waste Meal &amp; Preservation Plan</h2>
              <div className="rescue-stats">
                <div>
                  <strong>{(rescuePlan.totalGramsRescued / 1000).toFixed(2)} kg</strong>
                  <span>Food diverted</span>
                </div>
                <div>
                  <strong>${rescuePlan.totalUsdSaved.toFixed(2)}</strong>
                  <span>Grocery budget saved</span>
                </div>
                <div>
                  <strong>{rescuePlan.totalCo2eAvoidedKg} kg CO₂e</strong>
                  <span>Methane &amp; supply emissions avoided</span>
                </div>
              </div>

              <h3>Recommended Zero-Waste Batch Meals</h3>
              <div className="component-stack">
                {rescuePlan.recommendedMeals.map((meal) => (
                  <div key={meal.title} className="comp-card">
                    <div className="comp-top">
                      <strong>{meal.title}</strong>
                      <span className="resin-pill">
                        {meal.timeMinutes} min • Saves ${meal.usdSaved.toFixed(2)}
                      </span>
                    </div>
                    <small className="comp-mat">Uses: {meal.usesItems.join(" + ")}</small>
                    <p>{meal.steps}</p>
                  </div>
                ))}
              </div>

              <h3>Immediate Freeze / Brine Triage</h3>
              <ul className="triage-list">
                {rescuePlan.preservationActions.map((act) => (
                  <li key={act.itemName}>
                    <strong>{act.itemName}:</strong> {act.action} <em>(+{act.extraDays} days shelf life)</em>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        )}

        {tab === "audit" && (
          <section className="split-grid" aria-label="Facility MRF Contamination Auditor">
            <div className="card">
              <h2>Log Observed Bin Pull Sample</h2>
              <form onSubmit={addAuditSample} className="audit-form">
                <label>
                  Observed Item
                  <select value={auditItemPick} onChange={(e) => setAuditItemPick(e.target.value)}>
                    {CATALOG_ITEMS.map((i) => (
                      <option key={i.id} value={i.id}>
                        {i.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Bin Where Found
                  <select
                    value={auditObservedPick}
                    onChange={(e) => setAuditObservedPick(e.target.value as StreamType)}
                  >
                    <option value="recycle">Blue Curbside Recycling Bin</option>
                    <option value="compost">Green Organics Bin</option>
                    <option value="landfill">Black Landfill Bin</option>
                    <option value="hazmat_dropoff">HHW / E-Waste Drop-Off</option>
                  </select>
                </label>
                <label>
                  Station / Floor Note
                  <input
                    type="text"
                    placeholder="e.g. 2nd floor breakroom coffee station"
                    value={auditNote}
                    onChange={(e) => setAuditNote(e.target.value)}
                  />
                </label>
                <div className="audit-actions">
                  <button type="submit" className="primary-btn">
                    + Record Audit Sample
                  </button>
                  <button type="button" id="export-csv-btn" className="gold-btn" onClick={handleDownloadCsv}>
                    ⬇ Export Sanitized CSV Report
                  </button>
                </div>
              </form>

              {csvPreview && (
                <pre className="csv-box" aria-label="Exported CSV Preview">
                  {csvPreview}
                </pre>
              )}
            </div>

            <div className="card">
              <p className="eyebrow">FACILITY BALE QUALITY REPORT</p>
              <h2>
                Contamination Rate: {auditSummary.contaminationRatePct}% ({auditSummary.baleRejectionRisk} RISK)
              </h2>
              <p className="muted-desc">
                {auditSummary.misSortedCount} of {auditSummary.totalItems} inspected items were mis-sorted, putting{" "}
                <strong>{auditSummary.ruinedCleanRecyclablesKg} kg</strong> of clean recyclables at risk and creating an estimated{" "}
                <strong>${auditSummary.annualizedSavingsOpportunityUsd}/yr</strong> signage &amp; diversion opportunity.
              </p>

              <div className="table-wrap">
                <table className="audit-table">
                  <thead>
                    <tr>
                      <th>Item</th>
                      <th>Found In</th>
                      <th>Correct Stream</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {auditSummary.rows.map((r, idx) => (
                      <tr key={`${r.itemId}-${idx}`}>
                        <td>{r.itemName}</td>
                        <td>{STREAM_BADGE[r.observedBin].label}</td>
                        <td>{STREAM_BADGE[r.expectedBin].label}</td>
                        <td>
                          <span className={r.isCorrect ? "safe-tag" : "urgent-tag"}>
                            {r.isCorrect ? "✓ Clean" : `✗ +${r.contaminationPenaltyKg}kg risk`}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
