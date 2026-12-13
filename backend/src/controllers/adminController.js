const adminService = require('../services/adminService');

async function getStats(req, res, next) {
  try {
    const stats = await adminService.getAdminDashboardStats();
    return res.status(200).json(stats);
  } catch (err) {
    return next(err);
  }
}

module.exports = { getStats };

