import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** The icons the @opor/ui components draw themselves (lucide's paths, 24 × 24, stroked). */
export type OporIconName =
  | 'check'
  | 'dash'
  | 'x'
  | 'warning'
  | 'info'
  | 'alert-circle'
  | 'circle-check'
  | 'circle-x'
  | 'octagon-alert'
  | 'copy'
  | 'download'
  | 'external-link'
  | 'chevron-down'
  | 'chevron-right'
  | 'search'
  | 'loader'
  | 'pencil'
  | 'upload'
  | 'arrow-up'
  | 'sparkles';

/**
 * One icon drawn by a component (a check, an X, a warning triangle…), so each path lives in one place. Put it on an
 * `<svg>`: `<svg opor-icon name="check" class="check"></svg>`. The svg gets the viewBox, the stroke and `aria-hidden`; its
 * size, stroke width and colour come from the component's styles (or a `stroke-width` attribute on the svg).
 * Internal: icons a person adds come from their own set (lucide) through a slot. A chevron that points at the end side
 * (`chevron-right`) mirrors in right-to-left with `:dir(rtl) { scale: -1 1; }` in the component. `loader` is the
 * spinner's arc: give the svg the `motion.spinner` mixin's class.
 */
@Component({
  selector: 'svg[opor-icon]',
  template: `
    @switch (name()) {
      @case ('check') {
        <svg:path d="M20 6 9 17l-5-5" />
      }
      @case ('dash') {
        <svg:path d="M5 12h14" />
      }
      @case ('x') {
        <svg:path d="M18 6 6 18" />
        <svg:path d="m6 6 12 12" />
      }
      @case ('warning') {
        <svg:path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3" />
        <svg:path d="M12 9v4" />
        <svg:path d="M12 17h.01" />
      }
      @case ('info') {
        <svg:circle cx="12" cy="12" r="10" />
        <svg:path d="M12 16v-4" />
        <svg:path d="M12 8h.01" />
      }
      @case ('alert-circle') {
        <svg:circle cx="12" cy="12" r="10" />
        <svg:path d="M12 8v4M12 16h.01" />
      }
      @case ('circle-check') {
        <svg:circle cx="12" cy="12" r="10" />
        <svg:path d="m16 9-5.5 5.5L8 12" />
      }
      @case ('circle-x') {
        <svg:circle cx="12" cy="12" r="10" />
        <svg:path d="m15 9-6 6" />
        <svg:path d="m9 9 6 6" />
      }
      @case ('octagon-alert') {
        <svg:path d="M12 16h.01" />
        <svg:path d="M12 8v4" />
        <svg:path
          d="M15.312 2a2 2 0 0 1 1.414.586l4.688 4.688A2 2 0 0 1 22 8.688v6.624a2 2 0 0 1-.586 1.414l-4.688 4.688a2 2 0 0 1-1.414.586H8.688a2 2 0 0 1-1.414-.586l-4.688-4.688A2 2 0 0 1 2 15.312V8.688a2 2 0 0 1 .586-1.414l4.688-4.688A2 2 0 0 1 8.688 2z"
        />
      }
      @case ('copy') {
        <svg:rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
        <svg:path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
      }
      @case ('chevron-down') {
        <svg:path d="m6 9 6 6 6-6" />
      }
      @case ('chevron-right') {
        <svg:path d="m9 18 6-6-6-6" />
      }
      @case ('search') {
        <svg:circle cx="11" cy="11" r="8" />
        <svg:path d="m21 21-4.3-4.3" />
      }
      @case ('external-link') {
        <svg:path d="M15 3h6v6" />
        <svg:path d="M10 14 21 3" />
        <svg:path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
      }
      @case ('loader') {
        <svg:path d="M21 12a9 9 0 1 1-6.219-8.56" />
      }
      @case ('pencil') {
        <svg:path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z" />
        <svg:path d="m15 5 4 4" />
      }
      @case ('upload') {
        <svg:path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
        <svg:path d="m17 8-5-5-5 5" />
        <svg:path d="M12 3v12" />
      }
      @case ('arrow-up') {
        <svg:path d="m5 12 7-7 7 7" />
        <svg:path d="M12 19V5" />
      }
      @case ('sparkles') {
        <svg:path
          d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"
        />
        <svg:path d="M20 3v4" />
        <svg:path d="M22 5h-4" />
        <svg:path d="M4 17v2" />
        <svg:path d="M5 18H3" />
      }
      @case ('download') {
        <svg:path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
        <svg:path d="m7 10 5 5 5-5" />
        <svg:path d="M12 15V3" />
      }
    }
  `,
  styleUrl: './icon.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
    'aria-hidden': 'true',
    focusable: 'false',
  },
})
export class OporIcon {
  /** Which icon. */
  readonly name = input.required<OporIconName>();
}
