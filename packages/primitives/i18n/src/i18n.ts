import { DOCUMENT, Injectable, InjectionToken, LOCALE_ID, computed, inject, signal, type Provider } from '@angular/core';
import { oporMessageRegistry, type OporMessages } from './messages';

/** A language code. `en` and `es` ship with the library; any other comes from `dictionaries`. */
export type OporLocale = 'en' | 'es' | (string & {});

/** Some or all of the messages of a language: what is missing falls back to English. */
export type OporMessagesOverride = { [Group in keyof OporMessages]?: Partial<OporMessages[Group]> };

export interface OporI18nConfig {
  /** The language to start in. Default: the document's `lang`, else `LOCALE_ID`, else English. */
  locale?: OporLocale;
  /** Extra languages, or changes to the built-in ones: `{ es: { button: { loading: 'Cargando…' } }, fr: { … } }`. */
  dictionaries?: Record<string, OporMessagesOverride>;
}

/** The configuration given to `provideOporI18n`. Internal: inject `OporI18n` instead. */
export const OPOR_I18N_CONFIG = new InjectionToken<OporI18nConfig>('OPOR_I18N_CONFIG');

type Layer = Record<string, Record<string, string | undefined> | undefined> | undefined;

function merge(...layers: Layer[]): OporMessages {
  const result: Record<string, Record<string, string>> = {};
  for (const layer of layers) {
    if (!layer) continue;
    for (const [group, messages] of Object.entries(layer)) {
      if (!messages) continue;
      const target = (result[group] ??= {});
      // A missing or undefined string never hides the one below it
      for (const [key, text] of Object.entries(messages)) if (text !== undefined) target[key] = text;
    }
  }
  return result as unknown as OporMessages;
}

/**
 * The library's own strings (accessible names, announcements), in the current language. Business copy never comes
 * from here: it arrives through inputs or projected content.
 *
 * ```ts
 * readonly i18n = inject(OporI18n);
 * // template: {{ i18n.messages().button.loading }}
 * inject(OporI18n).locale.set('es'); // switch at runtime
 * ```
 */
@Injectable({ providedIn: 'root' })
export class OporI18n {
  private readonly config = inject(OPOR_I18N_CONFIG, { optional: true }) ?? {};
  private readonly documentLang = inject(DOCUMENT, { optional: true })?.documentElement?.lang || '';

  /** The current language. Set it to switch every opor string at once. */
  readonly locale = signal<OporLocale>(this.config.locale || this.documentLang || inject(LOCALE_ID, { optional: true }) || 'en');

  /** The language the strings are actually in: the locale, or English when nothing is translated for it. */
  readonly lang = computed(() => {
    const locale = this.locale();
    const base = locale.split('-')[0];
    const own = this.config.dictionaries ?? {};
    if (base === 'en') return locale;
    return base === 'es' || own[locale] || own[base] ? locale : 'en';
  });

  /** `lang` for the library's hidden text, only when it differs from the document's (null otherwise). */
  readonly langAttribute = computed(() => {
    const lang = this.lang();
    return lang.split('-')[0] === this.documentLang.split('-')[0] ? null : lang;
  });

  /** Every message in the current language; a key missing in that language falls back to English. */
  readonly messages = computed<OporMessages>(() => {
    const locale = this.locale();
    const base = locale.split('-')[0];
    const builtIn = oporMessageRegistry();
    const pick = (lang: string): Layer =>
      Object.fromEntries(Object.entries(builtIn).map(([group, d]) => [group, (d as unknown as Record<string, Record<string, string>>)[lang]]));
    const own = this.config.dictionaries as Record<string, Layer> | undefined;
    return merge(pick('en'), pick(base), own?.['en'], own?.[base], base === locale ? undefined : own?.[locale]);
  });
}

/**
 * Sets the language of the library's strings and adds or changes dictionaries. Use it in `bootstrapApplication`
 * (`providers: [provideOporI18n({ locale: 'es' })]`) or in a component's `providers` for a subtree in another language.
 */
export function provideOporI18n(config: OporI18nConfig = {}): Provider[] {
  return [{ provide: OPOR_I18N_CONFIG, useValue: config }, OporI18n];
}
