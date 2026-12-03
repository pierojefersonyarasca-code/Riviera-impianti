const sharp=require('sharp');
const fs=require('node:fs');
const path=require('node:path');
const fonts=[["inter","Inter",[400,500,600,800,900]],["space-grotesk","Space Grotesk",[500,700]],["archivo","Archivo",[800,900]],["ibm-plex-sans","IBM Plex Sans",[400,500,600,700]]];
function copyFonts(){fs.mkdirSync('fonts',{recursive:true});for(const [slug,family,weights] of fonts){const dir=path.join('node_modules','@fontsource',slug);for(const w of weights){const name=slug+'-latin-'+w+'-normal.woff2';fs.copyFileSync(path.join(dir,'files',name),path.join('fonts',name));}fs.copyFileSync(path.join(dir,'LICENSE'),path.join('fonts',slug+'-LICENSE.txt'));}}

async function main(){copyFonts();for(const [source,target,width,quality] of [["DF7CB7B5-240D-4047-B627-83602C641A1C.PNG","hero-optimized.webp",1600,84],["F1D73222-F3F3-4650-9126-D4F8FD7CAF8A.PNG","welder-optimized.webp",1200,82]]){await sharp(source).resize({width,withoutEnlargement:true}).webp({quality}).toFile(target);}}
main().catch(e=>{console.error(e.message);process.exit(1)});
