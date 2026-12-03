import { DOCUMENT, Directive, computed, effect, inject, input, signal, type Signal } from '@angular/core';
import { OporI18n } from '@opor/primitives/i18n';
import { oporFormat } from './format';
import { OPOR_CHART_MESSAGES } from './messages';

export interface OporChartPointOptions {
  /** How many points (or buckets) the chart has. */
  count: () => number;
  /** What a point says when the keyboard reaches it ("Nov 3: 42 ms, peers 38 ms"): the slider's value text. */
  valueText: (index: number) => string;
  /** The chart's name ("Response time"); the slider is named "<name>: read each point". */
  label: () => string;
}

/** The slider over a chart's points: its name, the point (1-based), how many and what it says. */
export interface OporChartSlider {
  label: string;
  now: number;
  max: number;
  text: string;
}

/** The point a chart shows, by pointer or keyboard (`oporChartPoint`). */
export interface OporChartPointState {
  /** The index shown in the tooltip, or null when none is. */
  readonly point: Signal<number | null>;
  /** The attributes of the keyboard layer, or null with no points (then render no layer). */
  readonly slider: Signal<OporChartSlider | null>;
  /** Pointer move: shows point `index` (clamped); null hides the tooltip. */
  show(index: number | null): void;
  /** Pointer enter: a tooltip hidden with Escape may show again. */
  enter(): void;
  /** Pointer leave: hides the tooltip unless the keyboard layer has focus. */
  leave(): void;
  keydown(event: KeyboardEvent): void;
  focus(): void;
  blur(): void;
}

/**
 * The point under the pointer or chosen with the keyboard, for a chart's tooltip. Call it in an injection context.
 * - Pointer: `enter()` on mouse enter, `show(i)` on move (`show(null)` hides), `leave()` on mouse leave.
 * - Keyboard: a layer over the plot takes Tab (`[oporChartFocus]`, a slider whose value text is what the tooltip
 *   shows). On focus it shows the last point read (the last of the series at first); ← → (↑ ↓) move one point, Home
 *   and End jump to the ends.
 * - Escape hides the tooltip (WCAG 1.4.13) and nothing else. While the layer has focus it is caught on the way down,
 *   so a dialog around the chart stays open; a tooltip shown by hover lets Escape go on. After Escape the pointer has
 *   to enter again (or a key move) before it shows again.
 */
export function oporChartPoint(options: OporChartPointOptions): OporChartPointState {
  const doc = inject(DOCUMENT);
  const i18n = inject(OporI18n);
  const index = signal<number | null>(null);
  const visible = signal(false);
  let dismissed = false;
  let focused = false;
  const at = computed(() => {
    const i = index();
    return i !== null && i < options.count() ? i : null;
  });
  const point = computed(() => (visible() ? at() : null));
  const clamp = (i: number) => Math.max(0, Math.min(options.count() - 1, i));
  const reveal = (i: number) => {
    index.set(i);
    visible.set(true);
  };
  // Escape is listened for only while a point shows: the effect runs when that changes, not on every point
  const isShowing = computed(() => point() !== null);
  effect((onCleanup) => {
    if (!isShowing()) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (focused) {
        event.preventDefault();
        event.stopPropagation();
      }
      dismissed = true;
      visible.set(false);
    };
    doc.addEventListener('keydown', onKey, true);
    onCleanup(() => doc.removeEventListener('keydown', onKey, true));
  });
  const slider = computed<OporChartSlider | null>(() => {
    const count = options.count();
    if (count <= 0) return null;
    const now = Math.max(0, at() ?? count - 1);
    const name = oporFormat(i18n.messages()[OPOR_CHART_MESSAGES].readPoints, { name: options.label() });
    return { label: name, now: now + 1, max: count, text: options.valueText(now) };
  });
  return {
    point,
    slider,
    show(i) {
      if (i === null) visible.set(false);
      else if (!dismissed && options.count() > 0) reveal(clamp(i));
    },
    enter() {
      dismissed = false;
    },
    leave() {
      dismissed = false;
      if (!focused) visible.set(false);
    },
    keydown(event) {
      const count = options.count();
      if (count <= 0) return;
      const step = ({ ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 } as Record<string, number>)[event.key];
      const current = at();
      let next: number | null = null;
      if (step) next = current === null ? (step > 0 ? 0 : count - 1) : clamp(current + step);
      else if (event.key === 'Home') next = 0;
      else if (event.key === 'End') next = count - 1;
      if (next === null) return;
      event.preventDefault();
      dismissed = false;
      reveal(next);
    },
    focus() {
      focused = true;
      dismissed = false;
      if (options.count() > 0) reveal(Math.max(0, at() ?? options.count() - 1));
    },
    blur() {
      focused = false;
      visible.set(false);
    },
  };
}

/**
 * The keyboard layer of a chart: `@if (cp.slider()) { <span class="chart-focus" [oporChartFocus]="cp"></span> }` over
 * the plot. A slider over the points, named by the chart, that shows the tooltip while it has focus. The UI styles it
 * (it covers the plot, takes no pointer events and draws the focus ring).
 */
@Directive({
  selector: '[oporChartFocus]',
  host: {
    tabindex: '0',
    role: 'slider',
    'aria-valuemin': '1',
    '[attr.aria-label]': 'state().slider()?.label',
    '[attr.aria-valuemax]': 'state().slider()?.max',
    '[attr.aria-valuenow]': 'state().slider()?.now',
    '[attr.aria-valuetext]': 'state().slider()?.text',
    '(keydown)': 'state().keydown($event)',
    '(focus)': 'state().focus()',
    '(blur)': 'state().blur()',
  },
})
export class OporChartFocusPrimitive {
  /** The chart's point state, from `oporChartPoint`. */
  readonly state = input.required<OporChartPointState>({ alias: 'oporChartFocus' });
}
