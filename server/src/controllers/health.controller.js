export function getHealth(_request, response) {
  response.status(200).json({
    status: 'ok',
    service: 'life-assistant-api',
    timestamp: new Date().toISOString(),
  })
}
