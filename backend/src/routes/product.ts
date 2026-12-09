import express from 'express';
import {Product} from '../models/product.js'
import { requireAuth } from '../middlewares/auth.js';
import { createProductSchema, updateProductSchema } from '../schemas/product.js';
import { withoutUndefined } from '../utils/object.js';
import { releaseImage } from '../utils/productImages.js';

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


router.post('/', requireAuth, async (req, res) => {
  const input = createProductSchema.parse(req.body);
  const product = await Product.create(withoutUndefined(input));
  res.status(201).json(product);
});


router.patch('/:id',requireAuth,async(req , res)=>{
    const changes = updateProductSchema.parse(req.body);

    const product = await Product.findById(req.params.id);
    if(!product){
        res.status(404).json({error:'Error Product Not Found'});
        return;
    }
    const oldPublicId = product.image?.publicId;

    const { image, ...rest } = changes;
    product.set(withoutUndefined(rest));
    if (image === null) {
        product.set('image', undefined);
    } else if (image) {
        product.set('image', image);
    }
    await product.save();

    const imageChanged =
        image === null || (image !== undefined && image.publicId !== oldPublicId);
    if (oldPublicId && imageChanged) {
        await releaseImage(oldPublicId);
    }

    res.json(product);
    
})

router.delete('/:id', requireAuth, async (req, res) => {
  const deleted = await Product.findByIdAndDelete(req.params.id);

  if (!deleted) {
    res.status(404).json({ error: 'Error Product Not Found' });
    return;
  }

  if (deleted.image) {
    await releaseImage(deleted.image.publicId);
  }

  res.status(204).end();
});

export {router};