import { AuthEventInput, FUTURE_TOLERANCE_MS } from "../lib/validation";
import assert from "node:assert/strict";

// Fresh valid body each call, so occurredAt is always "now"
const valid = () => ({
  occurredAt: new Date().toISOString(),
  userIdentifier: "Alice@Example.com",
  ipAddress: "203.0.113.5",
  eventType: "LOGIN_SUCCESS",
  result: "SUCCESS",
});
const ahead = (ms: number) => new Date(Date.now() + ms).toISOString();

const cases: {name: string, body: object, expected: boolean, failPath?: string, failCode?: string}[] = [
    { name: "valid", body: valid(), expected: true },
    { name: "padded user", body: { ...valid(), userIdentifier: "  Alice@Example.com " }, expected: true },
    { name: "whitespace user", body: { ...valid(), userIdentifier: "   " }, expected: false, failPath: "userIdentifier" },
    { name: "bad enum", body: { ...valid(), eventType: "LOGIN_BANANA" }, expected: false, failPath: "eventType" },
    { name: "1 min ahead", body: { ...valid(), occurredAt: ahead(60_000) }, expected: true },
    { name: "10 min ahead", body: { ...valid(), occurredAt: ahead(10 * 60_000) }, expected: false, failPath: "occurredAt" },
    { name: "no timezone", body: { ...valid(), occurredAt: "2026-10-24T15:30:00" }, expected: false, failPath: "occurredAt" },
    { name: "not a date", body: { ...valid(), occurredAt: "yesterday" }, expected: false, failPath: "occurredAt" },
    { name: "119s ahead (inside tolerance)", body: { ...valid(), occurredAt: ahead(119_000) }, expected: true },
    { name: "121s ahead (outside tolerance)", body: { ...valid(), occurredAt: ahead(121_000) }, expected: false, failPath: "occurredAt" },
    { name: "failure + failure (valid pair)", body: { ...valid(), eventType: "LOGIN_FAILURE", result: "FAILURE" }, expected: true },
    { name: "success event + failure result", body: { ...valid(), eventType: "LOGIN_SUCCESS", result: "FAILURE" }, expected: false, failPath: "result" },
    { name: "failure event + success result", body: { ...valid(), eventType: "LOGIN_FAILURE", result: "SUCCESS" }, expected: false, failPath: "result" },
    { name: "userAgent 500 chars", body: { ...valid(), userAgent: "a".repeat(500) }, expected: true },
    { name: "userAgent 501 chars", body: { ...valid(), userAgent: "a".repeat(501) }, expected: false, failPath: "userAgent" },
    { name: "userAgent whitespace", body: { ...valid(), userAgent: "   " }, expected: false, failPath: "userAgent" },
    { name: "sourceApp known", body: { ...valid(), sourceApp: "demo-app" }, expected: true },
    { name: "sourceApp unknown", body: { ...valid(), sourceApp: "nonsense-app" }, expected: false, failPath: "sourceApp" },
    { name: "failureReason 255 chars", body: { ...valid(), eventType: "LOGIN_FAILURE", result: "FAILURE", failureReason: "a".repeat(255) }, expected: true },
    { name: "failureReason 256 chars", body: { ...valid(), eventType: "LOGIN_FAILURE", result: "FAILURE", failureReason: "a".repeat(256) }, expected: false, failPath: "failureReason" },
    { name: "failureReason whitespace", body: { ...valid(), eventType: "LOGIN_FAILURE", result: "FAILURE", failureReason: "   " }, expected: false, failPath: "failureReason" },
    { name: "failureReason on success", body: { ...valid(), failureReason: "bad password" }, expected: false, failPath: "failureReason" },
    { name: "failureReason on failure", body: { ...valid(), eventType: "LOGIN_FAILURE", result: "FAILURE", failureReason: "bad password" }, expected: true },
    { name: "unknown key: password", body: { ...valid(), password: "x" }, expected: false, failCode: "unrecognized_keys" },
    { name: "server field: userIdNormalized", body: { ...valid(), userIdNormalized: "evil" }, expected: false, failCode: "unrecognized_keys" },
    { name: "server field: country", body: { ...valid(), country: "RO" }, expected: false, failCode: "unrecognized_keys" },
    { name: "rawMetadata clean", body: { ...valid(), rawMetadata: { requestId: "abc" } }, expected: true },
    { name: "rawMetadata password", body: { ...valid(), rawMetadata: { password: "x" } }, expected: false, failPath: "rawMetadata" },
    { name: "rawMetadata nested auth", body: { ...valid(), rawMetadata: { headers: { Authorization: "x" } } }, expected: false, failPath: "rawMetadata" },
    { name: "rawMetadata at cap", body: { ...valid(), rawMetadata: { k: "a".repeat(1992) } }, expected: true },
    { name: "rawMetadata over cap", body: { ...valid(), rawMetadata: { k: "a".repeat(1993) } }, expected: false, failPath: "rawMetadata" },
    { name: "rawMetadata string", body: { ...valid(), rawMetadata: "just a string" }, expected: false, failPath: "rawMetadata" },
    { name: "rawMetadata array", body: { ...valid(), rawMetadata: ["a"] }, expected: false, failPath: "rawMetadata" },
];

for (const { name, body, expected, failPath, failCode } of cases){
    const result = AuthEventInput.safeParse(body);
    assert.equal(result.success, expected, `${name}: wrong success value`);
    if (!result.success){
        const issue = result.error.issues[0]
        if (failPath !== undefined){
            assert.equal(issue.path[0], failPath, `${name}: failed on wrong field`);
        }
        if (failCode !== undefined){
             assert.equal(issue.code, failCode, `${name}: wrong error code`);
        }
        assert.ok(failPath !== undefined || failCode !== undefined, `${name}: rejected case needs failPath or failCode`);
        console.log(result.error.issues);
    } else if (name === "padded user") {
        assert.equal(result.data.userIdentifier, "Alice@Example.com", "padding not stripped");
    }
    console.log(`PASS: ${name}`);
}
console.log(`all cases passed (tolerance ${FUTURE_TOLERANCE_MS / 1000}s)`);