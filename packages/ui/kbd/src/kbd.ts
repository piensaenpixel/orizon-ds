import { ChangeDetectionStrategy, Component, ViewEncapsulation } from '@angular/core';

/**
 * Kbd: one key of a keyboard shortcut, drawn as a key cap. The text is the consumer's ("⌘", "K", "Esc"); write one
 * Kbd per key. It is a `<kbd>`, so a screen reader reads the key's text: when the shortcut is already said in words
 * next to it, or the hint is decoration (a palette's footer), hide the whole hint with `aria-hidden="true"`. It binds no
 * key: add `aria-keyshortcuts` on the control the app binds.
 *
 * ```html
 * <opor-kbd>⌘</opor-kbd><opor-kbd>K</opor-kbd>
 * ```
 */
@Component({
  selector: 'opor-kbd',
  template: `<kbd class="key"><ng-content /></kbd>`,
  styleUrl: './kbd.scss',
  encapsulation: ViewEncapsulation.Emulated,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'opor-kbd' },
})
export class OporKbd {}
