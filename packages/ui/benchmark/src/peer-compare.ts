import { ChangeDetectionStrategy, Component, ViewEncapsulation, booleanAttribute, inject, input } from '@angular/core';
import { OporPeerComparePrimitive } from '@opor/primitives/benchmark';
import { OporTooltip } from '@opor/ui/tooltip';

/**
 * PeerCompare: how one number compares with its peers, for a KPI without a chart (a Stat's `[slot=sub]`, a card with
 * one number). The line is green when better, amber when worse and neutral when in line, and always says it in words;
 * a hidden sentence after it reads both numbers and who the peers are. See `OporPeerComparePrimitive` for the inputs
 * (`value`, `peers`, `better`, `format`, `group`, `note`, `tone`, `toneLabel`, `label`, `unit`, `isAbsolute`, `isEmpty`).
 *
 * - `group` puts "Peers: <group>" in a tooltip on the line and in the hidden text. The line takes no focus: the
 *   hidden text already reads the group, so a Tab stop would only repeat it.
 * - A `note` with a `tone` reads `toneLabel` after it, so its colour is said in words.
 * - `hasBar` adds a small track with your value and a tick at the peers' average (decorative: the line says it).
 *
 * ```html
 * <opor-peer-compare [value]="31" [peers]="42" [format]="ms" group="312 Oracle 19c databases" hasBar />
 * ```
 */
@Component({
  selector: 'opor-peer-compare',
  imports: [OporTooltip],
  hostDirectives: [
    {
      directive: OporPeerComparePrimitive,
      inputs: ['value', 'peers', 'better', 'format', 'group', 'note', 'tone', 'toneLabel', 'label', 'unit', 'isAbsolute', 'isEmpty'],
    },
  ],
  template: `
    <span
      class="line"
      [attr.data-tone]="peer.toneName()"
      [attr.data-has-group]="peer.tip() ? '' : null"
      [oporTooltip]="peer.tip()"
      oporTooltipVariant="label"
      [attr.lang]="peer.note()?.trim() ? null : peer.langAttribute()"
      ><span class="opor-visually-hidden" data-opor-own>. </span>{{ peer.text() }}@if (peer.noteToneLabel(); as t) {<span class="opor-visually-hidden" data-opor-own>, {{ t }}</span>}@if (peer.said()) {<span class="opor-visually-hidden" data-opor-own [attr.lang]="peer.langAttribute()">. {{ peer.said() }}.</span>}</span
    >
    @if (hasBar() && peer.hasPeers()) {
      <span class="track" data-opor-own aria-hidden="true">
        @if (peer.hasValue()) {
          <span class="you" [style.width.%]="peer.youPercent()"></span>
        }
        <span class="tick" [style.inset-inline-start.%]="peer.peersPercent()"></span>
      </span>
    }
  `,
  styleUrl: './peer-compare.scss',
  encapsulation: ViewEncapsulation.Emulated,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'opor-peer-compare' },
})
export class OporPeerCompare {
  /** A small track with your value and the peers' tick. */
  readonly hasBar = input(false, { transform: booleanAttribute });

  protected readonly peer = inject(OporPeerComparePrimitive);
}
