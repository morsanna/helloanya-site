// A case study behind a password: the card on the home page, its animated cover and the password page.
// Cases are stored encrypted (case/*.bin) with one shared password, so the password is the only way to open it.
(() => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const STORE = 'case-key', ROUNDS = 1000000;

  // ---- password
  if (!window.crypto.subtle && location.protocol === 'http:') { location.protocol = 'https:'; return; }
  const bytes = (b64) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  const tidy = (p) => p.trim().toLowerCase().replace(/[\s_–—-]+/g, '-');
  const derive = async (password, salt) => {
    const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(tidy(password)), 'PBKDF2', false, ['deriveBits']);
    return new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: ROUNDS }, base, 256));
  };
  const open = async (raw, iv, data) => crypto.subtle.decrypt({ name: 'AES-GCM', iv }, await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['decrypt']), data);
  const keep = (raw) => { try { sessionStorage.setItem(STORE, btoa(String.fromCharCode(...raw))); } catch (e) { /* storage is blocked */ } };
  const kept = () => { try { const v = sessionStorage.getItem(STORE); return v && bytes(v); } catch (e) { return null; } };
  const check = document.querySelector('[data-check]').dataset.check.split('.').map(bytes); // salt, iv, a short encrypted word
  // returns the key, or null when the password is wrong
  const test = async (raw) => { try { await open(raw, check[1], check[2]); return raw; } catch (e) { return null; } };
  const unlock = async (password) => test(await derive(password, check[0]));

  // ---- the password page: decrypts the case and shows it in place of the form
  const page = document.querySelector('[data-case]');
  let file = page && fetch(page.dataset.case).then((r) => { if (!r.ok) throw r; return r.arrayBuffer(); });
  file && file.catch(() => {});
  const show = async (raw) => {
    let data;
    try { data = new Uint8Array(await file); } catch (e) { file = fetch(page.dataset.case).then((r) => { if (!r.ok) throw r; return r.arrayBuffer(); }); data = new Uint8Array(await file); }
    const box = new Uint8Array(await open(raw, data.slice(0, 12), data.slice(12)));
    const size = new DataView(box.buffer).getUint32(0), head = JSON.parse(new TextDecoder().decode(box.slice(4, 4 + size)));
    let at = 4 + size, html = '';
    const urls = [];
    head.forEach(({ name, type, length }) => {
      const part = box.slice(at, at += length);
      if (type === 'text/html') html = new TextDecoder().decode(part); else urls.push([name, URL.createObjectURL(new Blob([part], { type }))]);
    });
    urls.forEach(([name, url]) => { html = html.split(name).join(url); });
    document.open(); document.write(html); document.close(); scrollTo(0, 0);
  };
  const enter = async (raw, href) => { keep(raw); if (page) { await show(raw); } else location.href = href; };

  $$('.lock-form').forEach((form) => {
    const msg = form.querySelector('.lock-msg'), input = form.querySelector('input'), button = form.querySelector('button');
    const say = (text, bad) => { msg.textContent = text; form.classList.remove('is-bad'); void form.offsetWidth; form.classList.toggle('is-bad', !!bad); input.setAttribute('aria-invalid', !!bad); };
    form.say = say;
    input.addEventListener('input', () => say('', false));
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (form.busy) return;
      if (!input.value.trim()) { say('Enter the password first', true); input.focus(); return; }
      form.busy = true; button.setAttribute('aria-busy', 'true'); say('Checking…', false);
      try {
        const raw = await unlock(input.value);
        if (raw) { say('Opening the case study', false); await enter(raw, page ? '' : form.closest('dialog') ? form.closest('dialog').dataset.go : form.closest('.card').querySelector('.cta').href); } else { say('Wrong password, try again', true); input.select(); }
      } catch (err) { say('Couldn’t load the case. Try again', true); }
      form.busy = false; button.removeAttribute('aria-busy');
    });
  });

  if (page) (async () => {
    // a link can carry the password after #. It never reaches the server, and it is removed from the address bar at once
    let word = '';
    try { word = decodeURIComponent(location.hash.slice(1)); } catch (e) { /* not a password */ }
    const form = document.querySelector('.lock-form');
    try {
      let raw = null;
      if (word && word !== 'contact') { history.replaceState(null, '', location.pathname + location.search); raw = await unlock(word); }
      if (!raw) { const k = kept(); raw = k && await test(k); }
      if (raw) { await enter(raw); return; }
      if (word && word !== 'contact') form.say('This link has an old password', true);
    } catch (e) { form.say('Couldn’t load the case. Try again', true); }
    document.documentElement.classList.remove('is-opening');
  })();
  // opened from a link while the page is already open
  if (page) addEventListener('hashchange', () => { if (location.hash.length > 1 && location.hash !== '#contact') location.reload(); });

  // ---- the card
  $$('.card--lock').forEach((card) => {
    const pane = card.querySelector('.lock-pane input'), sheet = document.querySelector('.lock-sheet'), go = card.querySelector('.cta');
    let pin = false, over = false;
    const draw = () => card.classList.toggle('is-h', pin || over || card.querySelector('.lock-pane').contains(document.activeElement));
    card.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') { over = true; draw(); } });
    card.addEventListener('pointerleave', () => { over = false; draw(); });
    card.addEventListener('focusin', draw);
    card.addEventListener('focusout', () => setTimeout(() => { if (!card.contains(document.activeElement)) pin = false; draw(); }));
    // runs before the common "whole card is a link" code in main.js
    card.addEventListener('click', (e) => {
      const cta = e.target.closest('.cta');
      if (e.metaKey || e.ctrlKey || card.parentElement.classList.contains('is-list')) return;
      if (!cta && (e.target.closest('a, .lock-pane') || getSelection().toString())) { if (!e.target.closest('a')) e.stopImmediatePropagation(); return; }
      e.preventDefault(); e.stopImmediatePropagation();
      if (kept()) { location.href = go.href; return; }
      if (matchMedia('(max-width: 640px)').matches) { sheet.dataset.go = go.href; sheet.opener = go; sheet.showModal(); return; }
      pin = true; draw(); pane.focus({ preventScroll: true });
    }, true);
    document.addEventListener('pointerdown', (e) => { if (!card.contains(e.target)) { pin = false; draw(); } });
  });
  $$('.lock-sheet').forEach((sheet) => {
    sheet.addEventListener('click', (e) => { if (e.target === sheet) sheet.close(); });
    sheet.addEventListener('close', () => sheet.opener.focus({ preventScroll: true }));
  });

  // ---- the cover: 252 dots, one per expense, line up into an answer to each filter
  // accent, default, quiet dots and the highlighted month; then the parts of the ring, dark next to light
  const PAL = ['#1d1f24', '#b9bcc4', '#c6c8cf', '#6b6e77'], RING = ['#6b6e77', '#d2d4da', '#90939c', '#4a4d56', '#bcbfc7', '#1d1f24'];
  const live = [];
  const steps=(el,holds,on,last=holds.length-1)=>{let i=calm?last:0,t=0;const set=()=>{el.dataset.s=i;on&&on(i)};set();live.push({el,tick:dt=>{if(el.closest('.card--lock.is-h'))return;t+=dt;if(t>holds[i]){t=0;i=(i+1)%holds.length;set()}}})};
  $$('.lock-dots').forEach((el) => {const cv=el.querySelector('canvas'),c=cv.getContext('2d'),seg=$$('.lock-seg b',el),N=252;let W=0,H=0;
    let s=7;const rnd=()=>{s=(s*16807)%2147483647;return s/2147483647};
    const share=[.23,.2,.18,.16,.14,.09];
    const P=[...Array(N)].map((_,i)=>({i,x:0,y:0,r:0,c:0,o:1,vx:0,vy:0,hot:false,d:rnd()}));const hot=new Set();while(hot.size<9)hot.add(Math.floor(rnd()*N));[...hot].forEach(i=>P[i].hot=true);
    const mon=[28,44,56,52,40,32];let m=[];{let k=0;mon.forEach((n,a)=>{for(let j=0;j<n;j++)m[k++]=[a,j]})}
    const order=P.map((_,i)=>i).sort((a,b)=>P[a].d-P[b].d),rank=[];order.forEach((i,k)=>rank[i]=k);
    const ring=[];{const rs=[.205,.24,.275,.31],tot=rs.reduce((a,b)=>a+b);let k=0;const tmp=[];rs.forEach((q,a)=>{const n=a===3?N-k:Math.round(N*q/tot);for(let j=0;j<n;j++)tmp.push([q,(j+.5*(a%2))/n]);k+=n});tmp.sort((a,b)=>a[1]-b[1]);tmp.forEach(v=>ring.push(v))}
    const cat=f=>{let a=0;for(let k=0;k<share.length;k++){a+=share[k];if(f<a)return k}return share.length-1};
    const card=el.closest('.card--lock'),pane=card&&card.querySelector('.lock-pane');let gate=[],open=false;
    const part=()=>{const m=W*.05,pw=pane.offsetWidth/2+W*.022,ph=pane.offsetHeight/2+W*.022,px=pane.offsetLeft,py=pane.offsetTop;let c=[],step=W*.12,q=step;
      for(let g=W*.12;g>W*.02;g*=.985){const a=Math.round((W-2*m)/g),b=Math.round((H-2*m)/g),n=[];for(let x=0;x<=a;x++)for(let y=0;y<=b;y++){const X=m+x*(W-2*m)/a,Y=m+y*(H-2*m)/b;if(Math.abs(X-px)>pw||Math.abs(Y-py)>ph)n.push([X,Y,x])}if(n.length>N)break;if(n.length>c.length){c=n;q=g}}
      const R=Math.min(W*.0125,q*.27),slot=P.map((_,i)=>c[Math.floor(i*c.length/N)]),ds=[...P].sort((a,b)=>a.x-b.x);gate=[];
      for(let i=0;i<N;){let j=i;while(j<N&&slot[j][2]===slot[i][2])j++;ds.slice(i,j).sort((a,b)=>a.y-b.y).forEach((p,t)=>{gate[p.i]=[slot[i+t][0],slot[i+t][1],R]});i=j}};
    if(card&&pane)new MutationObserver(()=>{const o=card.classList.contains('is-h');if(o===open)return;open=o;if(o)part();since=0;if(calm){P.forEach(p=>{const a=aim(p,k);p.x=a[0];p.y=a[1];p.r=a[2];p.col=[...C[a[3]]]});draw(0)}}).observe(card,{attributes:true,attributeFilter:['class']});
    const arc=[];{const by={};ring.forEach(([q,f],i)=>(by[q+'|'+cat(f)]??=[]).push([f,i]));for(const g in by){const c=+g.split('|')[1],s0=share.slice(0,c).reduce((a,b)=>a+b,0),l=by[g].sort((a,b)=>a[0]-b[0]);l.forEach(([,i],j)=>{arc[i]=s0+.011+(share[c]-.022)*(l.length>1?j/(l.length-1):.5)})}}
    const aim=(p,k)=>{if(open){const g=gate[p.i],was=look(p,k);return[g[0],g[1],g[2],was[3],1]}return look(p,k)};
    const look=(p,k)=>{const u=W,cx=W/2,cy=H/2-u*.03;if(k<2){const q=18,g=u*.047,x=cx+(p.i%q-(q-1)/2)*g,y=cy+(Math.floor(p.i/q)-6.5)*g;return k===0?[x,y,u*.0125,p.hot?0:4+Math.floor(p.d*5),1]:[x,y,p.hot?u*.021:u*.006,p.hot?0:2,1]}
      if(k===2){const[a,j]=m[rank[p.i]],g=u*.0262;return[cx+(a-2.5)*u*.136+(j%4-1.5)*g,cy+u*.235-Math.floor(j/4)*g*1.13,u*.0108,a===2?3:2,1]}
      const[q,f]=ring[rank[p.i]],an=arc[rank[p.i]]*6.2832-1.5708;return[cx+Math.cos(an)*q*u,cy+Math.sin(an)*q*u,u*.0118,cat(f)+4,1]};
    const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));let C;const paint=()=>{C=[...PAL,...RING].map(hex)};paint();P.forEach(p=>p.col=[...C[1]]);
    let k=0,since=9,mx=-999,my=-999;const size=()=>{const r=cv.getBoundingClientRect(),d=Math.min(2,devicePixelRatio||1);if(!r.width)return;const was=W;W=cv.clientWidth;H=cv.clientHeight;cv.width=W*d;cv.height=H*d;c.setTransform(d,0,0,d,0,0);if(open)part();if(!was||calm)P.forEach(p=>{const a=aim(p,k);p.x=a[0];p.y=a[1];p.r=a[2];p.col=[...C[a[3]]]});draw(0)};
    const draw=dt=>{c.clearRect(0,0,W,H);since+=dt;const e=1-Math.pow(.0025,dt);for(const p of P){const[x,y,r,q]=aim(p,k);if(since>p.d*(open?.1:.45)&&!calm){let tx=x,ty=y;if(!open){const dx=x-mx,dy=y-my,l=Math.hypot(dx,dy),R=W*.13;if(l<R&&l>.1){const f=(R-l)/R*W*.05;tx+=dx/l*f;ty+=dy/l*f}}p.x+=(tx-p.x)*e;p.y+=(ty-p.y)*e;p.r+=(r-p.r)*e;for(let i=0;i<3;i++)p.col[i]+=(C[q][i]-p.col[i])*e}
      c.fillStyle=`rgb(${p.col.map(Math.round)})`;c.beginPath();c.arc(p.x,p.y,Math.max(.1,p.r),0,6.2832);c.fill()}};
    steps(el,[1700,2300,2500,2600],i=>{k=i;since=0;seg.forEach((b,j)=>b.classList.toggle('on',j===i))});
    new ResizeObserver(size).observe(cv);size();el.addEventListener('pointermove',e=>{if(e.pointerType==='touch')return;const r=cv.getBoundingClientRect();mx=(e.clientX-r.left)*W/r.width;my=(e.clientY-r.top)*H/r.height});el.addEventListener('pointerleave',()=>{mx=my=-999});live.push({el,tick:dt=>draw(dt/1000)})});
  // plays only what is on screen
  const on = new Set(), io = new IntersectionObserver((es) => es.forEach((e) => (e.isIntersecting ? on.add(e.target) : on.delete(e.target))), { threshold: 0.3 });
  $$('.lock-dots').forEach((e) => io.observe(e));
  if (!calm && live.length) { let p = 0; const f = (n) => { const dt = Math.min(60, n - p); p = n; for (const l of live) if (on.has(l.el)) l.tick(dt); requestAnimationFrame(f); }; requestAnimationFrame(f); }
})();
