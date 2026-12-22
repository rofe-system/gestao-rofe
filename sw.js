/* ROFE - Gestão de Frota · service worker
   Guarda o sistema no aparelho para abrir mesmo sem internet.
   - páginas do site: busca na internet primeiro (sempre a versão nova); sem internet ou internet lenta, usa a cópia guardada
   - bibliotecas do Firebase e fontes: usa a cópia guardada e atualiza por trás
   - o banco de dados e o login do Firebase não passam por aqui */
const VER='rofe-v24';
const BASE=['./','./manifest.webmanifest','./icon-192.png','./icon-512.png','./icon-maskable-512.png',
 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js',
 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth-compat.js',
 'https://www.gstatic.com/firebasejs/10.12.2/firebase-database-compat.js'];
const CDN=/^https:\/\/(www\.gstatic\.com\/firebasejs\/|fonts\.googleapis\.com\/|fonts\.gstatic\.com\/)/;
self.addEventListener('install',e=>{e.waitUntil(caches.open(VER).then(c=>Promise.all(BASE.map(u=>c.add(new Request(u,CDN.test(u)?{mode:'no-cors'}:{})).catch(()=>{})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==VER).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
function guarda(chave,resp){if(resp&&(resp.ok||resp.type==='opaque')){const c=resp.clone();caches.open(VER).then(ca=>ca.put(chave,c)).catch(()=>{})}return resp}
/* internet primeiro; se demorar mais de 4 s ou falhar, usa a cópia guardada */
function redePrimeiro(req,chave,alt){return new Promise(res=>{let ok=0;const fim=r=>{if(!ok&&r){ok=1;res(r)}};
 const copia=()=>caches.match(chave).then(m=>m||(alt?caches.match(alt):null));
 const t=setTimeout(()=>copia().then(fim),4000);
 fetch(req).then(r=>{clearTimeout(t);guarda(chave,r);if(r.ok||!ok)fim(r)}).catch(()=>{clearTimeout(t);copia().then(m=>{fim(m||Response.error())})})})}
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);
 if(r.mode==='navigate'){e.respondWith(redePrimeiro(r,u.origin+u.pathname,'./'));return}
 if(u.origin===location.origin){e.respondWith(redePrimeiro(r,r));return}
 if(CDN.test(r.url))e.respondWith(caches.match(r).then(m=>{const n=fetch(r).then(x=>guarda(r,x)).catch(()=>m);return m||n}))});
/* notificações do sistema: ao tocar, abre o app na tela certa */
self.addEventListener('notificationclick',e=>{e.notification.close();const d=e.notification.data||{},url=new URL(d.url||'./',self.registration.scope).href;
 e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(L=>{const c=L.find(x=>x.url.indexOf(self.registration.scope)===0);
  if(c){c.postMessage({rofeNtf:d});return c.focus()}return self.clients.openWindow(url)}))});
