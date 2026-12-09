import React, { useEffect, useMemo, useState } from 'react';
import PropTypes from 'prop-types';
import H2 from '@/Components/H2';
import { fetchFeatureHeatmap, heatCellStyle } from '@/utils/indicatorHeatmap';

const VIEWS = [
  { value: 'counts', label: 'Counts' },
  { value: 'percentages', label: 'Percentages' },
];

export default function IndicatorFrequencyHeatmap({ instId, runId }) {
  const [data, setData] = useState(null);
  const [status, setStatus] = useState('loading');
  const [view, setView] = useState('counts');

  useEffect(() => {
    if (!instId || !runId) return;
    let cancelled = false;
    setStatus('loading');
    fetchFeatureHeatmap(instId, runId)
      .then(payload => {
        if (cancelled) return;
        setData(payload);
        setStatus('ready');
      })
      .catch(error => {
        if (cancelled) return;
        console.error('Error fetching indicator heat map:', error);
        setStatus('error');
      });
    return () => {
      cancelled = true;
    };
  }, [instId, runId]);

  const ranks = data?.ranks ?? [];
  const rows = data?.rows ?? [];
  const eligible = data?.eligible_student_count ?? 0;

  const maxCount = useMemo(
    () =>
      rows.reduce(
        (max, row) =>
          Math.max(max, ...Object.values(row.rank_counts ?? {}).map(Number)),
        0,
      ),
    [rows],
  );

  const formatCell = count => {
    if (count === null || count === undefined) return '—';
    if (view === 'percentages') {
      return eligible ? `${((count / eligible) * 100).toFixed(1)}%` : '—';
    }
    return count;
  };

  return (
    <div className="rounded-3xl bg-white p-8 shadow">
      <H2 className="pb-2">Indicator Frequency by Rank</H2>
      <p className="mb-6 text-sm text-[#4F4F4F]">
        Explore how frequently each indicator appears at each position in
        students&apos; rankings.
      </p>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex overflow-hidden rounded border border-[#1E343F]">
          {VIEWS.map(option => (
            <button
              key={option.value}
              type="button"
              onClick={() => setView(option.value)}
              aria-pressed={view === option.value}
              className={`px-3 py-2 text-sm ${
                view === option.value
                  ? 'bg-[#1E343F] text-white'
                  : 'bg-white text-[#1E343F] hover:bg-[#F3F4F6]'
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2 text-xs text-[#4F4F4F]">
          <span>Lower frequency</span>
          <span
            className="h-2 w-32 rounded-sm"
            style={{
              background:
                'linear-gradient(to right, rgb(214,235,238), rgb(30,138,150))',
            }}
          />
          <span>Higher frequency</span>
          <span className="ml-4 inline-block size-3 border border-[#D1D5DB] bg-[#F3F4F6]" />
          <span>Zero</span>
        </div>
      </div>

      {status === 'loading' && (
        <div className="py-12 text-center text-sm text-[#767676]">
          Loading indicator frequencies...
        </div>
      )}
      {status === 'error' && (
        <div className="py-12 text-center text-sm text-[#767676]">
          Indicator frequencies aren&apos;t available for this run.
        </div>
      )}
      {status === 'ready' && rows.length === 0 && (
        <div className="py-12 text-center text-sm text-[#767676]">
          No students in this run have indicator rankings.
        </div>
      )}
      {status === 'ready' && rows.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="bg-[#F7F9FB] text-xs text-[#4F4F4F] uppercase">
                <th scope="col" className="border-r border-[#E5E7EB] p-3">
                  Indicator
                </th>
                {ranks.map(rank => (
                  <th
                    key={rank}
                    scope="col"
                    className="p-3 text-center font-medium"
                  >
                    Rank {rank}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map(row => (
                <tr key={row.indicator} className="border-b border-[#E5E7EB]">
                  <th
                    scope="row"
                    className="border-r border-[#E5E7EB] p-3 font-normal text-[#007C8C]"
                  >
                    {row.indicator}
                  </th>
                  {ranks.map(rank => {
                    const count = row.rank_counts?.[String(rank)];
                    return (
                      <td
                        key={rank}
                        className="border border-white p-3 text-center"
                        style={heatCellStyle(count, maxCount)}
                      >
                        {formatCell(count)}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="mx-auto mt-8 max-w-3xl border-l-4 border-[#007C8C] bg-[#F0F7F8] px-4 py-3 text-sm text-[#4F4F4F]">
        Zero indicates a source count of 0. Missing values would be shown as an
        em dash with no frequency color.
        {view === 'percentages' &&
          ' Percentages are the share of all students in this run.'}
      </div>
    </div>
  );
}

IndicatorFrequencyHeatmap.propTypes = {
  instId: PropTypes.string,
  runId: PropTypes.string,
};
