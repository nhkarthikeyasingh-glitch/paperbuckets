import { PaperItem, SubApproachBucket } from "./types";

interface TaxonomyRule {
  title: string;
  slug: string;
  description: string;
  color: string;
  icon: string;
  keywords: string[];
}

// Domain-specific taxonomy maps for high-precision clustering
const TAXONOMY_RULES: Record<string, TaxonomyRule[]> = {
  "solar car": [
    {
      title: "Electric Drive & Motor Powertrains",
      slug: "electric-drive-powertrains",
      description: "Direct-drive axial-flux BLDC motors, in-wheel drives, GaN/SiC inverters, and regenerative braking systems.",
      color: "#2563eb", // blue
      icon: "Zap",
      keywords: ["motor", "drive", "inverter", "bldc", "powertrain", "torque", "wheel", "gan", "regenerative", "propulsion"],
    },
    {
      title: "Solar Photovoltaic & MPPT Integration",
      slug: "solar-pv-mppt",
      description: "Monocrystalline silicon, multi-junction GaAs cells, curved surface encapsulation, and distributed MPPT trackers.",
      color: "#d97706", // amber
      icon: "Sun",
      keywords: ["photovoltaic", "pv", "mppt", "solar cell", "monocrystalline", "irradiance", "gaas", "shading", "array"],
    },
    {
      title: "Aerodynamics & Lightweight Composite Chassis",
      slug: "aerodynamics-composites",
      description: "Low-drag coefficient (Cd) teardrop styling, carbon-fiber monocoques, vortex generators, and CFD optimizations.",
      color: "#059669", // emerald
      icon: "Wind",
      keywords: ["aerodynamic", "drag", "chassis", "monocoque", "carbon fiber", "composite", "cfd", "vortex", "wind tunnel", "airfoil"],
    },
    {
      title: "Battery Storage & Thermal Management",
      slug: "battery-thermal-management",
      description: "Lithium iron phosphate (LFP), phase-change materials, micro-channel cooling, and BMS balancing.",
      color: "#dc2626", // rose
      icon: "BatteryCharging",
      keywords: ["battery", "thermal", "cooling", "bms", "lithium", "cell", "pcm", "temperature", "state-of-charge", "heat dissipation"],
    },
    {
      title: "Autonomous Navigation & Predictive Energy Routing",
      slug: "predictive-energy-routing",
      description: "Cloud-cover solar forecasting, terrain-aware speed trajectory planning, and energy-optimal dispatch algorithms.",
      color: "#7c3aed", // purple
      icon: "Compass",
      keywords: ["routing", "trajectory", "predictive", "forecasting", "navigation", "optimization", "speed profile", "telemetry"],
    },
  ],
  "battery cooling": [
    {
      title: "Direct & Indirect Liquid Cooling",
      slug: "liquid-cooling",
      description: "Cold plates, micro-channel aluminum tubes, dielectric immersion fluid circulating around cylindrical/pouch cells.",
      color: "#0284c7",
      icon: "Droplets",
      keywords: ["liquid", "water-glycol", "microchannel", "cold plate", "immersion", "flow rate", "dielectric", "jacket"],
    },
    {
      title: "Phase Change Materials (PCM)",
      slug: "phase-change-materials",
      description: "Paraffin wax, expanded graphite matrices, composite PCMs, and latent heat storage for temperature uniformity.",
      color: "#7c3aed",
      icon: "Layers",
      keywords: ["pcm", "phase change", "latent heat", "paraffin", "graphite", "melting", "matrix", "composite"],
    },
    {
      title: "Heat Pipes & Vapor Chambers",
      slug: "heat-pipes",
      description: "Two-phase thermosiphons, ultra-thin flat heat pipes, and capillary wick heat spreaders for localized hotspots.",
      color: "#d97706",
      icon: "ThermometerSnowflake",
      keywords: ["heat pipe", "vapor chamber", "wick", "thermosiphon", "evaporator", "two-phase", "hotspot"],
    },
    {
      title: "Forced Air & Hybrid Ventilation",
      slug: "forced-air-cooling",
      description: "Optimized airflow ducts, centrifugal fan distribution, and coupled air-PCM thermal regulation.",
      color: "#059669",
      icon: "Wind",
      keywords: ["air", "ventilation", "forced convection", "fan", "duct", "airflow", "reynolds"],
    },
    {
      title: "Electro-Thermal BMS & Predictive Control",
      slug: "electro-thermal-bms",
      description: "Coupled electrochemical-thermal models, Kalman filter temperature state estimation, and active thermal management.",
      color: "#2563eb",
      icon: "Cpu",
      keywords: ["model", "state estimation", "kalman", "predictive", "electro-thermal", "control", "bms", "digital twin"],
    },
  ],
  "wireless charging": [
    {
      title: "Inductive & Magnetic Resonant Coupling",
      slug: "inductive-resonant-coupling",
      description: "Resonant coil geometries, high-Q ferrite cores, and near-field magnetic coupling across air gaps.",
      color: "#2563eb",
      icon: "Radio",
      keywords: ["inductive", "resonant", "coupling", "coil", "ferrite", "air gap", "magnetic", "mutual inductance"],
    },
    {
      title: "Compensation Topologies & Inverter Circuits",
      slug: "compensation-inverters",
      description: "SS, SP, LCC, and LCL-tuned compensation networks, Zero Voltage Switching (ZVS) high-frequency inverters.",
      color: "#7c3aed",
      icon: "Zap",
      keywords: ["compensation", "lcc", "lcl", "inverter", "zvs", "switching", "topology", "tuning"],
    },
    {
      title: "Dynamic In-Motion EV Charging Roads",
      slug: "dynamic-ev-charging",
      description: "Embedded road transmitter tracks, segmented pad activation, and vehicle-to-grid grid harmonization.",
      color: "#059669",
      icon: "Compass",
      keywords: ["dynamic", "on-the-move", "road", "track", "segment", "vehicular", "highway"],
    },
    {
      title: "Misalignment Tolerance & Spatial Steering",
      slug: "misalignment-tolerance",
      description: "Omnidirectional charging pads, phased-array transmitter coils, and spatial magnetic beamforming.",
      color: "#d97706",
      icon: "Maximize2",
      keywords: ["misalignment", "tolerance", "spatial", "orientation", "lateral", "angular", "beamforming"],
    },
    {
      title: "Foreign Object Detection (FOD) & Shielding",
      slug: "fod-shielding",
      description: "Electromagnetic shielding, metal object eddy-current heating detection, and human exposure safety.",
      color: "#dc2626",
      icon: "ShieldAlert",
      keywords: ["fod", "foreign object", "shielding", "emf", "safety", "eddy current", "detection"],
    },
  ],
};

const PALETTE = [
  { color: "#2563eb", icon: "Layers" },
  { color: "#059669", icon: "Boxes" },
  { color: "#7c3aed", icon: "Cpu" },
  { color: "#d97706", icon: "Flame" },
  { color: "#0891b2", icon: "Atom" },
  { color: "#dc2626", icon: "Activity" },
];

// Helper: Slugify title
function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "");
}

// Dynamic approach segregation algorithm
export function segregatePapers(
  query: string,
  papers: PaperItem[]
): { buckets: SubApproachBucket[]; categorizedPapers: PaperItem[] } {
  if (papers.length === 0) {
    return { buckets: [], categorizedPapers: [] };
  }

  const queryLower = query.toLowerCase().trim();

  // 1. Check if matched in high-precision domain rules
  let matchedRuleKey = Object.keys(TAXONOMY_RULES).find(
    (k) => queryLower.includes(k) || k.includes(queryLower)
  );

  let targetBuckets: SubApproachBucket[] = [];

  if (matchedRuleKey) {
    const rules = TAXONOMY_RULES[matchedRuleKey];
    targetBuckets = rules.map((r) => ({
      id: r.slug,
      title: r.title,
      slug: r.slug,
      description: r.description,
      color: r.color,
      icon: r.icon,
      paperCount: 0,
      keywords: r.keywords,
    }));
  } else {
    // 2. Dynamic heuristic clustering for ANY arbitrary topic
    // Extract key phrases and distinct terms across all titles and abstracts
    const termFrequencies = new Map<string, number>();
    const stopWords = new Set([
      "a", "an", "the", "and", "or", "of", "in", "for", "with", "on", "at", "to", "from", "by", "about",
      "as", "is", "are", "was", "were", "using", "based", "study", "analysis", "paper", "review", "system",
      "design", "novel", "approach", "results", "model", "method", "proposed", "performance", "high",
      "new", "different", "application", "investigation", "experimental", "comparison", "development",
    ]);

    for (const paper of papers) {
      const text = `${paper.title} ${paper.abstract} ${paper.category}`.toLowerCase();
      const words = text.match(/[a-z]{4,}/g) || [];
      for (const w of words) {
        if (!stopWords.has(w) && !queryLower.includes(w)) {
          termFrequencies.set(w, (termFrequencies.get(w) || 0) + 1);
        }
      }
    }

    // Sort terms by frequency
    const sortedTerms = Array.from(termFrequencies.entries())
      .filter(([_, count]) => count >= 2)
      .sort((a, b) => b[1] - a[1])
      .map(([word]) => word);

    // Pick 4-6 diverse seeds
    const distinctSeeds: string[] = [];
    for (const term of sortedTerms) {
      if (distinctSeeds.length >= 5) break;
      if (!distinctSeeds.some((s) => s.includes(term) || term.includes(s))) {
        distinctSeeds.push(term);
      }
    }

    if (distinctSeeds.length < 3) {
      distinctSeeds.push("architectures", "materials", "optimization", "protocols", "algorithms");
    }

    targetBuckets = distinctSeeds.map((seed, idx) => {
      const paletteItem = PALETTE[idx % PALETTE.length];
      const capitalized = seed.charAt(0).toUpperCase() + seed.slice(1);
      return {
        id: slugify(seed),
        title: `${capitalized} & Methodologies`,
        slug: slugify(seed),
        description: `Approaches and investigative methodologies emphasizing ${seed} and correlated techniques.`,
        color: paletteItem.color,
        icon: paletteItem.icon,
        paperCount: 0,
        keywords: [seed],
      };
    });
  }

  // Assign each paper to the best matching bucket
  const categorizedPapers = papers.map((paper) => {
    const textToMatch = `${paper.title} ${paper.abstract} ${paper.category} ${paper.venue}`.toLowerCase();

    let bestBucket = targetBuckets[0];
    let bestScore = -1;

    for (const bucket of targetBuckets) {
      let score = 0;
      for (const kw of bucket.keywords) {
        if (textToMatch.includes(kw.toLowerCase())) {
          // Title match counts triple
          if (paper.title.toLowerCase().includes(kw.toLowerCase())) {
            score += 3;
          } else {
            score += 1;
          }
        }
      }
      if (score > bestScore) {
        bestScore = score;
        bestBucket = bucket;
      }
    }

    // Increment bucket count
    bestBucket.paperCount += 1;

    return {
      ...paper,
      category: bestBucket.title,
      categorySlug: bestBucket.slug,
      categoryColor: bestBucket.color,
    };
  });

  // Filter out empty buckets if more than 3 buckets exist
  let finalBuckets = targetBuckets.filter((b) => b.paperCount > 0);
  if (finalBuckets.length === 0) {
    finalBuckets = targetBuckets;
  }

  return { buckets: finalBuckets, categorizedPapers };
}
