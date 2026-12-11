import React, { useEffect, useMemo, useState } from 'react';
import PropTypes from 'prop-types';
import H2 from '@/Components/H2';
import {
  DEFAULT_FILTERS,
  SCORE_OPTIONS,
  SORT_OPTIONS,
  TOP_N_OPTIONS,
  fetchFeatureHeatmap,
  sortRows,
} from '@/utils/indicatorHeatmap';

// Global select styles (app.css) set width: 100%; keep these inline.
const selectClass = 'w-auto! h-10 pr-10! text-sm';

export default function MostCommonIndicators({ instId, runId }) {
  // Draft filters change with the dropdowns; applied filters drive the fetch.
  const [draft, setDraft] = useState(DEFAULT_FILTERS);
  const [applied, setApplied] = useState(DEFAULT_FILTERS);
  const [sort, setSort] = useState('most');
  const [data, setData] = useState(null);
  const [status, setStatus] = useState('loading');

  useEffect(() => {
    if (!instId || !runId) return;
    let cancelled = false;
    setStatus('loading');
    fetchFeatureHeatmap(instId, runId, applied)
      .then(payload => {
        if (cancelled) return;
        setData(payload);
        setStatus('ready');
      })
      .catch(error => {
        if (cancelled) return;
        console.error('Error fetching most common indicators:', error);
        setStatus('error');
      });
    return () => {
      cancelled = true;
    };
  }, [instId, runId, applied]);

  const rows = useMemo(() => sortRows(data?.rows ?? [], sort), [data, sort]);
  const maxTotal = Math.max(0, ...rows.map(row => row.total_count));
  const invalidRange = draft.minScore > draft.maxScore;

  const setDraftField = (field, value) =>
    setDraft(prev => ({ ...prev, [field]: Number(value) }));

  return (
    <div className="rounded-3xl bg-white p-8 shadow">
      <H2 className="pb-2">Most Common Indicators</H2>
      <p className="mb-6 text-sm text-[#4F4F4F]">
        See which indicators appear most often among students&apos; top
        contributors.
      </p>

      <div className="mb-6 flex flex-wrap items-center gap-3">
        <span className="text-base whitespace-nowrap text-black">
          Filter By
        </span>
        <select
          aria-label="Min Support Score"
          className={selectClass}
          value={draft.minScore}
          onChange={e => setDraftField('minScore', e.target.value)}
        >
          {SCORE_OPTIONS.map(score => (
            <option key={score} value={score}>
              Min Support Score: {score.toFixed(1)}
            </option>
          ))}
        </select>
        <select
          aria-label="Max Support Score"
          className={selectClass}
          value={draft.maxScore}
          onChange={e => setDraftField('maxScore', e.target.value)}
        >
          {SCORE_OPTIONS.map(score => (
            <option key={score} value={score}>
              Max Support Score: {score.toFixed(1)}
            </option>
          ))}
        </select>
        <select
          aria-label="Number of indicators"
          className={selectClass}
          value={draft.topN}
          onChange={e => setDraftField('topN', e.target.value)}
        >
          {TOP_N_OPTIONS.map(n => (
            <option key={n} value={n}>
              Top {n} Features
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => setApplied(draft)}
          disabled={invalidRange}
          className={`rounded-full px-5 py-2 text-base text-black shadow ${
            invalidRange
              ? 'cursor-not-allowed bg-gray-300'
              : 'bg-[#f79222] hover:bg-[#e67c00]'
          }`}
        >
          Apply Filters
        </button>
        <div className="ml-auto flex items-center gap-3">
          <span className="text-base whitespace-nowrap text-black">
            Sort By
          </span>
          <select
            aria-label="Sort By"
            className={selectClass}
            value={sort}
            onChange={e => setSort(e.target.value)}
          >
            {SORT_OPTIONS.map(option => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>
      {invalidRange && (
        <div className="-mt-4 mb-4 text-sm text-red-700">
          Min support score can&apos;t be higher than max support score.
        </div>
      )}

      {status === 'loading' && (
        <div className="py-12 text-center text-sm text-[#767676]">
          Loading indicators...
        </div>
      )}
      {status === 'error' && (
        <div className="py-12 text-center text-sm text-[#767676]">
          Indicators aren&apos;t available for this run.
        </div>
      )}
      {status === 'ready' && rows.length === 0 && (
        <div className="py-12 text-center text-sm text-[#767676]">
          No students fall in this support score range.
        </div>
      )}
      {status === 'ready' && rows.length > 0 && (
        <table className="w-full border border-[#E5E7EB] text-left">
          <tbody>
            {rows.map(row => (
              <tr key={row.indicator} className="border-b border-[#E5E7EB]">
                <th
                  scope="row"
                  className="w-1/3 border-r border-[#E5E7EB] px-2 py-4 font-normal text-[#007C8C]"
                >
                  {row.indicator}
                </th>
                <td className="px-4 py-4">
                  <div className="h-8 w-full bg-[#EEF2F6]">
                    <div
                      className="h-full bg-[#007C8C]"
                      style={{
                        width: maxTotal
                          ? `${(row.total_count / maxTotal) * 100}%`
                          : 0,
                      }}
                    />
                  </div>
                </td>
                <td className="w-16 pr-4 text-right text-[#1F2937]">
                  {row.total_count}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <div className="mt-8 border-l-4 border-[#007C8C] bg-[#F0F7F8] px-4 py-3 text-sm text-[#4F4F4F]">
        Appearances show how often an indicator occurs within the selected
        ranks. They do not measure the size or direction of its influence.
      </div>
    </div>
  );
}

MostCommonIndicators.propTypes = {
  instId: PropTypes.string,
  runId: PropTypes.string,
};
