const BIOMARKER_DEFS = {
  hb: {
    id: "hb",
    name: "Hemoglobin (Hb)",
    unit: "g/dL",
    minScale: 6,
    maxScale: 19,
    getRange: (gender) => (gender === "men" ? { low: 13.5, high: 17.5, urgentLow: 8.0 } : { low: 12.0, high: 15.5, urgentLow: 8.0 }),
    explainLow: "Hemoglobin carries oxygen in blood. Low Hb commonly indicates anemia—discuss iron/B12 evaluation with a clinician and pair iron-rich foods with Vitamin C.",
    explainHigh: "Slightly elevated hemoglobin can occur with dehydration or altitude—confirm hydration and review with your doctor.",
    explainNormal: "Hemoglobin is within the healthy reference window for oxygen transport."
  },
  sbp: {
    id: "sbp",
    name: "Blood Pressure (Systolic)",
    unit: "mmHg",
    minScale: 80,
    maxScale: 200,
    getRange: () => ({ low: 95, high: 129, urgentHigh: 160, urgentLow: 85 }),
    explainLow: "Low systolic pressure may cause dizziness or fatigue; hydrate safely and review medications with a clinician.",
    explainHigh: "Elevated BP increases cardiovascular strain. Check resting readings over 3 days, reduce excess salt, walk 30 mins daily, and share this log with a doctor.",
    explainNormal: "Systolic blood pressure is in a steady resting range."
  },
  fbs: {
    id: "fbs",
    name: "Fasting Blood Sugar (FBS)",
    unit: "mg/dL",
    minScale: 55,
    maxScale: 240,
    getRange: () => ({ low: 70, high: 99, urgentHigh: 200, urgentLow: 60 }),
    explainLow: "Low fasting sugar can cause shakiness; consult your clinician before altering meals or medications.",
    explainHigh: "Elevated fasting glucose (100–125 borderline; >=126 elevated) calls for confirmatory HbA1c testing, balanced fiber-rich meals, and physician review.",
    explainNormal: "Fasting blood glucose is within the typical baseline range."
  },
  tsh: {
    id: "tsh",
    name: "Thyroid (TSH)",
    unit: "mIU/L",
    minScale: 0.1,
    maxScale: 12,
    getRange: () => ({ low: 0.4, high: 4.5, urgentHigh: 10.0 }),
    explainLow: "Low TSH can suggest thyroid overactivity—share with your physician alongside Free T3/T4.",
    explainHigh: "Elevated TSH can indicate underactive thyroid (especially relevant in fatigue, irregular cycles, or weight shifts).",
    explainNormal: "Thyroid Stimulating Hormone (TSH) is inside the normal equilibrium range."
  },
  vitd: {
    id: "vitd",
    name: "Vitamin D (25-OH)",
    unit: "ng/mL",
    minScale: 5,
    maxScale: 80,
    getRange: () => ({ low: 20, high: 60 }),
    explainLow: "Low Vitamin D affects bone strength, immunity, and muscle energy. Safe morning sunlight & doctor-guided supplementation help restore levels.",
    explainHigh: "Excessively high Vitamin D should be reviewed with a doctor before taking additional supplements.",
    explainNormal: "Vitamin D stores look sufficient for bone & muscle support."
  }
};

function parseReportText(rawText = "") {
  const txt = String(rawText || "");
  const extracted = {};

  const hbMatch = txt.match(/(?:hb|hemoglobin)\s*[:=\-]?\s*(\d+(?:\.\d+)?)/i);
  if (hbMatch) extracted.hb = parseFloat(hbMatch[1]);

  const bpMatch = txt.match(/(?:bp|blood\s*pressure)\s*[:=\-]?\s*(\d{2,3})\s*(?:\/|\s*over\s*)\s*(\d{2,3})/i);
  if (bpMatch) {
    extracted.sbp = parseFloat(bpMatch[1]);
    extracted.dbp = parseFloat(bpMatch[2]);
  }

  const fbsMatch = txt.match(/(?:fbs|fasting\s*(?:blood\s*)?sugar|glucose)\s*[:=\-]?\s*(\d+(?:\.\d+)?)/i);
  if (fbsMatch) extracted.fbs = parseFloat(fbsMatch[1]);

  const tshMatch = txt.match(/tsh\s*[:=\-]?\s*(\d+(?:\.\d+)?)/i);
  if (tshMatch) extracted.tsh = parseFloat(tshMatch[1]);

  const vitdMatch = txt.match(/(?:vit(?:amin)?\s*d|25-oh)\s*[:=\-]?\s*(\d+(?:\.\d+)?)/i);
  if (vitdMatch) extracted.vitd = parseFloat(vitdMatch[1]);

  return extracted;
}

function analyzeLabReport({ gender = "women", reportText = "", values = {} }) {
  const normGender = gender === "men" ? "men" : "women";
  const parsedFromText = reportText ? parseReportText(reportText) : {};
  const merged = { ...parsedFromText, ...(values || {}) };

  const findings = [];
  let urgentCount = 0;
  let attentionCount = 0;
  const doctorQuestions = [];

  for (const key of Object.keys(BIOMARKER_DEFS)) {
    const rawVal = merged[key];
    if (rawVal === undefined || rawVal === null || rawVal === "" || Number.isNaN(Number(rawVal))) continue;
    const val = Number(rawVal);
    const def = BIOMARKER_DEFS[key];
    const range = def.getRange(normGender);

    let status = "optimal";
    let statusLabel = "In Range";
    let explanation = def.explainNormal;

    if ((range.urgentLow !== undefined && val <= range.urgentLow) || (range.urgentHigh !== undefined && val >= range.urgentHigh)) {
      status = "urgent";
      statusLabel = "Urgent Doctor Review";
      explanation = val < range.low ? def.explainLow : def.explainHigh;
      urgentCount += 1;
      doctorQuestions.push(`My ${def.name} is ${val} ${def.unit} (${statusLabel}). What immediate steps or repeat test do you advise?`);
    } else if (val < range.low) {
      status = "attention";
      statusLabel = "Below Reference";
      explanation = def.explainLow;
      attentionCount += 1;
      doctorQuestions.push(`My ${def.name} came back at ${val} ${def.unit} (below ${range.low}). Should we check root causes or nutrition?`);
    } else if (val > range.high) {
      status = "attention";
      statusLabel = "Above Reference";
      explanation = def.explainHigh;
      attentionCount += 1;
      doctorQuestions.push(`My ${def.name} measured ${val} ${def.unit} (above ${range.high}). Do I need confirmatory testing or lifestyle changes?`);
    }

    const ratio = Math.max(0, Math.min(100, Math.round(((val - def.minScale) / (def.maxScale - def.minScale)) * 100)));
    findings.push({
      id: def.id,
      name: def.name,
      value: val,
      unit: def.unit,
      referenceRange: `${range.low}–${range.high} ${def.unit}`,
      status,
      statusLabel,
      positionPct: ratio,
      explanation
    });
  }

  if (doctorQuestions.length === 0 && findings.length > 0) {
    doctorQuestions.push("All entered markers appear within typical ranges—when is my next routine preventive follow-up recommended?");
  }

  const overallTriage =
    urgentCount > 0
      ? "urgent_review"
      : attentionCount > 0
      ? "clinic_followup"
      : findings.length > 0
      ? "balanced"
      : "no_data";

  return {
    gender: normGender,
    overallTriage,
    markersAnalyzed: findings.length,
    findings,
    doctorQuestions,
    disclaimer:
      "Educational Biomarker Translator: Compares values against standard public adult intervals—only a qualified physician can interpret lab reports clinically."
  };
}

module.exports = {
  analyzeLabReport,
  parseReportText
};
