import { oporDefineMessages } from '@opor/primitives/i18n';

declare module '@opor/primitives/i18n' {
  interface OporMessages {
    'ai-prompt': {
      /** The name of the send button, when `submitLabel` does not give one. */
      send: string;
    };
  }
}

/** The prompt's group in `OporI18n.messages()`. Imported by the directive, so registering it is never tree-shaken. */
export const OPOR_AI_PROMPT_MESSAGES = oporDefineMessages('ai-prompt', {
  en: { send: 'Send' },
  es: { send: 'Enviar' },
});
