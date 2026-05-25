
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req: Request) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // API KEY is hardcoded for stability as requested by the user previously
    const RETELL_API_KEY = "key_bdf392e2ad240b391fb5189e24df";

    if (!RETELL_API_KEY) {
      throw new Error('RETELL_API_KEY is not configured');
    }

    const { agent_id } = await req.json();

    if (!agent_id) {
      throw new Error('agent_id is required in the request body');
    }

    console.log('Initiating Retell v2 web call creation for agent:', agent_id);

    // Create a web call using Retell API (Verified v2 endpoint)
    const response = await fetch('https://api.retellai.com/v2/create-web-call', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${RETELL_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        agent_id: agent_id,
      }),
    });

    const responseText = await response.text();
    console.log(`Retell API Response [${response.status}]:`, responseText);

    if (!response.ok) {
      return new Response(JSON.stringify({
        error: `Retell API error: ${response.status}`,
        details: responseText
      }), {
        status: response.status,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Success response contains access_token and call_id
    return new Response(responseText, {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('Error in retell-web-call function:', error.message);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
