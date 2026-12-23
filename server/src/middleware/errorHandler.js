export function errorHandler(error, _request, response, next) {
  if (response.headersSent) {
    return next(error)
  }

  if (error.name === 'ValidationError') {
    return response.status(400).json({
      status: 'error',
      message: 'Validation failed.',
      fields: Object.keys(error.errors),
    })
  }

  if (error.name === 'CastError') {
    return response.status(400).json({
      status: 'error',
      message: 'Invalid data value.',
    })
  }

  if (error.code === 11000) {
    return response.status(409).json({
      status: 'error',
      message: 'A record with that unique value already exists.',
    })
  }

  if (error.code === 'JWT_SECRET_CONFIG_INVALID') {
    return response.status(500).json({
      status: 'error',
      message: 'Authentication service is not configured.',
    })
  }

  if (error.status >= 400 && error.status < 500) {
    return response.status(error.status).json({
      status: 'error',
      message: error.type === 'entity.parse.failed' ? 'Invalid JSON body.' : 'Invalid request.',
    })
  }

  console.error(`Request failed (${error.name || 'Error'}).`)
  response.status(500).json({
    status: 'error',
    message: 'Internal server error',
  })
}
