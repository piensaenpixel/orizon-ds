import { oporFormat, oporPlural } from './format';

describe('oporFormat and oporPlural', () => {
  it('fills placeholders and leaves unknown ones', () => {
    expect(oporFormat('{count} results for {q}', { count: 3 })).toBe('3 results for {q}');
  });

  it('picks one or other and fills the count', () => {
    expect(oporPlural(1, '1 result', '{count} results')).toBe('1 result');
    expect(oporPlural(0, '1 result', '{count} results')).toBe('0 results');
    expect(oporPlural(4, '1 resultado', '{count} resultados', 'es')).toBe('4 resultados');
  });
});
