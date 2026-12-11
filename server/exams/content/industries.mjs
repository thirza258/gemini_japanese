import { OFFICIAL_SOURCES } from "./blueprints.mjs";

const DEFAULT_LANGUAGE =
  "JFT-Basic (A2) or JLPT N4 or higher, plus the field skills test";
const DEFAULT_LANGUAGE_NOTE =
  "Some employers require a higher level. Verify the current requirement for the specific field and route with the official SSW portal.";

function industry(
  id,
  name,
  nameJa,
  description,
  competencies,
  overrides = {},
) {
  return {
    id,
    name,
    nameJa,
    description,
    type1: true,
    type2: true,
    type2Note:
      "Type 2 availability and the required skills examination depend on the field and current official rules.",
    languageRequirement: DEFAULT_LANGUAGE,
    languageNote: DEFAULT_LANGUAGE_NOTE,
    recommendedJlptLevel: "N4",
    examReference: OFFICIAL_SOURCES.sswExams,
    status: "active",
    competencies,
    ...overrides,
  };
}

export const SSW_INDUSTRIES = [
  industry(
    "nursing-care",
    "Nursing Care",
    "介護",
    "Care procedures, communication, safety, assistance, elderly care and workplace terminology.",
    [
      {
        id: "care-basics",
        name: "Care fundamentals",
        topics: ["care-technique", "mobility-support", "meal-assistance"],
      },
      {
        id: "care-safety",
        name: "Safety and dignity",
        topics: ["infection-control", "fall-prevention", "privacy"],
      },
      {
        id: "care-communication",
        name: "Communication",
        topics: ["respectful-language", "handover", "family-contact"],
      },
    ],
  ),
  industry(
    "food-service",
    "Food Service",
    "外食業",
    "Food preparation, hygiene, customer service, restaurant operations and safety.",
    [
      {
        id: "food-hygiene",
        name: "Food hygiene",
        topics: ["temperature-control", "cross-contamination", "hand-washing"],
      },
      {
        id: "restaurant-service",
        name: "Restaurant service",
        topics: ["ordering", "serving", "customer-greeting"],
      },
      {
        id: "kitchen-operations",
        name: "Kitchen operations",
        topics: ["preparation", "cleaning", "waste-handling"],
      },
    ],
  ),
  industry(
    "food-manufacturing",
    "Food and Beverage Manufacturing",
    "飲食料品製造業",
    "Production processes, sanitation, quality control and workplace safety.",
    [
      {
        id: "food-production",
        name: "Production process",
        topics: ["ingredient-handling", "packaging", "labelling"],
      },
      {
        id: "food-quality",
        name: "Quality control",
        topics: ["inspection", "temperature-log", "allergen-control"],
      },
      {
        id: "food-safety",
        name: "Sanitation and safety",
        topics: ["cleaning", "protective-clothing", "foreign-object-prevention"],
      },
    ],
  ),
  industry(
    "industrial-manufacturing",
    "Industrial Product Manufacturing",
    "素形材・産業機械・電気電子情報関連製造業",
    "Manufacturing processes, machine operation, inspection and industrial safety.",
    [
      {
        id: "production-line",
        name: "Production line",
        topics: ["assembly", "machine-operation", "work-instructions"],
      },
      {
        id: "quality-inspection",
        name: "Quality inspection",
        topics: ["measurement", "defect-detection", "reporting"],
      },
      {
        id: "factory-safety",
        name: "Factory safety",
        topics: ["lockout", "protective-equipment", "5s"],
      },
    ],
  ),
  industry(
    "construction",
    "Construction",
    "建設",
    "Construction methods, tools, measurements, workplace instructions and safety.",
    [
      {
        id: "construction-work",
        name: "Construction work",
        topics: ["scaffolding", "concrete", "measurement"],
      },
      {
        id: "construction-tools",
        name: "Tools and equipment",
        topics: ["hand-tools", "power-tools", "inspection"],
      },
      {
        id: "construction-safety",
        name: "Site safety",
        topics: ["fall-protection", "signage", "emergency-response"],
      },
    ],
  ),
  industry(
    "agriculture",
    "Agriculture",
    "農業",
    "Crop cultivation, livestock management, machinery and agricultural safety.",
    [
      {
        id: "crop-work",
        name: "Crop cultivation",
        topics: ["planting", "irrigation", "harvesting"],
      },
      {
        id: "farm-machinery",
        name: "Farm machinery",
        topics: ["tractor-safety", "maintenance", "fuel-handling"],
      },
      {
        id: "livestock",
        name: "Livestock management",
        topics: ["feeding", "animal-health", "biosecurity"],
      },
    ],
  ),
  industry(
    "accommodation",
    "Accommodation",
    "宿泊",
    "Hotel operations, reservations, housekeeping, guest relations and keigo.",
    [
      {
        id: "front-desk",
        name: "Front desk",
        topics: ["check-in", "reservations", "guest-requests"],
      },
      {
        id: "housekeeping",
        name: "Housekeeping",
        topics: ["room-cleaning", "linen", "lost-property"],
      },
      {
        id: "guest-service",
        name: "Guest service",
        topics: ["keigo", "complaints", "safety"],
      },
    ],
  ),
  industry(
    "building-cleaning",
    "Building Cleaning",
    "ビルクリーニング",
    "Cleaning methods, equipment, chemical safety and inspection procedures.",
    [
      {
        id: "cleaning-methods",
        name: "Cleaning methods",
        topics: ["floor-care", "glass-cleaning", "restroom"],
      },
      {
        id: "cleaning-equipment",
        name: "Equipment",
        topics: ["machines", "chemicals", "storage"],
      },
      {
        id: "cleaning-safety",
        name: "Safety and inspection",
        topics: ["wet-floor-signs", "chemical-safety", "inspection"],
      },
    ],
  ),
  industry(
    "shipbuilding",
    "Shipbuilding and Ship Machinery",
    "造船・舶用工業",
    "Ship construction, machinery, welding, painting and shipyard safety.",
    [
      {
        id: "ship-hull",
        name: "Hull work",
        topics: ["welding", "plating", "painting"],
      },
      {
        id: "ship-machinery",
        name: "Ship machinery",
        topics: ["engine-parts", "piping", "maintenance"],
      },
      {
        id: "shipyard-safety",
        name: "Shipyard safety",
        topics: ["working-at-height", "confined-space", "hot-work"],
      },
    ],
  ),
  industry(
    "automobile-repair",
    "Automobile Repair and Maintenance",
    "自動車整備",
    "Vehicle inspection, maintenance, tools, customer communication and workshop safety.",
    [
      {
        id: "vehicle-maintenance",
        name: "Vehicle maintenance",
        topics: ["engine", "brakes", "tyres"],
      },
      {
        id: "inspection",
        name: "Inspection",
        topics: ["vehicle-inspection", "diagnostics", "service-record"],
      },
      {
        id: "workshop-safety",
        name: "Workshop safety",
        topics: ["lift-safety", "exhaust", "tool-safety"],
      },
    ],
  ),
  industry(
    "automobile-transportation",
    "Automobile Transportation",
    "自動車運送業",
    "Driving, passenger service, vehicle checks and transport safety for taxi, bus and truck operations.",
    [
      {
        id: "driving-safety",
        name: "Driving safety",
        topics: ["pre-departure-check", "defensive-driving", "hours-of-work"],
      },
      {
        id: "customer-service",
        name: "Passenger service",
        topics: ["greeting", "route-guidance", "accessibility"],
      },
      {
        id: "transport-operations",
        name: "Transport operations",
        topics: ["route-planning", "incident-response", "vehicle-cleaning"],
      },
    ],
    {
      languageRequirement:
        "JLPT N3 or higher for taxi and bus driving; confirm the exact route requirement",
      languageNote:
        "Official guidance lists a higher Japanese requirement for automobile transportation (taxi/bus drivers) than the general SSW N4/JFT-Basic route. Requirements can differ by vehicle class and operator.",
      recommendedJlptLevel: "N3",
      type2: false,
      type2Note:
        "Type 2 availability for this field is limited. Check the current official SSW field list before advising a candidate.",
    },
  ),
  industry(
    "railway",
    "Railway",
    "鉄道",
    "Railway operations, station service, track and rolling-stock safety.",
    [
      {
        id: "railway-operations",
        name: "Railway operations",
        topics: ["station-work", "timetable", "passenger-safety"],
      },
      {
        id: "railway-maintenance",
        name: "Maintenance",
        topics: ["track-inspection", "rolling-stock", "signals"],
      },
      {
        id: "railway-safety",
        name: "Safety",
        topics: ["emergency-procedure", "platform-safety", "radio-communication"],
      },
    ],
    {
      languageRequirement:
        "JLPT N3 or higher for railway train-operation work; confirm the exact role requirement",
      languageNote:
        "Official guidance lists a higher Japanese requirement for railway train-operation work. Station and maintenance roles may have different requirements.",
      recommendedJlptLevel: "N3",
      type2: false,
      type2Note:
        "Type 2 availability for this field is limited. Check the current official SSW field list before advising a candidate.",
    },
  ),
  industry(
    "forestry",
    "Forestry",
    "林業",
    "Forest work, chainsaw operation, logging, replanting and forestry safety.",
    [
      {
        id: "forest-work",
        name: "Forest work",
        topics: ["planting", "thinning", "logging"],
      },
      {
        id: "forestry-tools",
        name: "Tools and machinery",
        topics: ["chainsaw", "harvester", "maintenance"],
      },
      {
        id: "forestry-safety",
        name: "Forest safety",
        topics: ["tree-felling", "protective-gear", "emergency"],
      },
    ],
    {
      type2: false,
      type2Note:
        "Type 2 availability for this field is limited. Check the current official SSW field list before advising a candidate.",
    },
  ),
  industry(
    "wood-industry",
    "Wood Industry",
    "木材産業",
    "Sawmill operations, wood processing, machinery and dust safety.",
    [
      {
        id: "wood-processing",
        name: "Wood processing",
        topics: ["sawing", "drying", "grading"],
      },
      {
        id: "wood-machinery",
        name: "Machinery",
        topics: ["saw-safety", "dust-collection", "maintenance"],
      },
      {
        id: "wood-safety",
        name: "Safety",
        topics: ["dust-explosion", "noise", "protective-equipment"],
      },
    ],
    {
      type2: false,
      type2Note:
        "Type 2 availability for this field is limited. Check the current official SSW field list before advising a candidate.",
    },
  ),
  industry(
    "aviation",
    "Aviation",
    "航空",
    "Ground handling, cabin cleaning, cargo and airport safety.",
    [
      {
        id: "ground-handling",
        name: "Ground handling",
        topics: ["baggage", "ramp-safety", "aircraft-cleaning"],
      },
      {
        id: "airport-service",
        name: "Airport service",
        topics: ["passenger-guidance", "security", "accessibility"],
      },
      {
        id: "aviation-safety",
        name: "Safety",
        topics: ["foreign-object-debris", "vehicle-operation", "emergency"],
      },
    ],
  ),
  industry(
    "fishery",
    "Fishery",
    "漁業",
    "Fishing operations, catch handling, vessel safety and seafood quality.",
    [
      {
        id: "fishing-work",
        name: "Fishing work",
        topics: ["nets", "catch-handling", "deck-work"],
      },
      {
        id: "seafood-quality",
        name: "Seafood quality",
        topics: ["icing", "temperature", "hygiene"],
      },
      {
        id: "vessel-safety",
        name: "Vessel safety",
        topics: ["life-jacket", "weather", "emergency"],
      },
    ],
  ),
];

export const DEFAULT_SSW_INDUSTRY = "food-service";