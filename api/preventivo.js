'use strict';

const nodemailer = require('nodemailer');
const MAX_PDF = 2 * 1024 * 1024;
const MAX_BODY = 2_820_000;
const address = /^[^<>\s@,;]+@[^<>\s@,;]+\.[^<>\s@,;]+$/;
const options = Object.freeze(['Impiantistica industriale','Saldature industriali','Lavorazioni meccaniche','Manutenzione e assistenza','Altro']);
const limits = {name:[2,100],company:[0,120],email:[5,180],phone:[0,40],service:[1,70],place:[0,120],description:[10,3000]};
const labels = {name:'Nome e cognome',company:'Azienda',email:'Email',phone:'Telefono',service:'Intervento',place:'Luogo del cantiere',description:'Descrizione'};
const counters = new Map();

function config() {
  const account = process.env.QUOTE_SMTP_USER || '';
  const destination = process.env.QUOTE_TO || account;
  const secret = process.env.QUOTE_SMTP_PASSWORD;
  return address.test(account) && address.test(destination) && secret
    ? {account,destination,secret} : null;
}

function read(body) {
  if (typeof body === 'string') {
    if (Buffer.byteLength(body) > MAX_BODY) return null;
    try { body = JSON.parse(body); } catch { return null; }
  }
  if (!body || typeof body !== 'object' || Array.isArray(body) || body.website) return null;
  const values = {};
  for (const [k,[min,max]] of Object.entries(limits)) {
    if (typeof body[k] !== 'string') return null;
    const value = body[k].trim();
    if (value.length < min || value.length > max || /[\u0000\u000b\u000c]/.test(value)) return null;
    values[k] = value;
  }
  if (!address.test(values.email) || !options.includes(values.service)) return null;
  let attachment;
  if (body.document != null) {
    const {name,data} = body.document;
    if (typeof name !== 'string' || name.length > 120 || !/\.pdf$/i.test(name)
      || typeof data !== 'string' || data.length > 2_796_204
      || data.length % 4 || !/^[A-Za-z0-9+/]+={0,2}$/.test(data)) return null;
    const content = Buffer.from(data,'base64');
    if (content.length > MAX_PDF || content.subarray(0,5).toString() !== '%PDF-') return null;
    attachment = {filename:name.replace(/[^\p{L}\p{N}._ -]/gu,'_'),content,contentType:'application/pdf'};
  }
  return {values,attachment};
}

module.exports = async function handler(req,res) {
  res.setHeader('Cache-Control','no-store');
  const cfg = config();
  if (req.method === 'GET') return res.status(200).json({ready:!!cfg});
  if (req.method !== 'POST') {res.setHeader('Allow','GET, POST');return res.status(405).json({ok:false});}
  if (!cfg) return res.status(503).json({ok:false});
  const headers = req.headers || {};
  let sameOrigin = false;
  try { sameOrigin = new URL(headers.origin).host === headers.host; } catch {}
  if (!sameOrigin || headers['sec-fetch-site'] === 'cross-site') return res.status(403).json({ok:false});
  if (!/^application\/json(?:;|$)/i.test(headers['content-type']||'')) return res.status(415).json({ok:false});
  if (Number(headers['content-length'] || 0) > MAX_BODY) return res.status(413).json({ok:false});
  const quote = read(req.body);
  if (!quote) return res.status(400).json({ok:false});
  // Best-effort per-instance quota. Pair with a route-level limit before public launch.
  const key = String(headers['x-vercel-forwarded-for'] || req.socket?.remoteAddress || 'local').slice(0,128);
  const now = Date.now();
  for (const [ip,v] of counters) if (now >= v.until) counters.delete(ip);
  if (!counters.has(key) && counters.size >= 3000) return res.status(429).json({ok:false});
  const rate = counters.get(key) || {count:0,until:now+600_000};
  if (rate.count>=5) return res.status(429).json({ok:false});
  rate.count++;
  counters.set(key,rate);
  try {
    const transport = nodemailer.createTransport({host:'smtp.mail.ovh.net',port:465,secure:true,
      auth:{user:cfg.account,pass:cfg.secret},connectionTimeout:8000,greetingTimeout:8000,socketTimeout:12000});
    const result = await transport.sendMail({
      from:{name:'Riviera Service Impianti',address:cfg.account},
      to:cfg.destination,replyTo:quote.values.email,subject:'Nuova richiesta di preventivo dal sito',
      text:Object.entries(quote.values).map(([k,v])=>labels[k]+': '+(v||'—')).join('\n\n'),
      attachments:quote.attachment?[quote.attachment]:[],disableFileAccess:true,disableUrlAccess:true
    });
    if (!result.accepted?.length) throw new Error('recipient_not_accepted');
    return res.status(200).json({ok:true});
  } catch {
    // Don't log names, emails, files, or SMTP error envelopes.
    return res.status(502).json({ok:false});
  }
};
