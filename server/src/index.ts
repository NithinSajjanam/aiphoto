import './config.js';
import { resolveAI } from './ai/index.js';
import { createApp } from './app.js';

const port = Number(process.env.PORT) || 8787;
const ai = resolveAI(process.env);
const app = createApp({ provider: ai.provider, aiIssue: ai.issue });

app.listen(port, '0.0.0.0', () => {
  console.log(`[api] DatePe Photo Coach API listening on http://localhost:${port}`);
  if (ai.provider) {
    console.log(`[api] AI provider: ${ai.provider.label} (${ai.provider.model})`);
  } else {
    console.warn(`[api] AI provider not configured: ${ai.issue}`);
  }
});
