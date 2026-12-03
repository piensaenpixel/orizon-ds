import { oporDefineMessages } from '@opor/primitives/i18n';

declare module '@opor/primitives/i18n' {
  interface OporMessages {
    'step-list': {
      /** The words a step says for its status, after its title ("Network, done") and when it is announced. */
      pending: string;
      running: string;
      done: string;
      warning: string;
      error: string;
      skipped: string;
      locked: string;
      /** Names a step with no title in an announcement ("Step 2: done"). */
      step: string;
    };
  }
}

/** The step list's group in `OporI18n.messages()`. Imported by the directive, so registering it is never tree-shaken. */
export const OPOR_STEP_LIST_MESSAGES = oporDefineMessages('step-list', {
  en: {
    pending: 'pending',
    running: 'in progress',
    done: 'done',
    warning: 'needs attention',
    error: 'failed',
    skipped: 'skipped',
    locked: 'locked',
    step: 'Step',
  },
  es: {
    pending: 'pendiente',
    running: 'en curso',
    done: 'completado',
    warning: 'requiere atención',
    error: 'fallido',
    skipped: 'omitido',
    locked: 'bloqueado',
    step: 'Paso',
  },
});
