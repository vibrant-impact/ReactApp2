import React, { useState, useMemo } from 'react';
import { TrackingLog } from '../types';
import { formatCoordinates, formatDateTime } from '../utils/wildlifeHelpers';

interface TelemetryRoutePlotProps {
  logs: TrackingLog[];
  animalName: string;
}

// Interactive SVG trail map plotting a buddy's ping stops over time
export const TelemetryRoutePlot: React.FC<TelemetryRoutePlotProps> = ({ logs, animalName }) => {
  const chronologicalLogs = useMemo(() => [...logs].reverse(), [logs]);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  const activeIndex =
    selectedIndex !== null && selectedIndex < chronologicalLogs.length
      ? selectedIndex
      : chronologicalLogs.length - 1;
  const activeLog = chronologicalLogs[activeIndex];

  const mapWidth = 640;
  const mapHeight = 250;
  const paddingX = 56;
  const paddingY = 36;

  const { points, minLat, maxLat, minLng, maxLng } = useMemo(() => {
    if (chronologicalLogs.length === 0) {
      return { points: [], minLat: 0, maxLat: 1, minLng: 0, maxLng: 1 };
    }
    const latitudes = chronologicalLogs.map((logItem) => logItem.latitude);
    const longitudes = chronologicalLogs.map((logItem) => logItem.longitude);
    const rawMinLat = Math.min(...latitudes);
    const rawMaxLat = Math.max(...latitudes);
    const rawMinLng = Math.min(...longitudes);
    const rawMaxLng = Math.max(...longitudes);

    const latitudeSpan = Math.max(0.04, rawMaxLat - rawMinLat);
    const longitudeSpan = Math.max(0.04, rawMaxLng - rawMinLng);

    const lowLat = rawMinLat - latitudeSpan * 0.2;
    const highLat = rawMaxLat + latitudeSpan * 0.2;
    const lowLng = rawMinLng - longitudeSpan * 0.2;
    const highLng = rawMaxLng + longitudeSpan * 0.2;

    const projectedPoints = chronologicalLogs.map((logItem, pointIndex) => {
      const xCoord =
        paddingX + ((logItem.longitude - lowLng) / (highLng - lowLng)) * (mapWidth - paddingX * 2);
      const yCoord =
        mapHeight -
        paddingY -
        ((logItem.latitude - lowLat) / (highLat - lowLat)) * (mapHeight - paddingY * 2);
      return { x: xCoord, y: yCoord, log: logItem, index: pointIndex };
    });

    return {
      points: projectedPoints,
      minLat: lowLat,
      maxLat: highLat,
      minLng: lowLng,
      maxLng: highLng,
    };
  }, [chronologicalLogs]);

  if (chronologicalLogs.length === 0) {
    return (
      <div className="bg-[#F0F9FF] border-2 border-[#E0F2FE] rounded-2xl p-8 text-center text-xs font-semibold text-[#475569]">
        No map stops yet for {animalName}. Ping your buddy to start their adventure trail!
      </div>
    );
  }

  const polylineString = points
    .map((pointItem) => `${pointItem.x.toFixed(1)},${pointItem.y.toFixed(1)}`)
    .join(' ');

  return (
    <div className="bg-[#FFFFFF] border-2 border-[#E0F2FE] rounded-2xl overflow-hidden">
      <div className="px-5 py-4 border-b-2 border-[#E0F2FE] flex flex-wrap items-center justify-between gap-2 bg-[#F0F9FF]/50">
        <div>
          <h3 className="fontDisplay text-base font-bold text-[#0F172A]">
            {animalName}’s Adventure Trail Map
          </h3>
          <p className="text-xs text-[#475569]">
            Tap any numbered stop to see the weather, activity, and map spot!
          </p>
        </div>
        {activeLog && (
          <div className="fontMonoTabular text-xs font-semibold text-[#0C4A6E] text-right">
            <span>Stop #{activeIndex + 1}</span>
            <span className="text-[#94A3B8]"> · </span>
            <span>{formatCoordinates(activeLog.latitude, activeLog.longitude)}</span>
          </div>
        )}
      </div>

      <div className="p-4 bg-[#F0F9FF]">
        <svg
          viewBox={`0 0 ${mapWidth} ${mapHeight}`}
          className="w-full h-auto max-h-[260px] select-none cursor-crosshair"
          role="img"
          aria-label={`Adventure map for ${animalName} across ${chronologicalLogs.length} stops`}
        >
          {[0, 0.25, 0.5, 0.75, 1].map((fraction) => {
            const yCoord = paddingY + fraction * (mapHeight - paddingY * 2);
            const xCoord = paddingX + fraction * (mapWidth - paddingX * 2);
            return (
              <g key={fraction}>
                <line
                  x1={paddingX}
                  y1={yCoord}
                  x2={mapWidth - paddingX}
                  y2={yCoord}
                  stroke="#BAE6FD"
                  strokeWidth="1"
                  strokeDasharray="4 4"
                />
                <line
                  x1={xCoord}
                  y1={paddingY}
                  x2={xCoord}
                  y2={mapHeight - paddingY}
                  stroke="#BAE6FD"
                  strokeWidth="1"
                  strokeDasharray="4 4"
                />
              </g>
            );
          })}

          <text x={10} y={paddingY + 4} className="fill-[#0369A1]/70 text-[10px] font-mono">
            {maxLat.toFixed(2)}°
          </text>
          <text x={10} y={mapHeight - paddingY} className="fill-[#0369A1]/70 text-[10px] font-mono">
            {minLat.toFixed(2)}°
          </text>
          <text x={paddingX} y={mapHeight - 10} className="fill-[#0369A1]/70 text-[10px] font-mono">
            {minLng.toFixed(2)}°
          </text>
          <text
            x={mapWidth - paddingX}
            y={mapHeight - 10}
            textAnchor="end"
            className="fill-[#0369A1]/70 text-[10px] font-mono"
          >
            {maxLng.toFixed(2)}°
          </text>

          <text
            x={mapWidth - 20}
            y={22}
            textAnchor="middle"
            className="fill-[#15803D] text-[11px] font-mono font-bold"
          >
            N ↑
          </text>

          {points.length > 1 && (
            <polyline
              fill="none"
              stroke="#16A34A"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray="7 5"
              points={polylineString}
            />
          )}

          {points.map((pointItem) => {
            const isSelected = pointItem.index === activeIndex;
            const isLatest = pointItem.index === points.length - 1;
            return (
              <g
                key={pointItem.log.id}
                className="cursor-pointer"
                onClick={() => setSelectedIndex(pointItem.index)}
              >
                {isSelected && (
                  <circle
                    cx={pointItem.x}
                    cy={pointItem.y}
                    r={13}
                    fill="#F59E0B"
                    fillOpacity="0.22"
                    stroke="#D97706"
                    strokeWidth="1.5"
                  />
                )}
                <circle
                  cx={pointItem.x}
                  cy={pointItem.y}
                  r={isLatest ? 6.5 : 5.5}
                  fill={isLatest ? '#F59E0B' : '#FFFFFF'}
                  stroke={isLatest ? '#B45309' : '#16A34A'}
                  strokeWidth="2.5"
                />
                <text
                  x={pointItem.x}
                  y={pointItem.y - 12}
                  textAnchor="middle"
                  className="fill-[#1E293B] text-[10px] font-mono font-bold"
                >
                  #{pointItem.index + 1}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {activeLog && (
        <div className="px-5 py-4 border-t-2 border-[#E0F2FE] bg-[#FFFFFF] grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div>
            <p className="font-bold text-[#0369A1]">Spot Visited</p>
            <p
              className="mt-0.5 font-semibold text-[#0F172A] truncate"
              title={activeLog.locationName}
            >
              {activeLog.locationName}
            </p>
          </div>
          <div>
            <p className="font-bold text-[#15803D]">What They Were Doing</p>
            <p className="mt-0.5 font-semibold text-[#0F172A] truncate">
              {activeLog.activity} · {activeLog.weather}
            </p>
          </div>
          <div className="sm:text-right">
            <p className="font-bold text-[#B45309]">Date & Distance</p>
            <p className="mt-0.5 fontMonoTabular font-semibold text-[#0F172A]">
              {formatDateTime(activeLog.createdAtMs)} · +{activeLog.distanceDeltaKm.toFixed(1)} km
            </p>
          </div>
        </div>
      )}
    </div>
  );
};