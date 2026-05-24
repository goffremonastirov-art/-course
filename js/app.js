/* global LongInteger */

function readA() {
  return new LongInteger(document.getElementById("inputA").value.trim());
}

function readB() {
  return new LongInteger(document.getElementById("inputB").value.trim());
}

function show(text) {
  document.getElementById("output").textContent = text;
}

function safe(fn) {
  try {
    show(fn());
  } catch (e) {
    show(String(e && e.message ? e.message : e));
  }
}

document.querySelectorAll("[data-op]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const op = btn.getAttribute("data-op");
    safe(() => {
      const A = readA();
      const B = readB();
      if (op === "add") return `A + B = ${A.add(B)}`;
      if (op === "sub") return `A − B = ${A.subtract(B)}`;
      if (op === "mul") return `A × B = ${A.multiply(B)}`;
      if (op === "div") {
        const [q, r] = A.divideMod(B);
        return `Частка: ${q}\nЗалишок: ${r}\nПеревірка: (${q})×B + залишок = ${q.multiply(B).add(r)}`;
      }
      return "";
    });
  });
});

document.querySelectorAll("[data-rel]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const rel = btn.getAttribute("data-rel");
    safe(() => {
      const A = readA();
      const B = readB();
      const table = {
        eq: ["A = B", A.equals(B)],
        ne: ["A ≠ B", A.notEquals(B)],
        lt: ["A < B", A.lessThan(B)],
        le: ["A ≤ B", A.lessOrEqual(B)],
        gt: ["A > B", A.greaterThan(B)],
        ge: ["A ≥ B", A.greaterOrEqual(B)],
      };
      const [label, val] = table[rel];
      return `${label}  →  ${val}`;
    });
  });
});

document.getElementById("btnPow").addEventListener("click", () => {
  safe(() => {
    const base = readA();
    const exp = readB();
    const t0 = performance.now();
    const res = base.pow(exp);
    const ms = (performance.now() - t0).toFixed(1);
    return `A^B = ${res}\n(час: ${ms} мс)`;
  });
});
