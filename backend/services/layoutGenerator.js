/**
 * Deterministic layout generation from form input.
 * Converts area to mm dimensions and allocates rooms by fixed percentages.
 */

const SQFT_TO_SQMM = 92903.04;
const DEFAULT_ASPECT_RATIO = 1.2; // width / height
const ROUND_TO = 100; // round dimensions to nearest 100mm

/**
 * Round to nearest ROUND_TO for clean dimensions
 */
function roundDim(v) {
  return Math.round(v / ROUND_TO) * ROUND_TO;
}

/**
 * Compute building outer dimensions in mm from total_area_sqft
 */
function buildingDimensions(total_area_sqft) {
  const areaSqmm = total_area_sqft * SQFT_TO_SQMM;
  const height = Math.sqrt(areaSqmm / DEFAULT_ASPECT_RATIO);
  const width = Math.sqrt(areaSqmm * DEFAULT_ASPECT_RATIO);
  return {
    width: Math.max(roundDim(width), 6000),
    height: Math.max(roundDim(height), 6000),
  };
}

/**
 * Room allocation percentages (must sum to 1)
 * Bedrooms share 40% total; bathroom 10%; kitchen 15%; living 30%; utility 5%
 */
function getRoomPercentages(bedrooms, bathrooms) {
  const bedroomTotal = 0.4;
  const living = 0.3;
  const kitchen = 0.15;
  const bathroom = 0.1;
  const utility = 0.05;

  const bedroomEach = bedrooms > 0 ? bedroomTotal / bedrooms : 0;
  const bathroomEach = bathrooms > 0 ? bathroom / bathrooms : 0;

  return {
    living,
    kitchen,
    utility,
    bedroomEach,
    bathroomEach,
    bedroomCount: bedrooms,
    bathroomCount: bathrooms,
  };
}

/**
 * Generate deterministic room layout.
 * Layout: top = bedrooms (row), middle = living, bottom = kitchen + bathroom(s) + utility
 */
export function generateLayout({ bedrooms, bathrooms, total_area_sqft, city }) {
  const { width: W, height: H } = buildingDimensions(total_area_sqft);
  const p = getRoomPercentages(bedrooms, bathrooms);

  const rooms = [];
  let y = 0;

  // ---- Top: Bedrooms (40% height total) ----
  const bedRowHeight = p.bedroomCount > 0 ? roundDim(H * p.bedroomEach * p.bedroomCount) : 0;
  let bx = 0;
  for (let i = 0; i < p.bedroomCount; i++) {
    const roomW = i === p.bedroomCount - 1 ? W - bx : roundDim(W / p.bedroomCount);
    rooms.push({
      name: p.bedroomCount === 1 ? 'bedroom' : `bedroom_${i + 1}`,
      label: p.bedroomCount === 1 ? 'BEDROOM' : `BEDROOM ${i + 1}`,
      x: bx,
      y: 0,
      width: roomW,
      height: bedRowHeight,
    });
    bx += roomW;
  }
  y += bedRowHeight;

  // ---- Middle: Living ----
  const livingHeight = roundDim(H * p.living);
  rooms.push({
    name: 'living_room',
    label: 'LIVING / DINING',
    x: 0,
    y,
    width: W,
    height: livingHeight,
  });
  y += livingHeight;

  // ---- Bottom: Kitchen, Bathroom(s), Utility ----
  const bottomHeight = H - y;
  const bottomCount = 2 + p.bathroomCount; // kitchen + bathrooms + utility
  const partWidth = W / bottomCount;
  let x = 0;

  rooms.push({
    name: 'kitchen',
    label: 'KITCHEN',
    x: 0,
    y,
    width: roundDim(partWidth),
    height: bottomHeight,
  });
  x += roundDim(partWidth);

  for (let i = 0; i < p.bathroomCount; i++) {
    const bw = roundDim(partWidth);
    rooms.push({
      name: `bathroom_${i + 1}`,
      label: i === 0 && p.bathroomCount === 1 ? 'BATHROOM' : `BATHROOM ${i + 1}`,
      x,
      y,
      width: bw,
      height: bottomHeight,
    });
    x += bw;
  }

  rooms.push({
    name: 'utility',
    label: 'UTILITY',
    x,
    y,
    width: W - x,
    height: bottomHeight,
  });

  return {
    city,
    total_area_sqft,
    bedrooms,
    bathrooms,
    building: { width: W, height: H },
    rooms,
  };
}
