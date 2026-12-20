import 'dotenv/config'
const { cfg } = await import('./config.js')
const { createApp } = await import('./app.js')

createApp().listen(cfg.port, () => console.log(`AssistAI API on port ${cfg.port} (AI: ${cfg.provider})`))
