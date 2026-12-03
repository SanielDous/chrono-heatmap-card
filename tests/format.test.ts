import { describe, expect, it } from 'vitest';
import { columnLabels, formatPeriod, formatTick, formatValue, tickDigits, weekNumber } from '../src/format';
import { buildGrid } from '../src/grid';

const TZ = 'Europe/Berlin';

describe('weekNumber', () => {
  it('uses ISO weeks for Monday starts', () => {
    expect(weekNumber(Date.parse('2026-01-04T23:00:00Z'), TZ, 1)).toBe(2); // Mon 5 Jan 2026 local
    expect(weekNumber(Date.parse('2025-12-28T23:00:00Z'), TZ, 1)).toBe(1); // Mon 29 Dec 2025 = 2026-W01
    expect(weekNumber(Date.parse('2026-12-27T23:00:00Z'), TZ, 1)).toBe(53); // Mon 28 Dec 2026
  });

  it('uses week 1 = week of 1 January for Sunday starts', () => {
    expect(weekNumber(Date.parse('2026-01-04T12:00:00Z'), 'America/New_York', 0)).toBe(2); // Sun 4 Jan
    expect(weekNumber(Date.parse('2025-12-28T12:00:00Z'), 'America/New_York', 0)).toBe(1); // Sun 28 Dec
  });
});

describe('year × week labels', () => {
  const grid = buildGrid('year', 'week', 2, Date.parse('2026-06-01T10:00:00Z'), TZ, 1);

  it('labels columns with calendar weeks of the most recent year', () => {
    const labels = columnLabels(grid, 'de', 1);
    expect(labels[0]).toBe('KW2'); // first week starting in 2026: Mon 5 Jan
    expect(labels[1]).toBe('KW3');
  });

  it('shows the week number in the tooltip period', () => {
    const lastOf2025 = grid.rows[0].cells.filter(Boolean).at(-1)!;
    expect(formatPeriod(lastOf2025, 'week', 'de', TZ, 1)).toMatch(/^KW1 · 29\. Dez\. 2025 – 4\. Jan\. 2026$/);
  });
});

describe('legend tick values', () => {
  it('shows as many digits as neighbouring ticks need to differ', () => {
    expect(tickDigits([1012, 1012.5, 1013, 1013.5, 1014])).toBe(1);
    expect(tickDigits([0.01, 0.015, 0.02])).toBe(3);
    expect(tickDigits([-10, 0, 10, 20])).toBe(0);
    expect(tickDigits([0.1, 0.15, 0.2])).toBe(2);
    expect(tickDigits([5])).toBe(0);
    expect(tickDigits([10, 12.5, 15, 20])).toBe(1);
    expect(tickDigits([0.25, 0.5, 0.75])).toBe(2);
    expect(tickDigits([17.325, 34.65])).toBe(2); // at most two digits more than the spacing needs
    const fmt = (values: number[]) => values.map((v) => formatTick(v, 'mean', 'en', tickDigits(values)));
    expect(fmt([1012, 1012.5, 1013, 1013.5, 1014])).toEqual([
      '1,012',
      '1,012.5',
      '1,013',
      '1,013.5',
      '1,014',
    ]);
    expect(fmt([0.001, 0.0015, 0.002])).toEqual(['0.001', '0.0015', '0.002']);
  });

  it('never shows -0 and shows on_ratio in percent', () => {
    expect(formatTick(-0, 'mean', 'en', 1)).toBe('0');
    expect(formatTick(-0.4, 'mean', 'en', 0)).toBe('0');
    expect(formatTick(0.25, 'on_ratio', 'de', 0)).toBe('25');
  });
});

describe('formatValue', () => {
  it('uses fewer decimals for larger values by default', () => {
    expect(formatValue(1234.567, 'sum', 'Wh', 'en')).toBe('1,235 Wh');
    expect(formatValue(12.345, 'mean', '°C', 'en')).toBe('12.3 °C');
    expect(formatValue(1.2345, 'mean', 'kWh', 'en')).toBe('1.23 kWh');
  });

  it("uses the entity's display precision as a fixed number of decimals", () => {
    expect(formatValue(1234.567, 'sum', 'kWh', 'en', 1)).toBe('1,234.6 kWh');
    expect(formatValue(2, 'sum', 'kWh', 'de', 2)).toBe('2,00 kWh');
    expect(formatValue(12.345, 'mean', '°C', 'en', 0)).toBe('12 °C');
    expect(formatValue(-0.04, 'mean', '°C', 'en', 1)).toBe('0.0 °C');
  });

  it('ignores an invalid precision', () => {
    expect(formatValue(12.345, 'mean', '°C', 'en', -1)).toBe('12.3 °C');
    expect(formatValue(12.345, 'mean', '°C', 'en', 1.5)).toBe('12.3 °C');
  });
});
