import React, { useState, useMemo } from 'react';
import { TrackingLog } from '../types';
import { formatShortDate } from '../utils/wildlifeHelpers';

interface HealthTrendChartProps {
  logs: TrackingLog[];
}

// Interactive SVG trend line chart for energy, playfulness, and snack finding
export const HealthTrendChart: React.FC<HealthTrendChartProps> = ({ logs }) => {
  const chronologicalLogs = useMemo(() => [...logs].reverse(), [logs]);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const chartWidth = 620;
  const chartHeight = 210;
  const paddingLeft = 40;
  const paddingRight = 20;
  const paddingTop = 20;
  const paddingBottom = 32;

  const activeIndex =
    hoveredIndex !== null && hoveredIndex < chronologicalLogs.length
      ? hoveredIndex
      : chronologicalLogs.length - 1;
  const activeLog = chronologicalLogs[activeIndex];

  const getXPosition = (pointIndex: number) => {
    if (chronologicalLogs.length <= 1) {
      return paddingLeft + (chartWidth - paddingLeft - paddingRight) / 2;
    }
    return (
      paddingLeft +
      (pointIndex / (chronologicalLogs.length - 1)) * (chartWidth - paddingLeft - paddingRight)
    );
  };

  const getYPosition = (score: number) => {
    const clampedScore = Math.max(0, Math.min(100, score));
    return (
      chartHeight -
      paddingBottom -
      (clampedScore / 100) * (chartHeight - paddingTop - paddingBottom)
    );
  };

  const buildPolylinePoints = (metricKey: 'vitalityScore' | 'activityScore' | 'foragingScore') =>
    chronologicalLogs
      .map(
        (logItem, pointIndex) =>
          `${getXPosition(pointIndex).toFixed(1)},${getYPosition(logItem[metricKey]).toFixed(1)}`
      )
      .join(' ');

  if (chronologicalLogs.length === 0) {
    return (
      <div className="p-6 text-center text-xs font-semibold text-[#64748B]">
        Ping your buddy to watch their health chart grow!
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs font-bold">
        <div className="flex items-center gap-4 text-[#334155]">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3.5 h-1 rounded-full bg-[#16A34A] inline-block" aria-hidden="true" />
            Energy
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3.5 h-1 rounded-full bg-[#0EA5E9] inline-block" aria-hidden="true" />
            Playfulness
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3.5 h-1 rounded-full bg-[#F59E0B] inline-block" aria-hidden="true" />
            Snack Finding
          </span>
        </div>

        {activeLog && (
          <div className="fontMonoTabular text-[#334155]">
            <span>{formatShortDate(activeLog.createdAtMs)}</span>
            <span className="text-[#94A3B8]"> · </span>
            <span className="text-[#15803D]">ENG {activeLog.vitalityScore}</span>
            <span className="text-[#94A3B8]"> / </span>
            <span className="text-[#0369A1]">ACT {activeLog.activityScore}</span>
            <span className="text-[#94A3B8]"> / </span>
            <span className="text-[#B45309]">SNK {activeLog.foragingScore}</span>
          </div>
        )}
      </div>

      <svg
        viewBox={`0 0 ${chartWidth} ${chartHeight}`}
        className="w-full h-auto max-h-[220px] select-none"
        role="img"
        aria-label="Animal health scores chart across adventure check-ins"
      >
        {[0, 25, 50, 75, 100].map((tickValue) => {
          const yCoord = getYPosition(tickValue);
          return (
            <g key={tickValue}>
              <line
                x1={paddingLeft}
                y1={yCoord}
                x2={chartWidth - paddingRight}
                y2={yCoord}
                stroke="#E0F2FE"
                strokeWidth="1.5"
              />
              <text
                x={paddingLeft - 8}
                y={yCoord + 3}
                textAnchor="end"
                className="fill-[#94A3B8] text-[10px] font-mono"
              >
                {tickValue}
              </text>
            </g>
          );
        })}

        {chronologicalLogs.length > 1 && (
          <>
            <polyline
              fill="none"
              stroke="#F59E0B"
              strokeWidth="2.2"
              strokeDasharray="5 4"
              strokeLinecap="round"
              points={buildPolylinePoints('foragingScore')}
            />
            <polyline
              fill="none"
              stroke="#0EA5E9"
              strokeWidth="2.4"
              strokeLinecap="round"
              points={buildPolylinePoints('activityScore')}
            />
            <polyline
              fill="none"
              stroke="#16A34A"
              strokeWidth="3"
              strokeLinecap="round"
              points={buildPolylinePoints('vitalityScore')}
            />
          </>
        )}

        {chronologicalLogs.map((logItem, pointIndex) => {
          const xCoord = getXPosition(pointIndex);
          const yVitality = getYPosition(logItem.vitalityScore);
          const isSelected = pointIndex === activeIndex;
          return (
            <g
              key={logItem.id}
              className="cursor-pointer"
              onMouseEnter={() => setHoveredIndex(pointIndex)}
              onClick={() => setHoveredIndex(pointIndex)}
            >
              {isSelected && (
                <line
                  x1={xCoord}
                  y1={paddingTop}
                  x2={xCoord}
                  y2={chartHeight - paddingBottom}
                  stroke="#94A3B8"
                  strokeWidth="1"
                  strokeDasharray="3 3"
                />
              )}
              <circle
                cx={xCoord}
                cy={yVitality}
                r={isSelected ? 6 : 4.5}
                fill={isSelected ? '#16A34A' : '#FFFFFF'}
                stroke="#16A34A"
                strokeWidth="2.5"
              />
              <text
                x={xCoord}
                y={chartHeight - 10}
                textAnchor="middle"
                className="fill-[#475569] text-[10px] font-mono font-bold"
              >
                #{pointIndex + 1}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};