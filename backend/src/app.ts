import express from 'express';
import {router as productRouter}  from './routes/product.js';
import {router as loginRouter}  from './routes/login.js';
import { errorHandler } from './middlewares/errorHandler.js';
import { router as ordersRouter } from './routes/order.js';
import { router as uploadRouter } from './routes/upload.js';
import path from 'node:path';

const app = express();
app.set('trust-proxy',1);
app.use(express.json());

app.get('/api/health',(req,res)=>{
    res.json({
        status:'ok'
    });
});
app.use('/api/login',loginRouter);
app.use('/api/products',productRouter);
app.use('/api/orders', ordersRouter);
app.use('/api/upload', uploadRouter);
if (process.env.NODE_ENV === 'production') {
  const frontendDist = path.resolve(import.meta.dirname, '../../frontend/dist');

  app.use(express.static(frontendDist));

  app.get('/{*splat}', (req, res, next) => {
    if (req.path.startsWith('/api')) {
      next();
      return;
    }
    res.sendFile('index.html', { root: frontendDist });
  });
}
app.use((_req, res) => {
  res.status(404).json({ error: 'Unknown endpoint' });
});

app.use(errorHandler);
export {app};