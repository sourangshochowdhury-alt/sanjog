import { toBengaliDigits } from './webvtt';

export const MAX_EXPRESSION_LENGTH = 120;
export const MAX_NESTING_DEPTH = 10;

export interface CalcEvaluationResult {
  ok: boolean;
  value?: number;
  formattedEn?: string;
  formattedBn?: string;
  normalizedExpr?: string;
  errorBn?: string;
  errorEn?: string;
}

export interface SpokenMathResult {
  status: 'ok' | 'clarify' | 'not_math';
  expression?: string;
  value?: number;
  explanationBn?: string;
  explanationEn?: string;
  clarifyQuestionBn?: string;
  clarifyQuestionEn?: string;
}

export function roundSafe(n: number): number {
  if (!Number.isFinite(n)) return n;
  if (Math.abs(n) < 1e-12) return 0;
  return Number(n.toPrecision(12));
}

export function formatCalcNumber(n: number, lang: 'bn' | 'en' = 'en'): string {
  const safe = roundSafe(n);
  if (!Number.isFinite(safe)) return lang === 'bn' ? 'অবৈধ' : 'Invalid';
  // Avoid scientific notation for ordinary everyday numbers
  const str =
    Math.abs(safe) >= 1e12 || (Math.abs(safe) > 0 && Math.abs(safe) < 1e-6)
      ? safe.toExponential(4)
      : String(safe);
  return lang === 'bn' ? toBengaliDigits(str) : str;
}

type Token =
  | { type: 'num'; value: number }
  | { type: 'op'; value: '+' | '-' | '*' | '/' | '%' }
  | { type: 'lparen' }
  | { type: 'rparen' };

const BN_DIGIT_MAP: Record<string, string> = {
  '০': '0',
  '১': '1',
  '২': '2',
  '৩': '3',
  '৪': '4',
  '৫': '5',
  '৬': '6',
  '৭': '7',
  '৮': '8',
  '৯': '9',
};

export function normalizeExpressionChars(raw: string): string {
  return raw
    .replace(/[০-৯]/g, (ch) => BN_DIGIT_MAP[ch] ?? ch)
    .replace(/[×✕xX]/g, '*')
    .replace(/[÷]/g, '/')
    .replace(/[−–—]/g, '-')
    .replace(/,/g, '')
    .trim();
}

function tokenize(expr: string): { ok: true; tokens: Token[] } | { ok: false; errorBn: string; errorEn: string } {
  const tokens: Token[] = [];
  let i = 0;
  let depth = 0;

  while (i < expr.length) {
    const ch = expr[i];
    if (ch === ' ' || ch === '\t') {
      i += 1;
      continue;
    }

    if ((ch >= '0' && ch <= '9') || ch === '.') {
      let numStr = '';
      let dotCount = 0;
      while (i < expr.length && ((expr[i] >= '0' && expr[i] <= '9') || expr[i] === '.')) {
        if (expr[i] === '.') dotCount += 1;
        numStr += expr[i];
        i += 1;
      }
      if (dotCount > 1 || numStr === '.') {
        return {
          ok: false,
          errorBn: 'সংখ্যায় একাধিক দশমিক (.) ব্যবহার করা যাবে না।',
          errorEn: 'Invalid number: repeated decimal point.',
        };
      }
      const val = Number(numStr);
      if (!Number.isFinite(val)) {
        return {
          ok: false,
          errorBn: 'সংখ্যাটি অনেক বড় বা অবৈধ।',
          errorEn: 'Number is too large or invalid.',
        };
      }
      tokens.push({ type: 'num', value: val });
      continue;
    }

    if (ch === '+' || ch === '-' || ch === '*' || ch === '/' || ch === '%') {
      tokens.push({ type: 'op', value: ch });
      i += 1;
      continue;
    }

    if (ch === '(') {
      depth += 1;
      if (depth > MAX_NESTING_DEPTH) {
        return {
          ok: false,
          errorBn: 'বন্ধনী ( ) অনেক বেশি গভীর হয়ে গেছে।',
          errorEn: 'Parentheses are nested too deeply.',
        };
      }
      tokens.push({ type: 'lparen' });
      i += 1;
      continue;
    }

    if (ch === ')') {
      depth -= 1;
      if (depth < 0) {
        return {
          ok: false,
          errorBn: 'বন্ধনী ( ) সঠিকভাবে মেলেনি।',
          errorEn: 'Mismatched closing parenthesis.',
        };
      }
      tokens.push({ type: 'rparen' });
      i += 1;
      continue;
    }

    return {
      ok: false,
      errorBn: `অবৈধ চিহ্ন "${ch}"। শুধু সংখ্যা ও গণিতের চিহ্ন (+, −, ×, ÷, %, ( )) ব্যবহার করুন।`,
      errorEn: `Unsupported character "${ch}". Use numbers and +, −, ×, ÷, %, ( ) only.`,
    };
  }

  if (depth !== 0) {
    return {
      ok: false,
      errorBn: 'খোলা বন্ধনী "(" বন্ধ করা হয়নি।',
      errorEn: 'Unclosed parenthesis "(" in expression.',
    };
  }

  return { ok: true, tokens };
}

/**
 * Safe recursive-descent arithmetic evaluator.
 * Strictly NO eval(), NO new Function(), bounded expression length and nesting depth.
 * Grammar:
 *   expr   := term (('+' | '-') term)*
 *   term   := unary (('*' | '/') unary)*
 *   unary  := ('+' | '-') unary | postfix
 *   postfix:= primary ('%')*
 *   primary:= NUMBER | '(' expr ')'
 */
export function evaluateExpression(rawInput: string): CalcEvaluationResult {
  const normalized = normalizeExpressionChars(rawInput);

  if (!normalized) {
    return {
      ok: false,
      errorBn: 'হিসাব করার জন্য কিছু সংখ্যা লিখুন।',
      errorEn: 'Please enter a calculation.',
    };
  }

  if (normalized.length > MAX_EXPRESSION_LENGTH) {
    return {
      ok: false,
      errorBn: `হিসাবটি অনেক বড় (সর্বোচ্চ ${toBengaliDigits(MAX_EXPRESSION_LENGTH)} অক্ষর অনুমোদিত)।`,
      errorEn: `Expression is too long (maximum ${MAX_EXPRESSION_LENGTH} characters).`,
    };
  }

  const tokResult = tokenize(normalized);
  if (!tokResult.ok) {
    return { ok: false, errorBn: tokResult.errorBn, errorEn: tokResult.errorEn };
  }

  const tokens = tokResult.tokens;
  if (tokens.length === 0) {
    return {
      ok: false,
      errorBn: 'হিসাব করার জন্য কিছু সংখ্যা লিখুন।',
      errorEn: 'Please enter a calculation.',
    };
  }

  // Reject consecutive binary operators like "5 ++ 2" or "5 */ 2" (allow unary minus after * / + - ()
  for (let i = 0; i < tokens.length - 1; i += 1) {
    const a = tokens[i];
    const b = tokens[i + 1];
    if (a.type === 'op' && b.type === 'op' && a.value !== '%') {
      // Allow unary minus after binary operator only if followed by number or lparen (e.g. 5 * -2)
      const nextAfterB = tokens[i + 2];
      const isUnaryMinus =
        b.value === '-' &&
        (a.value === '*' || a.value === '/' || a.value === '+' || a.value === '-') &&
        nextAfterB &&
        (nextAfterB.type === 'num' || nextAfterB.type === 'lparen');
      if (!isUnaryMinus) {
        return {
          ok: false,
          errorBn: 'পরপর দুটি গণিত চিহ্ন একসাথে ব্যবহার করা যাবে না।',
          errorEn: 'Consecutive operators are not valid. Please check the expression.',
        };
      }
    }
  }

  let pos = 0;
  let divByZero = false;

  const peek = () => tokens[pos];
  const consume = () => tokens[pos++];

  function parsePrimary(): number | null {
    const tok = peek();
    if (!tok) return null;
    if (tok.type === 'num') {
      consume();
      return tok.value;
    }
    if (tok.type === 'lparen') {
      consume();
      const val = parseExpr();
      if (val === null) return null;
      const closing = peek();
      if (!closing || closing.type !== 'rparen') return null;
      consume();
      return val;
    }
    return null;
  }

  function parsePostfix(): number | null {
    let val = parsePrimary();
    if (val === null) return null;
    while (peek()?.type === 'op' && (peek() as { type: 'op'; value: string }).value === '%') {
      consume();
      val = val / 100;
    }
    return val;
  }

  function parseUnary(): number | null {
    const tok = peek();
    if (tok && tok.type === 'op' && (tok.value === '+' || tok.value === '-')) {
      consume();
      const operand = parseUnary();
      if (operand === null) return null;
      return tok.value === '-' ? -operand : operand;
    }
    return parsePostfix();
  }

  function parseTerm(): number | null {
    let left = parseUnary();
    if (left === null) return null;
    while (true) {
      const tok = peek();
      if (tok && tok.type === 'op' && (tok.value === '*' || tok.value === '/')) {
        consume();
        const right = parseUnary();
        if (right === null) return null;
        if (tok.value === '/') {
          if (Math.abs(right) < 1e-15) {
            divByZero = true;
            return null;
          }
          left = left / right;
        } else {
          left = left * right;
        }
      } else {
        break;
      }
    }
    return left;
  }

  function parseExpr(): number | null {
    let left = parseTerm();
    if (left === null) return null;
    while (true) {
      const tok = peek();
      if (tok && tok.type === 'op' && (tok.value === '+' || tok.value === '-')) {
        consume();
        const right = parseTerm();
        if (right === null) return null;
        left = tok.value === '+' ? left + right : left - right;
      } else {
        break;
      }
    }
    return left;
  }

  const rawValue = parseExpr();

  if (divByZero) {
    return {
      ok: false,
      errorBn: 'কোনো সংখ্যাকে শূন্য (০) দিয়ে ভাগ করা যায় না।',
      errorEn: 'Cannot divide by zero.',
    };
  }

  if (rawValue === null || pos !== tokens.length || !Number.isFinite(rawValue)) {
    return {
      ok: false,
      errorBn: 'হিসাবটি সম্পূর্ণ নয় বা সঠিক ফরম্যাটে নেই।',
      errorEn: 'Incomplete or invalid mathematical expression.',
    };
  }

  const safeVal = roundSafe(rawValue);
  return {
    ok: true,
    value: safeVal,
    formattedEn: formatCalcNumber(safeVal, 'en'),
    formattedBn: formatCalcNumber(safeVal, 'bn'),
    normalizedExpr: normalized,
  };
}

// Everyday Practical Helpers (Percentage, Discount, GST)

export function calculatePercentageOf(percent: number, amount: number): number {
  return roundSafe((amount * percent) / 100);
}

export function calculatePercentageChange(
  originalValue: number,
  newValue: number,
): { ok: true; diff: number; percentChange: number } | { ok: false; errorBn: string; errorEn: string } {
  if (Math.abs(originalValue) < 1e-15) {
    return {
      ok: false,
      errorBn: 'শুরুর মান ০ হলে শতাংশ পরিবর্তন হিসাব করা যায় না।',
      errorEn: 'Percentage change cannot be computed when the original value is 0.',
    };
  }
  const diff = roundSafe(newValue - originalValue);
  const percentChange = roundSafe((diff / originalValue) * 100);
  return { ok: true, diff, percentChange };
}

export function calculateDiscount(price: number, discountPercent: number): {
  savings: number;
  finalPrice: number;
} {
  const savings = roundSafe((price * discountPercent) / 100);
  const finalPrice = roundSafe(price - savings);
  return { savings, finalPrice };
}

export function calculateGst(
  amount: number,
  ratePercent: number,
  mode: 'exclusive' | 'inclusive',
): {
  baseAmount: number;
  gstAmount: number;
  totalAmount: number;
} {
  if (mode === 'exclusive') {
    const gstAmount = roundSafe((amount * ratePercent) / 100);
    const totalAmount = roundSafe(amount + gstAmount);
    return { baseAmount: roundSafe(amount), gstAmount, totalAmount };
  }
  const divisor = 1 + ratePercent / 100;
  const baseAmount = roundSafe(amount / divisor);
  const gstAmount = roundSafe(amount - baseAmount);
  return { baseAmount, gstAmount, totalAmount: roundSafe(amount) };
}

// Spoken Bengali & English Math Parser
const WORD_NUMBERS: Array<[RegExp, number]> = [
  [/এক\s*হাজার|one\s*thousand/g, 1000],
  [/দুই\s*হাজার|two\s*thousand/g, 2000],
  [/পাঁচ\s*হাজার|five\s*thousand/g, 5000],
  [/দশ\s*হাজার|ten\s*thousand/g, 10000],
  [/পাঁচশো|পাঁচশ|পাঁচ\s*শো|five\s*hundred/g, 500],
  [/দুইশো|দুইশ|দুশো|দুই\s*শো|two\s*hundred/g, 200],
  [/তিনশো|তিনশ|three\s*hundred/g, 300],
  [/চারশো|চারশ|four\s*hundred/g, 400],
  [/একশো|একশ|এক\s*শো|one\s*hundred/g, 100],
  [/পঁচাত্তর|seventy\s*five/g, 75],
  [/নব্বই|ninety/g, 90],
  [/আশি|eighty/g, 80],
  [/সত্তর|seventy/g, 70],
  [/ষাট|sixty/g, 60],
  [/পঞ্চাশ|fifty/g, 50],
  [/চল্লিশ|forty/g, 40],
  [/তিরিশ|ত্রিশ|thirty/g, 30],
  [/পঁচিশ|twenty\s*five/g, 25],
  [/আঠারো|আঠার|eighteen/g, 18],
  [/বারো|বার|twelve/g, 12],
  [/পনেরো|পনের|fifteen/g, 15],
  [/বিশ|কুড়ি|twenty/g, 20],
  [/দশ|ten/g, 10],
  [/নয়|nine/g, 9],
  [/আট|eight/g, 8],
  [/সাত|seven/g, 7],
  [/ছয়|six/g, 6],
  [/পাঁচ|পাচ|five/g, 5],
  [/চার|four/g, 4],
  [/তিন|three/g, 3],
  [/দুই|two/g, 2],
  [/এক|one/g, 1],
  [/শূন্য|zero/g, 0],
];

function replaceNumberWords(text: string): string {
  let out = text
    .toLowerCase()
    .replace(/[০-৯]/g, (ch) => BN_DIGIT_MAP[ch] ?? ch);
  for (const [re, num] of WORD_NUMBERS) {
    out = out.replace(re, ` ${num} `);
  }
  return out.replace(/\s+/g, ' ').trim();
}

export function parseSpokenMathQuery(raw: string): SpokenMathResult {
  const cleaned = replaceNumberWords(raw);
  const numbers = (cleaned.match(/\d+(?:\.\d+)?/g) ?? []).map(Number);

  const hasGst = /\bgst\b|জিএসটি/.test(cleaned);
  const hasPercent = /(শতাংশ|পার্সেন্ট|percent|percentage|%)/.test(cleaned);
  const hasAdd = /(যোগ|\bplus\b|\badd\b|\+)/.test(cleaned);
  const hasSub = /(বিয়োগ|বিয়োগ|বাদ|\bminus\b|\bsubtract\b|(?:\d\s*-\s*\d)|(?:^|\s)-\s*\d)/.test(cleaned);
  const hasMul = /(গুণ|গুন|\btimes\b|\bmultiply\b|\bmultiplied\b|\*|×)/.test(cleaned);
  const hasDiv = /(ভাগ|\bdivided\b|\bdivide\b|\/|÷)/.test(cleaned);

  const hasMathCue = hasGst || hasPercent || hasAdd || hasSub || hasMul || hasDiv;
  if (!hasMathCue) {
    return { status: 'not_math' };
  }

  // Case 1: GST query e.g. "এক হাজার টাকার উপর আঠারো শতাংশ GST কত?" -> amount 1000, rate 18
  if (hasGst) {
    if (numbers.length < 2) {
      return {
        status: 'clarify',
        clarifyQuestionBn: 'GST হিসাবের জন্য টাকার অঙ্ক এবং GST-এর হার দুটোই বলুন (যেমন: ১০০০ টাকার ১৮% GST)।',
        clarifyQuestionEn: 'Please provide both the amount and the GST percentage (e.g., 18% GST on 1000).',
      };
    }
    // Heuristic: larger or first number before "টাকা/on" is amount, rate is the percentage (<= 100)
    const rate =
      numbers.find((n, idx) => idx === 1 && n <= 100) ??
      numbers.find((n) => n <= 50) ??
      numbers[1];
    const amount = rate === numbers[0] ? numbers[1] : numbers[0];
    const gst = calculateGst(amount, rate, 'exclusive');
    return {
      status: 'ok',
      expression: `${amount} + ${rate}% GST`,
      value: gst.gstAmount,
      explanationBn: `₹${toBengaliDigits(amount)} টাকার উপর ${toBengaliDigits(rate)}% GST = ₹${toBengaliDigits(gst.gstAmount)} (মোট ₹${toBengaliDigits(gst.totalAmount)})।`,
      explanationEn: `${rate}% GST on ₹${amount} is ₹${gst.gstAmount} (Total with GST: ₹${gst.totalAmount}).`,
    };
  }

  // Case 2: Percentage query e.g. "পাঁচশো টাকার দশ শতাংশ কত?" or "What is 10 percent of 500?"
  if (hasPercent) {
    if (numbers.length < 2) {
      return {
        status: 'clarify',
        clarifyQuestionBn: 'আপনি কোন সংখ্যার কত শতাংশ বের করতে চান? যেমন: "৫০০ টাকার ১০ শতাংশ কত?"',
        clarifyQuestionEn: 'Which amount would you like the percentage of? For example: "What is 10 percent of 500?"',
      };
    }
    // In English: "10 percent of 500" -> first is percent, second is amount
    // In Bengali: "500 টাকার 10 শতাংশ" -> first is amount, second is percent
    const isEnglishOrder = /(?:percent|percentage|%)\s*of/.test(cleaned);
    const percent = isEnglishOrder ? numbers[0] : numbers[1];
    const amount = isEnglishOrder ? numbers[1] : numbers[0];
    const res = calculatePercentageOf(percent, amount);
    return {
      status: 'ok',
      expression: `${amount} × ${percent}%`,
      value: res,
      explanationBn: `${toBengaliDigits(amount)}-এর ${toBengaliDigits(percent)}% = ${toBengaliDigits(res)}।`,
      explanationEn: `${percent}% of ${amount} is ${res}.`,
    };
  }

  // Case 3: Standard arithmetic with 2 operands (or direct arithmetic expression)
  if (numbers.length < 2) {
    return {
      status: 'clarify',
      clarifyQuestionBn: 'দ্বিতীয় সংখ্যাটি বোঝা যায়নি। অনুগ্রহ করে পুরো হিসাবটি বলুন, যেমন: "দুই যোগ দুই কত?"',
      clarifyQuestionEn: 'I only heard one number. Please state the full calculation, such as "2 plus 2".',
    };
  }

  const a = numbers[0];
  const b = numbers[1];
  let op: '+' | '-' | '*' | '/' = '+';
  let opLabelBn = 'যোগ';
  let opSymbol = '+';

  if (hasDiv) {
    op = '/';
    opLabelBn = 'ভাগ';
    opSymbol = '÷';
  } else if (hasMul) {
    op = '*';
    opLabelBn = 'গুণ';
    opSymbol = '×';
  } else if (hasSub) {
    op = '-';
    opLabelBn = 'বিয়োগ';
    opSymbol = '−';
  }

  const evalRes = evaluateExpression(`${a} ${op} ${b}`);
  if (!evalRes.ok || evalRes.value === undefined) {
    return {
      status: 'clarify',
      clarifyQuestionBn: evalRes.errorBn ?? 'হিসাবটি করা যায়নি। অনুগ্রহ করে আবার বলুন।',
      clarifyQuestionEn: evalRes.errorEn ?? 'Could not compute that expression. Please try again.',
    };
  }

  return {
    status: 'ok',
    expression: `${a} ${opSymbol} ${b}`,
    value: evalRes.value,
    explanationBn: `${toBengaliDigits(a)} ${opLabelBn} ${toBengaliDigits(b)} = ${evalRes.formattedBn}।`,
    explanationEn: `${a} ${opSymbol} ${b} = ${evalRes.formattedEn}.`,
  };
}
