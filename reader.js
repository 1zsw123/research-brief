(async function () {
 const h=document.querySelector('h1'),p=document.querySelector('p'),retry=document.querySelector('button');
 const query=new URLSearchParams(location.search);
 const mode=query.get('read');
 const id=['a','b','g'].includes(mode)?mode:'home';
 if(location.hash && /^#[A-Za-z0-9_-]{43}$/.test(location.hash))history.replaceState(null,'',location.pathname+location.search);
 let payload;
 try{
   const response=await fetch('./data/'+id+'.json',{credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store'});
   if(!response.ok)throw Error();
   payload=await response.json();
 }catch{
   h.textContent='加载暂时失败';p.textContent='请检查网络后重试。';retry.hidden=false;retry.onclick=()=>location.reload();return;
 }
 const urls={};
 const dataURL=(str,mime)=>URL.createObjectURL(new Blob([Uint8Array.from(atob(str),c=>c.charCodeAt(0))],{type:mime}));
 for(const [name,data] of Object.entries(payload.assets))urls[name]=dataURL(data,name.endsWith('.xlsx')?'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet':name.endsWith('.png')?'image/png':name.endsWith('.jpg')?'image/jpeg':'text/csv;charset=utf-8');
 document.title=payload.title;
 document.querySelector('#cover').textContent=payload.style;
 document.body.className=payload.class;
 document.body.innerHTML=payload.html;
 for(const el of document.querySelectorAll('img[data-res]'))el.src=urls[el.dataset.res];
 for(const el of document.querySelectorAll('a[data-res]'))el.href=urls[el.dataset.res];

 function route(to,section,scene){
   const link=new URL('./',location.href);
   if(to!=='home')link.searchParams.set('read',to);
   if(section)link.searchParams.set('section',section);
   if(scene)link.searchParams.set('scene',scene);

   return link.href;
 }
 for(const el of document.querySelectorAll('a[data-page]'))el.href=route(el.dataset.page,el.dataset.anchor,el.dataset.scene);
 const pictures=new Map();
 async function loadPhoto(code) {
   if(!/^v[0-9]{2}$/.test(code))throw Error();
   if(pictures.has(code)){
     const item=pictures.get(code);pictures.delete(code);pictures.set(code,item);return item;
   }
   const response=await fetch('./data/'+code+'.jpg',{credentials:'omit',referrerPolicy:'no-referrer'});
   if(!response.ok)throw Error();
   const clear=await response.arrayBuffer();
   const photo=URL.createObjectURL(new Blob([clear],{type:'image/jpeg'}));
   pictures.set(code,photo);
   if(pictures.size>5){const first=pictures.keys().next().value;URL.revokeObjectURL(pictures.get(first));pictures.delete(first);}
   return photo;
 }
 document.addEventListener('click',ev=>{
   const anchor=ev.target.closest('a[href^="#"]');
   if(!anchor)return;
   const dest=document.getElementById(anchor.hash.slice(1));if(!dest)return;
   ev.preventDefault();if(dest.tagName==="DETAILS")dest.open=true;dest.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
 });
 const src=URL.createObjectURL(new Blob(['export default function(assets,loadPhoto,route){\n'+payload.code+'\n}'],{type:'text/javascript'}));
 try{const mod=await import(src);mod.default(urls,loadPhoto,route)}
 finally{URL.revokeObjectURL(src)}
 const section=query.get('section') || (id==='home'&&!location.hash?'screen':'');
 if(section)requestAnimationFrame(()=>{const target=document.getElementById(section);if(target?.tagName==='DETAILS')target.open=true;target?.scrollIntoView({behavior:'instant'})});
})();
