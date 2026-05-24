/**
 * Клас «довге ціле число» — користувацький тип на динамічній структурі (масив цифр).
 * Порядок цифр: від молодшого розряду до старшого (індекс 0 — одиниці).
 */
class LongInteger {
  /**
   * @param {string|number|LongInteger|null} value
   */
  constructor(value = 0) {
    /** @type {number[]} */
    this._digits = [];
    /** @type {1|-1} */
    this._sign = 1;
    this._disposed = false;

    if (value instanceof LongInteger) {
      this._copyFrom(value);
      return;
    }
    if (value === null || value === undefined) {
      this._digits = [0];
      return;
    }
    if (typeof value === "number") {
      if (!Number.isFinite(value) || !Number.isInteger(value)) {
        throw new TypeError("Очікується ціле число");
      }
      this._fromNumber(value);
      return;
    }
    if (typeof value === "string") {
      this._fromString(value);
      return;
    }
    throw new TypeError("Непідтриманий тип для LongInteger");
  }

  /** Конструктор копіювання (логіка в constructor при LongInteger). */
  static from(other) {
    return new LongInteger(other);
  }

  _assertAlive() {
    if (this._disposed) {
      throw new Error("Об'єкт LongInteger знищено (dispose)");
    }
  }

  /** Імітація деструктора: явне звільнення посилань. */
  dispose() {
    this._digits = [];
    this._disposed = true;
  }

  _copyFrom(other) {
    this._sign = other._sign;
    this._digits = other._digits.slice();
    this._disposed = false;
  }

  clone() {
    this._assertAlive();
    return new LongInteger(this);
  }

  _fromNumber(n) {
    if (n === 0) {
      this._sign = 1;
      this._digits = [0];
      return;
    }
    this._sign = n < 0 ? -1 : 1;
    n = Math.abs(n);
    const d = [];
    while (n > 0) {
      d.push(n % 10);
      n = Math.floor(n / 10);
    }
    this._digits = d.length ? d : [0];
  }

  _fromString(s) {
    s = String(s).trim().replace(/\s+/g, "");
    if (!s.length) {
      throw new Error("Порожній рядок");
    }
    let sign = 1;
    if (s[0] === "+" || s[0] === "-") {
      if (s[0] === "-") sign = -1;
      s = s.slice(1);
    }
    if (!/^\d+$/.test(s)) {
      throw new Error("Некоректний формат цілого числа");
    }
    s = s.replace(/^0+/, "");
    if (!s.length) {
      this._sign = 1;
      this._digits = [0];
      return;
    }
    this._sign = sign;
    this._digits = s
      .split("")
      .reverse()
      .map((ch) => ch.charCodeAt(0) - 48);
  }

  _normalize() {
    while (this._digits.length > 1 && this._digits[this._digits.length - 1] === 0) {
      this._digits.pop();
    }
    if (this._digits.length === 1 && this._digits[0] === 0) {
      this._sign = 1;
    }
  }

  /** Порівняння модулів: -1 якщо |this|<|other|, 0 якщо рівні, 1 якщо більше. */
  _cmpAbs(other) {
    const a = this._digits;
    const b = other._digits;
    if (a.length !== b.length) {
      return a.length < b.length ? -1 : 1;
    }
    for (let i = a.length - 1; i >= 0; i--) {
      if (a[i] !== b[i]) return a[i] < b[i] ? -1 : 1;
    }
    return 0;
  }

  _addAbs(other) {
    const res = new LongInteger(0);
    res._sign = 1;
    const a = this._digits;
    const b = other._digits;
    const n = Math.max(a.length, b.length);
    const out = [];
    let carry = 0;
    for (let i = 0; i < n; i++) {
      const s = (a[i] || 0) + (b[i] || 0) + carry;
      out.push(s % 10);
      carry = Math.floor(s / 10);
    }
    if (carry) out.push(carry);
    res._digits = out;
    res._normalize();
    return res;
  }

  /** |this| >= |other| обов'язково. */
  _subAbs(other) {
    const cmp = this._cmpAbs(other);
    const res = new LongInteger(0);
    res._sign = 1;
    if (cmp < 0) {
      throw new Error("Внутрішня помилка: _subAbs потребує |this| >= |other|");
    }
    if (cmp === 0) {
      res._digits = [0];
      return res;
    }
    const a = this._digits.slice();
    const b = other._digits;
    for (let i = 0; i < b.length; i++) {
      if (a[i] < b[i]) {
        let j = i + 1;
        while (a[j] === 0) j++;
        a[j]--;
        for (let k = j - 1; k > i; k--) a[k] = 9;
        a[i] += 10;
      }
      a[i] -= b[i];
    }
    while (a.length > 1 && a[a.length - 1] === 0) a.pop();
    res._digits = a;
    res._normalize();
    return res;
  }

  _negate() {
    const z = this.clone();
    if (!z.isZero()) z._sign *= -1;
    return z;
  }

  isZero() {
    this._assertAlive();
    return this._digits.length === 1 && this._digits[0] === 0;
  }

  /** Зміна однієї цифри за індексом (0 — одиниці). */
  setDigit(index, digit) {
    this._assertAlive();
    if (!Number.isInteger(index) || index < 0) {
      throw new RangeError("Індекс має бути невід'ємним цілим");
    }
    if (!Number.isInteger(digit) || digit < 0 || digit > 9) {
      throw new RangeError("Цифра має бути від 0 до 9");
    }
    if (index >= this._digits.length) {
      if (digit === 0) return;
      while (this._digits.length < index) this._digits.push(0);
      this._digits.push(digit);
    } else {
      this._digits[index] = digit;
    }
    this._normalize();
  }

  getDigit(index) {
    this._assertAlive();
    if (!Number.isInteger(index) || index < 0) {
      throw new RangeError("Індекс має бути невід'ємним цілим");
    }
    return this._digits[index] ?? 0;
  }

  /** Кількість десяткових розрядів (без знаку). */
  get length() {
    this._assertAlive();
    return this._digits.length;
  }

  get sign() {
    this._assertAlive();
    return this._sign;
  }

  toString() {
    this._assertAlive();
    let s = this._digits
      .slice()
      .reverse()
      .join("");
    if (this._sign < 0 && !(s === "0")) s = "-" + s;
    return s;
  }

  // ——— Операції ———

  add(other) {
    this._assertAlive();
    const b = other instanceof LongInteger ? other : new LongInteger(other);
    b._assertAlive();
    if (this._sign === b._sign) {
      const mag = this._sign === 1 ? this._addAbs(b) : this._addAbs(b)._negate();
      mag._sign = this._sign;
      return mag;
    }
    const cmp = this._cmpAbs(b);
    if (cmp === 0) return new LongInteger(0);
    if (cmp > 0) {
      const mag = this._subAbs(b);
      mag._sign = this._sign;
      return mag;
    }
    const mag = b._subAbs(this);
    mag._sign = b._sign;
    return mag;
  }

  subtract(other) {
    this._assertAlive();
    const b = other instanceof LongInteger ? other : new LongInteger(other);
    return this.add(b._negate());
  }

  multiply(other) {
    this._assertAlive();
    const b = other instanceof LongInteger ? other : new LongInteger(other);
    b._assertAlive();
    if (this.isZero() || b.isZero()) return new LongInteger(0);
    const a = this._digits;
    const c = b._digits;
    const out = new Array(a.length + c.length).fill(0);
    for (let i = 0; i < a.length; i++) {
      for (let j = 0; j < c.length; j++) {
        out[i + j] += a[i] * c[j];
      }
    }
    let carry = 0;
    for (let k = 0; k < out.length; k++) {
      const s = out[k] + carry;
      out[k] = s % 10;
      carry = Math.floor(s / 10);
    }
    while (carry) {
      out.push(carry % 10);
      carry = Math.floor(carry / 10);
    }
    const res = new LongInteger(0);
    res._digits = out;
    res._sign = this._sign * b._sign;
    res._normalize();
    return res;
  }

  /**
   * remainder * 10 + digit (масив цифр у порядку LSB).
   */
  static _mul10AddLSB(remLSB, digit) {
    let carry = digit;
    const out = remLSB.length ? remLSB.slice() : [];
    for (let i = 0; i < out.length; i++) {
      const t = out[i] * 10 + carry;
      out[i] = t % 10;
      carry = Math.floor(t / 10);
    }
    while (carry > 0) {
      out.push(carry % 10);
      carry = Math.floor(carry / 10);
    }
    return out.length ? out : [0];
  }

  /** Ділення модулів (обидва додатні): [quotientLSB, remainderLSB]. */
  static _divModMagnitudesLSB(dividendLSB, divisorLSB) {
    if (LongInteger._cmpDigits(dividendLSB, divisorLSB) < 0) {
      return [[0], dividendLSB.slice()];
    }
    const dMSB = dividendLSB.slice().reverse();
    const quotMSB = [];
    let remLSB = [];
    for (let i = 0; i < dMSB.length; i++) {
      remLSB = LongInteger._mul10AddLSB(remLSB, dMSB[i]);
      let qdigit = 0;
      while (LongInteger._cmpDigits(remLSB, divisorLSB) >= 0) {
        remLSB = LongInteger._subDigits(remLSB, divisorLSB);
        qdigit++;
      }
      quotMSB.push(qdigit);
    }
    while (quotMSB.length > 1 && quotMSB[0] === 0) quotMSB.shift();
    const quotLSB = quotMSB.slice().reverse();
    return [quotLSB, remLSB.length ? remLSB : [0]];
  }

  /**
   * Цілочисельне ділення: повертає [частка, залишок].
   * Залишок не від'ємний і менший за |дільник| (для додатних діленого й дільника);
   * знак залишку збігається зі знаком діленого (окрім нуля).
   */
  divideMod(other) {
    this._assertAlive();
    const divisor = other instanceof LongInteger ? other : new LongInteger(other);
    divisor._assertAlive();
    if (divisor.isZero()) {
      throw new Error("Ділення на нуль");
    }
    const aNeg = this._sign < 0;
    const bNeg = divisor._sign < 0;
    const A = this.clone();
    const B = divisor.clone();
    A._sign = 1;
    B._sign = 1;

    const [qMag, rMag] = LongInteger._divModMagnitudesLSB(A._digits, B._digits);
    const q0 = new LongInteger(0);
    q0._digits = qMag.slice();
    q0._normalize();
    const r0 = new LongInteger(0);
    r0._digits = rMag.slice();
    r0._normalize();

    /** Частка й залишок для відсікання дробової частини (як Math.trunc у JS). */
    let quotient;
    let remainder;
    if (!aNeg && !bNeg) {
      quotient = q0;
      remainder = r0;
    } else if (!aNeg && bNeg) {
      quotient = q0._negate();
      remainder = r0.clone();
    } else if (aNeg && !bNeg) {
      quotient = q0._negate();
      remainder = r0.isZero() ? r0 : r0._negate();
    } else {
      quotient = q0.clone();
      remainder = r0.isZero() ? r0 : r0._negate();
    }

    if (quotient.isZero()) quotient._sign = 1;
    if (remainder.isZero()) remainder._sign = 1;

    return [quotient, remainder];
  }

  static _cmpDigits(a, b) {
    const na = a.length;
    const nb = b.length;
    if (na !== nb) return na < nb ? -1 : 1;
    for (let i = na - 1; i >= 0; i--) {
      if (a[i] !== b[i]) return a[i] < b[i] ? -1 : 1;
    }
    return 0;
  }

  static _subDigits(a, b) {
    const res = a.slice();
    for (let i = 0; i < b.length; i++) {
      if (res[i] < b[i]) {
        let j = i + 1;
        while (res[j] === 0) j++;
        res[j]--;
        for (let k = j - 1; k > i; k--) res[k] = 9;
        res[i] += 10;
      }
      res[i] -= b[i];
    }
    while (res.length > 1 && res[res.length - 1] === 0) res.pop();
    return res;
  }

  // ——— Відношення ———

  equals(other) {
    return this.compareTo(other) === 0;
  }

  notEquals(other) {
    return this.compareTo(other) !== 0;
  }

  lessThan(other) {
    return this.compareTo(other) < 0;
  }

  greaterThan(other) {
    return this.compareTo(other) > 0;
  }

  lessOrEqual(other) {
    return this.compareTo(other) <= 0;
  }

  greaterOrEqual(other) {
    return this.compareTo(other) >= 0;
  }

  compareTo(other) {
    this._assertAlive();
    const b = other instanceof LongInteger ? other : new LongInteger(other);
    b._assertAlive();
    if (this._sign !== b._sign) {
      return this._sign > b._sign ? 1 : -1;
    }
    const c = this._cmpAbs(b);
    return this._sign * c;
  }

  /**
   * Піднесення до степеня: this^exp, exp — невід'ємне LongInteger.
   */
  pow(exp) {
    this._assertAlive();
    const e = exp instanceof LongInteger ? exp : new LongInteger(exp);
    e._assertAlive();
    if (e._sign < 0) {
      throw new Error("Показник ступеня має бути невід'ємним цілим");
    }
    if (e.isZero()) {
      if (this.isZero()) throw new Error("Невизначеність 0^0");
      return new LongInteger(1);
    }
    if (this.isZero()) return new LongInteger(0);

    let base = this.clone();
    let exponent = e.clone();
    let result = new LongInteger(1);

    const two = new LongInteger(2);
    while (!exponent.isZero()) {
      const [q, r] = exponent.divideMod(two);
      const remOne = r.equals(1);
      if (remOne) {
        result = result.multiply(base);
      }
      exponent = q;
      if (!exponent.isZero()) {
        base = base.multiply(base);
      }
    }
    return result;
  }
}
