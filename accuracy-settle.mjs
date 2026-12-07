import { runAccuracySettlement } from '../lib/backend.mjs';

export const config = { schedule: '*/15 * * * *' };
export default runAccuracySettlement;
