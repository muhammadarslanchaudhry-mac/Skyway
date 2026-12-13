export function notFoundHandler(req, res) {
  res.status(404).json({
    ok: false,
    error: `Route not found: ${req.method} ${req.originalUrl}`,
  })
}

export function errorHandler(err, _req, res, _next) {
  let statusCode = err.statusCode ?? 500
  let message = err.message ?? 'Internal server error'
  let details = err.details ?? null

  if (err.name === 'CastError') {
    statusCode = 400
    message = `Invalid identifier for ${err.path}`
  } else if (err.name === 'ValidationError') {
    statusCode = 400
    details = Object.values(err.errors).map((e) => ({ path: e.path, message: e.message }))
    message = details[0]?.message ?? 'Database validation failed'
  } else if (err.code === 11000) {
    statusCode = 409
    const field = Object.keys(err.keyPattern ?? {})[0] ?? 'field'
    message = `A record with that ${field} already exists.`
  }

  const payload = {
    ok: false,
    error: message,
  }
  if (details) payload.details = details

  res.status(statusCode).json(payload)
}
