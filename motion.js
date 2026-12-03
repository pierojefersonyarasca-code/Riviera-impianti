'use strict';
(()=>{
 const hero=document.querySelector('.hero'), art=hero?.querySelector('.art-layer');
 if(!hero||!art)return;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const sections=[...document.querySelectorAll('.editorial-section:not(#lavora) .editorial-image img')];
 const clamp=n=>Math.min(1,Math.max(0,n));
 const mobile=()=>matchMedia('(max-width:760px)').matches;
 const paint=(p)=>{art.style.transform='translate3d(0,'+(p*(mobile()?95:150))+'px,0)';};
 let raf=0, cleanup=()=>{};
 const chapters=[...document.querySelectorAll('.editorial-section')];
 const project=document.querySelector('#progetti');
 const beats=[...chapters.map(el=>({el,items:[...el.querySelectorAll('.editorial-copy > .eyebrow,.editorial-copy > h2,.editorial-copy > p,.editorial-copy > a')]})),...(project?[{el:project,items:[...project.querySelectorAll(':scope > .eyebrow,:scope > h2,:scope > p,:scope > a')]}]:[])];
 const nodes=beats.flatMap(b=>b.items);
 const smooth=p=>p*p*(3-2*p);
 function chapterPaint(b,p){b.items.forEach((el,i)=>{const t=smooth(clamp((p-i*.065)/.78));el.style.transform='translate3d(0,'+((1-t)*(mobile()?20:36))+'px,0)';el.style.opacity=String(.55+.45*t);});}
 function chapterProgress(b){const r=b.el.getBoundingClientRect();return clamp((innerHeight*.94-r.top)/(innerHeight*.44));}
 const gallery=[...document.querySelectorAll('.gallery-slide img')];
 function galleryPaint(el,p){el.style.transform='scale('+(1+.045*Math.sin(Math.PI*p))+')';}
 const intro=hero.querySelector('.intro');
 const stage=hero.querySelector('.art');
 const frames=[...document.querySelectorAll('.editorial-image')];
 const meter=document.createElement('div');
 meter.setAttribute('aria-hidden','true');
 meter.style.cssText='position:fixed;top:0;left:0;width:100%;height:2px;background:#c9202a;transform:scaleX(0);transform-origin:left;z-index:9999;pointer-events:none';
 document.body.appendChild(meter);
 function cinematic(p){paint(p);if(intro)intro.style.transform='translate3d(0,'+(-p*(mobile()?18:32))+'px,0)';if(stage){stage.style.removeProperty('clip-path');}}
 function framePaint(el,p){const t=smooth(clamp(p));el.style.opacity=String(.65+.35*t);const img=el.querySelector('img');if(img&&el.closest('#lavora'))img.style.transform='translate3d('+((1-t)*-12)+'px,0,0)';}
 function meterPaint(p){meter.style.transform='scaleX('+p+')';}
 const strip=document.querySelector('.strip');
 const stripItems=strip?[...strip.querySelectorAll('a')]:[];
 function stripPaint(p){stripItems.forEach((el,i)=>{const t=smooth(clamp((p-i*.09)/.72));const svg=el.querySelector('svg');if(svg)svg.style.transform='translate3d(0,'+((1-t)*-12)+'px,0) rotate('+((1-t)*-8)+'deg)';});}
 function reset(){if(intro)intro.style.removeProperty('transform');if(stage){stage.style.removeProperty('filter');stage.style.removeProperty('clip-path');}frames.forEach(el=>{el.style.removeProperty('opacity');if(el.closest('#lavora'))el.querySelector('img')?.style.removeProperty('transform');});meterPaint(0);art.style.removeProperty('transform');art.style.removeProperty('transform-origin');sections.forEach(el=>el.style.removeProperty('transform'));nodes.forEach(el=>{el.style.removeProperty('transform');el.style.removeProperty('opacity');});gallery.forEach(el=>el.style.removeProperty('transform'));stripItems.forEach(el=>el.querySelector('svg')?.style.removeProperty('transform'));}
 function native(){
  function render(){raf=0;if(reduced.matches)return;const height=innerHeight,r=hero.getBoundingClientRect(),scroll=scrollY,total=document.documentElement.scrollHeight;const f=frames.map(el=>[el,el.getBoundingClientRect()]),s=sections.map(el=>[el,el.parentElement.getBoundingClientRect()]),b=beats.map(el=>[el,el.el.getBoundingClientRect()]),g=gallery.map(el=>[el,el.getBoundingClientRect()]),st=strip?.getBoundingClientRect();cinematic(clamp(-r.top/(r.height*.85)));meterPaint(clamp(scroll/Math.max(1,total-height)));for(const [el,r] of f)framePaint(el,clamp((height*.98-r.top)/(height*.38)));for(const [el,r] of s){const p=clamp((height-r.top)/(height+r.height));el.style.transform='scale('+(1+.13*Math.sin(Math.PI*p))+')';}for(const [el,r] of b)chapterPaint(el,clamp((height*.94-r.top)/(height*.44)));for(const [el,r] of g)galleryPaint(el,clamp((height-r.top)/(height+r.height)));if(st)stripPaint(clamp((height*.97-st.top)/(height*.38)));}
  function schedule(){if(!raf)raf=requestAnimationFrame(render);}
  addEventListener('scroll',schedule,{passive:true});addEventListener('resize',schedule,{passive:true});schedule();
  return ()=>{removeEventListener('scroll',schedule);removeEventListener('resize',schedule);cancelAnimationFrame(raf);raf=0;reset();};
 }
 function start(){
  cleanup();reset();if(reduced.matches)return;
  if(window.gsap&&window.ScrollTrigger){
   gsap.registerPlugin(ScrollTrigger);
   const ctx=gsap.context(()=>{
    const state={p:0};
    gsap.to(state,{p:1,ease:'none',onUpdate:()=>cinematic(state.p),scrollTrigger:{trigger:hero,start:'top top',end:()=>'+='+Math.round(hero.offsetHeight*.85),scrub:true,invalidateOnRefresh:true}});
    
    for(const el of frames){const state={p:0};gsap.to(state,{p:1,ease:'none',onUpdate:()=>framePaint(el,state.p),scrollTrigger:{trigger:el.closest('.editorial-section'),start:'top 98%',end:'top 60%',scrub:true,invalidateOnRefresh:true}});}
    ScrollTrigger.create({start:0,end:'max',onUpdate:self=>meterPaint(self.progress)});
    if(strip){const state={p:0};gsap.to(state,{p:1,ease:'none',onUpdate:()=>stripPaint(state.p),scrollTrigger:{trigger:strip,start:'top 97%',end:'top 59%',scrub:true,invalidateOnRefresh:true}});}
    for(const b of beats){const state={p:0};gsap.to(state,{p:1,ease:'none',onUpdate:()=>chapterPaint(b,state.p),scrollTrigger:{trigger:b.el,start:'top 94%',end:'top 50%',scrub:true,invalidateOnRefresh:true}});}
    for(const el of gallery){const state={p:0};gsap.to(state,{p:1,ease:'none',onUpdate:()=>galleryPaint(el,state.p),scrollTrigger:{trigger:el.parentElement,start:'top bottom',end:'bottom top',scrub:true,invalidateOnRefresh:true}});}
    for(const el of sections){gsap.fromTo(el,{scale:1},{scale:1.13,ease:'sine.inOut',scrollTrigger:{trigger:el.parentElement,start:'top bottom',end:'bottom top',scrub:true,invalidateOnRefresh:true}});}
   });
   ScrollTrigger.refresh();
   cleanup=()=>{ctx.revert();reset();};
  }else cleanup=native();
 }
 function load(src){return new Promise((resolve,reject)=>{const s=document.createElement('script');s.src=src;s.async=true;s.onload=resolve;s.onerror=reject;document.head.appendChild(s);});}
 start();
 if(reduced.addEventListener)reduced.addEventListener('change',start);else reduced.addListener(start);
 function loadEnhancements(){if(!window.gsap)load('https://cdn.jsdelivr.net/npm/gsap@3.13.0/dist/gsap.min.js').then(()=>load('https://cdn.jsdelivr.net/npm/gsap@3.13.0/dist/ScrollTrigger.min.js')).then(start).catch(()=>{});
 else if(!window.ScrollTrigger)load('https://cdn.jsdelivr.net/npm/gsap@3.13.0/dist/ScrollTrigger.min.js').then(start).catch(()=>{});}
 if(document.readyState==='complete')loadEnhancements();else addEventListener('load',loadEnhancements,{once:true});
})();