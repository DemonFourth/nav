import { getAIConfig } from './_shared.js'

export function buildStatusPayload(status, isAuthenticated) {
  const payload = { success: true, enabled: status.enabled };
  if (isAuthenticated) {
    payload.source = status.source;
    payload.baseUrl = status.baseUrl;
    payload.model = status.model;
  }
  return payload;
}

export async function onRequestGet(context) {
  const { env } = context;
  
  try {
    const config = await getAIConfig(env)
    const hasEnvKey = !!env.OPENAI_API_KEY
    
    let hasDbKey = false
    if (!hasEnvKey) {
      const result = await env.DB.prepare(
        'SELECT value FROM settings WHERE key = ?'
      ).bind('secret_openai_api_key').first()
      
      hasDbKey = !!result?.value
    }
    
    const enabled = !!config.apiKey

    const isAuthenticated = context.data?.auth?.verified === true;

    return new Response(JSON.stringify(buildStatusPayload({
      enabled,
      source: hasEnvKey ? 'env' : (hasDbKey ? 'db' : 'none'),
      baseUrl: config.baseUrl,
      model: config.model
    }, isAuthenticated)), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    })
  } catch (error) {
    return new Response(JSON.stringify({ 
      success: false,
      enabled: false,
      error: 'Failed to check AI status' 
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    })
  }
}
