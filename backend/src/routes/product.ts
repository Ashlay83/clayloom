import express from 'express';
import {Product} from '../models/product.js'
import { requireAuth } from '../middlewares/auth.js';
import { createProductSchema, updateProductSchema } from '../schemas/product.js';
import { withoutUndefined } from '../utils/object.js';

const router = express.Router();

router.get('/',async (req,res)=>{
    const products= await Product.find({});
    res.json(products);
});

router.get('/:id',async(req,res)=>{
    const product = await Product.findById(req.params.id);

    if(!product){
        res.status(404).json({error:'Error Product Not Found'});
        return;
    }

    res.json(product);
});



router.patch('/:id',requireAuth,async(req , res)=>{
    const changes = updateProductSchema.parse(req.body);

    const product = await Product.findById(req.params.id);
    if(!product){
        res.status(404).json({error:'Error Product Not Found'});
        return;
    }

    product.set(withoutUndefined(changes));
    await product.save();

    res.json(product);
})

router.delete('/:id', requireAuth, async (req, res) => {
  const deleted = await Product.findByIdAndDelete(req.params.id);

  if (!deleted) {
    res.status(404).json({ error: 'Error Product Not Found' });
    return;
  }

  res.status(204).end();
});

export {router};