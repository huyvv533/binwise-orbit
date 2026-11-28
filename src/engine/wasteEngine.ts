export type StreamType = "recycle" | "compost" | "landfill" | "hazmat_dropoff" | "glass_dropoff";

export type MunicipalProfileId =
  | "standard_single_stream"
  | "dual_stream_glass_drop"
  | "municipal_organics_mrf";

export interface MunicipalProfile {
  id: MunicipalProfileId;
  name: string;
  description: string;
  acceptsIndustrialCompost: boolean;
  acceptsCurbsideGlass: boolean;
  acceptsBlackPolypropylene: boolean;
  tippingFeeUsdPerTon: number;
  baleRejectionThresholdPct: number;
}

export interface PackagingComponent {
  partName: string;
  material: string;
  prepInstruction: string;
  defaultStream: StreamType;
  organicsMrfStream?: StreamType;
  glassDropStream?: StreamType;
}

export interface WasteCatalogItem {
  id: string;
  name: string;
  category: "plastics" | "fiber_food" | "metals_glass" | "ewaste_hazmat";
  resinCode?: string;
  massGrams: number;
  warmCo2ePerKgDiverted: number;
  contaminationPenaltyKg: number;
  wishcyclingNote?: string;
  components: PackagingComponent[];
}

export interface EvaluatedComponent {
  partName: string;
  material: string;
  prepInstruction: string;
  targetStream: StreamType;
}

export interface WasteEvaluation {
  item: WasteCatalogItem;
  profile: MunicipalProfile;
  primaryStream: StreamType;
  components: EvaluatedComponent[];
  co2eSavedGrams: number;
  contaminationPenaltyKg: number;
  wishcyclingWarning: string | null;
}

export interface VisualSampleFeatures {
  avgR: number;
  avgG: number;
  avgB: number;
  specularRatio: number;
  greenRatio: number;
}

export interface VisualClassification {
  matchedItemId: string;
  confidencePct: number;
  materialCue: string;
}

export interface PantryItem {
  id: string;
  name: string;
  category: "produce" | "grain" | "protein" | "dairy" | "bakery";
  grams: number;
  daysLeft: number;
  usdValue: number;
}

export interface RescueMeal {
  title: string;
  timeMinutes: number;
  usesItems: string[];
  gramsRescued: number;
  usdSaved: number;
  co2eAvoidedKg: number;
  steps: string;
}

export interface PantryRescuePlan {
  recommendedMeals: RescueMeal[];
  preservationActions: { itemName: string; action: string; extraDays: number }[];
  urgentGramsRescued: number;
  totalGramsRescued: number;
  totalUsdSaved: number;
  totalCo2eAvoidedKg: number;
}

export interface AuditEntryInput {
  itemId: string;
  observedBin: StreamType;
  notes?: string;
}

export interface AuditRowResult {
  itemId: string;
  itemName: string;
  observedBin: StreamType;
  expectedBin: StreamType;
  isCorrect: boolean;
  contaminationPenaltyKg: number;
  notes: string;
}

export interface AuditSummary {
  profile: MunicipalProfile;
  rows: AuditRowResult[];
  totalItems: number;
  correctCount: number;
  misSortedCount: number;
  contaminationRatePct: number;
  baleRejectionRisk: "LOW" | "MODERATE" | "HIGH";
  ruinedCleanRecyclablesKg: number;
  annualizedSavingsOpportunityUsd: number;
}

export const MUNICIPAL_PROFILES: Record<MunicipalProfileId, MunicipalProfile> = {
  standard_single_stream: {
    id: "standard_single_stream",
    name: "Standard Single-Stream MRF (No Organics Bin)",
    description:
      "Accepts clean PET #1, HDPE #2, PP #5 tubs (clear/white), aluminum, steel, cardboard, and mixed paper. No PLA #7 or food-soiled fiber.",
    acceptsIndustrialCompost: false,
    acceptsCurbsideGlass: true,
    acceptsBlackPolypropylene: false,
    tippingFeeUsdPerTon: 74,
    baleRejectionThresholdPct: 15,
  },
  dual_stream_glass_drop: {
    id: "dual_stream_glass_drop",
    name: "Dual-Stream + Glass Drop-Off Depot",
    description:
      "Separates fiber from containers; requires glass jars/bottles to go to a color-sorted depot to prevent MRF glass shard contamination.",
    acceptsIndustrialCompost: false,
    acceptsCurbsideGlass: false,
    acceptsBlackPolypropylene: false,
    tippingFeeUsdPerTon: 82,
    baleRejectionThresholdPct: 10,
  },
  municipal_organics_mrf: {
    id: "municipal_organics_mrf",
    name: "Advanced MRF + Industrial Organics (ASTM D6400)",
    description:
      "Optical NIR sorters + aerated static-pile composting accepting food scraps, greasy pizza fiber, and certified BPI/ASTM D6400 PLA #7.",
    acceptsIndustrialCompost: true,
    acceptsCurbsideGlass: true,
    acceptsBlackPolypropylene: true,
    tippingFeeUsdPerTon: 96,
    baleRejectionThresholdPct: 12,
  },
};

export const CATALOG_ITEMS: WasteCatalogItem[] = [
  {
    id: "aluminum-can-355ml",
    name: "Aluminum Beverage Can (355 mL)",
    category: "metals_glass",
    massGrams: 14,
    warmCo2ePerKgDiverted: 9.13,
    contaminationPenaltyKg: 0.2,
    components: [
      {
        partName: "Aluminum body & stay-on tab",
        material: "Aluminum 3004/5182",
        prepInstruction: "Empty liquid completely; do not crush flat in optical-sort MRFs.",
        defaultStream: "recycle",
      },
    ],
  },
  {
    id: "pet-water-bottle-1",
    name: "Clear PET #1 Beverage Bottle with PP #5 Cap",
    category: "plastics",
    resinCode: "#1 PET",
    massGrams: 24,
    warmCo2ePerKgDiverted: 1.49,
    contaminationPenaltyKg: 0.8,
    components: [
      {
        partName: "Clear bottle body",
        material: "PET #1",
        prepInstruction: "Empty & quick swirl; screw cap back on so small cap does not fall through MRF screens.",
        defaultStream: "recycle",
      },
      {
        partName: "Screw cap",
        material: "PP #5",
        prepInstruction: "Keep attached to empty bottle.",
        defaultStream: "recycle",
      },
    ],
  },
  {
    id: "pla-cold-cup-7",
    name: "Bioplastic Cold Drink Cup (PLA #7 'Compostable')",
    category: "plastics",
    resinCode: "#7 PLA",
    massGrams: 16,
    warmCo2ePerKgDiverted: 0.85,
    contaminationPenaltyKg: 14.5,
    wishcyclingNote:
      "PLA #7 looks identical to clear PET #1 but melts at lower temperatures and contaminates PET #1 flake bales in recycling!",
    components: [
      {
        partName: "PLA #7 cup & dome lid",
        material: "Polylactic Acid (#7)",
        prepInstruction:
          "NEVER place in curbside recycling. Send to industrial organics if supported, otherwise landfill.",
        defaultStream: "landfill",
        organicsMrfStream: "compost",
      },
    ],
  },
  {
    id: "greasy-pizza-box",
    name: "Corrugated Pizza Box (Clean Lid + Grease-Soaked Base)",
    category: "fiber_food",
    massGrams: 390,
    warmCo2ePerKgDiverted: 3.12,
    contaminationPenaltyKg: 6.4,
    wishcyclingNote: "Heavy cheese/oil saturates paper fibers and ruins pulping vats unless torn in half.",
    components: [
      {
        partName: "Clean top lid",
        material: "Corrugated Kraft Fiber",
        prepInstruction: "Tear off clean top lid and flatten for paper recycling.",
        defaultStream: "recycle",
      },
      {
        partName: "Grease-soaked bottom tray & crusts",
        material: "Food-soiled corrugated board",
        prepInstruction: "Compost in municipal organics bin, or place in landfill if no organics stream.",
        defaultStream: "landfill",
        organicsMrfStream: "compost",
      },
    ],
  },
  {
    id: "disposable-vape-liion",
    name: "Disposable Vape / Rechargeable Lithium-Ion Pack",
    category: "ewaste_hazmat",
    massGrams: 48,
    warmCo2ePerKgDiverted: 4.6,
    contaminationPenaltyKg: 85.0,
    wishcyclingNote:
      "CRITICAL FIRE HAZARD: Crushed lithium cells ignite MRF paper & plastic compactors!",
    components: [
      {
        partName: "Embedded 18350/LiPo cell + PCB",
        material: "Lithium-Cobalt / E-Waste",
        prepInstruction: "Take to an HHW / E-Waste battery drop-off kiosk; tape exposed terminals.",
        defaultStream: "hazmat_dropoff",
      },
    ],
  },
  {
    id: "black-pp-takeout-5",
    name: "Black PP #5 Takeout Base with Clear Lid",
    category: "plastics",
    resinCode: "#5 PP",
    massGrams: 38,
    warmCo2ePerKgDiverted: 1.18,
    contaminationPenaltyKg: 3.2,
    wishcyclingNote:
      "Carbon-black pigment absorbs near-infrared (NIR) sorting lasers in standard MRFs, misrouting black trays to residue.",
    components: [
      {
        partName: "Clear snap lid",
        material: "Clear PP #5 / PET #1",
        prepInstruction: "Rinse food residue and place clear lid in recycling.",
        defaultStream: "recycle",
      },
      {
        partName: "Carbon-black base tray",
        material: "Black PP #5",
        prepInstruction: "Landfill in standard MRFs; recycle only in advanced multi-spectral MRFs.",
        defaultStream: "landfill",
        organicsMrfStream: "recycle",
      },
    ],
  },
  {
    id: "glass-pasta-jar",
    name: "Glass Pasta Sauce Jar with Plastisol Steel Lid",
    category: "metals_glass",
    massGrams: 265,
    warmCo2ePerKgDiverted: 0.53,
    contaminationPenaltyKg: 4.1,
    components: [
      {
        partName: "Flint glass jar",
        material: "Soda-Lime Glass",
        prepInstruction: "Rinse sauce; place in curbside bin or separate glass depot if dual-stream.",
        defaultStream: "recycle",
        glassDropStream: "glass_dropoff",
      },
      {
        partName: "Twist-off steel lid",
        material: "Tinplate Steel",
        prepInstruction: "Detach lid from glass jar and recycle with metal containers.",
        defaultStream: "recycle",
      },
    ],
  },
  {
    id: "hot-paper-coffee-cup",
    name: "Hot Paper Coffee Cup + PS #6 Sip Lid + Cardboard Sleeve",
    category: "fiber_food",
    massGrams: 29,
    warmCo2ePerKgDiverted: 1.9,
    contaminationPenaltyKg: 5.5,
    wishcyclingNote:
      "Polyethylene (PE) waterproof inner lining prevents standard paper mills from repulping hot cups; polystyrene #6 lids shatter.",
    components: [
      {
        partName: "Corrugated kraft sleeve",
        material: "Uncoated Paperboard",
        prepInstruction: "Slide sleeve off and flatten into recycling.",
        defaultStream: "recycle",
      },
      {
        partName: "PE-lined cup & PS #6 lid",
        material: "PE-coated paper + Polystyrene #6",
        prepInstruction: "Place cup and #6 lid in landfill unless dedicated cup-recovery mill exists.",
        defaultStream: "landfill",
      },
    ],
  },
  {
    id: "foil-chip-bag",
    name: "Metallized Multi-Layer Snack / Chip Bag",
    category: "plastics",
    resinCode: "#7 Multi-layer",
    massGrams: 11,
    warmCo2ePerKgDiverted: 0.0,
    contaminationPenaltyKg: 2.8,
    wishcyclingNote: "Fused BOPP + aluminum vapor coat cannot be separated mechanically.",
    components: [
      {
        partName: "Multi-layer laminate pouch",
        material: "PP + Metallized PET film",
        prepInstruction: "Shake out crumbs and place in landfill (or TerraCycle pouch box).",
        defaultStream: "landfill",
      },
    ],
  },
  {
    id: "hdpe-milk-jug-2",
    name: "Natural HDPE #2 Milk / Detergent Jug",
    category: "plastics",
    resinCode: "#2 HDPE",
    massGrams: 62,
    warmCo2ePerKgDiverted: 1.38,
    contaminationPenaltyKg: 0.9,
    components: [
      {
        partName: "Translucent HDPE #2 jug & cap",
        material: "Natural HDPE #2",
        prepInstruction: "Rinse soap/milk residue thoroughly so suds or sour milk do not spoil paper bales.",
        defaultStream: "recycle",
      },
    ],
  },
  {
    id: "plastic-grocery-film-4",
    name: "LDPE #4 Stretchy Grocery Bags & Bubble Mailer Film",
    category: "plastics",
    resinCode: "#4 LDPE",
    massGrams: 18,
    warmCo2ePerKgDiverted: 1.12,
    contaminationPenaltyKg: 28.0,
    wishcyclingNote:
      "TANGLE HAZARD: Flexible plastic bags wrap tightly around MRF star-screen shafts, forcing dangerous manual shutdowns!",
    components: [
      {
        partName: "Clean, dry stretchy PE film",
        material: "LDPE #4 / HDPE #2 Film",
        prepInstruction: "NEVER put loose bags in curbside bins—return clean dry film to grocery store drop-off.",
        defaultStream: "landfill",
      },
    ],
  },
  {
    id: "produce-trim-scraps",
    name: "Vegetable Peelings, Coffee Grounds & Eggshells",
    category: "fiber_food",
    massGrams: 420,
    warmCo2ePerKgDiverted: 0.92,
    contaminationPenaltyKg: 9.0,
    components: [
      {
        partName: "Raw organic kitchen scraps",
        material: "Biodegradable Organics",
        prepInstruction: "Compost in municipal organics / backyard bin to prevent anaerobic landfill methane (CH4).",
        defaultStream: "landfill",
        organicsMrfStream: "compost",
      },
    ],
  },
  {
    id: "steel-soup-can",
    name: "Tin-Coated Steel Soup / Bean Can with Paper Label",
    category: "metals_glass",
    massGrams: 54,
    warmCo2ePerKgDiverted: 2.04,
    contaminationPenaltyKg: 0.4,
    components: [
      {
        partName: "Magnetic steel body & lid",
        material: "Tinplate Steel",
        prepInstruction: "Rinse clean; tuck sharp lid inside can before recycling.",
        defaultStream: "recycle",
      },
    ],
  },
  {
    id: "aseptic-oat-carton",
    name: "Shelf-Stable Soup / Oat Milk Carton (Paper + PE + Foil)",
    category: "fiber_food",
    massGrams: 36,
    warmCo2ePerKgDiverted: 1.75,
    contaminationPenaltyKg: 2.6,
    components: [
      {
        partName: "Gable-top / aseptic polycoated carton",
        material: "74% Long-Fiber Paper + 21% PE + 5% Al",
        prepInstruction: "Empty, rinse, push straw inside or remove, and recycle in container stream.",
        defaultStream: "recycle",
      },
    ],
  },
  {
    id: "eps-foam-clamshell-6",
    name: "Expanded Polystyrene #6 Foam Clamshell / Packing Block",
    category: "plastics",
    resinCode: "#6 EPS",
    massGrams: 15,
    warmCo2ePerKgDiverted: 0.0,
    contaminationPenaltyKg: 7.5,
    wishcyclingNote: "EPS #6 crumbles into static-charged beads that contaminate paper and PET streams.",
    components: [
      {
        partName: "Expanded polystyrene foam",
        material: "EPS #6",
        prepInstruction: "Place in landfill unless taking clean blocks to a dedicated EPS densifier depot.",
        defaultStream: "landfill",
      },
    ],
  },
  {
    id: "cfl-fluorescent-bulb",
    name: "Compact Fluorescent Lamp (CFL) / Mercury Tube",
    category: "ewaste_hazmat",
    massGrams: 72,
    warmCo2ePerKgDiverted: 1.8,
    contaminationPenaltyKg: 45.0,
    wishcyclingNote: "Contains ~4 mg elemental mercury vapor—breaking in a truck exposes sanitation workers.",
    components: [
      {
        partName: "Sealed glass phosphor tube & ballast",
        material: "Mercury-bearing E-Waste",
        prepInstruction: "Wrap gently and deliver to hardware-store or municipal HHW lamp collection.",
        defaultStream: "hazmat_dropoff",
      },
    ],
  },
];

export function evaluateWasteItem(
  itemId: string,
  profileId: MunicipalProfileId,
): WasteEvaluation {
  const item = CATALOG_ITEMS.find((i) => i.id === itemId) ?? CATALOG_ITEMS[0];
  const profile = MUNICIPAL_PROFILES[profileId] ?? MUNICIPAL_PROFILES.standard_single_stream;

  const components: EvaluatedComponent[] = item.components.map((c) => {
    let targetStream = c.defaultStream;
    if (profile.acceptsIndustrialCompost && c.organicsMrfStream) {
      targetStream = c.organicsMrfStream;
    }
    if (!profile.acceptsCurbsideGlass && c.glassDropStream) {
      targetStream = c.glassDropStream;
    }
    return {
      partName: c.partName,
      material: c.material,
      prepInstruction: c.prepInstruction,
      targetStream,
    };
  });

  const primaryStream = components[0].targetStream;
  const divertedFraction =
    components.filter((c) => c.targetStream !== "landfill").length / components.length;
  const co2eSavedGrams = Math.round(
    (item.massGrams / 1000) * item.warmCo2ePerKgDiverted * 1000 * divertedFraction,
  );

  return {
    item,
    profile,
    primaryStream,
    components,
    co2eSavedGrams,
    contaminationPenaltyKg: item.contaminationPenaltyKg,
    wishcyclingWarning: item.wishcyclingNote ?? null,
  };
}

export function classifyVisualSample(sample: VisualSampleFeatures): VisualClassification {
  const { avgR, avgG, avgB, specularRatio, greenRatio } = sample;
  const brightness = (avgR + avgG + avgB) / 3;

  if (specularRatio >= 0.32 && brightness >= 150) {
    return {
      matchedItemId: "aluminum-can-355ml",
      confidencePct: 93,
      materialCue: "High metallic specular reflectance + neutral alloy luminance",
    };
  }
  if (greenRatio >= 0.35 && specularRatio < 0.15) {
    return {
      matchedItemId: "produce-trim-scraps",
      confidencePct: 91,
      materialCue: "High chlorophyll/organic hue ratio + matte diffuse surface",
    };
  }
  if (brightness < 48 && specularRatio >= 0.08) {
    return {
      matchedItemId: "black-pp-takeout-5",
      confidencePct: 88,
      materialCue: "Carbon-black low-albedo polymer with semi-gloss rim highlights",
    };
  }
  if (avgR > 155 && avgG > 120 && avgB < 95 && specularRatio < 0.1) {
    return {
      matchedItemId: "greasy-pizza-box",
      confidencePct: 89,
      materialCue: "Warm kraft cellulose spectrum with low specular sheen",
    };
  }
  if (brightness > 210 && specularRatio < 0.22) {
    return {
      matchedItemId: "eps-foam-clamshell-6",
      confidencePct: 86,
      materialCue: "High diffuse white scatter typical of expanded polystyrene #6",
    };
  }
  return {
    matchedItemId: "pet-water-bottle-1",
    confidencePct: 85,
    materialCue: "Translucent high-clarity polymer signature (#1 PET / #7 PLA check label)",
  };
}

const FOOD_CO2E_PER_KG: Record<PantryItem["category"], number> = {
  protein: 6.8,
  dairy: 4.9,
  produce: 2.1,
  grain: 1.9,
  bakery: 1.8,
};

const ZERO_WASTE_TEMPLATES: {
  title: string;
  timeMinutes: number;
  categories: PantryItem["category"][];
  steps: string;
}[] = [
  {
    title: "Crispy Skillet Frittata / Savory Fried Rice Bowl",
    timeMinutes: 15,
    categories: ["produce", "protein", "grain"],
    steps: "Sauté expiring greens/vegetables first, fold into leftover grains or whisked eggs/tofu on high heat.",
  },
  {
    title: "Sheet-Pan Roasted Harvest & Creamy Herb Sauce",
    timeMinutes: 22,
    categories: ["produce", "dairy", "bakery"],
    steps: "Cube wilting produce & stale bread into croutons at 210°C; blend dairy/herbs into a tangy drizzle.",
  },
  {
    title: "Hearty Zero-Waste Pantry Stew & Broth Rescue",
    timeMinutes: 25,
    categories: ["produce", "protein", "bakery"],
    steps: "Simmer proteins and produce stems with aromatics; serve with toasted bakery ends.",
  },
];

export function optimizePantryRescue(items: PantryItem[]): PantryRescuePlan {
  const sorted = [...items]
    .filter((i) => i.grams > 0)
    .sort((a, b) => {
      const urgencyA = (a.usdValue + (a.grams / 1000) * FOOD_CO2E_PER_KG[a.category]) / Math.max(0.5, a.daysLeft);
      const urgencyB = (b.usdValue + (b.grams / 1000) * FOOD_CO2E_PER_KG[b.category]) / Math.max(0.5, b.daysLeft);
      return urgencyB - urgencyA;
    });

  const urgent = sorted.filter((i) => i.daysLeft <= 4);
  const pool = urgent.length > 0 ? urgent : sorted.slice(0, 3);
  const usedIds = new Set<string>();
  const recommendedMeals: RescueMeal[] = [];

  for (const tpl of ZERO_WASTE_TEMPLATES) {
    const matched = pool.filter((item) => !usedIds.has(item.id) && tpl.categories.includes(item.category));
    if (matched.length >= 2 || (recommendedMeals.length === 0 && pool.length >= 1)) {
      const chosen = (matched.length >= 2 ? matched : pool).slice(0, 3);
      chosen.forEach((c) => usedIds.add(c.id));
      const gramsRescued = chosen.reduce((s, c) => s + c.grams, 0);
      const usdSaved = Number(chosen.reduce((s, c) => s + c.usdValue, 0).toFixed(2));
      const co2eAvoidedKg = Number(
        chosen.reduce((s, c) => s + (c.grams / 1000) * FOOD_CO2E_PER_KG[c.category], 0).toFixed(2),
      );
      recommendedMeals.push({
        title: tpl.title,
        timeMinutes: tpl.timeMinutes,
        usesItems: chosen.map((c) => `${c.name} (${c.grams}g, ${c.daysLeft}d left)`),
        gramsRescued,
        usdSaved,
        co2eAvoidedKg,
        steps: tpl.steps,
      });
    }
  }

  const preservationActions = sorted
    .filter((i) => i.daysLeft <= 3)
    .map((i) => {
      if (i.category === "produce") {
        return {
          itemName: i.name,
          action: "Blanch 60s & freeze flat in reusable pouch, or quick-pickle in 1:1 vinegar brine",
          extraDays: 45,
        };
      }
      if (i.category === "bakery" || i.category === "grain") {
        return {
          itemName: i.name,
          action: "Portion and freeze immediately at -18°C to halt starch retrogradation & mold",
          extraDays: 60,
        };
      }
      return {
        itemName: i.name,
        action: "Cook thoroughly tonight or freeze raw in airtight portion packs",
        extraDays: 30,
      };
    });

  const rescuedItems = sorted.filter((i) => usedIds.has(i.id) || i.daysLeft <= 3);
  const urgentGramsRescued = rescuedItems
    .filter((i) => i.daysLeft <= 2)
    .reduce((s, i) => s + i.grams, 0);
  const totalGramsRescued = rescuedItems.reduce((s, i) => s + i.grams, 0);
  const totalUsdSaved = Number(rescuedItems.reduce((s, i) => s + i.usdValue, 0).toFixed(2));
  const totalCo2eAvoidedKg = Number(
    rescuedItems
      .reduce((s, i) => s + (i.grams / 1000) * FOOD_CO2E_PER_KG[i.category], 0)
      .toFixed(2),
  );

  return {
    recommendedMeals,
    preservationActions,
    urgentGramsRescued,
    totalGramsRescued,
    totalUsdSaved,
    totalCo2eAvoidedKg,
  };
}

function sanitizeCsvCell(raw: string): string {
  const str = String(raw ?? "").replace(/\r?\n/g, " ");
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  if (/[",]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function computeAuditMetrics(
  entries: AuditEntryInput[],
  profileId: MunicipalProfileId,
): AuditSummary {
  const profile = MUNICIPAL_PROFILES[profileId] ?? MUNICIPAL_PROFILES.standard_single_stream;
  const rows: AuditRowResult[] = entries.map((entry) => {
    const evalRes = evaluateWasteItem(entry.itemId, profileId);
    const isCorrect = entry.observedBin === evalRes.primaryStream;
    return {
      itemId: evalRes.item.id,
      itemName: evalRes.item.name,
      observedBin: entry.observedBin,
      expectedBin: evalRes.primaryStream,
      isCorrect,
      contaminationPenaltyKg: isCorrect ? 0 : evalRes.contaminationPenaltyKg,
      notes: entry.notes ?? "",
    };
  });

  const totalItems = rows.length;
  const misSortedCount = rows.filter((r) => !r.isCorrect).length;
  const correctCount = totalItems - misSortedCount;
  const contaminationRatePct =
    totalItems === 0 ? 0 : Math.round((misSortedCount / totalItems) * 100);

  let baleRejectionRisk: "LOW" | "MODERATE" | "HIGH" = "LOW";
  if (contaminationRatePct >= profile.baleRejectionThresholdPct * 1.5) {
    baleRejectionRisk = "HIGH";
  } else if (contaminationRatePct >= profile.baleRejectionThresholdPct) {
    baleRejectionRisk = "MODERATE";
  }

  const ruinedCleanRecyclablesKg = Number(
    rows.reduce((s, r) => s + r.contaminationPenaltyKg, 0).toFixed(1),
  );

  // Annualized facility estimate assuming 50 similar bin pulls/year across a 200-person building
  const annualizedSavingsOpportunityUsd = Math.round(
    (ruinedCleanRecyclablesKg * 52 * (profile.tippingFeeUsdPerTon + 65)) / 1000,
  );

  return {
    profile,
    rows,
    totalItems,
    correctCount,
    misSortedCount,
    contaminationRatePct,
    baleRejectionRisk,
    ruinedCleanRecyclablesKg,
    annualizedSavingsOpportunityUsd,
  };
}

export function exportAuditCsv(summary: AuditSummary): string {
  const header = [
    "Item ID",
    "Item Name",
    "Observed Bin",
    "Expected Municipal Stream",
    "Status",
    "Contamination Impact (kg)",
    "Auditor Notes",
  ].join(",");

  const lines = summary.rows.map((r) =>
    [
      sanitizeCsvCell(r.itemId),
      sanitizeCsvCell(r.itemName),
      sanitizeCsvCell(r.observedBin),
      sanitizeCsvCell(r.expectedBin),
      r.isCorrect ? "CLEAN" : "CONTAMINANT",
      String(r.contaminationPenaltyKg),
      sanitizeCsvCell(r.notes),
    ].join(","),
  );

  return [header, ...lines].join("\n");
}
