export function success<T>(data: T, message?: string) {
  return { success: true, data, ...(message ? { message } : {}) };
}
