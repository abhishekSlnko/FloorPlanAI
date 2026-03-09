import express from 'express';
import { generateLayout } from '../services/layoutGenerator.js';
import { generateBlueprintSVG } from '../services/svgGenerator.js';
import { calculateBOM } from '../services/bomService.js';

const router = express.Router();

/**
 * POST /api/generate-floorplan
 * Body: { bedrooms, bathrooms, total_area_sqft, city }
 * Returns: { layout, svg, success }
 */
router.post('/generate-floorplan', (req, res) => {
  console.log('generate-floorplan request received');
  try {
    const { bedrooms = 2, bathrooms = 1, total_area_sqft = 1200, city = 'Mumbai' } = req.body;

    if (!total_area_sqft || total_area_sqft <= 0) {
      return res.status(400).json({
        success: false,
        error: 'total_area_sqft is required and must be positive',
      });
    }

    const layout = generateLayout({
      bedrooms: Number(bedrooms),
      bathrooms: Number(bathrooms),
      total_area_sqft: Number(total_area_sqft),
      city: String(city),
    });

    const svg = generateBlueprintSVG(layout);

    res.json({
      success: true,
      layout,
      svg,
    });
  } catch (err) {
    console.error('generate-floorplan error:', err);
    res.status(500).json({
      success: false,
      error: err.message || 'Failed to generate floor plan',
    });
  }
});

/**
 * POST /api/calculate-bom
 * Body: { total_area_sqft, bedrooms, bathrooms, ceiling_height_ft, balconies }
 * Returns: { success, bom: { bricks, cement_bags, sand_cft, steel_kg, doors, windows } }
 */
router.post('/calculate-bom', (req, res) => {
  console.log('calculate-bom request received');
  try {
    const {
      total_area_sqft,
      bedrooms,
      bathrooms,
      ceiling_height_ft,
      balconies = 0,
    } = req.body;

    if (!total_area_sqft || total_area_sqft <= 0) {
      return res.status(400).json({
        success: false,
        error: 'total_area_sqft is required and must be positive',
      });
    }

    const bom = calculateBOM({
      total_area_sqft: Number(total_area_sqft),
      bedrooms: Number(bedrooms) || 1,
      bathrooms: Number(bathrooms) || 1,
      ceiling_height_ft: Number(ceiling_height_ft) || 10,
      balconies: Number(balconies) || 0,
    });

    res.json({ success: true, bom });
  } catch (err) {
    console.error('calculate-bom error:', err);
    res.status(500).json({
      success: false,
      error: err.message || 'Failed to calculate BOM',
    });
  }
});

export default router;
