
const API_KEY = "key_bdf392e2ad240b391fb5189e24df";
const GERMAN_AGENT_ID = "agent_ef62cb46329f4414683ccbfe3f";

async function testAgent() {
    console.log(`Testing German Agent: ${GERMAN_AGENT_ID}`);
    const url = "https://api.retellai.com/v2/create-web-call";

    try {
        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${API_KEY}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                agent_id: GERMAN_AGENT_ID,
            }),
        });

        const text = await response.text();
        console.log(`Status: ${response.status}`);
        console.log(`Response: ${text.substring(0, 300)}`);

        if (response.ok) {
            console.log("SUCCESS: German agent is reachable.");
        } else {
            console.log("FAILURE: German agent returned error.");
        }
    } catch (error) {
        console.error(`Error fetching:`, error);
    }
}

testAgent();
