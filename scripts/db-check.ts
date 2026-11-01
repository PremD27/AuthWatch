import 'dotenv/config';
import { db } from "../lib/db";
import assert from "node:assert/strict";

async function main() {
    let createdId: string | undefined;

    try{
        const created = await db.authEvent.create({
            data: {
                occurredAt: new Date(),
                eventType: "LOGIN_SUCCESS",
                result: "SUCCESS",
                userIdentifier: "Alice@Example.com",
                userIdNormalized: "alice@example.com",
                ipAddress: "203.0.113.5",
            }
        });

        createdId = created.id;
    
        const queriedEvent = await db.authEvent.findUnique({
            where: {id: createdId}
        });

        assert.ok(queriedEvent, "Row not found on read-back");
        assert.ok(queriedEvent.ingestedAt instanceof Date, "ingestedAt not populated");
        assert.ok(queriedEvent.id, "id not populated");
        assert.equal(queriedEvent.rawMetadata, null, "rawMetadata should be null");
        assert.equal(queriedEvent.latitude, null, "latitude should be null");
        assert.equal(queriedEvent.country, null, "country should be null");
        assert.equal(queriedEvent.ipAddress, "203.0.113.5");
        assert.equal(queriedEvent.userIdentifier, "Alice@Example.com"); 

        console.log(queriedEvent);
        console.log("db-check passed");
    } catch (error) {
        console.error(error);
        process.exitCode = 1;
    } finally {
        if (createdId) {
            await db.authEvent.delete({
                where: { id: createdId }
            });
        }

        await db.$disconnect();
    }
}

main().catch((e) => { console.log(e); process.exitCode = 1; });