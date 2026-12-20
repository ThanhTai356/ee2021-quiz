/**
 * Safe whitelist arithmetic and comparison expression parser/evaluator.
 * ZERO eval / new Function / dynamic code execution.
 *
 * Supported tokens:
 * - Numbers (int, float, scientific notation e.g. 1e-5)
 * - Identifiers (variables + constant `pi`)
 * - Binary operators: + - * / **
 * - Unary operators: + -
 * - Comparison operators: < <= > >= == !=
 * - Parentheses: ( )
 * - Whitelisted functions: sqrt, sin, cos, atan, abs
 */

type TokenType =
  | 'num'
  | 'id'
  | 'op'
  | 'cmp'
  | 'lparen'
  | 'rparen'
  | 'comma'
  | 'eof';

interface Token {
  type: TokenType;
  value: string;
  pos: number;
}

const WHITELIST_FUNCS: Record<string, (...args: number[]) => number> = {
  sqrt: (x: number) => Math.sqrt(x),
  sin: (x: number) => Math.sin(x),
  cos: (x: number) => Math.cos(x),
  atan: (x: number) => Math.atan(x),
  abs: (x: number) => Math.abs(x),
};

const WHITELIST_CONSTS: Record<string, number> = {
  pi: Math.PI,
};

function tokenize(input: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  const n = input.length;

  while (i < n) {
    const ch = input[i];
    if (ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r') {
      i++;
      continue;
    }

    // Number literal (including scientific notation like 1e-5 or 2.5E+3)
    if ((ch >= '0' && ch <= '9') || (ch === '.' && i + 1 < n && input[i + 1] >= '0' && input[i + 1] <= '9')) {
      const start = i;
      while (i < n && input[i] >= '0' && input[i] <= '9') i++;
      if (i < n && input[i] === '.') {
        i++;
        while (i < n && input[i] >= '0' && input[i] <= '9') i++;
      }
      if (i < n && (input[i] === 'e' || input[i] === 'E')) {
        i++;
        if (i < n && (input[i] === '+' || input[i] === '-')) i++;
        const expStart = i;
        while (i < n && input[i] >= '0' && input[i] <= '9') i++;
        if (i === expStart) {
          throw new Error(`Invalid exponent at position ${start} in "${input}"`);
        }
      }
      tokens.push({ type: 'num', value: input.slice(start, i), pos: start });
      continue;
    }

    // Identifier
    if ((ch >= 'a' && ch <= 'z') || (ch >= 'A' && ch <= 'Z') || ch === '_') {
      const start = i;
      while (
        i < n &&
        ((input[i] >= 'a' && input[i] <= 'z') ||
          (input[i] >= 'A' && input[i] <= 'Z') ||
          (input[i] >= '0' && input[i] <= '9') ||
          input[i] === '_')
      ) {
        i++;
      }
      tokens.push({ type: 'id', value: input.slice(start, i), pos: start });
      continue;
    }

    // Two-char operators
    const two = input.slice(i, i + 2);
    if (two === '**') {
      tokens.push({ type: 'op', value: '**', pos: i });
      i += 2;
      continue;
    }
    if (two === '<=' || two === '>=' || two === '==' || two === '!=') {
      tokens.push({ type: 'cmp', value: two, pos: i });
      i += 2;
      continue;
    }

    // Single-char operators
    if (ch === '+' || ch === '-' || ch === '*' || ch === '/') {
      tokens.push({ type: 'op', value: ch, pos: i });
      i++;
      continue;
    }
    if (ch === '<' || ch === '>') {
      tokens.push({ type: 'cmp', value: ch, pos: i });
      i++;
      continue;
    }
    if (ch === '(') {
      tokens.push({ type: 'lparen', value: '(', pos: i });
      i++;
      continue;
    }
    if (ch === ')') {
      tokens.push({ type: 'rparen', value: ')', pos: i });
      i++;
      continue;
    }
    if (ch === ',') {
      tokens.push({ type: 'comma', value: ',', pos: i });
      i++;
      continue;
    }

    throw new Error(`Disallowed character "${ch}" at position ${i} in "${input}"`);
  }

  tokens.push({ type: 'eof', value: '', pos: n });
  return tokens;
}

class Parser {
  private tokens: Token[];
  private idx = 0;
  private env: Record<string, number>;

  constructor(tokens: Token[], env: Record<string, number>) {
    this.tokens = tokens;
    this.env = env;
  }

  private peek(): Token {
    return this.tokens[this.idx];
  }

  private consume(): Token {
    return this.tokens[this.idx++];
  }

  parseExpression(): number {
    const val = this.parseAddSub();
    if (this.peek().type !== 'eof') {
      throw new Error(`Unexpected token "${this.peek().value}" at position ${this.peek().pos}`);
    }
    return val;
  }

  parseCondition(): boolean {
    const left = this.parseAddSub();
    const t = this.peek();
    if (t.type !== 'cmp') {
      throw new Error(`Expected comparison operator at position ${t.pos}`);
    }
    this.consume();
    const right = this.parseAddSub();
    if (this.peek().type !== 'eof') {
      throw new Error(`Unexpected trailing token "${this.peek().value}" at position ${this.peek().pos}`);
    }
    if (!Number.isFinite(left) || !Number.isFinite(right)) {
      return false;
    }
    switch (t.value) {
      case '<':
        return left < right;
      case '<=':
        return left <= right;
      case '>':
        return left > right;
      case '>=':
        return left >= right;
      case '==':
        return left === right;
      case '!=':
        return left !== right;
      default:
        throw new Error(`Unknown comparator "${t.value}"`);
    }
  }

  private parseAddSub(): number {
    let val = this.parseMulDiv();
    while (this.peek().type === 'op' && (this.peek().value === '+' || this.peek().value === '-')) {
      const op = this.consume().value;
      const rhs = this.parseMulDiv();
      val = op === '+' ? val + rhs : val - rhs;
    }
    return val;
  }

  private parseMulDiv(): number {
    let val = this.parseUnary();
    while (this.peek().type === 'op' && (this.peek().value === '*' || this.peek().value === '/')) {
      const op = this.consume().value;
      const rhs = this.parseUnary();
      val = op === '*' ? val * rhs : val / rhs;
    }
    return val;
  }

  private parseUnary(): number {
    if (this.peek().type === 'op' && (this.peek().value === '+' || this.peek().value === '-')) {
      const op = this.consume().value;
      const operand = this.parseUnary();
      return op === '-' ? -operand : operand;
    }
    return this.parsePower();
  }

  // Right-associative power: 2**3**2 == 2**(3**2), -x**2 == -(x**2) (Python precedence!)
  private parsePower(): number {
    const base = this.parsePrimary();
    if (this.peek().type === 'op' && this.peek().value === '**') {
      this.consume();
      const exp = this.parseUnary();
      return Math.pow(base, exp);
    }
    return base;
  }

  private parsePrimary(): number {
    const t = this.peek();

    if (t.type === 'num') {
      this.consume();
      const num = Number(t.value);
      if (!Number.isFinite(num)) {
        throw new Error(`Invalid number "${t.value}"`);
      }
      return num;
    }

    if (t.type === 'lparen') {
      this.consume();
      const inner = this.parseAddSub();
      if (this.peek().type !== 'rparen') {
        throw new Error(`Missing closing parenthesis at position ${this.peek().pos}`);
      }
      this.consume();
      return inner;
    }

    if (t.type === 'id') {
      this.consume();
      const name = t.value;

      // Function call
      if (this.peek().type === 'lparen') {
        const fn = WHITELIST_FUNCS[name];
        if (!fn) {
          throw new Error(`Function "${name}" is not in whitelist`);
        }
        this.consume(); // '('
        const args: number[] = [];
        if (this.peek().type !== 'rparen') {
          args.push(this.parseAddSub());
          while (this.peek().type === 'comma') {
            this.consume();
            args.push(this.parseAddSub());
          }
        }
        if (this.peek().type !== 'rparen') {
          throw new Error(`Missing ")" for function "${name}" at position ${this.peek().pos}`);
        }
        this.consume();
        if (args.length !== 1) {
          throw new Error(`Function "${name}" expects 1 argument, got ${args.length}`);
        }
        return fn(args[0]);
      }

      // Variable lookup (env takes priority over constant only if not reserved)
      if (Object.prototype.hasOwnProperty.call(this.env, name)) {
        return this.env[name];
      }
      if (Object.prototype.hasOwnProperty.call(WHITELIST_CONSTS, name)) {
        return WHITELIST_CONSTS[name];
      }
      throw new Error(`Unknown variable "${name}"`);
    }

    throw new Error(`Unexpected token "${t.value || t.type}" at position ${t.pos}`);
  }
}

export function evaluateNumericExpression(expr: string, env: Record<string, number>): number {
  const tokens = tokenize(expr);
  const parser = new Parser(tokens, env);
  return parser.parseExpression();
}

export function evaluateConditionExpression(expr: string, env: Record<string, number>): boolean {
  const tokens = tokenize(expr);
  const parser = new Parser(tokens, env);
  return parser.parseCondition();
}
