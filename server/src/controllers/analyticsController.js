import { analyticsService } from '../services/analyticsService.js';

export const analyticsController = {
  overview: async (req, res) => res.json(await analyticsService.overview(req.query)),
};
