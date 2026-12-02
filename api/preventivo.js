const nodemailer=require('nodemailer');
const Busboy=require('busboy');
const path=require('node:path');
module.exports=async function(req,res){
res.setHeader('Cache-Control','no-store');
if(req.method!=='POST')return res.status(405).json({message:'Metodo non consentito.'});
if(!process.env.SMTP_PASSWORD)return res.status(503).json({message:'Invio automatico non ancora attivo.'});
try{
const fields=Object.create(null),attachments=[];let bytes=0,invalid=false;
await new Promise((resolve,reject)=>{
const bb=Busboy({headers:req.headers,limits:{files:6,fields:10,fieldSize:10000,fileSize:3*1024*1024,parts:18}});
bb.on('field',(name,value,info)=>{if(info.valueTruncated)invalid=true;fields[name]=value});
bb.on('file',(name,stream,info)=>{const chunks=[];const filename=path.basename(info.filename||'').replace(/[\r\n]/g,'_');if(!filename){stream.resume();return}if(!['foto','documenti'].includes(name)||! /\.(pdf|docx?|xlsx?|dwg|dxf|jpe?g|png|webp)$/i.test(filename))invalid=true;stream.on('data',c=>{bytes+=c.length;if(bytes<=3*1024*1024)chunks.push(c);else invalid=true});stream.on('limit',()=>invalid=true);stream.on('error',reject);stream.on('end',()=>{if(!invalid)attachments.push({filename,content:Buffer.concat(chunks)})})});
for(const event of ['filesLimit','fieldsLimit','partsLimit'])bb.on(event,()=>invalid=true);
bb.on('error',reject);bb.on('close',resolve);req.pipe(bb);
});
if(fields.website)return res.status(400).json({message:'Richiesta non valida.'});
if(invalid||!fields.nome?.trim()||!fields.descrizione?.trim()||!fields.servizio?.trim()||! /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email||''))return res.status(400).json({message:'Controlla i campi obbligatori e gli allegati.'});
const mailbox='preventivi@rivieraimpianti.it';
const smtp=nodemailer.createTransport({host:'ssl0.ovh.net',port:465,secure:true,auth:{user:mailbox,pass:process.env.SMTP_PASSWORD},connectionTimeout:8000,greetingTimeout:8000,socketTimeout:12000});
const labels={nome:'Nome e cognome',azienda:'Azienda',email:'Email',telefono:'Telefono',servizio:'Servizio',luogo:'Luogo del cantiere',descrizione:'Descrizione del progetto'};
await smtp.sendMail({from:mailbox,to:mailbox,replyTo:fields.email,subject:'Nuova richiesta di preventivo dal sito',text:Object.entries(labels).map(([k,v])=>v+': '+(fields[k]||'')).join('\n'),attachments});
return res.status(200).json({ok:true});
}catch(e){return res.status(502).json({message:'Impossibile inviare la richiesta in questo momento.'});}
};