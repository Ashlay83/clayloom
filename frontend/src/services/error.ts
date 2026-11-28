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