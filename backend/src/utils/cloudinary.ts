import {v2 as cloudinary } from 'cloudinary';

const required =(name:string):string=>{
    const value = process.env[name];
    if(!value)throw new Error(`Missing environment variable:${name}`);
    return value;
}

let configured =false;

const configure = ()=>{
    if(configured)return;
    cloudinary.config({
        cloud_name:required('CLOUDINARY_CLOUD_NAME'),
        api_key:required('CLOUDINARY_API_KEY'),
        api_secret:required('CLOUDINARY_API_SECRET'),
    });

    configured =true;
};

export type UploadedImage={url:string;publicId:string};

export const uploadImage=(buffer:Buffer,folder:string):Promise<UploadedImage>=>
    new Promise((resolve,reject)=>{
        configure();

        const stream= cloudinary.uploader.upload_stream(
            { folder,resource_type:'image'},
            (error,result)=>{
                if(error||!result){
                    reject(error??new Error('Upload Failed'));

                }else{
                    resolve({url:result.secure_url,publicId:result.public_id});
                }
            },
        );

        stream.end(buffer);
    });

export const deleteImage = async (publicId: string): Promise<void> => {
    configure();
    await cloudinary.uploader.destroy(publicId, { resource_type: 'image', invalidate: true });
};