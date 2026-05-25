
const API_KEY = "key_bdf392e2ad240b391fb5189e24df";
const AGENT_ID = "agent_edd2377c1b56c086f13addabbb";

const endpoints = [
    "https://api.retellai.com/v2/create-web-call",
];

async function testEndpoint(url: string) {
    console.log(`Testing Direct Retell API: ${url}`);
    try {
        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${API_KEY}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                agent_id: AGENT_ID,
            }),
        });

        const text = await response.text();
        let json;
        try {
            json = JSON.parse(text);
        } catch (e) {
            json = { error: "Failed to parse JSON" };
        }
        
        console.log(`Status: ${response.status}`);
        console.log(`Access Token present: ${!!json.access_token}`);
        if (json.access_token) {
            console.log(`Access Token: ${json.access_token.substring(0, 20)}...`);
            return true;
        } else {
            console.log(`Full response: ${text.substring(0, 300)}`);
        }
    } catch (error: any) {
        console.error(`Error fetching ${url}:`, error.message);
    }
    return false;
}

async function testSupabaseFunction(name: string) {
    console.log(`Testing Supabase Function: ${name}`);
    const SUPABASE_URL = "https://tdrcocmvbcumbjxpopll.supabase.co";
    const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRkcmNvY212YmN1bWJqeHBvcGxsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njg5MzAyNTcsImV4cCI6MjA4NDUwNjI1N30.vTcoZg4XhsTFykWMwJy_lbAGiD3FC4RzXm29CSp7SiE";
    
    try {
        const response = await fetch(`${SUPABASE_URL}/functions/v1/${name}`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                agent_id: AGENT_ID,
            }),
        });

        const text = await response.text();
        console.log(`Supabase (${name}) Status: ${response.status}`);
        console.log(`Supabase (${name}) Response: ${text}`);

        if (response.ok) {
            const json = JSON.parse(text);
            if (json.access_token) {
                console.log(`>>> SUCCESS! Supabase function ${name} is working and returned access_token.`);
                return true;
            } else {
                console.log(`>>> WARNING: Supabase function ${name} worked but NO access_token in response.`);
            }
        }
    } catch (error: any) {
        console.error(`Error fetching Supabase function ${name}:`, error.message);
    }
    return false;
}

async function run() {
    await testEndpoint(endpoints[0]);
    console.log("-------------------");
    await testSupabaseFunction("quick-endpoint");
    console.log("-------------------");
    await testSupabaseFunction("retell-web-call");
}

run();
