import React, { useState } from 'react';

const defaultValues = {
  bedrooms: 2,
  bathrooms: 1,
  total_area_sqft: 1200,
  city: 'Mumbai',
  ceiling_height_ft: 10,
  balconies: 0,
};

export function FloorplanForm({ onSubmit, onCalculateBom, disabled, bomLoading }) {
  const [form, setForm] = useState(defaultValues);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: name === 'city' ? value : Number(value) || 0,
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit(form);
  };

  const handleBomClick = (e) => {
    e.preventDefault();
    onCalculateBom(form);
  };

  return (
    <form className="floorplan-form" onSubmit={handleSubmit}>
      <div className="form-row">
        <label>
          Total area (sq ft)
          <input
            type="number"
            name="total_area_sqft"
            value={form.total_area_sqft}
            onChange={handleChange}
            min={400}
            max={10000}
            step={50}
            required
          />
        </label>
        <label>
          Bedrooms
          <input
            type="number"
            name="bedrooms"
            value={form.bedrooms}
            onChange={handleChange}
            min={1}
            max={5}
          />
        </label>
        <label>
          Bathrooms
          <input
            type="number"
            name="bathrooms"
            value={form.bathrooms}
            onChange={handleChange}
            min={1}
            max={4}
          />
        </label>
        <label>
          Ceiling height (ft)
          <input
            type="number"
            name="ceiling_height_ft"
            value={form.ceiling_height_ft}
            onChange={handleChange}
            min={8}
            max={14}
            step={1}
          />
        </label>
        <label>
          Balconies
          <input
            type="number"
            name="balconies"
            value={form.balconies}
            onChange={handleChange}
            min={0}
            max={4}
          />
        </label>
        <label>
          City
          <input
            type="text"
            name="city"
            value={form.city}
            onChange={handleChange}
            placeholder="e.g. Mumbai"
          />
        </label>
      </div>
      <div className="form-actions">
        <button type="submit" disabled={disabled} className="btn-generate">
          Generate floor plan
        </button>
        <button
          type="button"
          onClick={handleBomClick}
          disabled={disabled || bomLoading}
          className="btn-bom"
        >
          {bomLoading ? 'Calculating…' : 'Calculate BOM'}
        </button>
      </div>
    </form>
  );
}
