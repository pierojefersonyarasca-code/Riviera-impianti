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
const bb=Busboy({headers:req.headers,limits:{files:1,fields:12,fieldSize:10000,fileSize:3*1024*1024,parts:18}});
bb.on('field',(name,value,info)=>{if(info.valueTruncated)invalid=true;fields[name]=value});
bb.on('file',(name,stream,info)=>{const chunks=[];const filename=path.basename(info.filename||'').replace(/[\r\n]/g,'_');if(!filename){stream.resume();return}if(name!=='cv'||!/\.pdf$/i.test(filename))invalid=true;stream.on('data',c=>{bytes+=c.length;if(bytes<=3*1024*1024)chunks.push(c);else invalid=true});stream.on('limit',()=>invalid=true);stream.on('error',reject);stream.on('end',()=>{if(!invalid){const content=Buffer.concat(chunks);if(content.subarray(0,5).toString()!=='%PDF-')invalid=true;else attachments.push({filename,content,contentType:'application/pdf'})}})});
for(const event of ['filesLimit','fieldsLimit','partsLimit'])bb.on(event,()=>invalid=true);
bb.on('error',reject);bb.on('close',resolve);req.pipe(bb);
});
if(fields.website)return res.status(400).json({message:'Richiesta non valida.'});
if(invalid||!fields.nome?.trim()||!fields.telefono?.trim()||!fields.residenza?.trim()||fields.privacy!=='si'||!["Termoidraulico industriale","Tubista industriale","Saldatore","Montatore meccanico","Apprendista","Candidatura spontanea"].includes(fields.posizione)||!["Nessuna esperienza","Meno di 1 anno","1–3 anni","3–5 anni","5–10 anni","Oltre 10 anni"].includes(fields.esperienza)||!['Sì','No'].includes(fields.patente)||!['Sì','No'].includes(fields.trasferte)||! /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email||''))return res.status(400).json({message:'Controlla i campi obbligatori e gli allegati.'});
const mailbox='preventivi@rivieraimpianti.it';
const smtp=nodemailer.createTransport({host:'ssl0.ovh.net',port:465,secure:true,auth:{user:mailbox,pass:process.env.SMTP_PASSWORD},connectionTimeout:8000,greetingTimeout:8000,socketTimeout:12000});
const labels={nome:'Nome e cognome',email:'Email',telefono:'Telefono',residenza:'Comune di residenza',posizione:'Posizione',esperienza:'Esperienza',patente:'Patente B',trasferte:'Disponibilità a trasferte',competenze:'Competenze e qualifiche',privacy:'Informativa letta'};
await smtp.sendMail({from:mailbox,to:mailbox,replyTo:fields.email,subject:'[CANDIDATURA] – '+fields.nome.replace(/[\r\n]/g,' ').slice(0,120)+' – '+fields.posizione,text:Object.entries(labels).map(([k,v])=>v+': '+(fields[k]||'')).join('\n'),attachments});
return res.status(200).json({ok:true});
}catch(e){return res.status(502).json({message:'Impossibile inviare la richiesta in questo momento.'});}
};