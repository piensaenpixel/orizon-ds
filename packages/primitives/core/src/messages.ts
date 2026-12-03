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
