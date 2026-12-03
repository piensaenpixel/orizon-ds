import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { OporI18n } from '@opor/primitives/i18n';
import { OPOR_COPY_MESSAGES, OporClipboard, oporCopied } from './clipboard';
import { OporToastStack } from './toast';

const setClipboard = (writeText?: (t: string) => Promise<void>) =>
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: writeText ? { writeText } : undefined });

describe('OporClipboard and oporCopied', () => {
  afterEach(() => {
    setClipboard(undefined);
    jest.useRealTimers();
  });

  it('resolves true once the text is on the clipboard', async () => {
    const writeText = jest.fn(() => Promise.resolve());
    setClipboard(writeText);
    await expect(TestBed.inject(OporClipboard).copy(42)).resolves.toBe(true);
    expect(writeText).toHaveBeenCalledWith('42');
  });

  it('a failed copy resolves false and shows a red toast in the language of OporI18n', async () => {
    setClipboard(() => Promise.reject(new Error('denied')));
    TestBed.inject(OporI18n).locale.set('es');
    await expect(TestBed.inject(OporClipboard).copy('x')).resolves.toBe(false);
    expect(TestBed.inject(OporToastStack).current()).toMatchObject({ tone: 'red', message: expect.stringContaining('No se ha podido copiar') });
    setClipboard(undefined);
    await expect(TestBed.inject(OporClipboard).copy('x')).resolves.toBe(false);
  });

  it('copied turns true after a copy that worked, then back; never after one that failed', async () => {
    jest.useFakeTimers();
    setClipboard(() => Promise.resolve());
    @Component({ template: '' })
    class Copy {
      readonly state = oporCopied(1000);
    }
    const state = TestBed.createComponent(Copy).componentInstance.state;
    await state.copy('a');
    expect(state.copied()).toBe(true);
    jest.advanceTimersByTime(1000);
    expect(state.copied()).toBe(false);
    setClipboard(() => Promise.reject(new Error('denied')));
    await state.copy('a');
    expect(state.copied()).toBe(false);
  });

  it('has English and Spanish strings', () => {
    const i18n = TestBed.inject(OporI18n);
    expect(i18n.messages()[OPOR_COPY_MESSAGES].copied).toBe('Copied');
    i18n.locale.set('es');
    expect(i18n.messages()[OPOR_COPY_MESSAGES].copied).toBe('Copiado');
    expect(i18n.messages().toast.dismiss).toBe('Descartar');
  });
});
