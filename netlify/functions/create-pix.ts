import type { Handler } from "@netlify/functions";

const handler: Handler = async (event) => {
  const corsHeaders = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
  };

  if (event.httpMethod === "OPTIONS") {
    return { statusCode: 200, headers: corsHeaders, body: "" };
  }

  if (event.httpMethod !== "POST") {
    return {
      statusCode: 405,
      headers: corsHeaders,
      body: JSON.stringify({ error: "Method not allowed" }),
    };
  }

  const VENO_API_KEY = process.env.VENO_API_KEY;
  if (!VENO_API_KEY) {
    return {
      statusCode: 500,
      headers: corsHeaders,
      body: JSON.stringify({ error: "VENO_API_KEY not configured" }),
    };
  }

  try {
    const data = JSON.parse(event.body || "{}");

    // Validate required fields
    if (!data.amount || data.amount < 100) {
      return {
        statusCode: 400,
        headers: corsHeaders,
        body: JSON.stringify({ error: "amount must be at least 100 (centavos)" }),
      };
    }

    const payload: Record<string, unknown> = {
      amount: data.amount,
      description: data.description || "Pedido via loja",
      external_id: data.external_id || `pedido-${Date.now()}`,
      payer: {
        name: data.payer?.name,
        document: data.payer?.document,
        phone: data.payer?.phone,
        address: data.payer?.address,
        city: data.payer?.city,
        state: data.payer?.state,
        zip_code: data.payer?.zip_code,
      },
    };

    // Add UTM params if present
    if (data.utm_source) payload.utm_source = data.utm_source;
    if (data.utm_campaign) payload.utm_campaign = data.utm_campaign;
    if (data.utm_medium) payload.utm_medium = data.utm_medium;
    if (data.utm_content) payload.utm_content = data.utm_content;
    if (data.utm_term) payload.utm_term = data.utm_term;
    if (data.src) payload.src = data.src;
    if (data.sck) payload.sck = data.sck;

    const response = await fetch("https://beta.venopayments.com/api/v1/pix", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${VENO_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    const result = await response.json();

    if (!response.ok) {
      return {
        statusCode: response.status,
        headers: corsHeaders,
        body: JSON.stringify(result),
      };
    }

    return {
      statusCode: 201,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      body: JSON.stringify(result),
    };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return {
      statusCode: 500,
      headers: corsHeaders,
      body: JSON.stringify({ error: message }),
    };
  }
};

export { handler };
