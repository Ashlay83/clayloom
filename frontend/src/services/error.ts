export class ApiError extends Error{
    details:string[];
    constructor(message:string, details:string[]=[]){
        super(message);
        this.name= 'ApiError';
        this.details= details;
    }
}

export class UnauthorizedError extends Error {
  constructor() {
    super('Session expired');
    this.name = 'UnauthorizedError';
  }
}
export async function readApiError(response: Response): Promise<ApiError> {
  const body = (await response.json().catch(() => null)) as
    | { error?: string; details?: string[] }
    | null;
  return new ApiError(
    body?.error ?? `Request failed (${response.status})`,
    body?.details ?? [],
  );
}