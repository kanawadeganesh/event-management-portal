import { stats as getStats } from './admin.service.js';
import { respond } from '../../utils/api-response.js';
export const stats = async (req, res) => respond(res, await getStats(req.validated.query.timezone));
