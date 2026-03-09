import React, { useState } from 'react';
import { FloorplanForm } from './FloorplanForm';
import { BlueprintViewer } from './BlueprintViewer';

export default function App() {
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [bomResult, setBomResult] = useState(null);
  const [bomLoading, setBomLoading] = useState(false);
  const [bomError, setBomError] = useState(null);

  const handleGenerate = async (input) => {
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch('/api/generate-floorplan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bedrooms: input.bedrooms,
          bathrooms: input.bathrooms,
          total_area_sqft: input.total_area_sqft,
          city: input.city,
        }),
      });
      const contentType = res.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
        const text = await res.text();
        if (text.startsWith('<!') || text.startsWith('<')) {
          throw new Error('Backend not reachable. Start the API server (e.g. npm run backend).');
        }
        throw new Error(res.statusText || 'Server returned non-JSON response');
      }
      const data = await res.json();
      if (!data.success) throw new Error(data.error || 'Generation failed');
      setResult({ layout: data.layout, svg: data.svg });
    } catch (e) {
      setError(e.message || 'Failed to generate floor plan');
    } finally {
      setLoading(false);
    }
  };

  const handleCalculateBom = async (input) => {
    setBomLoading(true);
    setBomError(null);
    setBomResult(null);
    try {
      const res = await fetch('/api/calculate-bom', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          total_area_sqft: input.total_area_sqft,
          bedrooms: input.bedrooms,
          bathrooms: input.bathrooms,
          ceiling_height_ft: input.ceiling_height_ft,
          balconies: input.balconies,
        }),
      });
      const contentType = res.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
        const text = await res.text();
        if (text.startsWith('<!') || text.startsWith('<')) {
          throw new Error('Backend not reachable. Start the API server (e.g. npm run backend in the backend folder).');
        }
        throw new Error(res.statusText || 'Server returned non-JSON response');
      }
      const data = await res.json();
      if (!data.success) throw new Error(data.error || 'BOM calculation failed');
      setBomResult(data.bom);
    } catch (e) {
      setBomError(e.message || 'Failed to calculate BOM');
    } finally {
      setBomLoading(false);
    }
  };

  return (
    <div className="app">
      <header className="app-header">
        <h1>Floor Plan Blueprint Generator</h1>
        <p>Deterministic CAD-style 2D floor plans and Bill of Materials</p>
      </header>
      <main className="app-main">
        <FloorplanForm
          onSubmit={handleGenerate}
          onCalculateBom={handleCalculateBom}
          disabled={loading}
          bomLoading={bomLoading}
        />
        {loading && <p className="status loading">Generating blueprint…</p>}
        {error && <p className="status error">{error}</p>}
        {bomLoading && <p className="status loading">Calculating BOM…</p>}
        {bomError && <p className="status error">{bomError}</p>}
        {bomResult && (
          <section className="bom-panel">
            <h2>Bill of Materials (BOM)</h2>
            <p className="bom-note">Estimated bare minimum from form data. For reference only.</p>
            <table className="bom-table">
              <thead>
                <tr>
                  <th>Item</th>
                  <th>Quantity</th>
                  <th>Unit</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>Bricks</td>
                  <td>{bomResult.bricks.toLocaleString()}</td>
                  <td>nos</td>
                </tr>
                <tr>
                  <td>Cement</td>
                  <td>{bomResult.cement_bags.toLocaleString()}</td>
                  <td>bags</td>
                </tr>
                <tr>
                  <td>Sand</td>
                  <td>{bomResult.sand_cft.toLocaleString()}</td>
                  <td>cft</td>
                </tr>
                <tr>
                  <td>Steel</td>
                  <td>{bomResult.steel_kg.toLocaleString()}</td>
                  <td>kg</td>
                </tr>
                <tr>
                  <td>Doors</td>
                  <td>{bomResult.doors}</td>
                  <td>count</td>
                </tr>
                <tr>
                  <td>Windows</td>
                  <td>{bomResult.windows}</td>
                  <td>count</td>
                </tr>
              </tbody>
            </table>
            {bomResult.assumptions && (
              <details className="bom-assumptions">
                <summary>Assumptions</summary>
                <ul>
                  <li>Ceiling height: {bomResult.assumptions.ceiling_height_ft} ft</li>
                  <li>Area: {bomResult.assumptions.area_sqm} sq m</li>
                  <li>External wall area: {bomResult.assumptions.external_wall_area_sqm} sq m</li>
                  <li>Internal wall area: {bomResult.assumptions.internal_wall_area_sqm} sq m</li>
                </ul>
              </details>
            )}
          </section>
        )}
        {result && <BlueprintViewer layout={result.layout} svg={result.svg} />}
      </main>
    </div>
  );
}
