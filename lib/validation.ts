import * as z from 'zod';

export const FUTURE_TOLERANCE_MS = 2 * 60 * 1000; // 2 minute future clock skew tolerance in milliseconds
const MAX_METADATA_CHARS = 2000;

const REQUIRED_RESULT = {
    LOGIN_SUCCESS: "SUCCESS",
    LOGIN_FAILURE: "FAILURE",
} as const;

export const AuthEventInput = z.strictObject({
    userIdentifier: z.string().trim().min(1).max(254),
    ipAddress: z.union([z.ipv4(), z.ipv6()]),
    eventType: z.enum(["LOGIN_SUCCESS", "LOGIN_FAILURE"]),
    result: z.enum(["SUCCESS", "FAILURE"]),
    occurredAt: z.iso.datetime({ offset: true }).transform(dateTime => new Date(dateTime)).refine(date => date.getTime() <= Date.now() + FUTURE_TOLERANCE_MS, `occurredAt must not be more than ${FUTURE_TOLERANCE_MS / 60000} minutes in the future`),
    userAgent: z.string().trim().min(1).max(500).optional(),
    sourceApp: z.enum(["demo-app", "seed-script"]).optional(),
    failureReason: z.string().trim().min(1).max(255).optional(),
    rawMetadata: z.record(z.string(), z.json()).refine((m) => JSON.stringify(m).length <= MAX_METADATA_CHARS, {
    message: `rawMetadata must be at most ${MAX_METADATA_CHARS} characters when serialized`,
    }).refine((m) => findCredentialKey(m) === null, {
        message: "rawMetadata contains a credential-like key or is nested too deeply",
    }).optional(),
}).refine(
    (auth) => REQUIRED_RESULT[auth.eventType] === auth.result,
    {
        message: "eventType and result must agree (LOGIN_SUCCESS with SUCCESS, LOGIN_FAILURE with FAILURE)",
        path: ["result"],
    },
).refine(
    (auth) => !(auth.result === "SUCCESS" && auth.failureReason !== undefined),
    { message: "failureReason is only allowed on failed logins", path: ["failureReason"] }
);

// Recursive function to find first suspicious key

const DENYLIST = ["password", "passwd", "token", "secret", "authorization", "cookie", "session", "apikey"];
const MAX_DEPTH = 10;

function normalizeKey(key: string): string {
    return key.toLowerCase().replace(/[_-]/g, "");
}

function isCredentialKey(key: string): boolean {
    const normalizedKey = normalizeKey(key);
    return DENYLIST.some(denyKey => normalizedKey.includes(denyKey));
}

export function findCredentialKey(value: unknown, depth = 0): string | null{
    if (depth > MAX_DEPTH){
        return "<too deep>";
    }

    if (Array.isArray(value)){
        for (const item of value){
            const found = findCredentialKey(item, depth + 1);
            if (found !== null) return found;
        }
    } else if (value !== null && typeof value === 'object'){
        for (const [key, child] of Object.entries(value)){
            if (isCredentialKey(key)){
                return key;
            }

            const found = findCredentialKey(child, depth + 1);
            if (found !== null) return found;
        }
    } 
    return null;
}