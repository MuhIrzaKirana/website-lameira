export class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly details?: unknown,
  ) {
    super(message)
  }
}

export const badRequest = (message: string, details?: unknown) => new HttpError(400, message, details)
export const notFound = (message = 'Data tidak ditemukan') => new HttpError(404, message)
export const conflict = (message: string, details?: unknown) => new HttpError(409, message, details)
export const unauthorized = (message = 'Silakan masuk terlebih dahulu') => new HttpError(401, message)
export const forbidden = (message = 'Akses khusus admin basecamp') => new HttpError(403, message)
