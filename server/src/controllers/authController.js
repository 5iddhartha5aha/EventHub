import { authService } from '../services/authService.js';

export const authController = {
  register: async (req, res) => res.status(201).json(await authService.register(req.body)),
  google: async (req, res) => res.json(await authService.loginWithGoogle(req.body)),
  login: async (req, res) => res.json(await authService.login(req.body)),
};
