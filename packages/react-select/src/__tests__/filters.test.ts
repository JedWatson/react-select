import { createFilter } from '../filters';

const option = (label: string) => ({ label, value: '1', data: {} });

test('matches a Yoruba label with a tone mark above a dotted vowel', () => {
  expect(createFilter()(option('ọ̀sẹ̀'), 'ose')).toBe(true);
  expect(createFilter()(option('ọ̀sẹ̀'.normalize('NFD')), 'ose')).toBe(true);
});

test('matches a decomposed query against a plain label', () => {
  expect(createFilter()(option('Ecole'), 'e\u0301cole')).toBe(true);
});

test('preserves combining marks when accent folding is disabled', () => {
  const filter = createFilter({ ignoreAccents: false });
  expect(filter(option('ọ̀sẹ̀'), 'ọsẹ')).toBe(false);
  expect(filter(option('ọ̀sẹ̀'), 'ọ̀sẹ̀')).toBe(true);
});

test('does not remove marks on non-Latin letters', () => {
  expect(createFilter()(option('α\u0301β'), 'αβ')).toBe(false);
});
