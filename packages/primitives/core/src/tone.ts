import { ElementRef, type Signal, effect, inject } from '@angular/core';
import { oporDevWarn } from './dev';

/**
 * The colour vocabulary of the library, for labels and states: green is fine, amber needs attention, red is broken,
 * violet is the agent or AI, blue is informative (detections, data) and neutral has no meaning. Each component takes
 * the subset it draws (`OporToastTone`, `OporBadgeTone`). Messages (Callout) name an intent instead: info, warning,
 * success, danger.
 */
export type OporTone = 'green' | 'amber' | 'red' | 'violet' | 'blue' | 'neutral';

/** Every tone, in the order above. */
export const OPOR_TONES: readonly OporTone[] = ['green', 'amber', 'red', 'violet', 'blue', 'neutral'];

/**
 * The tone of a value (a number, a delta, a comparison): green is good, amber needs attention, red is broken, neutral
 * says nothing. The meaning is always said in words too (`toneLabel`), never by the colour alone.
 */
export type OporValueTone = 'green' | 'amber' | 'red' | 'neutral';

/** Every value tone. */
export const OPOR_VALUE_TONES: readonly OporValueTone[] = ['green', 'amber', 'red', 'neutral'];

/**
 * Warns in development when `tone` is not one of `allowed`, every time it changes. Call it in an injection context
 * (a constructor): `oporWarnUnknownTone('A Badge', this.tone, OPOR_TONES)`. It never changes the tone: a typo shows
 * up as a warning, not as a silent fallback.
 */
export function oporWarnUnknownTone(name: string, tone: Signal<string>, allowed: readonly string[], what = 'tone'): void {
  const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  effect(() => {
    const value = tone();
    if (!allowed.includes(value)) oporDevWarn(`${name} ${what} is ${allowed.join(', ')} (got "${value}").`, host);
  });
}

/**
 * Warns in development when a tone that means something (anything but `neutral`) has no words for that meaning:
 * colour alone says nothing to a screen reader. Call it in an injection context with the tone (null when nothing is
 * coloured) and its label: `oporWarnToneWithoutLabel('A Stat', this.tone, this.toneLabel, 'toneLabel')`.
 */
export function oporWarnToneWithoutLabel(
  name: string,
  tone: () => string | null | undefined,
  label: () => string | null | undefined,
  labelName = 'toneLabel',
): void {
  const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  effect(() => {
    const value = tone();
    if (value && value !== 'neutral' && !label()?.trim()) {
      oporDevWarn(`${name} with tone "${value}" needs ${labelName}: the colour alone says nothing to a screen reader.`, host);
    }
  });
}
