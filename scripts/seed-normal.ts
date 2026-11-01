const API_URL = "http://localhost:3000/api/events";

const USER_COUNT = 15;
const MIN_SEQUENCES = 3;
const MAX_SEQUENCES = 8;
const MIN_AGE_MS = 5 * 60000; // 5 minutes
const MAX_AGE_MS = 24 * 60 * 60000; // 24 hours

async function sendEvent(event: object): Promise<boolean>{
    try {
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify(event),
        });

        if (response.ok) {
            return true;
        } else{
            console.error(response.status, await response.json());
        }
    } catch (err) {
        if (err instanceof Error) {
            const code = (err.cause as { code?: string } | undefined)?.code;
            console.error("Request failed:", err.message, code);
        }
        return false;
    }

    return false;
}

function randInt(min: number, max: number): number{
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

function buildSequence(user: string, ip: string, startTime: Date): object[] {
    const events: object[] = [];
    let offsetMs = 0;

    const buildEvent = (success: boolean) => ({
        occurredAt: new Date(startTime.getTime() + offsetMs).toISOString(),
        userIdentifier: user,
        ipAddress: ip,
        eventType: success ? "LOGIN_SUCCESS" : "LOGIN_FAILURE",
        result: success ? "SUCCESS" : "FAILURE",
        sourceApp: "seed-script",
    });

    // Simulate real login behaviour sequence
    if (Math.random() < 0.85) {
        events.push(buildEvent(true));
        return events;
    }

    // Pick between 1 and 3 to simulate failures
    const failureCount = randInt(1, 3);

    for (let i = 0; i < failureCount; i++){
        events.push({...buildEvent(false), failureReason: "bad password"});
        offsetMs += randInt(10, 60) * 1000;
    }

    // Add final success
    events.push(buildEvent(true));
    return events;
}

async function main() {
    let sent = 0;
    let failed = 0;

    for (let i = 1; i <= USER_COUNT; i++){
        const user = `user${String(i).padStart(2, "0")}@example.com`;
        const ip = `203.0.113.${i}`;

        const sequenceCount = randInt(MIN_SEQUENCES, MAX_SEQUENCES);

        for (let seq = 0; seq < sequenceCount; seq++){
            const startTime = new Date(Date.now() - randInt(MIN_AGE_MS, MAX_AGE_MS));
            const events = buildSequence(user, ip, startTime);

            for (const event of events){
                const ok = await sendEvent(event);
                if (ok) sent++; else failed++;
            }
        }
    }

    console.log(`sent ${sent}, failed ${failed}`);
    if (failed > 0) process.exitCode = 1;
}

main().catch((err) => {
    console.error(err);
    process.exitCode = 1;
})