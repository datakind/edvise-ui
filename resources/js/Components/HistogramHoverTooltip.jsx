import React, { useLayoutEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';

/**
 * Rounded, padded hover popup for the support score histograms.
 * Plotly's built-in hover label can't be rounded or padded, so the charts
 * turn it off (hoverinfo: 'none') and render this from their onHover events.
 */
export function histogramHoverFromEvent(event, container) {
  const point = event?.points?.[0];
  if (!point?.bbox || !container) return null;
  // bbox is in pixels relative to the Plotly graph div; shift it into the
  // container's coordinates in case the graph isn't at the container's origin.
  const graph = container.querySelector('.js-plotly-plot') ?? container;
  const graphRect = graph.getBoundingClientRect();
  const containerRect = container.getBoundingClientRect();
  return {
    left:
      (point.bbox.x0 + point.bbox.x1) / 2 + graphRect.left - containerRect.left,
    top: point.bbox.y0 + graphRect.top - containerRect.top,
    containerWidth: containerRect.width,
    count: point.y,
    lower: point.customdata?.[0],
    upper: point.customdata?.[1],
  };
}

export default function HistogramHoverTooltip({ hover }) {
  const boxRef = useRef(null);
  const [shift, setShift] = useState(0);

  // Keep the box inside the chart near its edges; the arrow stays on the bar.
  useLayoutEffect(() => {
    if (!hover || !boxRef.current) return;
    const half = boxRef.current.offsetWidth / 2;
    const minLeft = half;
    const maxLeft = hover.containerWidth - half;
    const clamped = Math.min(Math.max(hover.left, minLeft), maxLeft);
    setShift(clamped - hover.left);
  }, [hover]);

  if (!hover) return null;
  return (
    <div
      ref={boxRef}
      role="tooltip"
      className="pointer-events-none absolute z-10 w-max max-w-[18rem] -translate-x-1/2 -translate-y-full rounded-xl bg-black/80 px-5 py-4 text-center text-base text-white"
      style={{ left: hover.left + shift, top: hover.top - 12 }}
    >
      <span className="font-bold">{hover.count}</span> students have a support
      score between <span className="font-bold">{hover.lower}</span> and{' '}
      <span className="font-bold">{hover.upper}</span>
      <span
        className="absolute top-full -translate-x-1/2 border-x-[10px] border-t-[12px] border-x-transparent border-t-black/80"
        style={{ left: `calc(50% - ${shift}px)` }}
      />
    </div>
  );
}

HistogramHoverTooltip.propTypes = {
  hover: PropTypes.shape({
    left: PropTypes.number,
    top: PropTypes.number,
    containerWidth: PropTypes.number,
    count: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
    lower: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
    upper: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
  }),
};
