import assert from "node:assert/strict";
import { findCredentialKey } from "@/lib/validation";

// Wrap a harmless object in `levels` layers of { nested: ... }
function wrap(levels: number): unknown {
  let value: unknown = { requestId: "abc" };
  for (let i = 0; i < levels; i++) value = { nested: value };
  return value;
}

const cases: { name: string; value: unknown; expected: string | null }[] = [
  { name: "top-level password", value: { password: "x" }, expected: "password" },
  { name: "keeps looking past clean keys", value: { a: 1, password: "x" }, expected: "password" },
  { name: "nested + mixed case", value: { headers: { Authorization: "x" } }, expected: "Authorization" },
  { name: "inside array, after clean item", value: [{ a: 1 }, { token: "x" }], expected: "token" },
  { name: "underscore variant", value: { API_KEY: "x" }, expected: "API_KEY" },
  { name: "hyphen variant", value: { "api-key": "x" }, expected: "api-key" },
  { name: "substring match", value: { passwordResetRequested: true }, expected: "passwordResetRequested" },
  { name: "substring: sessionDurationSeconds", value: { sessionDurationSeconds: 30 }, expected: "sessionDurationSeconds" },
  { name: "clean object", value: { requestId: "abc" }, expected: null },
  { name: "clean nested + array", value: { a: [{ b: { c: 1 } }] }, expected: null },
  { name: "empty object", value: {}, expected: null },
  { name: "empty array", value: [], expected: null },
  { name: "null", value: null, expected: null },
  { name: "string", value: "hello", expected: null },
  { name: "number", value: 42, expected: null },
  { name: "9 wrappers (deepest allowed)", value: wrap(9), expected: null },
  { name: "10 wrappers (too deep)", value: wrap(10), expected: "<too deep>" },
  { name: "15 wrappers (too deep)", value: wrap(15), expected: "<too deep>" },
];

for (const { name, value, expected } of cases) {
  const actual = findCredentialKey(value);
  assert.equal(actual, expected, `${name}: expected ${expected}, got ${actual}`);
  console.log(`PASS: ${name}`);
}
console.log("all credential cases passed");