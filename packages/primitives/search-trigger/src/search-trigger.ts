import { Directive, ElementRef, computed, inject, input } from '@angular/core';
import { OPOR_SEARCH_MESSAGES, type OporOpenState, type OporShortcutKeys, oporShortcut } from '@opor/primitives/core';
import { OporI18n } from '@opor/primitives/i18n';

/** Whether the page runs on an Apple platform, where shortcuts use ⌘ instead of Ctrl. */
function isApple(): boolean {
  return typeof navigator !== 'undefined' && /Mac|iPhone|iPad|iPod/.test(navigator.platform || navigator.userAgent || '');
}

/** The usual key of a global search: ⌘K on a Mac, Ctrl+K elsewhere. */
export function oporSearchShortcut(): OporShortcutKeys {
  return isApple() ? { code: 'KeyK', metaKey: true } : { code: 'KeyK', ctrlKey: true };
}

/** The printed name of a key from its `code`: KeyK is K, Digit1 is 1, Slash is /. */
function keyName(code: string): string {
  const named: Record<string, string> = { Slash: '/', Period: '.', Comma: ',', Space: 'Space', Enter: 'Enter', Escape: 'Esc' };
  return named[code] ?? code.replace(/^(Key|Digit)/, '');
}

/**
 * Headless SearchTrigger: a button that opens the global search (a CommandPalette). It is not a field: it opens a
 * dialog (`aria-haspopup="dialog"`) where the person types. `OporSearchTrigger` draws it as a search box.
 *
 * - `controls`: what it opens, any `OporOpenState` (a CommandPalette, a Modal): it then carries aria-expanded, and
 *   aria-controls while it is open. Opening it is still the page's, on the button's click.
 * - `shortcut`: the page-wide key that clicks it, ⌘K on a Mac and Ctrl+K elsewhere by default (`oporShortcut`); `null`
 *   for none. It goes to aria-keyshortcuts, and `shortcutKeys()` are the keys to draw.
 * - Its name is what it shows (`placeholder`, "Search…" by default), or `label` (aria-label).
 */
@Directive({
  selector: 'button[oporSearchTriggerPrimitive]',
  exportAs: 'oporSearchTriggerPrimitive',
  host: {
    type: 'button',
    'aria-haspopup': 'dialog',
    '[attr.aria-expanded]': 'controls() ? controls()?.isShown() : null',
    '[attr.aria-controls]': 'controls()?.isShown() ? controls()?.panelId : null',
    '[attr.aria-keyshortcuts]': 'keyShortcuts()',
    '[attr.aria-label]': 'label() || null',
  },
})
export class OporSearchTriggerPrimitive {
  /** What it opens: a CommandPalette, or any layer that implements `OporOpenState`. */
  readonly controls = input<OporOpenState | null | undefined>(undefined);
  /** The text it shows; "Search…" by default. */
  readonly placeholder = input<string | null | undefined>(undefined);
  /** Its name, when the text it shows does not say enough (aria-label). */
  readonly label = input<string | null | undefined>(undefined);
  /** The page-wide key that clicks it: ⌘K on a Mac, Ctrl+K elsewhere by default; `null` for none. */
  readonly shortcut = input<OporShortcutKeys | null | undefined>(undefined);

  private readonly i18n = inject(OporI18n);
  private readonly el = inject<ElementRef<HTMLButtonElement>>(ElementRef).nativeElement;
  private readonly apple = isApple();
  /** The search strings in the current language. */
  readonly messages = computed(() => this.i18n.messages()[OPOR_SEARCH_MESSAGES]);
  /** `lang` for its strings, only when it differs from the document's. */
  readonly langAttribute = this.i18n.langAttribute;
  /** The text it shows. */
  readonly placeholderText = computed(() => this.placeholder() ?? this.messages().placeholder);
  /** The shortcut in force, or null. */
  readonly keys = computed(() => (this.shortcut() === undefined ? oporSearchShortcut() : this.shortcut()) ?? null);
  /** The keys to draw (["⌘", "K"], ["Ctrl", "K"]), empty without a shortcut. */
  readonly shortcutKeys = computed<string[]>(() => {
    const k = this.keys();
    if (!k) return [];
    const mod = (on: boolean | undefined, apple: string, other: string) => (on ? [this.apple ? apple : other] : []);
    return [...mod(k.ctrlKey, '⌃', 'Ctrl'), ...mod(k.altKey, '⌥', 'Alt'), ...mod(k.shiftKey, '⇧', 'Shift'), ...mod(k.metaKey, '⌘', 'Meta'), keyName(k.code)];
  });
  /** aria-keyshortcuts ("Meta+K", "Control+K"), or null. */
  readonly keyShortcuts = computed(() => {
    const k = this.keys();
    if (!k) return null;
    const mods = [k.ctrlKey && 'Control', k.altKey && 'Alt', k.shiftKey && 'Shift', k.metaKey && 'Meta'].filter(Boolean);
    return [...mods, keyName(k.code)].join('+');
  });

  constructor() {
    const keys = this.keys;
    // oporShortcut takes the keys once: these getters read the current ones, so a new `shortcut` applies at once
    oporShortcut(
      {
        get code() {
          return keys()?.code ?? '';
        },
        get altKey() {
          return keys()?.altKey;
        },
        get shiftKey() {
          return keys()?.shiftKey;
        },
        get ctrlKey() {
          return keys()?.ctrlKey;
        },
        get metaKey() {
          return keys()?.metaKey;
        },
      },
      () => {
        if (!keys() || this.el.disabled || !this.el.isConnected) return false;
        this.el.click();
        return true;
      },
    );
  }
}
