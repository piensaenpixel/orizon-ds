import { oporDefineMessages } from '@opor/primitives/i18n';

declare module '@opor/primitives/i18n' {
  interface OporMessages {
    stepper: {
      /** Names the stepper's navigation when it has no `label`. */
      label: string;
      /** Read after the name of a step that is done (hidden text: "Choose sources, done"). */
      done: string;
    };
  }
}

/** The stepper's group in `OporI18n.messages()`. Imported by the directive, so registering it is never tree-shaken. */
export const OPOR_STEPPER_MESSAGES = oporDefineMessages('stepper', {
  en: { label: 'Steps', done: ', done' },
  es: { label: 'Pasos', done: ', completado' },
});
