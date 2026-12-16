// Thrown when the server answers with anything other than success.
export class ApiError extends Error {
  readonly path: string
  readonly status: number
  readonly detail: string
  // Messages by field name, when the server rejected particular values.
  readonly errors: Record<string, string[]>

  constructor(path: string, status: number, body: { detail?: string; errors?: Record<string, string[]> } | null) {
    super(`The server answered ${status}`)
    this.path = path
    this.status = status
    this.detail = body?.detail ?? ''
    this.errors = body?.errors ?? {}
  }
}

// Every call to the server goes through here. T is the type of the answer we expect.
// The browser adds the sign-in cookie by itself.
export async function request<T>(
  method: 'GET' | 'PUT' | 'POST' | 'DELETE',
  path: string,
  body?: unknown,
  // Give up eventually, so one stuck request can't block the rest. Long enough for Render to wake up.
  timeoutMs = 90_000,
): Promise<T> {
  const response = await fetch(path, {
    method,
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(timeoutMs),
  })

  // Some answers are empty (signing in, for example), and error pages may not be JSON.
  const isJson = response.headers.get('Content-Type')?.includes('json') ?? false
  const data = isJson ? await response.json() : null

  if (!response.ok) throw new ApiError(path, response.status, data)
  return data as T
}
