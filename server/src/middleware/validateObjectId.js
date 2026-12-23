import mongoose from 'mongoose'

export function validateObjectId(parameter = 'id') {
  return function validateId(request, response, next) {
    if (!mongoose.isObjectIdOrHexString(request.params[parameter])) {
      return response.status(400).json({
        status: 'error',
        message: 'Invalid resource ID.',
      })
    }

    next()
  }
}
