const eventService = require('../services/eventService');

async function create(req, res, next) {
  try {
    const event = await eventService.createEvent(req.body);
    return res.status(201).json({ event });
  } catch (err) {
    return next(err);
  }
}

async function list(req, res, next) {
  try {
    const result = await eventService.listEvents({
      page: req.query.page,
      limit: req.query.limit,
      sort: req.query.sort,
      includePast: req.query.includePast === 'true',
    });
    return res.status(200).json(result);
  } catch (err) {
    return next(err);
  }
}

async function search(req, res, next) {
  try {
    const result = await eventService.searchEvents(req.query);
    return res.status(200).json(result);
  } catch (err) {
    return next(err);
  }
}

async function getById(req, res, next) {
  try {
    const event = await eventService.getEventById(req.params.id);
    return res.status(200).json({ event });
  } catch (err) {
    return next(err);
  }
}

async function update(req, res, next) {
  try {
    const event = await eventService.updateEvent(req.params.id, req.body);
    return res.status(200).json({ event });
  } catch (err) {
    return next(err);
  }
}

async function remove(req, res, next) {
  try {
    const result = await eventService.deleteEvent(req.params.id);
    return res.status(200).json(result);
  } catch (err) {
    return next(err);
  }
}

async function addSeats(req, res, next) {
  try {
    const event = await eventService.addSeats(req.params.id, req.body.seats);
    return res.status(200).json({ event });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  create,
  list,
  search,
  getById,
  update,
  remove,
  addSeats,
};

