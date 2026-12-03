import { oporDefineMessages } from '@opor/primitives/i18n';

declare module '@opor/primitives/i18n' {
  interface OporMessages {
    chat: {
      /** Read before a message from the person ("You: …"). */
      you: string;
      /** Read before a message from the assistant ("Assistant: …"). */
      assistant: string;
      /** The assistant's dots, read as text. */
      thinking: string;
      /** The title of a block of code in a message, when it has none. */
      code: string;
      /** The name of the button that copies one line of code in a message. */
      copyCode: string;
    };
  }
}

/** The chat's group in `OporI18n.messages()`. Imported by the directives, so registering it is never tree-shaken. */
export const OPOR_CHAT_MESSAGES = oporDefineMessages('chat', {
  en: { you: 'You', assistant: 'Assistant', thinking: 'Thinking…', code: 'Code', copyCode: 'Copy code' },
  es: { you: 'Tú', assistant: 'Asistente', thinking: 'Pensando…', code: 'Código', copyCode: 'Copiar código' },
});
