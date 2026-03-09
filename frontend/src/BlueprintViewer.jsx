import React, { useRef } from 'react';

export function BlueprintViewer({ layout, svg }) {
  const containerRef = useRef(null);

  const downloadSVG = () => {
    if (!svg) return;
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `floorplan-${layout.city.replace(/\s+/g, '-')}-${layout.total_area_sqft}sqft.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const printPDF = () => {
    if (!svg) return;
    const dataUrl = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svg)));
    const w = window.open('', '_blank');
    w.document.write(`
      <!DOCTYPE html>
      <html>
        <head><title>Floor Plan - ${layout.city}</title>
          <style>body{margin:0;display:flex;justify-content:center;align-items:center;min-height:100vh;background:#fff}.bp object{max-width:100%;height:auto;min-height:80vh}</style>
        </head>
        <body>
          <div class="bp"><object data="${dataUrl}" type="image/svg+xml"></object></div>
        </body>
      </html>
    `);
    w.document.close();
    w.focus();
    setTimeout(() => {
      w.print();
      w.close();
    }, 300);
  };

  const svgForDisplay = svg ? svg.replace(/<\?xml[^?]*\?>\s*/i, '').trim() : '';

  return (
    <section className="blueprint-viewer">
      <div className="viewer-actions">
        <button type="button" onClick={downloadSVG} className="btn-export">
          Export SVG
        </button>
        <button type="button" onClick={printPDF} className="btn-export">
          Print / Save as PDF
        </button>
      </div>
      <div className="blueprint-wrap" ref={containerRef}>
        {svgForDisplay ? (
          <div
            className="blueprint-svg-inline"
            dangerouslySetInnerHTML={{ __html: svgForDisplay }}
            aria-label="Floor plan blueprint"
          />
        ) : null}
      </div>
      {layout?.rooms?.length > 0 && (
        <details className="layout-details">
          <summary>Layout data (mm)</summary>
          <pre>{JSON.stringify({ building: layout.building, rooms: layout.rooms }, null, 2)}</pre>
        </details>
      )}
    </section>
  );
}
