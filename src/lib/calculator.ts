import { roundMoney } from './money';

/**
 * The money calculator. A formula is plain text such as "1500.5+200*3": "." is the decimal point
 * here and is only turned into dot notation for display.
 */
export type Key = '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '000' | ',' | '+' | '-' | '*' | '/' | '=' | 'back' | 'clear';

/** The largest amount the server accepts. */
export const MAX_MONEY = 999_999_999_999.99;

const OPERATOR = /[+\-*/]$/;
const lastNumber = (formula: string) => /[\d.]*$/.exec(formula)![0];

export function press(formula: string, key: Key): string {
  if (key === 'clear') return '';
  if (key === 'back') return formula.slice(0, -1);
  if (key === '=') {
    const result = evaluate(formula);
    return result === null || result < 0 ? formula : String(result);
  }
  if (key === '000') return press(press(press(formula, '0'), '0'), '0');

  const current = lastNumber(formula);
  if (key === ',') {
    if (current.includes('.')) return formula;
    return `${formula}${current === '' ? '0' : ''}.`;
  }
  if (key === '+' || key === '-' || key === '*' || key === '/') {
    if (formula === '') return '';
    return formula.replace(/[+\-*/.]$/, '') + key;
  }
  // A digit: 2 decimals and 12 whole digits at most, and no leading zeros.
  const [whole, cents] = current.split('.');
  if (cents !== undefined) return cents.length >= 2 ? formula : formula + key;
  if (whole === '0') return formula.slice(0, -1) + key;
  return whole.length >= 12 ? formula : formula + key;
}

/** The result rounded to 2 decimals; null for an empty formula, a division by zero or a result too large. */
export function evaluate(formula: string): number | null {
  const tokens = formula.replace(OPERATOR, '').match(/\d+(\.\d*)?|[+\-*/]/g);
  if (!tokens) return null;
  // × and ÷ bind first: fold them into the term on top, then add the terms up.
  const terms = [Number(tokens[0])];
  for (let i = 1; i + 1 < tokens.length; i += 2) {
    const operator = tokens[i];
    const next = Number(tokens[i + 1]);
    if (operator === '*') terms[terms.length - 1] *= next;
    else if (operator === '/') terms[terms.length - 1] /= next;
    else terms.push(operator === '-' ? -next : next);
  }
  const total = terms.reduce((sum, term) => sum + term, 0);
  return Number.isFinite(total) && Math.abs(total) <= MAX_MONEY ? roundMoney(total) : null;
}

const SYMBOL: Record<string, string> = { '+': ' + ', '-': ' − ', '*': ' × ', '/': ' ÷ ' };

/** The formula as it is read: "1.500,5 + 200 × 3". */
export function showFormula(formula: string): string {
  return formula.replace(/\d+(\.\d*)?|[+\-*/]/g, (token) => {
    if (token in SYMBOL) return SYMBOL[token];
    const [whole, cents] = token.split('.');
    const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return cents === undefined ? grouped : `${grouped},${cents}`;
  });
}
