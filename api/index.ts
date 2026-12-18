import '../server/src/config.js';
import { resolveAI } from '../server/src/ai/index.js';
import { createApp } from '../server/src/app.js';

const ai = resolveAI(process.env);
const app = createApp({ provider: ai.provider, aiIssue: ai.issue });

export default app;
