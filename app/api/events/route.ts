import type { AuthEvent } from "@/app/generated/prisma/client";
import { db } from "@/lib/db";
import { AuthEventInput } from "@/lib/validation";
import { normalizeIp, normalizeUserId } from "@/scripts/normalize";

export async function POST(request: Request){
    // Parse JSON
    let body: unknown;
    try {
        body = await request.json();
    } catch {
        return Response.json({ error: "Invalid JSON" }, { status: 400 });
    }

    // Validate the JSON against AuthInput shape
    const parsed = AuthEventInput.safeParse(body);

    if (!parsed.success){
        const issues = parsed.error.issues.map(i => ({ path: i.path, message: i.message }));
        return Response.json({ error: "Validation failed", issues}, { status: 400 });
    }

    // Normalize data
    const data = parsed.data;
    const userIdNormalized = normalizeUserId(data.userIdentifier); 

    // Add data to database
    let created: AuthEvent;
    try {
        created = await db.authEvent.create({
            data: {
                occurredAt: data.occurredAt,
                eventType: data.eventType,
                result: data.result,
                userIdentifier: data.userIdentifier,
                userIdNormalized,
                ipAddress: normalizeIp(data.ipAddress),
                country: null,
                region: null,
                city: null,
                latitude: null,
                longitude: null,
                userAgent: data.userAgent,
                failureReason: data.failureReason,
                sourceApp: data.sourceApp,
                rawMetadata: data.rawMetadata,
            }
        });
    } catch (err) {
        console.error(err);
        return Response.json({ error: "Internal error" }, { status: 500 });
    }

    // Return the JSON response
    return Response.json({ id: created.id}, { status: 201 });
}