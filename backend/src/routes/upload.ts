import {Router} from 'express';
import multer from 'multer';
import rateLimit from 'express-rate-limit';
import { requireAuth } from '../middlewares/auth.js';
import { uploadImage } from '../utils/cloudinary.js';
import { detectImageType } from '../utils/imageType.js';

const ALLOWED_TYPES =['image/jpeg','image/png','image/webp'];
const MAX_IMAGE_BYTES= 5*1024 * 1024 ;

const upload = multer({
    storage:multer.memoryStorage(),
    limits:{fileSize:MAX_IMAGE_BYTES,files:1},
});

const router = Router();

// Public route, so cap how many photos one visitor can upload
const customPhotoLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    limit: 20,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { error: 'Too many uploads, please try again later' },
});


router.post('/',requireAuth,upload.single('image'),async(req,res)=>{
    const file = req.file;

    if(!file){
        res.status(400).json({error:'No image uploaded'});
        return;
    }

        if (!detectImageType(file.buffer)) {
        res.status(400).json({ error: 'Only JPEG, PNG or WebP images are allowed' });
        return;
    }

    const image= await uploadImage(file.buffer,'clayloom/products');
    res.status(201).json(image);

});


// PUBLIC: a customer's reference photo for a custom request (no login)
router.post('/custom-photo', customPhotoLimiter,upload.single('image'), async (req, res) => {
    const file = req.file;

    if (!file) {
        res.status(400).json({ error: 'No image uploaded' });
        return;
    }

    if (!detectImageType(file.buffer)) {
        res.status(400).json({ error: 'Only JPEG, PNG or WebP images are allowed' });
        return;
    }

    const image = await uploadImage(file.buffer, 'clayloom/custom-requests');
    res.status(201).json(image);
});

export{router};