/**
 * Bill of Materials (BOM) from form data only.
 * Uses total area, bedrooms, bathrooms, ceiling height, balconies.
 * Assumptions: single floor, standard brick size, 9" external / 4.5" internal walls.
 */

const SQFT_TO_SQM = 0.092903;
const FT_TO_M = 0.3048;

// Construction constants
const BRICKS_PER_SQM_9IN = 500;   // 9" wall (230 mm)
const BRICKS_PER_SQM_4_5IN = 300; // 4.5" wall (115 mm)
const CEMENT_BAGS_PER_SQM_BRICKWORK = 0.45;  // 1:6 mortar
const CEMENT_BAGS_PER_SQM_PLASTER = 0.18;     // both sides
const SAND_CUFT_PER_BAG_CEMENT = 4.5;        // 1:6 mortar/plaster
const STEEL_KG_PER_SQFT = 5;                 // RCC framed structure
const DOOR_AREA_SQM = 2.0;                   // deduct from wall
const WINDOW_AREA_SQM = 1.4;                 // deduct from wall
const CEMENT_BAGS_PER_CUM_CONCRETE = 7.5;    // M20 foundation/roof
const SAND_CUM_PER_CUM_CONCRETE = 0.42;      // M20
const AGGREGATE_CUM_PER_CUM_CONCRETE = 0.84;

/**
 * Estimate building footprint (m) from area. Aspect ratio 1.2.
 */
function footprintM(total_area_sqft) {
  const areaSqm = total_area_sqft * SQFT_TO_SQM;
  const w = Math.sqrt(areaSqm * 1.2);
  const h = Math.sqrt(areaSqm / 1.2);
  return { widthM: w, heightM: h, areaSqm };
}

/**
 * Estimate external perimeter (m) and internal partition length (m) from form data.
 */
function wallLengths(total_area_sqft, bedrooms, bathrooms, balconies) {
  const { widthM, heightM } = footprintM(total_area_sqft);
  const perimeterM = 2 * (widthM + heightM);
  const rooms = bedrooms + bathrooms + 2; // + living, kitchen
  const internalLengthM = Math.max(0, (rooms - 1) * (widthM + heightM) / 2);
  const balconyLengthM = balconies > 0 ? perimeterM * 0.25 * Math.min(balconies, 4) : 0;
  return { perimeterM, internalLengthM, balconyLengthM };
}

/**
 * Estimate door and window counts from room counts.
 */
function openingCounts(bedrooms, bathrooms, balconies) {
  const doors = bedrooms + bathrooms + 2 + Math.min(balconies, 2);
  const windows = Math.max(2, bedrooms + 1 + Math.min(balconies, 2));
  return { doors, windows };
}

/**
 * Calculate BOM from form data only.
 */
export function calculateBOM({ total_area_sqft, bedrooms, bathrooms, ceiling_height_ft, balconies = 0 }) {
  const areaSqft = Number(total_area_sqft) || 1200;
  const beds = Number(bedrooms) || 1;
  const baths = Number(bathrooms) || 1;
  const ceilingFt = Number(ceiling_height_ft) || 10;
  const balc = Math.max(0, Number(balconies) || 0);

  const ceilingM = ceilingFt * FT_TO_M;
  const { widthM, heightM, areaSqm } = footprintM(areaSqft);
  const { perimeterM, internalLengthM, balconyLengthM } = wallLengths(areaSqft, beds, baths, balc);
  const { doors, windows } = openingCounts(beds, baths, balc);

  const externalWallArea = (perimeterM + balconyLengthM) * ceilingM;
  const internalWallArea = internalLengthM * ceilingM;
  const openingAreaDeduct = doors * DOOR_AREA_SQM + windows * WINDOW_AREA_SQM;
  const netExternalWallArea = Math.max(0, externalWallArea - openingAreaDeduct * 0.5);
  const netInternalWallArea = Math.max(0, internalWallArea - openingAreaDeduct * 0.5);

  const bricks9 = netExternalWallArea * BRICKS_PER_SQM_9IN;
  const bricks4_5 = netInternalWallArea * BRICKS_PER_SQM_4_5IN;
  const bricks = Math.round(bricks9 + bricks4_5);

  const cementBrickwork = (netExternalWallArea + netInternalWallArea) * CEMENT_BAGS_PER_SQM_BRICKWORK;
  const cementPlaster = (externalWallArea + internalWallArea) * 2 * CEMENT_BAGS_PER_SQM_PLASTER;
  const concreteVolume = areaSqm * 0.15 + areaSqm * 0.1;
  const cementConcrete = concreteVolume * CEMENT_BAGS_PER_CUM_CONCRETE;
  const cementBags = Math.round(cementBrickwork + cementPlaster + cementConcrete);

  const sandMortarPlasterCft = (cementBrickwork + cementPlaster) * SAND_CUFT_PER_BAG_CEMENT;
  const sandConcreteCum = concreteVolume * SAND_CUM_PER_CUM_CONCRETE;
  const sandConcreteCft = sandConcreteCum * 35.315;
  const sandCft = Math.round(sandMortarPlasterCft + sandConcreteCft);

  const steelKg = Math.round(areaSqft * STEEL_KG_PER_SQFT);

  return {
    bricks,
    cement_bags: cementBags,
    sand_cft: sandCft,
    steel_kg: steelKg,
    doors,
    windows,
    assumptions: {
      ceiling_height_ft: ceilingFt,
      area_sqm: Math.round(areaSqm * 100) / 100,
      external_wall_area_sqm: Math.round(netExternalWallArea * 100) / 100,
      internal_wall_area_sqm: Math.round(netInternalWallArea * 100) / 100,
    },
  };
}
