export function pickAllowedFields(body, allowedFields) {
  if (Object.keys(body).some((field) => !allowedFields.includes(field))) {
    return null
  }

  return Object.fromEntries(
    allowedFields
      .filter((field) => Object.hasOwn(body, field))
      .map((field) => [field, body[field]])
  )
}
