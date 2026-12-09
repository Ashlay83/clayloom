export const imageUrl = (url:string,width:number):string=>
    url.includes('/upload/')
        ?url.replace('upload',`/upload/w_${width},c_limit,f_auto,q_auto/`)
        :url;