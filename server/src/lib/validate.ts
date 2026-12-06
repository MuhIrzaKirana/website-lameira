import { z } from 'zod'
import { badRequest } from './httpError.js'

/** Parses input with a zod schema and converts failures into a 400 with readable field messages */
export function parseWith<S extends z.ZodType>(schema: S, input: unknown): z.infer<S> {
  const result = schema.safeParse(input)
  if (result.success) return result.data
  const details = result.error.issues.map((issue) => ({ field: issue.path.join('.'), message: issue.message }))
  throw badRequest(`Input tidak valid: ${details.map((d) => `${d.field || 'body'} — ${d.message}`).join('; ')}`, details)
}
