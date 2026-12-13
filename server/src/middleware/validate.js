import { AppError } from '../utils/AppError.js'

export function validateBody(schema) {
  return (req, _res, next) => {
    const result = schema.safeParse(req.body)
    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message,
      }))
      return next(new AppError(details[0]?.message ?? 'Invalid request payload', 400, details))
    }
    req.body = result.data
    return next()
  }
}
