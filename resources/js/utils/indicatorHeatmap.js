import axios from 'axios';

// Shared helpers for the Indicator Frequency by Rank heat map and the
// Most Common Indicators bar chart. Both read edvise-api's
// GET /institutions/{inst_id}/inference/feature-heatmap/{job_run_id}.

export const DEFAULT_FILTERS = { minScore: 0, maxScore: 1, topN: 10 };

export const SCORE_OPTIONS = Array.from({ length: 11 }, (_, i) => i / 10);

export const TOP_N_OPTIONS = [3, 5, 10];

export const SORT_OPTIONS = [
  { value: 'most', label: 'Most to Least Common' },
  { value: 'least', label: 'Least to Most Common' },
  { value: 'az', label: 'Alphabetical (A–Z)' },
];

export async function fetchFeatureHeatmap(instId, runId, filters) {
  const { minScore, maxScore, topN } = { ...DEFAULT_FILTERS, ...filters };
  const response = await axios.get(
    `/institutions/${instId}/inference/feature-heatmap/${runId}`,
    { params: { min_score: minScore, max_score: maxScore, top_n: topN } },
  );
  return response.data;
}

export function sortRows(rows, sort) {
  const sorted = [...rows];
  if (sort === 'least') {
    sorted.sort((a, b) => a.total_count - b.total_count);
  } else if (sort === 'az') {
    sorted.sort((a, b) => a.indicator.localeCompare(b.indicator));
  } else {
    sorted.sort((a, b) => b.total_count - a.total_count);
  }
  return sorted;
}

// Linear teal scale from light to dark; text flips to white on dark cells.
const LIGHT = [214, 235, 238];
const DARK = [30, 138, 150];

export function heatCellStyle(value, max) {
  if (value === null || value === undefined) {
    return { backgroundColor: 'transparent', color: '#4F4F4F' };
  }
  if (value === 0 || !max) {
    return { backgroundColor: '#F3F4F6', color: '#9CA3AF' };
  }
  const t = Math.min(value / max, 1);
  const rgb = LIGHT.map((c, i) => Math.round(c + (DARK[i] - c) * t));
  return {
    backgroundColor: `rgb(${rgb.join(',')})`,
    color: t > 0.6 ? '#FFFFFF' : '#1F2937',
  };
}
