'use client';

import type { RevenueBucket } from '@widatech/shared';
import {
  AreaSeries,
  ColorType,
  createChart,
  LineStyle,
  type IChartApi,
  type ISeriesApi,
  type UTCTimestamp,
} from 'lightweight-charts';
import { useEffect, useRef } from 'react';

interface RevenueChartProps {
  data: RevenueBucket[];
  onPannedChange?: (panned: boolean) => void;
  registerJumpToLatest?: (fn: () => void) => void;
}

function toUtcSeconds(iso: string): UTCTimestamp {
  // Backend returns 'YYYY-MM-DD' strings. Parse as UTC midnight.
  const [y, m, d] = iso.split('-').map(Number);
  return Math.floor(Date.UTC(y ?? 1970, (m ?? 1) - 1, d ?? 1) / 1000) as UTCTimestamp;
}

export function RevenueChart({ data, onPannedChange, registerJumpToLatest }: RevenueChartProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const seriesRef = useRef<ISeriesApi<'Area'> | null>(null);
  const dataLenRef = useRef(0);
  const suppressPanCallbackRef = useRef(false);

  useEffect(() => {
    if (!containerRef.current) return;

    const chart = createChart(containerRef.current, {
      height: 420,
      layout: {
        background: { type: ColorType.Solid, color: 'transparent' },
        textColor: '#71717a',
        attributionLogo: false,
      },
      grid: {
        vertLines: { color: '#e4e4e7', style: LineStyle.Dotted },
        horzLines: { color: '#e4e4e7', style: LineStyle.Dotted },
      },
      rightPriceScale: {
        borderVisible: false,
        scaleMargins: { top: 0.1, bottom: 0.05 },
      },
      timeScale: {
        borderVisible: false,
        timeVisible: false,
        secondsVisible: false,
        rightOffset: 4,
      },
      crosshair: {
        vertLine: { color: '#52525b', width: 1, style: LineStyle.Dashed },
        horzLine: { color: '#52525b', width: 1, style: LineStyle.Dashed },
      },
      autoSize: true,
      handleScroll: true,
      handleScale: true,
    });

    const series = chart.addSeries(AreaSeries, {
      lineColor: '#27272a',
      topColor: 'rgba(39, 39, 42, 0.25)',
      bottomColor: 'rgba(39, 39, 42, 0.02)',
      lineWidth: 2,
      priceFormat: {
        type: 'price',
        precision: 0,
        minMove: 1,
      },
    });

    chartRef.current = chart;
    seriesRef.current = series;

    const handleRangeChange = (range: { from: number; to: number } | null) => {
      if (suppressPanCallbackRef.current) return;
      if (!range || dataLenRef.current === 0) return;
      const atEnd = range.to >= dataLenRef.current - 0.5;
      onPannedChange?.(!atEnd);
    };
    chart.timeScale().subscribeVisibleLogicalRangeChange(handleRangeChange);

    registerJumpToLatest?.(() => {
      suppressPanCallbackRef.current = true;
      chart.timeScale().scrollToRealTime();
      // Release suppression next tick
      window.setTimeout(() => {
        suppressPanCallbackRef.current = false;
        onPannedChange?.(false);
      }, 50);
    });

    return () => {
      chart.timeScale().unsubscribeVisibleLogicalRangeChange(handleRangeChange);
      chart.remove();
      chartRef.current = null;
      seriesRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const series = seriesRef.current;
    const chart = chartRef.current;
    if (!series || !chart) return;
    const formatted = data.map((b) => ({ time: toUtcSeconds(b.bucket), value: b.revenue }));
    series.setData(formatted);
    dataLenRef.current = formatted.length;
    // Initial load only: fit content. On subsequent updates, preserve user's view.
    if (formatted.length > 0 && dataLenRef.current === formatted.length) {
      // no-op here; a separate effect below handles auto-scroll
    }
  }, [data]);

  return <div ref={containerRef} className="h-[420px] w-full" data-testid="revenue-chart" />;
}
