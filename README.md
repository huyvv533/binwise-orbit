# BinWise Orbit — Municipal Packaging Decomposer, Food-Rescue Solver & MRF Bale Auditor

**Live Application:** https://huyvv533.github.io/binwise-orbit/  
**Hackathon Track:** Arbiter Hacks V1 — *Theme Track: Rethinking Waste*

---

## The Waste Problem We Tackle

Two systemic failures drive modern municipal waste loss:
1. **Wish-Cycling Contamination (68% of MRF residue):** Well-meaning residents toss PLA `#7` bioplastic cups, carbon-black `#5` trays, greasy pizza boxes, stretchy `#4` film bags, and disposable lithium vapes into single-stream bins—melting PET `#1` flakes, tangling MRF star-screens, igniting compactor fires, and causing entire clean recycling bales to be rejected to landfills.
2. **Preventable Kitchen & Cafe Food Spoilage (24% of municipal landfill mass):** Households and small cafes discard edible ingredients because shelf-life urgency isn't translated into immediate batch meals and preservation steps.

## Three Integrated Modules

1. **Smart Multi-Component Packaging Decomposer & Spectral Scanner:**
   - Models **16 high-confusion household & commercial items** across **3 real-world Municipal MRF equipment profiles** (*Standard Single-Stream*, *Dual-Stream + Glass Depot*, *Advanced NIR + ASTM D6400 Industrial Organics*).
   - Breaks composite items (e.g., clean pizza lid vs. greasy base, glass jar vs. tinplate lid, coffee sleeve vs. PE-lined cup) into part-by-part prep instructions with **EPA WARM v16 CO₂e** diversion metrics and MRF bale contamination risk (`kg`).
   - Includes client-side **Canvas RGB/Specular/Chlorophyll Optical Classification** for uploaded photos and 1-click spectral swatches—running 100% locally in the browser with zero paid API keys.
2. **Urgency-Weighted Pantry & Cafe Food-Rescue Optimizer:**
   - Ranks expiring produce, proteins, dairy, grains, and bakery stock by urgency-weighted economic (`$ USD`) and climate (`kg CO₂e`) value, generating 15–25 minute zero-waste batch meals plus immediate blanch/freeze/brine triage.
3. **Facility MRF Contamination Auditor & Formula-Safe CSV Exporter:**
   - Computes real-time station contamination rates (`%`), flags **MRF Bale Rejection Risk (`LOW / MODERATE / HIGH`)**, estimates annualized tipping-fee savings (`$/yr`), and exports spreadsheet-hardened CSV audit logs.

---

## Verification & Local Development

```bash
npm install
npm test          # Runs Vitest TDD suite (EPA WARM math, MRF rules, visual classifier, pantry solver & CSV injection defense)
npm run build     # TypeScript strict check + Vite production bundle
```
