import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  ViewEncapsulation,
  afterRenderEffect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { OporTabPanelPrimitive, OporTabPrimitive, OporTabsPrimitive, type OporTabsSource } from '@opor/primitives/tabs';

/**
 * Tab: one tab of an `opor-tabs`, on a native `<button>` with a `value`.
 *
 * - The default slot is its name; `[slot=icon-start]` an icon before it (decoration).
 * - `disabled`: reachable with the arrows and announced as unavailable, never selected.
 *
 * ```html
 * <button opor-tab value="findings">Findings</button>
 * ```
 */
@Component({
  selector: 'button[opor-tab]',
  exportAs: 'oporTab',
  hostDirectives: [{ directive: OporTabPrimitive, inputs: ['value', 'disabled'] }],
  template: `
    <span class="slot" data-opor-own aria-hidden="true"><ng-content select="[slot=icon-start]" /></span>
    <span class="text"><ng-content /></span>
  `,
  styleUrl: './tab.scss',
  encapsulation: ViewEncapsulation.Emulated,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'opor-tab' },
})
export class OporTab {
  protected readonly tab = inject(OporTabPrimitive);
}

/**
 * Tabs: switch between the views of a page (Segmented switches a setting in place). A tablist of `button[opor-tab]`:
 * one Tab stop on the selected tab; the left and right arrows (following the reading direction), Home and End move and
 * select. The selected tab has the text colour, medium weight and a line under it that slides from tab to tab
 * (instant with reduced motion). Never a bar on its side.
 *
 * - Name it with `label` (aria-label) or `labelledBy` (the id of a visible title).
 * - `[(value)]`: the value of the selected tab.
 * - Put the content in an `opor-tab-panel` that points back at the tabs (`[tabs]="tabs"`): the tabs and the panel get
 *   linked (`aria-controls`, `aria-labelledby`).
 * - Wider than its container, it scrolls sideways.
 *
 * ```html
 * <opor-tabs #tabs label="Database views" [(value)]="view">
 *   <button opor-tab value="findings">Findings</button>
 *   <button opor-tab value="alerts">Alerts</button>
 * </opor-tabs>
 * <opor-tab-panel [tabs]="tabs">@switch (view) { … }</opor-tab-panel>
 * ```
 */
@Component({
  selector: 'opor-tabs',
  exportAs: 'oporTabs',
  hostDirectives: [{ directive: OporTabsPrimitive, inputs: ['value', 'label', 'labelledBy'], outputs: ['valueChange'] }],
  template: `<span class="line" data-opor-own aria-hidden="true" [class.is-ready]="isReady()"></span><ng-content />`,
  styleUrl: './tabs.scss',
  encapsulation: ViewEncapsulation.Emulated,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'opor-tabs',
    '[attr.data-has-line]': 'box() ? "" : null',
    '[style.--_line-x]': 'box() ? box()!.x + "px" : null',
    '[style.--_line-w]': 'box() ? box()!.w : null',
  },
})
export class OporTabs implements OporTabsSource {
  /** The headless list, for `opor-tab-panel` (`[tabs]="tabs"`). */
  readonly tabsPrimitive = inject(OporTabsPrimitive);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  /** Where the line sits: the selected tab's offset and width, measured after each render and on resize. */
  protected readonly box = signal<{ x: number; w: number } | null>(null);
  /** The line slides only once it has been placed, so it never flies in from the start. */
  protected readonly isReady = signal(false);

  constructor() {
    let frame = 0;
    const measure = () => {
      const on = this.host.querySelector<HTMLElement>(':scope > [data-selected]');
      const next = on ? { x: on.offsetLeft, w: on.offsetWidth } : null;
      const prev = untracked(this.box);
      if (next?.x !== prev?.x || next?.w !== prev?.w) this.box.set(next);
      if (next && !untracked(this.isReady) && !frame && typeof requestAnimationFrame !== 'undefined') {
        frame = requestAnimationFrame(() => this.isReady.set(true));
      }
    };
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => measure()) : null;
    afterRenderEffect(() => {
      this.tabsPrimitive.chosen();
      this.tabsPrimitive.tabs();
      untracked(() => {
        measure();
        // Fonts loading, a container that changes width, tabs that come and go
        observer?.disconnect();
        observer?.observe(this.host);
        this.host.querySelectorAll(':scope > button').forEach((b) => observer?.observe(b));
      });
    });
    inject(DestroyRef).onDestroy(() => {
      if (frame) cancelAnimationFrame(frame);
      observer?.disconnect();
    });
  }
}

/**
 * TabPanel: the content of the selected tab, named by its tab.
 *
 * - `tabs`: the `opor-tabs` it belongs to (a template reference).
 * - Without `value` it follows the selection: switch its content yourself. When the content changes while focus was
 *   inside, focus moves to the new content.
 * - With `value` it is that tab's panel, hidden while another tab is selected (its content stays in the page).
 * - It is a Tab stop of its own only while nothing inside can take focus.
 *
 * ```html
 * <opor-tab-panel [tabs]="tabs">…</opor-tab-panel>
 * <opor-tab-panel [tabs]="tabs" value="team">…</opor-tab-panel>
 * ```
 */
@Component({
  selector: 'opor-tab-panel',
  exportAs: 'oporTabPanel',
  hostDirectives: [{ directive: OporTabPanelPrimitive, inputs: ['tabs', 'value'] }],
  template: `<ng-content />`,
  styleUrl: './tab-panel.scss',
  encapsulation: ViewEncapsulation.Emulated,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'opor-tab-panel' },
})
export class OporTabPanel {
  protected readonly panel = inject(OporTabPanelPrimitive);
}
