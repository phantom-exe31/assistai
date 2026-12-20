const env = process.env
const want = env.AI_PROVIDER || 'mock'
const apiKey = env.AI_API_KEY || ''
const model = env.AI_MODEL || ''
const baseUrl = (env.AI_BASE_URL || '').replace(/\/$/, '')

let provider = want
if (want === 'anthropic' && !(apiKey && model)) provider = 'mock'
if (want === 'openai' && !(apiKey && model && baseUrl)) provider = 'mock'
if (!['mock', 'openai', 'anthropic'].includes(provider)) provider = 'mock'
if (provider !== want) console.warn(`AI_PROVIDER=${want} is missing settings (key, model${want === 'openai' ? ', base URL' : ''}); running in mock mode.`)

export const cfg = {
  port: Number(env.PORT) || 3001,
  origins: (env.FRONTEND_ORIGIN || 'http://localhost:5173').split(',').map((s) => s.trim().replace(/\/$/, '')).filter(Boolean),
  adminToken: (env.ADMIN_TOKEN || '').length >= 16 ? env.ADMIN_TOKEN : '',
  business: env.BUSINESS_NAME || 'Demo Company',
  provider, apiKey, model, baseUrl,
  supabaseUrl: env.SUPABASE_URL || '', supabaseKey: env.SUPABASE_SERVICE_KEY || '',
  dataFile: env.DATA_FILE || './data/db.json',
}
if (!cfg.adminToken) console.warn('ADMIN_TOKEN is missing or shorter than 16 characters: the admin API is disabled.')
