window.addEventListener("hashchange",()=>location.reload());
(async function () {
 const h=document.querySelector('h1'),p=document.querySelector('p'),retry=document.querySelector('button');
 if(!location.hash)return;
 const token=location.hash.slice(1);
 const fail=()=>{h.textContent='无法验证邀请链接';p.textContent='请检查链接是否完整，或向邀请人索取有效链接。'};
 if(!/^[A-Za-z0-9_-]{43}$/.test(token))return fail();
 if(!crypto.subtle){h.textContent='请在现代浏览器中打开';p.textContent='请用浏览器打开完整的 HTTPS 邀请链接。';return}
 h.textContent='正在打开研究简报';p.textContent='正在本机解密内容，请稍候。';
 const mode=new URLSearchParams(location.search).get('read');
 const id=['a','b','g'].includes(mode)?mode:'home';
 let bytes;
 try{
   const response=await fetch('./'+id+'.bin',{credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store'});
   if(!response.ok)throw Error();
   bytes=new Uint8Array(await response.arrayBuffer());
 }catch{
   h.textContent='简报加载失败';p.textContent='网络连接可能中断，请稍后再试。';retry.hidden=false;retry.onclick=()=>location.reload();return;
 }
 let payload,key;
 try{
   const keyBytes=Uint8Array.from(atob(token.replace(/-/g,'+').replace(/_/g,'/')+'='),c=>c.charCodeAt(0));
   if(btoa(String.fromCharCode(...keyBytes)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')!==token)return fail();
   key=await crypto.subtle.importKey('raw',keyBytes,{name:'AES-GCM'},false,['decrypt']);
   const content=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.slice(0,12),additionalData:new TextEncoder().encode(id)},key,bytes.slice(12));
   payload=JSON.parse(new TextDecoder().decode(content));
 }catch{return fail()}
 const urls={};
 const dataURL=(str,mime)=>URL.createObjectURL(new Blob([Uint8Array.from(atob(str),c=>c.charCodeAt(0))],{type:mime}));
 for(const [name,data] of Object.entries(payload.assets))urls[name]=dataURL(data,name.endsWith('.png')?'image/png':name.endsWith('.jpg')?'image/jpeg':'text/csv;charset=utf-8');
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
   link.hash=location.hash;
   return link.href;
 }
 for(const el of document.querySelectorAll('a[data-page]'))el.href=route(el.dataset.page,el.dataset.anchor,el.dataset.scene);
 const pictures=new Map();
 async function loadPhoto(code) {
   if(!/^v[0-9]{2}$/.test(code))throw Error();
   if(pictures.has(code)){
     const item=pictures.get(code);pictures.delete(code);pictures.set(code,item);return item;
   }
   const response=await fetch('./'+code+'.bin',{credentials:'omit',referrerPolicy:'no-referrer'});
   if(!response.ok)throw Error();
   const cipher=new Uint8Array(await response.arrayBuffer());
   const clear=await crypto.subtle.decrypt({name:'AES-GCM',iv:cipher.slice(0,12),additionalData:new TextEncoder().encode(code)},key,cipher.slice(12));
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
 const section=new URLSearchParams(location.search).get('section');
 if(section)requestAnimationFrame(()=>{const target=document.getElementById(section);if(target?.tagName==='DETAILS')target.open=true;target?.scrollIntoView({behavior:'instant'})});
})();
