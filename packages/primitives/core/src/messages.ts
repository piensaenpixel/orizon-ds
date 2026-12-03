import { oporDefineMessages } from '@opor/primitives/i18n';

declare module '@opor/primitives/i18n' {
  interface OporMessages {
    copy: {
      /** The name of a copy control. */
      copy: string;
      /** Shown and announced once a copy worked. */
      copied: string;
      /** A copy that failed (no clipboard, permission denied). */
      failed: string;
      /** The name of a download control next to Copy (CodeBlock). */
      download: string;
    };
    toast: {
      /** The button that closes a toast that does not time out. */
      dismiss: string;
      /** Read after the message of a toast with an action, so the keyboard shortcut to reach it is known. */
      actionHint: string;
    };
    overlay: {
      /** The name of the button that closes a Modal, a SidePanel, a Popover or a Toggletip. */
      close: string;
    };
    search: {
      /** The name of a search field or trigger with no label of its own (SearchInput, CommandPalette, a list's filter). */
      label: string;
      /** The placeholder of a search field with none of its own. */
      placeholder: string;
      /** The button that empties a search field. */
      clear: string;
      /** Shown and announced when a search finds nothing. */
      noResults: string;
      /** The name of a search field over a named list (`{name}`: the list, MultiSelect's filter). */
      labelFor: string;
      /** Shown when the filter of a list finds nothing (`{query}`: what was typed). */
      noMatches: string;
      /** Announced after a search: one result, and more (`{count}` is the number; `oporFormat`, `oporPlural`). */
      resultsOne: string;
      resultsOther: string;
    };
  }
}

/** The clipboard helpers' strings. Imported by `OporClipboard`, so registering them is never tree-shaken. */
export const OPOR_COPY_MESSAGES = oporDefineMessages('copy', {
  en: { copy: 'Copy', copied: 'Copied', failed: "Couldn't copy. Select the text and copy it by hand.", download: 'Download' },
  es: { copy: 'Copiar', copied: 'Copiado', failed: 'No se ha podido copiar. Selecciona el texto y cópialo a mano.', download: 'Descargar' },
});

/** The toast stack's strings. Imported by `OporToastStack`. */
export const OPOR_TOAST_MESSAGES = oporDefineMessages('toast', {
  en: { dismiss: 'Dismiss', actionHint: 'Press Alt+Shift+T to reach it.' },
  es: { dismiss: 'Descartar', actionHint: 'Pulsa Alt+Mayús+T para llegar a ella.' },
});

/** The overlays' shared strings (Modal, SidePanel, Popover, Toggletip). Read them as `messages()[OPOR_OVERLAY_MESSAGES]`. */
export const OPOR_OVERLAY_MESSAGES = oporDefineMessages('overlay', {
  en: { close: 'Close' },
  es: { close: 'Cerrar' },
});

/** The search strings shared by SearchInput, SearchTrigger, CommandPalette and the filter of PresetSelect and MultiSelect. */
export const OPOR_SEARCH_MESSAGES = oporDefineMessages('search', {
  en: { label: 'Search', placeholder: 'Search…', clear: 'Clear search', noResults: 'No results', labelFor: 'Search {name}', noMatches: 'No matches for “{query}”', resultsOne: '1 result', resultsOther: '{count} results' },
  es: { label: 'Buscar', placeholder: 'Buscar…', clear: 'Borrar la búsqueda', noResults: 'Sin resultados', labelFor: 'Buscar {name}', noMatches: 'Sin resultados para «{query}»', resultsOne: '1 resultado', resultsOther: '{count} resultados' },
});
