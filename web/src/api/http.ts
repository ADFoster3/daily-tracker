// Thrown when the server answers with anything other than success.
export class ApiError extends Error {
  readonly status: number
  readonly detail: string
  // Messages by field name, when the server rejected particular values.
  readonly errors: Record<string, string[]>

  constructor(status: number, body: { detail?: string; errors?: Record<string, string[]> } | null) {
    super(`The server answered ${status}`)
    this.status = status
    this.detail = body?.detail ?? ''
    this.errors = body?.errors ?? {}
  }
}

// Every call to the server goes through here. T is the type of the answer we expect.
// The browser adds the sign-in cookie by itself.
export async function request<T>(method: 'GET' | 'PUT' | 'POST', path: string, body?: unknown): Promise<T> {
  const response = await fetch(path, {
    method,
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

  // Some answers are empty (signing in, for example), and error pages may not be JSON.
  const isJson = response.headers.get('Content-Type')?.includes('json') ?? false
  const data = isJson ? await response.json() : null

  if (!response.ok) throw new ApiError(response.status, data)
  return data as T
}
