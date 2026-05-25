
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const RETELL_API_KEY = "key_bdf392e2ad240b391fb5189e24df";
    const body = await req.json();

    // Check if this is a web call creation request (Frontend)
    if (body.agent_id && !body.event) {
        console.log('Initiating Retell v2 web call creation for agent:', body.agent_id);

        const response = await fetch('https://api.retellai.com/v2/create-web-call', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${RETELL_API_KEY}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ agent_id: body.agent_id }),
        });

        const responseText = await response.text();
        console.log(`Retell API Response:`, responseText);

        return new Response(responseText, {
          status: response.status,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
    }

    // Default Webhook/Action processing (Fallback for backward compatibility)
    console.log("Generic Webhook/Action Event received:", body.event || "unknown");
    return new Response(JSON.stringify({ success: true, message: "Action processed" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200
    });

  } catch (error) {
    console.error('Error in quick-endpoint:', error.message);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
