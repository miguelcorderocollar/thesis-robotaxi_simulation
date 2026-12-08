"use client";

import { useEffect, useRef, useState } from "react";
import { formatCompact } from "../../lib/format";
import type { ScenarioSeries } from "../../lib/types";

export function ScenarioChart({
  years,
  series,
  color,
  formatter = formatCompact,
  selectedIndex,
  onPin,
}: {
  years: number[];
  series: ScenarioSeries;
  color: string;
  formatter?: (value: number) => string;
  selectedIndex?: number;
  onPin?: (index: number) => void;
}) {
  const [preview, setPreview] = useState<{
    index: number;
    pinnedIndex?: number;
  } | null>(null);
  const hoveredIndex =
    preview && preview.pinnedIndex === selectedIndex ? preview.index : null;
  const chartContainer = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(840);
  useEffect(() => {
    const node = chartContainer.current;
    if (!node) return;
    const observer = new ResizeObserver((entries) =>
      setWidth(Math.max(240, entries[0].contentRect.width)),
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  const height = width < 500 ? 240 : 280;
  const padding = { top: 22, right: 24, bottom: 34, left: 68 };
  const values = [...series.p25, ...series.p75, ...series.average];
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = Math.max(max - min, Math.abs(max) * 0.03, 1);
  const yMin = min >= 0 ? 0 : min - span * 0.08;
  const yMax = max === 0 && min === 0 ? 1 : max + span * 0.08;
  const x = (index: number) =>
    padding.left +
    (years.length === 1 ? 0.5 : index / (years.length - 1)) *
      (width - padding.left - padding.right);
  const y = (value: number) =>
    height -
    padding.bottom -
    ((value - yMin) / (yMax - yMin)) * (height - padding.top - padding.bottom);
  const path = (line: number[]) =>
    line
      .map(
        (value, index) =>
          `${index === 0 ? "M" : "L"}${x(index).toFixed(1)},${y(value).toFixed(1)}`,
      )
      .join(" ");
  const band = `${path(series.p75)} ${series.p25
    .slice()
    .reverse()
    .map(
      (value, index) =>
        `L${x(series.p25.length - 1 - index).toFixed(1)},${y(value).toFixed(1)}`,
    )
    .join(" ")} Z`;
  const activeIndex =
    hoveredIndex ?? selectedIndex ?? Math.max(0, years.length - 1);
  const yearTicks = new Set(
    Array.from({ length: width < 500 ? 3 : 6 }, (_, index) =>
      Math.round((index / (width < 500 ? 2 : 5)) * (years.length - 1)),
    ),
  );
  const ticks = (width < 500 ? [0, 0.5, 1] : [0, 0.25, 0.5, 0.75, 1]).map(
    (fraction) => yMin + (yMax - yMin) * fraction,
  );
  const pointerIndex = (event: React.MouseEvent<SVGRectElement>) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    const fraction = Math.min(
      1,
      Math.max(0, (event.clientX - bounds.left) / bounds.width),
    );
    return Math.round(fraction * Math.max(years.length - 1, 0));
  };

  return (
    <div className="chart-wrap" ref={chartContainer}>
      <div className="chart-stage">
        <svg
          className="chart"
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label="Mean forecast and middle 50% uncertainty band. Use the reporting-year slider to inspect values."
        >
          {ticks.map((tick) => (
            <g key={tick}>
              <line
                x1={padding.left}
                x2={width - padding.right}
                y1={y(tick)}
                y2={y(tick)}
                className="chart-grid"
              />
              <text
                x={padding.left - 12}
                y={y(tick) + 4}
                textAnchor="end"
                className="chart-label"
              >
                {formatter(tick)}
              </text>
            </g>
          ))}
          <path d={band} fill={color} opacity="0.13" />
          {years.length === 1 && (
            <line
              x1={x(0)}
              x2={x(0)}
              y1={y(series.p25[0])}
              y2={y(series.p75[0])}
              stroke={color}
              strokeWidth="4"
              opacity=".5"
            />
          )}
          <path
            d={path(series.p75)}
            fill="none"
            stroke="#ff6b6b"
            strokeWidth="1.4"
            opacity="0.8"
            strokeDasharray="5 5"
          />
          <path
            d={path(series.p25)}
            fill="none"
            stroke="#ff6b6b"
            strokeWidth="1.4"
            opacity="0.8"
            strokeDasharray="5 5"
          />
          <path
            d={path(series.average)}
            fill="none"
            stroke={color}
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="chart-average"
          />
          {years.map((year, index) =>
            yearTicks.has(index) ? (
              <text
                key={year}
                x={x(index)}
                y={height - 9}
                textAnchor="middle"
                className="chart-label"
              >
                {year}
              </text>
            ) : null,
          )}
          <line
            x1={x(activeIndex)}
            x2={x(activeIndex)}
            y1={padding.top}
            y2={height - padding.bottom}
            className="chart-cursor"
            opacity={hoveredIndex === null ? 0.35 : 0.9}
          />
          <circle
            cx={x(activeIndex)}
            cy={y(series.average[activeIndex])}
            r="5"
            fill={color}
            className="chart-point"
          />
          <rect
            x={padding.left}
            y={padding.top}
            width={width - padding.left - padding.right}
            height={height - padding.top - padding.bottom}
            fill="transparent"
            onMouseMove={(event) =>
              setPreview({
                index: pointerIndex(event),
                pinnedIndex: selectedIndex,
              })
            }
            onMouseLeave={() => setPreview(null)}
            onClick={(event) => onPin?.(pointerIndex(event))}
            aria-hidden="true"
          />
        </svg>
        <div
          aria-hidden={hoveredIndex === null}
          className={`chart-tooltip ${hoveredIndex === null ? "is-hidden" : ""}`}
          style={{
            left: `${Math.min(82, Math.max(18, (x(activeIndex) / width) * 100))}%`,
          }}
        >
          <strong>{years[activeIndex]}</strong>
          <span>Mean {formatter(series.average[activeIndex])}</span>
          <span>
            P25–P75 {formatter(series.p25[activeIndex])}–
            {formatter(series.p75[activeIndex])}
          </span>
        </div>
      </div>
      <div className="chart-legend">
        <span className="legend-line" style={{ backgroundColor: color }} /> mean{" "}
        <span className="legend-band" style={{ backgroundColor: color }} />{" "}
        middle 50%{" "}
        <span className="legend-hint">hover to preview · click to pin</span>
      </div>
    </div>
  );
}
