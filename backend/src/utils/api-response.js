export const respond = (res, data, message = 'Request successful.', status = 200, pagination) =>
  res.status(status).json({ success: true, message, data, ...(pagination ? { pagination } : {}) });
