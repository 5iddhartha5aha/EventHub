import { eventService } from '../services/eventService.js';

export const eventController = {
  create: async (req, res) => res.status(201).json({ event: await eventService.create(req.body) }),
  list: async (req, res) => res.json(await eventService.list(req.query)),
  search: async (req, res) => res.json(await eventService.search(req.query)),
  update: async (req, res) => res.json({ event: await eventService.update(req.params.id, req.body) }),
  remove: async (req, res) => {
    await eventService.remove(req.params.id);
    res.json({ message: 'Event deleted' });
  },
  addSeats: async (req, res) => res.json({ event: await eventService.addSeats(req.params.id, req.body?.seats) }),
};
