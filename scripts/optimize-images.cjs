const sharp=require('sharp');
async function main(){for(const [source,target,width,quality] of [["DF7CB7B5-240D-4047-B627-83602C641A1C.PNG","hero-optimized.webp",1600,84],["F1D73222-F3F3-4650-9126-D4F8FD7CAF8A.PNG","welder-optimized.webp",1200,82]]){await sharp(source).resize({width,withoutEnlargement:true}).webp({quality}).toFile(target);}}
main().catch(e=>{console.error(e.message);process.exit(1)});
