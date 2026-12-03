import { Component, inject } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { OporI18n, provideOporI18n } from './i18n';
import { oporDefineMessages } from './messages';

declare module '@opor/primitives/i18n' {
  interface OporMessages {
    test: { greeting: string; farewell: string };
  }
}

oporDefineMessages('test', { en: { greeting: 'Hello', farewell: 'Bye' }, es: { greeting: 'Hola', farewell: 'Adiós' } });

describe('OporI18n', () => {
  it('speaks English by default', () => {
    expect(TestBed.inject(OporI18n).messages().test.greeting).toBe('Hello');
  });

  it('switches language at runtime and ships Spanish', () => {
    const i18n = TestBed.inject(OporI18n);
    i18n.locale.set('es');
    expect(i18n.messages().test.greeting).toBe('Hola');
    i18n.locale.set('es-MX');
    expect(i18n.messages().test.greeting).toBe('Hola');
  });

  it('takes the language and extra dictionaries from provideOporI18n; missing keys fall back to English', () => {
    TestBed.configureTestingModule({
      providers: [provideOporI18n({ locale: 'fr', dictionaries: { es: { test: { greeting: 'Buenas' } } } })],
    });
    const i18n = TestBed.inject(OporI18n);
    expect(i18n.messages().test.greeting).toBe('Hello');
    i18n.locale.set('es');
    expect(i18n.messages().test.greeting).toBe('Buenas');
  });

  it('can give a subtree its own language', () => {
    @Component({ template: '{{ i18n.messages().test.greeting }}', providers: [provideOporI18n({ locale: 'es' })] })
    class Spanish {
      readonly i18n = inject(OporI18n);
    }
    const fixture = TestBed.createComponent(Spanish);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toBe('Hola');
    expect(TestBed.inject(OporI18n).messages().test.greeting).toBe('Hello');
  });

  it('starts in the document language when nothing is configured', () => {
    document.documentElement.lang = 'es-ES';
    try {
      const i18n = TestBed.inject(OporI18n);
      expect(i18n.locale()).toBe('es-ES');
      expect(i18n.messages().test.greeting).toBe('Hola');
      expect(i18n.langAttribute()).toBeNull();
    } finally {
      document.documentElement.lang = '';
    }
  });

  it('gives hidden text a lang only when it differs from the document, and English for a language it does not know', () => {
    document.documentElement.lang = 'en';
    try {
      const i18n = TestBed.inject(OporI18n);
      expect(i18n.langAttribute()).toBeNull();
      i18n.locale.set('es');
      expect(i18n.langAttribute()).toBe('es');
      i18n.locale.set('de');
      expect(i18n.lang()).toBe('en');
      expect(i18n.messages().test.greeting).toBe('Hello');
    } finally {
      document.documentElement.lang = '';
    }
  });

  it('never lets an undefined override hide a string', () => {
    TestBed.configureTestingModule({ providers: [provideOporI18n({ locale: 'es', dictionaries: { es: { test: { greeting: undefined } } } })] });
    expect(TestBed.inject(OporI18n).messages().test.greeting).toBe('Hola');
  });
});
