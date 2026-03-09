# Floor Plan Blueprint Generator

Generates deterministic, CAD-style 2D floor plan blueprints from area and room counts. No AI image generation—pure SVG from layout rules.

## Stack

- **Frontend:** React (Vite)
- **Backend:** Node.js (Express)
- **Rendering:** SVG only (vector graphics)

## Project structure

```
Graham/
├── backend/
│   ├── server.js              # Express app
│   ├── routes/
│   │   └── floorplan.js        # POST /api/generate-floorplan
│   └── services/
│       ├── layoutGenerator.js # Deterministic room layout (mm)
│       └── svgGenerator.js    # CAD-style SVG blueprint
├── frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── FloorplanForm.jsx
│   │   ├── BlueprintViewer.jsx
│   │   └── ...
│   └── vite.config.js         # Proxies /api to backend
├── package.json
└── README.md
```

## Run

```bash
# Install all
npm run install:all

# Backend only (port 3001)
npm run backend

# Frontend only (port 5173, proxies API to 3001)
npm run frontend

# Both
npm run dev
```

Then open http://localhost:5173, fill the form, and click **Generate floor plan**.

## API

**POST** `/api/generate-floorplan`

Request body (JSON):

```json
{
  "bedrooms": 2,
  "bathrooms": 1,
  "total_area_sqft": 1200,
  "city": "Mumbai"
}
```

Response:

```json
{
  "success": true,
  "layout": {
    "city": "Mumbai",
    "total_area_sqft": 1200,
    "bedrooms": 2,
    "bathrooms": 1,
    "building": { "width": 11600, "height": 9600 },
    "rooms": [
      { "name": "bedroom_1", "label": "BEDROOM 1", "x": 0, "y": 0, "width": 5800, "height": 3800 },
      ...
    ]
  },
  "svg": "<?xml version=\"1.0\"...<svg>...</svg>"
}
```

## Layout rules

- Building: rectangle in mm from `total_area_sqft` (aspect ratio 1.2).
- Room share: Living 30%, Bedrooms 40% total, Kitchen 15%, Bathroom 10%, Utility 5%.
- Rooms arranged: top = bedrooms, middle = living, bottom = kitchen + bathroom(s) + utility.

## Blueprint contents

- Outer building boundary (thick stroke)
- Internal walls
- Room labels (BEDROOM, KITCHEN, LIVING, BATHROOM, UTILITY)
- Door symbols (arc opening) on internal walls
- Window symbols on external walls
- Dimension lines in mm
- Title block (project name, location, scale 1:100)
- Legend (door, window, wall)

## Export

- **Export SVG:** downloads the blueprint as an `.svg` file.
- **Print / Save as PDF:** opens print dialog; choose “Save as PDF” to export PDF.
