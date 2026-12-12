const ROMAN = [
  [1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'],
  [5, 'V'], [4, 'IV'], [1, 'I'],
] as const;

/**
 * A zero-based position as the Station of Arcana's deck numbers its cards: Roman, from I. Mirrors arcanaNumeral in
 * Arcana's packages/ui/src/shared/arcana-ordinal.ts; change both together.
 */
export function arcanaNumeral(index: number): string {
  let rest = index + 1;
  let numeral = '';
  for (const [value, symbol] of ROMAN) {
    while (rest >= value) {
      numeral += symbol;
      rest -= value;
    }
  }
  return numeral;
}
