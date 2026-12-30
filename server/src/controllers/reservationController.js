import { reservationService as service } from '../services/reservationService.js';

export const reservationController = {
  reserve: async (req, res) =>
    res.status(201).json({ reservation: await service.reserve(req.user.id, req.params.id, req.body?.tickets) }),
  mine: async (req, res) => res.json(await service.mine(req.user.id)),
  confirm: async (req, res) => res.status(201).json({ booking: await service.confirm(req.user.id, req.params.id) }),
  release: async (req, res) => {
    await service.release(req.user.id, req.params.id);
    res.json({ released: true });
  },
};
