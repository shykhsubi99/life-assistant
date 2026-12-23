export function validateJsonObject(request, response, next) {
  if (!request.body || typeof request.body !== 'object' || Array.isArray(request.body)) {
    return response.status(400).json({
      status: 'error',
      message: 'Request body must be a JSON object.',
    })
  }

  next()
}
