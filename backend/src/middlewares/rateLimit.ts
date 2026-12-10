import rateLimit  from "express-rate-limit";

const FIFTEEN_MINUTES = 15 * 60 *1000;

function createLimiter(limit:number, message:string,skipSuccessfulRequests=false)   {
    return rateLimit({
        windowMs:FIFTEEN_MINUTES,
        limit,
        skipSuccessfulRequests,
        standardHeaders:'draft-7',
        legacyHeaders:false,
        message:{error:message},
        skip:()=>process.env.NODE_ENV==='test'

    });
}


export const loginLimiter = createLimiter(10,'Too many login attempts,Please try again later',true);
export const orderLimiter = createLimiter(20,'Too many orders, Please try again later');
export const customOrderLimiter = createLimiter(20,'Too many requests , Please try again later');
export const trackLimiter = createLimiter(30,'Too many tracking attempts , Please try again later');