// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { ChronoHeatmapCard } from '../src/chrono-heatmap-card';
import { createMockHass } from '../dev/mock-hass';

const NOW = Date.parse('2026-10-26T13:37:00Z');

async function settle(el: ChronoHeatmapCard): Promise<void> {
  for (let i = 0; i < 200; i++) {
    await new Promise((r) => setTimeout(r, 10));
    if (el.shadowRoot?.querySelector('svg.grid, .warning')) return;
  }
}

function makeCard(config: Record<string, unknown>): ChronoHeatmapCard {
  const el = document.createElement('chrono-heatmap-card') as ChronoHeatmapCard;
  el.now = NOW;
  el.setConfig({ type: 'custom:chrono-heatmap-card', ...config } as never);
  document.body.append(el);
  el.hass = createMockHass({ now: NOW, language: 'en', dark: false });
  return el;
}

describe('chrono-heatmap-card', () => {
  it('is registered with the card picker', () => {
    const cards = (window as unknown as { customCards: { type: string }[] }).customCards;
    expect(cards.some((c) => c.type === 'chrono-heatmap-card')).toBe(true);
  });

  it('throws a readable error for invalid config', () => {
    const el = document.createElement('chrono-heatmap-card') as ChronoHeatmapCard;
    expect(() =>
      el.setConfig({ type: 'x', entity: 'sensor.a', row_unit: 'day', column_unit: 'minute' }),
    ).toThrow(/not possible/);
  });

  it('shows a warning for a missing entity', async () => {
    const el = makeCard({ entity: 'sensor.nope' });
    await settle(el);
    expect(el.shadowRoot?.querySelector('.warning')?.textContent).toContain('sensor.nope');
  });

  it('renders a 14 × 24 grid for a temperature sensor, with DST day', async () => {
    const el = makeCard({ entity: 'sensor.outdoor_temperature' });
    await settle(el);
    const rects = el.shadowRoot!.querySelectorAll('rect.cell');
    // 13 normal days × 24 + DST day 25 (2026-10-25)
    expect(rects.length).toBe(13 * 24 + 25);
    const colored = [...rects].filter(
      (r) => !r.classList.contains('empty') && !r.classList.contains('future'),
    );
    expect(colored.length).toBeGreaterThan(300);
  });

  it.each([
    ['normal', 2, 2],
    ['small', 1, 1],
    ['none', 0, 0],
  ] as const)(
    'cell_spacing %s leaves %i px between cells, corner radius up to %i',
    async (cell_spacing, gap, rx) => {
      const el = makeCard({ entity: 'sensor.outdoor_temperature', cell_spacing });
      await settle(el);
      const [a, b] = [...el.shadowRoot!.querySelectorAll('rect.cell[data-r="0"]')];
      const num = (r: Element, k: string) => Number(r.getAttribute(k));
      expect(num(b, 'x') - num(a, 'x') - num(a, 'width')).toBeCloseTo(gap, 1);
      const [c, d] = [...el.shadowRoot!.querySelectorAll('rect.cell[data-c="0"]')];
      expect(num(d, 'y') - num(c, 'y') - num(c, 'height')).toBeCloseTo(gap, 1);
      // touching cells are drawn without anti-aliasing, so no hairlines show between them
      expect(el.shadowRoot!.querySelector('svg.grid')!.getAttribute('shape-rendering')).toBe(
        gap === 0 ? 'crispEdges' : null,
      );
      // corners are at most rx, and at most a quarter of the cell
      expect(num(a, 'rx')).toBeCloseTo(Math.min(rx, num(a, 'width') / 4), 1);
      el.remove();
    },
  );

  it.each([
    ['horizontal', 'y'],
    ['vertical', 'x'],
  ] as const)('newest_first puts the current period first (%s)', async (orientation, axis) => {
    const firstRow = async (newest_first: boolean) => {
      const el = makeCard({ entity: 'sensor.outdoor_temperature', rows: 3, orientation, newest_first });
      await settle(el);
      const rects = [...el.shadowRoot!.querySelectorAll('rect.cell')];
      const min = Math.min(...rects.map((r) => Number(r.getAttribute(axis))));
      const rows = rects
        .filter((r) => Number(r.getAttribute(axis)) === min)
        .map((r) => r.getAttribute('data-r'));
      // row labels: right-aligned on the left (horizontal) or centered on top (vertical)
      const anchor = orientation === 'horizontal' ? 'end' : 'middle';
      const labels = [...el.shadowRoot!.querySelectorAll(`text.label[text-anchor="${anchor}"]`)];
      const first = labels.reduce((a, b) =>
        Number(b.getAttribute(axis)) < Number(a.getAttribute(axis)) ? b : a,
      );
      el.remove();
      return { rows: [...new Set(rows)], label: first.textContent };
    };
    const oldest = await firstRow(false);
    const newest = await firstRow(true);
    expect(oldest.rows).toEqual(['0']);
    expect(newest.rows).toEqual(['2']);
    expect(newest.label).not.toBe(oldest.label);
    expect(newest.label).toMatch(/26/); // NOW is Mon 2026-10-26
  });

  it("uses the entity's display precision for the legend", async () => {
    const el = document.createElement('chrono-heatmap-card') as ChronoHeatmapCard;
    el.now = NOW;
    el.setConfig({
      type: 'custom:chrono-heatmap-card',
      entity: 'sensor.outdoor_temperature',
      rows: 1,
    } as never);
    document.body.append(el);
    const hass = createMockHass({ now: NOW, language: 'en', dark: false });
    el.hass = { ...hass, entities: { 'sensor.outdoor_temperature': { display_precision: 1 } } };
    await settle(el);
    const ends = () => [...el.shadowRoot!.querySelectorAll('.legend-label')].map((v) => v.textContent);
    expect(ends()).toEqual(['-10.0 °C', '35.0 °C']);
    // changed in the entity settings: only the registry entry changes, not the state
    el.hass = { ...hass, entities: { 'sensor.outdoor_temperature': { display_precision: 0 } } };
    await new Promise((r) => setTimeout(r, 50));
    expect(ends()).toEqual(['-10 °C', '35 °C']);
    el.remove();
  });

  it('shows legend ticks and non-overlapping values when configured', async () => {
    const legend = async (config: Record<string, unknown>) => {
      const el = makeCard({ entity: 'sensor.outdoor_temperature', rows: 1, ...config });
      await settle(el);
      const root = el.shadowRoot!;
      const result = {
        ticks: root.querySelectorAll('.legend-tick').length,
        values: [...root.querySelectorAll('.legend-value')].map((v) => v.textContent),
        ends: [...root.querySelectorAll('.legend-label')].map((v) => v.textContent),
      };
      el.remove();
      return result;
    };
    const plain = await legend({});
    expect(plain).toEqual({ ticks: 0, values: [], ends: ['-10 °C', '35 °C'] });

    const auto = await legend({ legend_ticks: 'auto' });
    expect(auto.ticks).toBe(4);
    expect(auto.values).toEqual(['0', '10', '20', '30']);
    expect(auto.ends).toEqual(plain.ends);

    expect((await legend({ legend_ticks: 'auto', legend_values: 'alternate' })).values).toEqual(['0', '20']);
    expect((await legend({ legend_ticks: 'auto', legend_values: 'none' })).values).toEqual([]);
    expect((await legend({ legend_ticks: 'auto', legend_tick_count: 9 })).ticks).toBe(8);

    // ten steps 4 °C apart do not all fit under a 300 px card: every label that would touch its neighbour is left out
    const steps = await legend({ legend_ticks: 'steps' });
    expect(steps.ticks).toBe(10);
    // every second value, evenly, rather than as many as squeeze in
    expect(steps.values).toEqual(['-6', '2', '10', '18', '26']);
  });

  it('renders on/off ratio for a binary sensor from history', async () => {
    const el = makeCard({ entity: 'binary_sensor.front_door', rows: 3 });
    await settle(el);
    // Oct 24 (24 h) + Oct 25 (DST, 25 h) + Oct 26 (24 h)
    expect(el.shadowRoot!.querySelectorAll('rect.cell').length).toBe(73);
    expect(el.shadowRoot!.querySelector('.legend')?.textContent).toContain('100 %');
  });

  it('reloads after the throttle window when the state changes inside it', async () => {
    const el = makeCard({ entity: 'sensor.outdoor_temperature', rows: 1 });
    await settle(el);
    const hass = createMockHass({ now: NOW, language: 'en', dark: false });
    let calls = 0;
    const callWS = hass.callWS.bind(hass);
    hass.callWS = (<T>(msg: Record<string, unknown>) => {
      calls++;
      return callWS<T>(msg);
    }) as typeof hass.callWS;
    vi.useFakeTimers({ toFake: ['setTimeout', 'Date'] });
    try {
      // new state object inside the 60 s window → no immediate load …
      el.hass = { ...hass, locale: el.hass!.locale, states: { ...hass.states } };
      expect(calls).toBe(0);
      // … but a trailing one when the window ends
      await vi.advanceTimersByTimeAsync(61_000);
      expect(calls).toBeGreaterThan(0);
    } finally {
      vi.useRealTimers();
    }
  });

  it('debounces config changes and ignores unchanged configs', async () => {
    const el = makeCard({ entity: 'sensor.outdoor_temperature', rows: 1 });
    await settle(el);
    let calls = 0;
    const hass = el.hass!;
    const callWS = hass.callWS.bind(hass);
    hass.callWS = (<T>(msg: Record<string, unknown>) => {
      calls++;
      return callWS<T>(msg);
    }) as typeof hass.callWS;
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
    try {
      const base = { type: 'custom:chrono-heatmap-card', entity: 'sensor.outdoor_temperature' };
      el.setConfig({ ...base, rows: 1 } as never); // unchanged → nothing
      await vi.advanceTimersByTimeAsync(1_000);
      expect(calls).toBe(0);
      for (const rows of [2, 3, 4]) {
        el.setConfig({ ...base, rows } as never); // "typing"
        await vi.advanceTimersByTimeAsync(100);
      }
      expect(calls).toBe(0);
      await vi.advanceTimersByTimeAsync(400);
      expect(calls).toBeGreaterThan(0);
      expect(calls).toBeLessThanOrEqual(3); // one load, not three
    } finally {
      vi.useRealTimers();
    }
  });

  it('keeps an owed reload when removed from the page inside the throttle window', async () => {
    const el = makeCard({ entity: 'sensor.outdoor_temperature', rows: 1 });
    await settle(el);
    const hass = createMockHass({ now: NOW, language: 'en', dark: false });
    let calls = 0;
    const callWS = hass.callWS.bind(hass);
    hass.callWS = (<T>(msg: Record<string, unknown>) => {
      calls++;
      return callWS<T>(msg);
    }) as typeof hass.callWS;
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'Date'] });
    try {
      el.hass = { ...hass, locale: el.hass!.locale, states: { ...hass.states } }; // change → trailing load owed
      el.remove();
      await vi.advanceTimersByTimeAsync(10_000);
      document.body.append(el); // back after 10 s, still inside the window
      await vi.advanceTimersByTimeAsync(0);
      expect(calls).toBeGreaterThan(0);
    } finally {
      vi.useRealTimers();
      el.remove();
    }
  });

  it('getStubConfig prefers a temperature sensor', () => {
    const hass = createMockHass({ now: NOW, language: 'en', dark: false });
    expect(
      ChronoHeatmapCard.getStubConfig(hass, ['sensor.house_power', 'sensor.outdoor_temperature']),
    ).toEqual({
      entity: 'sensor.outdoor_temperature',
    });
  });
});
