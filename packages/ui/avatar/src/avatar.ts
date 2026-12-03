import { ChangeDetectionStrategy, Component, ViewEncapsulation, booleanAttribute, computed, input } from '@angular/core';

/** `md` 32px, `sm` 24px. */
export type OporAvatarSize = 'md' | 'sm';
/** `circle` for a person, `square` (rounded) for a workspace or an organisation. */
export type OporAvatarShape = 'circle' | 'square';

/** The initials of a name: the first letter of its first two words, upper case. */
export function oporInitials(name = ''): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => Array.from(word)[0]?.toLocaleUpperCase() ?? '')
    .join('');
}

/**
 * Avatar: the initials of `name` in a circle. Static.
 *
 * - `shape="square"`: a rounded square, for a workspace or an organisation.
 * - `size`: `md` (32px, default) or `sm` (24px).
 * - Decorative by default, when the name is written next to it (UserItem, a table cell). Pass `label` when it stands
 *   alone: it is then an image named by it.
 *
 * ```html
 * <opor-avatar name="Grace Hopper" label="Grace Hopper" />
 * ```
 */
@Component({
  selector: 'opor-avatar',
  exportAs: 'oporAvatar',
  template: `{{ initials() }}`,
  styleUrl: './avatar.scss',
  encapsulation: ViewEncapsulation.Emulated,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'opor-avatar',
    '[attr.data-size]': 'size()',
    '[attr.data-shape]': 'shape()',
    '[attr.role]': 'label() ? "img" : null',
    '[attr.aria-label]': 'label() || null',
    '[attr.aria-hidden]': 'label() ? null : "true"',
  },
})
export class OporAvatar {
  /** The name the initials come from. */
  readonly name = input.required<string>();
  /** Names it as an image, when the name is not written next to it. */
  readonly label = input<string | null | undefined>(undefined);
  readonly size = input<OporAvatarSize>('md');
  readonly shape = input<OporAvatarShape>('circle');

  protected readonly initials = computed(() => oporInitials(this.name()));
}

/**
 * UserItem: an Avatar with the name and, under it, the email in grey (the person at the foot of the settings nav, a
 * member in a table). Static.
 *
 * - The default slot goes after the name: a Badge ("You", "Admin").
 * - `isBare` drops the padding (a table cell).
 * - Long names and emails are cut with an ellipsis.
 *
 * ```html
 * <opor-user-item name="Ada Lovelace" email="ada@example.com"><opor-badge>You</opor-badge></opor-user-item>
 * ```
 */
@Component({
  selector: 'opor-user-item',
  exportAs: 'oporUserItem',
  imports: [OporAvatar],
  template: `
    <opor-avatar class="avatar" data-opor-own [name]="name()" size="md" />
    <span class="body">
      <span class="line"><span class="name">{{ name() }}</span><ng-content /></span>
      @if (email()) {
        <span class="email">{{ email() }}</span>
      }
    </span>
  `,
  styleUrl: './user-item.scss',
  encapsulation: ViewEncapsulation.Emulated,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'opor-user-item',
    '[attr.data-bare]': 'isBare() ? "" : null',
  },
})
export class OporUserItem {
  readonly name = input.required<string>();
  readonly email = input<string | null | undefined>(undefined);
  /** No padding (a table cell). */
  readonly isBare = input(false, { transform: booleanAttribute });
}
