function sizeStage(){
  const scale=Math.min(innerWidth/1600,innerHeight/900);
  stage.style.transform='translate(-50%,-50%) scale('+scale+')';
}
addEventListener('resize',sizeStage);
sizeStage();

const deckFont=getComputedStyle(document.body).fontFamily;
// Keep research IDs stable for the existing maps, figures and keyboard controls.
slides.prepend($('s0'));
const introPages=[...slides.querySelectorAll(':scope > .pre-slide')];
const pages=[...slides.querySelectorAll(':scope > .slide')];
const research=pages.slice(1+introPages.length);
const rendered=new Set();
if(pages.length!==introPages.length+titles.length || research.map(p=>p.id).join(',')!==[1,2,4,5,6,7,8,9,10,11,13].map(i=>'s'+i).join(',')) throw Error('页序不符');
// Append the two product pages after validating the original research order.
const products=[...$('productSlides').content.querySelectorAll('.product')];
const productStart=pages.length;
for(const page of products){
  const frame=page.querySelector('iframe');
  // Keep slide navigation working when focus moves into a product page.
  frame.addEventListener('load',()=>{
    frame.contentDocument.addEventListener('keydown',e=>{
      if(e.currentTarget.querySelector('dialog[open]'))return;
      if(['ArrowRight','ArrowLeft','ArrowDown','ArrowUp','PageDown','PageUp','Home','End','Escape',' ','f','F'].includes(e.key)){
        handleDeckKey(e);
        // Leave Space to the focused report button unless the deck handled it.
        if(e.defaultPrevented)e.stopImmediatePropagation();
      }
    },true);
  });
  pages.push(page);
  slides.append(page);
}
function tocPart(title,list,offset,numberResearch=false){
  return '<h3>'+title+'</h3><div class="toc-grid">'+list.map((s,k)=>{
    const i=offset+k, no=String(i+1).padStart(2,'0');
    return `<button class="toc-item" data-slide="${i}"><span class="tnum">${no}${numberResearch?' · P'+String(k+1).padStart(2,'0'):''}</span><span>${esc(s)}</span></button>`;
  }).join('')+'</div>';
}
$('tocGrid').innerHTML=tocPart('第一部分 · 封面、问题引入与研究框架（01–11）',
  [titles[0],...introPages.map(p=>p.querySelector('h1').textContent)],0)+
  tocPart('第二部分 · 实证研究与空间机制（12–22｜P01–P11）',titles.slice(1),pages.indexOf(research[0]),true)+
  tocPart('第三部分 · 产品原理与案例（23–24）',products.map(p=>p.querySelector('iframe').title),productStart);
const links=[...$('tocGrid').querySelectorAll('.toc-item')];
function go(i){
  i=Math.max(0,Math.min(pages.length-1,i));
  if(summaryDialog.open) summaryDialog.close();
  closeZoom();intro.close();$('toc').classList.remove('open');$('brandModal').classList.remove('open');
  if(state.slide!==i)pages[state.slide]?.querySelector('iframe')?.contentDocument?.querySelector('dialog[open]')?.close();
  state.slide=i;
  pages.forEach((p,n)=>{
    p.classList.toggle('active',i===n);
    links[n].classList.toggle('cur',i===n);
    if(i===n)links[n].setAttribute('aria-current','page');else links[n].removeAttribute('aria-current');
  });
  $('pageNum').textContent=(i+1)+' / '+pages.length;
  $('prevBtn').disabled=!i;
  $('nextBtn').disabled=i===pages.length-1;
  $('progress').style.width=((i+1)/pages.length*100)+'%';
  if(location.hash!=='#'+(i+1)) history.replaceState(null,'','#'+(i+1));
  if(pages[i].id.startsWith('s')) renderStudy(Number(pages[i].id.slice(1)));
}
function route(){
  const number=/^#[1-9]\d*$/.test(location.hash)?Number(location.hash.slice(1)):1;
  // Preserve legacy grade links; the removed interaction slide links lead to summary.
  if(number===25){
    state.studyDays[1]=1;
    go(pages.indexOf($('s11')));
    return;
  }
  go(number<=pages.length?number-1:[26,27].includes(number)?pages.indexOf($('s13')):0);
}
window.addEventListener('hashchange',route);
$('prevBtn').onclick=()=>go(state.slide-1);
$('nextBtn').onclick=()=>go(state.slide+1);
$('fullBtn').onclick=async()=>{
  try{if(document.fullscreenElement) await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
  catch{$('fullBtn').title='无法切换全屏，可用 F11'}
};
document.addEventListener('fullscreenchange',()=>{$('fullBtn').textContent=document.fullscreenElement?'退出':'全屏';sizeStage()});
$('tocBtn').onclick=()=>{$('toc').classList.add('open');links[state.slide].focus({preventScroll:true})};
$('closeToc').onclick=()=>{$('toc').classList.remove('open');$('tocBtn').focus({preventScroll:true})};
$('toc').onclick=e=>{if(e.target===$('toc'))$('closeToc').click()};
$('tocGrid').onclick=e=>{const b=e.target.closest('[data-slide]');if(b)go(+b.dataset.slide)};
function setFoot(i,text){
  const el=$('foot'+i);
  if(el) el.textContent=text;
}

// 前置模块：只在 10 个静态 section 中查找组件；与正文共享导航，不共享索引。
const intro = (()=>{
  const zoom=document.getElementById('photoZoom');
  const $=(q,root=document)=>root.querySelector(q);
  const all=(q,root)=>root ? [...root.querySelectorAll(q)] : introPages.flatMap(p=>[...p.querySelectorAll(q)]);
  const images = JSON.parse($('#images').textContent);
  all('[data-photo]').forEach(img => { img.src = images[img.dataset.photo]; });
  $('#images').remove();
  let modal=null, restoreFocus=null;
  function show(el) {
    if (modal) close();
    restoreFocus = document.activeElement;
    modal = el;
    el.hidden = false;
    $('.close', el).focus({preventScroll:true});
  }
  function close() {
    if (!modal) return;
    modal.hidden = true;
    modal = null;
    restoreFocus?.focus({preventScroll:true});
  }
  $('.close',zoom).onclick=close;
  zoom.onclick=e=>{if(e.target===zoom || e.target.matches('.zoom-canvas')) close()};
  // 灯箱只借用已解码的内联原图；双案例允许来回切换。
  function enlarge(img) {
    const box = img.closest('.photo,.case'), pair = box.classList.contains('case');
    const large = $('img',zoom), other = $('.other',zoom);
    large.src = img.src;
    large.alt = img.alt;
    $('#photoTitle').textContent = img.alt + (box.classList.contains('tile') ? '　/　' + $('.pre-tag',box).textContent : '');
    $('p',zoom).textContent = pair ? all('.dx span',box).slice(1).map(s => s.textContent).join(' ') : ($('p',box)?.innerText || '').replace(/\n/g,' · ');
    $('p',zoom).hidden = !$('p',zoom).textContent;
    if (box.closest('.costs')) {
      $('p',zoom).textContent += '。更新投入大、周期长，动工前需要先辨别问题在街区、建筑还是场内经营。';
    }
    other.hidden = !pair;
    if (pair) {
      const alt = all('img',box).find(x => x !== img);
      other.textContent = alt === $('img',box) ? '查看改造前' : '查看改造后';
      other.onclick = () => enlarge(alt);
    }
    if (modal !== zoom) show(zoom);
  }
  all('.photo').forEach(b => b.onclick = () => enlarge($('img',b)));
  function segmented(selector, apply) {
    const buttons = all(selector + ' button');
    function select(i) {
      buttons.forEach((b,j) => {b.classList.toggle('active',i===j);b.setAttribute('aria-pressed',String(i===j))});
      apply(i);
    }
    buttons.forEach((b,i) => b.onclick = () => select(i));
    return select;
  }
  const blinds = all('.blind');
  blinds.forEach(b => b.dataset.default = b.textContent);
  segmented('.toggle', i => {
    $('.scene').classList.toggle('problem',!!i);
    blinds.forEach(b => b.textContent = i ? b.dataset.alt : b.dataset.default);
  });
  let group = 0;
  const filter = segmented('.filters', i => {
    group = i;
    $('.wall').classList.toggle('filtered',i !== 0);
    all('.tile').forEach(t => t.hidden = i !== 0 && Number(t.dataset.group) !== i);
  });
  // 整张相片都能拖动。仅在没有拖动时打开灯箱，触摸与鼠标共用逻辑。
  const comparisons = all('.case').map(card => {
    const area = $('.compare',card), thumb = $('.thumb',area);
    const photos = all('img',area), presets = all('[data-val]',card);
    let position, drag = null, moved = false;
    function set(v) {
      position = Math.max(0,Math.min(100,Math.round(v)));
      area.style.setProperty('--split',position+'%');
      thumb.setAttribute('aria-valuenow',position);
      thumb.setAttribute('aria-valuetext',`改造前 ${position}%，改造后 ${100-position}%`);
      $('.pre-tag:not(.after)',area).hidden = position < 33;
      $('.after',area).hidden = position > 64;
      presets.forEach(b => b.setAttribute('aria-pressed',String(Number(b.dataset.val) === position)));
    }
    function percent(e) {
      const r = area.getBoundingClientRect();
      return (e.clientX - r.left) / r.width * 100;
    }
    area.onpointerdown = e => {
      if (!e.isPrimary || e.button !== 0) return;
      drag = {id:e.pointerId,x:e.clientX,y:e.clientY,handle:e.target === thumb};
      moved = false;
      area.setPointerCapture(e.pointerId);
    };
    area.onpointermove = e => {
      if (drag?.id !== e.pointerId) return;
      if (Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>4) moved = true;
      if (moved) set(percent(e));
    };
    area.onpointerup = e => {
      if (drag?.id !== e.pointerId) return;
      if (moved) set(percent(e));
      else if (!drag.handle) enlarge(photos[percent(e)<position ? 0 : 1]);
      drag = null;
    };
    area.onpointercancel = area.onlostpointercapture = () => { drag = null; };
    thumb.onkeydown = e => {
      const keys = {ArrowLeft:position-2,ArrowRight:position+2,ArrowUp:position+2,ArrowDown:position-2,PageUp:position+10,PageDown:position-10,Home:0,End:100};
      if (Object.hasOwn(keys,e.key)) { e.preventDefault(); set(keys[e.key]); }
    };
    presets.forEach(b => b.onclick = () => set(Number(b.dataset.val)));
    $('.expand',card).onclick = () => enlarge(photos[position >= 50 ? 0 : 1]);
    set(52);
    return {set, get:() => position};
  });
  // 四栏与五段是多对多关系；悬停临时预览，再次点击或 Esc 解除锁定。
  const steps = all('.step'), rail = all('.rail button'), targets = [...steps,...rail];
  const guide = $('#guide span'), overview = guide.textContent;
  let locked = null;
  function highlight(target) {
    const linked = new Set(target ? [target] : []);
    for (const b of rail) {
      const stages = b.dataset.stages.split(' ').map(n => steps[Number(n)-1]);
      if (b === target) stages.forEach(s => linked.add(s));
      if (stages.includes(target)) linked.add(b);
    }
    for (const b of targets) {
      b.classList.toggle('on', linked.has(b));
      b.setAttribute('aria-pressed',String(b === locked));
    }
    for (const edge of all('.wire')) {
      edge.classList.toggle('on',edge.dataset.ends.split(' ').some(n => linked.has(steps[Number(n)-1])));
    }
    guide.textContent = target ? target.dataset.guide : overview;
    $('#guide b').textContent = !target ? '导读' : target === locked ? '锁定' : '预览';
  }
  for (const b of targets) {
    b.onpointerenter = e => { if (e.pointerType !== 'touch') highlight(b); };
    b.onfocus = () => { if (b.matches(':focus-visible')) highlight(b); };
    b.onpointerleave = b.onblur = () => highlight(locked);
    b.onclick = () => { locked = locked === b ? null : b; highlight(locked); };
    if (steps.includes(b)) b.onkeydown = e => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      if (!e.repeat) b.dispatchEvent(new MouseEvent('click',{bubbles:true}));
    };
  }
  rail.forEach((b,i)=>{
    const dest=pages.indexOf(document.getElementById(['s1','s4','s8','s10','s13'][i]));
    b.title=`双击跳至第 ${dest+1} 页`;
    b.ondblclick=()=>{locked=null;highlight(null);go(dest)};
  });
  highlight(null);
  let snapshot;
  window.addEventListener('beforeprint', () => {
    if (snapshot) return;
    snapshot = {locked,group, values:comparisons.map(c => c.get())};
    locked=null;highlight(null);
    filter(0);
    comparisons.forEach(c => c.set(52));
  });
  window.addEventListener('afterprint', () => {
    if (!snapshot) return;
    locked=snapshot.locked;highlight(locked);
    filter(snapshot.group);
    comparisons.forEach((c,i) => c.set(snapshot.values[i]));
    snapshot = null;
  });
  return {close,unlock(){if(!locked)return false;locked=null;highlight(null);return true}};
})();
// Brand detail modal (P5)
let bmCurrentBrands=[];
function openBrandModal(m){
  const bd=D.brandDetail[m.pid]||[];
  bmCurrentBrands=bd;
  $('bmTitle').textContent=m.name+' · 品牌与楼层明细（共 '+bd.length+' 个品牌）';
  const fkeys=Array.from(new Set(bd.flatMap(b=>b[4]||[]))).sort();
  $('bmFloor').innerHTML='<option value="">全部楼层（'+bd.length+' 品牌）</option>'+fkeys.map(v=>'<option value="'+esc(v)+'">'+esc(v)+'</option>').join('');
  $('bmSearch').value='';
  renderBrandModalList();
  $('brandModal').classList.add('open');
}
function renderBrandModalList(){
  const fl=$('bmFloor').value, kw=$('bmSearch').value.trim().toLowerCase();
  const subset=bmCurrentBrands.filter(x=>{
    if(fl && !(x[4]||[]).includes(fl)) return false;
    if(kw){
      const hay=((x[1]||'')+' '+(x[2]||'')+' '+(x[3]||'')+' '+(x[4]||[]).join(' ')).toLowerCase();
      if(!hay.includes(kw)) return false;
    }
    return true;
  });
  $('bmCount').textContent='显示 '+subset.length+' / '+bmCurrentBrands.length+' 个品牌';
  $('bmGrid').innerHTML=subset.length
    ? subset.map(x=>'<span class="brand-chip" title="'+esc((x[2]||'')+' / '+(x[3]||'')+' · 楼层：'+(x[4]||[]).join(','))+'">'+esc(x[1])+(x[4]?.length?'<small>'+esc(x[4].join('/'))+'</small>':'')+'</span>').join('')
    : '<p class="tiny">无匹配品牌记录。</p>';
}
$('bmFloor').onchange=renderBrandModalList;
$('bmSearch').oninput=renderBrandModalList;
$('closeBm').onclick=()=>$('brandModal').classList.remove('open');
$('brandModal').onclick=e=>{if(e.target===$('brandModal'))$('brandModal').classList.remove('open')};

// Upgraded Figure Zoom Lightbox (zoom/pan + open in new window)
const zoomBox=$('figureZoom'), zoomImg=$('zoomImg'), zoomTitle=$('zoomTitle'), zoomCanvas=$('zoomCanvas'), zPct=$('zPct');
let zScale=1, zx=0, zy=0, dragging=false, sx0=0, sy0=0, currentZoomSrc='', currentZoomTitle='';
function applyZoom(){
  zoomImg.style.transform='translate('+zx+'px,'+zy+'px) scale('+zScale+')';
  zPct.textContent=Math.round(zScale*100)+'%';
}
function openZoom(src,title){
  currentZoomSrc=src; currentZoomTitle=title||'原始科研图';
  zoomImg.src=src; zoomImg.alt=currentZoomTitle; zoomTitle.textContent=currentZoomTitle;
  zScale=1; zx=0; zy=0; applyZoom();
  zoomBox.classList.add('open');
}
function closeZoom(){zoomBox.classList.remove('open')}
$('zIn').onclick=()=>{zScale=Math.min(3,zScale+0.25);applyZoom()};
$('zOut').onclick=()=>{zScale=Math.max(0.75,zScale-0.25);if(zScale<=1){zx=0;zy=0}applyZoom()};
$('zReset').onclick=()=>{zScale=1;zx=0;zy=0;applyZoom()};
$('zClose').onclick=closeZoom;
$('zPop').onclick=()=>{
  const w=window.open('','_blank','width=1160,height=1020');
  if(!w)return;
  w.document.write('<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><title>'+esc(currentZoomTitle)+'</title><style>body{margin:0;background:#121e28;display:grid;place-items:center;min-height:100vh;padding:18px;box-sizing:border-box}img{max-width:100%;height:auto;background:#fff;box-shadow:0 8px 40px #0008}</style></head><body><img src="'+currentZoomSrc+'" alt="'+esc(currentZoomTitle)+'"></body></html>');
  w.document.close();
};
zoomCanvas.onwheel=e=>{
  e.preventDefault();
  zScale=Math.max(0.75,Math.min(3,zScale+(e.deltaY<0?0.2:-0.2)));
  if(zScale<=1){zx=0;zy=0}
  applyZoom();
};
zoomCanvas.onmousedown=e=>{if(zScale<=1)return;dragging=true;sx0=e.clientX-zx;sy0=e.clientY-zy;zoomCanvas.classList.add('dragging')};
window.addEventListener('mousemove',e=>{if(!dragging)return;zx=e.clientX-sx0;zy=e.clientY-sy0;applyZoom()});
window.addEventListener('mouseup',()=>{dragging=false;zoomCanvas.classList.remove('dragging')});
zoomCanvas.onclick=e=>{if(e.target===zoomCanvas&&zScale===1)closeZoom()};

slides.addEventListener('click',e=>{
  if(e.target.closest('.pre-slide'))return;
  const z=e.target.closest('[data-zoom]');
  if(z&&D.figures?.[z.dataset.zoom]){openZoom(D.figures[z.dataset.zoom],z.dataset.title||'原始科研图');return}
  const img=e.target.closest('img');
  if(img&&img.src.startsWith('data:image/')) openZoom(img.src,img.alt||'原始科研图');
});

// Keyboard shortcuts: navigation + per-slide 1..5 tab switching
document.addEventListener('keydown',handleDeckKey);
function handleDeckKey(e){
  if(summaryDialog.open||e.defaultPrevented||e.isComposing||e.ctrlKey||e.metaKey||e.altKey)return;
  const overlay=[zoomBox,$('photoZoom'),$('brandModal'),$('toc')].find(el=>el.id==='photoZoom'?!el.hidden:el.classList.contains('open'));
  const slide=pages[state.slide];
  const product=slide.querySelector('iframe');
  if(!overlay && product && /^[0-3ps]$/i.test(e.key)){
    product.contentDocument.dispatchEvent(new KeyboardEvent('keydown',{key:e.key,bubbles:true}));
    e.preventDefault();
    return;
  }
  if(!overlay && slide.classList.contains('mechanism') && studyResults.shortcut(slide,e.key)){
    e.preventDefault();
    return;
  }
  if(e.key==='Escape'){
    e.preventDefault();
    if(overlay===zoomBox)closeZoom();
    else if(overlay===$('photoZoom'))intro.close();
    else if(overlay===$('brandModal'))$('closeBm').click();
    else if(overlay===$('toc'))$('closeToc').click();
    else if(slide.id==='pre10' && intro.unlock())return;
    else if(document.fullscreenElement)document.exitFullscreen();
    return;
  }
  if(overlay){
    if(e.key==='Tab'){
      const items=[...overlay.querySelectorAll('button,select,input')].filter(b=>!b.disabled&&b.getClientRects().length);
      const i=items.indexOf(document.activeElement);
      e.preventDefault();items[(i<0?(e.shiftKey?items.length-1:0):i+(e.shiftKey?-1:1)+items.length)%items.length]?.focus({preventScroll:true});
    }
    return;
  }
  if(e.target.closest('input,select,textarea,[contenteditable=true]'))return;
  if(e.key===' ' && e.target.closest('button,[role=button],[role=slider],a[href]'))return;
  switch(e.key){
    case 'ArrowRight':case 'ArrowDown':case 'PageDown':case ' ':go(state.slide+1);break;
    case 'ArrowLeft':case 'ArrowUp':case 'PageUp':go(state.slide-1);break;
    case 'Home':go(0);break;
    case 'End':go(pages.length-1);break;
    case 'f':case 'F':$('fullBtn').click();break;
    default:
      if(!/^[1-5]$/.test(e.key))return;
      pages[state.slide].querySelectorAll('.topbar .tabs .tab')[+e.key-1]?.click();
  }
  e.preventDefault();
}
// GIS & Canvas Helpers
function fitExtent(ms){const xs=ms.map(m=>m.xy[0]),ys=ms.map(m=>m.xy[1]);return [Math.min(...xs)-800,Math.min(...ys)-800,Math.max(...xs)+800,Math.max(...ys)+800]}
const range80=fitExtent(D.study), rangeRef=fitExtent(allPos);
const bufferRange=range80.map((v,i)=>v+(i<2?-400:400));
const worldExtent=(()=>{let x=[],y=[];for(const d of D.districts){for(const m of d.path.matchAll(/(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g)){x.push(+m[1]);y.push(+m[2])}}return [Math.min(...x)-300,Math.min(...y)-300,Math.max(...x)+300,Math.max(...y)+300]})();
const pathCache=new Map();
function P(s){if(!s)return null;if(!pathCache.has(s))pathCache.set(s,new Path2D(s));return pathCache.get(s)}
function mapTransform(canvas,bounds){const [w,h]=[canvas.width,canvas.height],s=Math.min(w/(bounds[2]-bounds[0]),h/(bounds[3]-bounds[1])),cx=(bounds[0]+bounds[2])/2,cy=(bounds[1]+bounds[3])/2;return {s,tx:w/2-cx*s,ty:h/2-cy*s,to:p=>[p[0]*s+w/2-cx*s,p[1]*s+h/2-cy*s],inv:p=>[(p[0]-w/2)/s+cx,(p[1]-h/2)/s+cy]}}
function clean(c){const x=c.getContext('2d');x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,c.width,c.height);return x}
function drawPath(ctx,s,fill,stroke,width){if(!s)return;const p=P(s);if(fill){ctx.fillStyle=fill;ctx.fill(p,'evenodd')}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke(p)}}
function bufferPath(centers,radius,transform=p=>p){const p=new Path2D();for(const center of centers){const [x,y]=transform(center),r=radius;p.moveTo(x+r,y);p.arc(x,y,r,0,Math.PI*2)}return p}
const sampleCenters=D.study.map(m=>m.xy);
function inBuffers(p,radius,centers=sampleCenters){return centers.some(([x,y])=>(p[0]-x)**2+(p[1]-y)**2<=radius*radius)}
function tileIntersects(tile,centers,r){const [x0,y0,x1,y1]=tile;return centers.some(([x,y])=>(Math.max(x0-x,0,x-x1))**2+(Math.max(y0-y,0,y-y1))**2<=r*r)}
function circle(ctx,x,y,r,fill,stroke=''){ctx.beginPath();ctx.arc(x,y,Math.max(.4,r),0,Math.PI*2);ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1;ctx.stroke()}}
function rgb(a,b,p){return 'rgb('+a.map((v,i)=>Math.round(v+(b[i]-v)*p)).join(',')+')'}
function gcolor(p){return rgb([205,226,208],[25,94,69],Math.max(0,Math.min(1,p)))}
function getEvent(e,c){const r=c.getBoundingClientRect();return [(e.clientX-r.left)/r.width*c.width,(e.clientY-r.top)/r.height*c.height]}
function tip(id,canvas,e,html){const z=$(id),p=getEvent(e,canvas);z.innerHTML=html;z.style.display='block';z.style.left=Math.min(canvas.clientWidth-245,Math.max(8,p[0]*canvas.clientWidth/canvas.width+14))+'px';z.style.top=Math.min(canvas.clientHeight-88,Math.max(8,p[1]*canvas.clientHeight/canvas.height+14))+'px'}
function hide(id){if($(id))$(id).style.display='none'}
function nearest(ms,t,p,r=9){let best=null,ds=r*r;for(const m of ms){let[x,y]=t.to(m.xy),d=(x-p[0])**2+(y-p[1])**2;if(d<ds){ds=d;best=m}}return best}

function drawBase(c,bounds,kind='',extra='',centers=[],radius=0){
  const ctx=clean(c),t=mapTransform(c,bounds);
  ctx.fillStyle='#e6ede6';ctx.fillRect(0,0,c.width,c.height);
  ctx.setTransform(t.s,0,0,t.s,t.tx,t.ty);
  for(const d of D.districts) drawPath(ctx,d.path,'#f6f7ef','#bacac0',1/t.s);
  drawPath(ctx,D.basemap.water,'#c1d8e3',null,0);
  if(centers.length&&radius){ctx.save();ctx.clip(bufferPath(centers,radius),'nonzero')}
  if(kind==='C'&&extra==='C1') drawPath(ctx,D.land.res,'#d1c6ad',null,0);
  if(kind==='C'&&extra==='C2') drawPath(ctx,D.land.off,'#c2aae0',null,0);
  if(kind==='C'&&extra==='C3'||kind==='cover') drawPath(ctx,D.basemap.green,'#b4d4af',null,0);
  if(kind==='C'&&extra==='C4') drawPath(ctx,D.land.rivers,'#90bec9',null,0);
  if(kind==='C'&&extra==='C5'&&centers.length&&D.buildingTiles){
    for(const tile of D.buildingTiles){
      if(tile[2]<bounds[0]||tile[0]>bounds[2]||tile[3]<bounds[1]||tile[1]>bounds[3]||!tileIntersects(tile,centers,radius)) continue;
      drawPath(ctx,tile[4],'#91a8b9','#4b6478',Math.max(.18/t.s,.07));
    }
  }
  if(kind==='C'&&extra==='C6') drawPath(ctx,D.land.roadnet,null,'#b89d6d',.55/t.s);
  else if(t.s>.12) drawPath(ctx,D.basemap.road,null,'#c6ccbe',.65/t.s);
  if(t.s>.4) drawPath(ctx,D.basemap.street,null,'#d3d9ce',.4/t.s);
  if(centers.length&&radius) ctx.restore();
  ctx.setTransform(1,0,0,1,0,0);
  if(t.s<.18){
    ctx.font='13px '+deckFont;ctx.fillStyle='#96a397';ctx.textAlign='center';
    for(const d of D.districts){const [x,y]=t.to(d.xy);if(x>0&&x<c.width&&y>12&&y<c.height)ctx.fillText(d.name??'',x,y)}
    ctx.textAlign='left';
  }
  const km=1000*.2*t.s;
  if(km>8&&km<300){
    const n=km<35?5:1,len=km*n,x=Math.max(12,c.width-24-len);
    ctx.fillStyle='#4f5e54';ctx.fillRect(x,c.height-22,len,2.2);
    ctx.font='12.5px '+deckFont;ctx.fillText(n+' km',x,c.height-27);
  }
  return {ctx,t};
}

// P1 Cover Map
function drawCover(){
  const c=$('coverMap'),{ctx,t}=drawBase(c,range80,'cover');
  for(const m of D.study){
    const [x,y]=t.to(m.xy);
    circle(ctx,x,y,4.6+Math.sqrt(m.fixed[0])/6.5,gradeColors[grades.indexOf(m.grade)]||'#597b68','#fff');
  }
  ctx.fillStyle='#ffffffeb';ctx.fillRect(14,14,104,100);
  ctx.strokeStyle='#d4dfd4';ctx.strokeRect(14,14,104,100);
  ctx.font='13.5px '+deckFont;
  for(let j=0;j<grades.length;j++){
    circle(ctx,30,32+j*22,6,gradeColors[j],'#fff');
    ctx.fillStyle='#354f44';ctx.fillText(grades[j],44,37+j*22);
  }
}

// P2 Similarity Matrix & Histograms
const heatRefs=D.reference.slice().sort((a,b)=>(a.district+a.name).localeCompare(b.district+b.name,'zh'));
function similarity(a,b){return a.reduce((s,v,i)=>s+Math.min(v,b[i]||0),0)}
function heatDraw(){
  const c=$('heat'),ctx=c.getContext('2d'),a=state.heat==='一级'?'primary':'secondary',n=heatRefs.length,img=ctx.createImageData(n,n);
  for(let i=0;i<n;i++)for(let j=0;j<n;j++){
    const v=similarity(heatRefs[i][a],heatRefs[j][a]),p=(i*n+j)*4;
    const col=v<.5?[Math.round(242-v*2*117),Math.round(242-v*2*59),Math.round(215-v*2*84)]:[Math.round(125-(v-.5)*2*102),Math.round(183-(v-.5)*2*93),Math.round(131-(v-.5)*2*58)];
    img.data.set([...col,255],p);
  }
  ctx.putImageData(img,0,0);
  $('heatChoices').querySelectorAll('[data-heat]').forEach(b=>b.classList.toggle('active',b.dataset.heat===state.heat));
}
$('heatChoices').onclick=e=>{const b=e.target.closest('[data-heat]');if(b){state.heat=b.dataset.heat;heatDraw()}};
$('heat').onmousemove=e=>{
  const [x,y]=getEvent(e,$('heat')),a=heatRefs[Math.min(532,Math.floor(y))],b=heatRefs[Math.min(532,Math.floor(x))],k=state.heat==='一级'?'primary':'secondary';
  $('heatInfo').innerHTML='<b>'+esc(a.name)+'</b><br>'+esc(b.name)+'<div class="big small" style="margin-top:6px">'+percent(similarity(a[k],b[k]))+'</div><div class="tiny">'+state.heat+'业态比例重合度</div>';
};
function histSvg(data){
  const m=Math.max(...data);
  return '<svg viewBox="0 0 420 175" class="chart" aria-label="相似度频数分布">'+
    data.map((v,i)=>'<rect x="'+(i*20+10)+'" y="'+(148-v/m*134)+'" width="17" height="'+(v/m*134)+'" rx="1" fill="'+(i<10?'#b3ccb2':'#4b7c63')+'"/>').join('')+
    '<line x1="10" y1="150" x2="410" y2="150" stroke="#ccd6cc"/>'+
    '<text x="10" y="168" font-size="13" fill="#637269">0.0</text>'+
    '<text x="200" y="168" text-anchor="middle" font-size="13" fill="#637269">0.5</text>'+
    '<text x="410" y="168" text-anchor="end" font-size="13" fill="#637269">1.0</text></svg>';
}
$('primaryHist').innerHTML=histSvg(D.levels['一级'].hist);
$('secondaryHist').innerHTML=histSvg(D.levels['二级'].hist);

// P3 Brands Top 20 & Map
let brandBounds=rangeRef;
function brandRender(){
  const b=D.popular.find(v=>v.id===state.brand),ps=new Set(b.pids);
  $('brandBars').innerHTML=D.popular.map((x,i)=>
    '<button class="brand-row '+(x.id===b.id?'sel':'')+'" data-brand="'+x.id+'">'+
      '<span class="rk">'+(i+1)+'</span>'+
      '<b>'+esc(x.name)+'</b>'+
      '<span class="btrack"><i style="background:'+(x.id===b.id?'#1d524c':'#88ab94')+';width:'+(x.pids.length/D.popular[0].pids.length*100).toFixed(2)+'%"></i></span>'+
      '<span class="bpct">'+percent(x.pids.length/533)+'</span>'+
    '</button>'
  ).join('');
  const c=$('brandMap'),{ctx,t}=drawBase(c,brandBounds,'cover');
  for(const m of allPos){
    const [x,y]=t.to(m.xy);
    circle(ctx,x,y,ps.has(m.pid)?4.8:2.6,ps.has(m.pid)?'#246950':'#b4c2b5',ps.has(m.pid)?'#fff':'');
  }
  const mapped=allPos.filter(m=>ps.has(m.pid)).length;
  $('brandLegend').innerHTML='<span style="color:#246950">●</span> 含该品牌　<span style="color:#a8b8aa">●</span> 其他可定位商场<br><span class="tiny">地图 '+mapped+'/'+allPos.length+' 家 · 全市统计 '+b.pids.length+'/533 家</span>';
  $('brandStats').innerHTML='<div style="display:flex;align-items:baseline;gap:14px"><div class="big med">'+percent(b.pids.length/533)+'</div><div><h3 style="font-size:19px">'+esc(b.name)+'</h3><p class="tiny">在 533 家参照库的 '+b.pids.length+' 家商场出现；未定位项目仅纳入全市覆盖率统计。</p></div></div>';
  c.onmousemove=e=>{
    const a=getEvent(e,c),hit=nearest(allPos,t,a,11);
    if(hit) tip('brandTip',c,e,'<b>'+esc(hit.name)+'</b><br>'+(ps.has(hit.pid)?'含该品牌':'未记录该品牌'));
    else hide('brandTip');
  };
  c.onmouseleave=()=>hide('brandTip');
}
$('brandBars').onclick=e=>{const b=e.target.closest('[data-brand]');if(b){state.brand=b.dataset.brand;brandRender()}};
$('brandZoom').onclick=()=>{brandBounds=brandBounds===rangeRef?worldExtent:rangeRef;brandRender()};

// P5-P8 ABCD Maps
function getMapItems(g,f){return (g==='A'&&(f==='A1'||f.startsWith('P')||f.startsWith('S')))?allPos:D.study}
function metricValue(m,f,g){
  if(f.startsWith('P')) return m.primary?.[+f.slice(1)]??null;
  if(f.startsWith('S')) return m.secondary?.[+f.slice(1)]??null;
  if(g==='A'&&f==='A1') return m.n??m.fixed?.[0];
  return val(m,f,state.scale);
}
function labelFor(f){
  if(f.startsWith('P')) return primary[+f.slice(1)]+'占比';
  if(f.startsWith('S')) return secondary[+f.slice(1)]+'占比';
  return f+' '+names[f];
}
function display(v,f){return f.startsWith('P')||f.startsWith('S')?(v==null?'—':percent(v)):ffmt(v,f)}
function selectOptions(g){
  const select=$('mall'+g);
  const candidates=(g==='A'&&(state.metrics.A==='A1'||state.metrics.A.startsWith('P')||state.metrics.A.startsWith('S')))?D.reference:D.study;
  const arr=candidates.slice().sort((a,b)=>a.name.localeCompare(b.name,'zh'));
  let pid=state.mall;
  if(!arr.some(m=>m.pid===pid)){pid=arr[0]?.pid;state.mall=pid}
  select.innerHTML=arr.map(m=>'<option value="'+esc(m.pid)+'" '+(m.pid===pid?'selected':'')+'>'+esc(m.name)+(m.xy?'':'（无坐标）')+'</option>').join('');
  return pid;
}
function drawShape(ctx,t,m,value,max,mode){
  const [x,y]=t.to(m.xy),h=Math.max(4,Math.min(72,mode==='B3'?value/max*58:Math.sqrt(value/max)*68));
  const form=D.forms[m.id];
  if(mode==='B5'&&form&&form.parts?.length){
    const parts=form.parts.slice(0,12);
    let scale=Math.max(t.s*.2,0.026),extent=1;
    for(const part of parts)for(const poly of part.poly??[])for(const ring of poly)for(const [a,b] of ring)extent=Math.max(extent,Math.abs(a),Math.abs(b));
    const cap=15/extent;scale=Math.min(Math.max(scale,cap*.45),cap*2);
    for(const part of parts)for(const poly of part.poly??[]){
      const ring=poly[0];if(!ring?.length)continue;
      const pp=ring.map(p=>[x+p[0]*scale,y+p[1]*scale*.65]);
      const height=Math.max(2,h*(part.height||value)/Math.max(value,part.height||value));
      ctx.beginPath();pp.forEach(([a,b],i)=>i?ctx.lineTo(a,b):ctx.moveTo(a,b));for(let j=pp.length-1;j>=0;j--)ctx.lineTo(pp[j][0],pp[j][1]-height);ctx.closePath();ctx.fillStyle='#3c745b';ctx.fill();
      ctx.beginPath();pp.forEach(([a,b],i)=>i?ctx.lineTo(a,b-height):ctx.moveTo(a,b-height));ctx.closePath();ctx.fillStyle='#91b39c';ctx.fill();ctx.strokeStyle='#345d49';ctx.lineWidth=.6;ctx.stroke();
    }
  }else{
    ctx.fillStyle='#4b775d';ctx.fillRect(x-3.5,y-h,7,h);
    ctx.beginPath();ctx.ellipse(x,y-h,3.5,1.7,0,0,Math.PI*2);ctx.fillStyle='#aac7b2';ctx.fill();ctx.strokeStyle='#3e6b53';ctx.stroke();
  }
  return [x,y,h];
}

function setMapDetail(g,m,f){
  const box=$('detail'+g);
  if(!m){box.innerHTML='<p>点选地图上的商场，查看真实指标。</p>';return}
  const raw=metricValue(m,f,g),area=studyByPid.get(m.pid),ref=refByPid.get(m.pid);
  let h='<div><h3>'+esc(m.name)+'</h3><p class="tiny" style="margin-top:2px">'+esc(m.district||area?.district||'')+'　'+esc(m.grade||area?.grade||'商业参照库')+'</p></div>'+
        '<div><div class="big">'+display(raw,f)+'</div><p class="tiny">'+esc(labelFor(f))+(g==='C'||g==='D'?' · '+state.scale+' km':'')+'</p></div>';
  if(g==='A'){
    const p=ref?.primary||m.mix, bd=D.brandDetail[m.pid]||[];
    if(p){
      h+='<div class="mixbar" title="六大一级业态构成">'+p.map((v,i)=>'<span style="width:'+(v*100).toFixed(2)+'%;background:'+['#c49d5d','#a3aaa1','#56798d','#668f66','#588a83','#b86e50'][i]+'" title="'+esc(primary[i])+' '+percent(v)+'"></span>').join('')+'</div>'+
         '<div class="mix-grid">'+p.map((v,i)=>'<span>'+esc(primary[i])+' <b>'+percent(v)+'</b></span>').join('')+'</div>';
    }
    h+='<div style="margin-top:2px"><button class="chip sel" id="openBrandModalBtn" style="width:100%">查看楼层品牌明细（'+bd.length+' 个品牌）↗</button></div>';
    h+='<div style="margin-top:auto;display:flex;flex-direction:column;gap:5px"><div class="tiny" style="font-weight:700;color:var(--ink)">双商场重合度对比</div><div class="pair"><select id="compareMall" aria-label="比较商场">'+D.reference.slice().sort((a,b)=>a.name.localeCompare(b.name,'zh')).map(x=>'<option value="'+esc(x.pid)+'" '+(state.compare===x.pid?'selected':'')+'>'+esc(x.name)+'</option>').join('')+'</select><button class="chip" id="compareNow">对比</button></div><div id="pairResult" class="pair-box"></div></div>';
  }else if(g==='B'){
    const desc=f==='B6'?'入口数据为候选门点，非完整实地核查。':f==='B5'?'建筑轮廓为原资料估算形态，三维高度作视觉放大。':f==='B3'?'圆点面积与色彩深浅共同表达估算容积率，非建筑实际高度。':f==='B2'?'B2 表示项目范围面积，不等于商业总建筑面积。':'圆点面积按商业建筑面积比例编码。';
    h+='<p style="margin-top:6px;color:#384b44">'+desc+'</p>';
  }else if(g==='C'||g==='D'){
    const radius=state.scale*200;
    const desc=g==='D'
      ?'250 m 网格按圈内原始目的地记录汇总；图示格内计数与去重、剔除本项目 AOI 后的模型指标口径不同。'
      :f==='C5'?'显示 80 家缓冲区并集内的真实周边建筑轮廓；周边容积率仍以最终表值为准。'
      :(f==='C7'||f==='C8')?'显示圆内原始交通 POI 点位（悬停可查站名）；与模型去重口径可能存在差异。'
      :'全市专题图层严格裁剪在 80 家样本的 '+state.scale+' km 缓冲区并集内。';
    h+='<p class="tiny" style="margin-top:2px">地图范围：80 家 '+state.scale+' km 缓冲区并集；详情：当前选中商场。</p><p style="color:#374a43">'+desc+'</p>';
    if(f==='C7'||f==='C8'){
      const pts=(D.transit?.[f]||[]).filter(p=>(p[0]-m.xy[0])**2+(p[1]-m.xy[1])**2<=radius**2);
      h+='<div style="margin-top:auto"><span class="poi-pill">圈内原始 POI：'+pts.length+' 条（地图悬停可看站名）</span></div>';
    }
    if(g==='D'&&D.destinationGrids?.[f]){
      const rows=D.destinationGrids[f].malls[m.pid]?.[state.scale===5?1:0]||[];
      h+='<div style="margin-top:auto"><span class="poi-pill">圈内原始 POI '+rows.reduce((a,p)=>a+p[2],0)+' 条 · 有记录网格 '+rows.length+' 个</span></div>';
    }
  }
  box.innerHTML=h;
  if(g==='A'){
    $('openBrandModalBtn').onclick=()=>openBrandModal(m);
    function compare(){
      const other=refByPid.get($('compareMall').value);
      state.compare=$('compareMall').value;
      const x=refByPid.get(m.pid);
      if(!x||!other){$('pairResult').textContent='缺少参考业态数据';return}
      const p1=similarity(x.primary,other.primary),p2=similarity(x.secondary,other.secondary);
      const a=new Set((D.brandDetail[x.pid]||[]).map(z=>z[0])),b=new Set((D.brandDetail[other.pid]||[]).map(z=>z[0]));
      const n=[...a].filter(id=>b.has(id)).length,j=a.size&&b.size?n/new Set([...a,...b]).size:null;
      $('pairResult').innerHTML='一级重合 <b>'+percent(p1)+'</b> · 二级 <b>'+percent(p2)+'</b><br>'+(j!=null?'品牌 Jaccard <b>'+percent(j)+'</b>（共同品牌 '+n+' 个）':'品牌明细不全，仅展示业态重合度');
    }
    $('compareNow').onclick=compare;$('compareMall').onchange=compare;
    compare();
  }
}

const mergedGridCache=new Map();
function cityGrids(f,scale){
  const d=D.destinationGrids[f],i=scale===5?1:0;
  if(d.union) return d.union[i];
  const id=f+'-'+scale;
  if(!mergedGridCache.has(id)){
    const cells=new Map();
    for(const m of D.study){
      for(const p of d.malls[m.pid]?.[i]||[]){
        const key=Math.floor(p[0]/50)+','+Math.floor(p[1]/50),old=cells.get(key);
        if(!old||p[2]>old[2]) cells.set(key,p);
      }
    }
    mergedGridCache.set(id,[...cells.values()]);
  }
  return mergedGridCache.get(id);
}
function bufferBounds(m,scale){const r=scale*200*1.12;return [m.xy[0]-r,m.xy[1]-r,m.xy[0]+r,m.xy[1]+r]}

function renderMap(g,refresh=true){
  const f=state.metrics[g],items=getMapItems(g,f),c=$('map'+g);
  const rows=items.map(m=>[m,metricValue(m,f,g)]).filter(x=>x[1]!=null);
  const numeric=rows.map(r=>r[1]).filter(Number.isFinite);
  const local=(g==='C'||g==='D');
  const domain=local?D.study.flatMap(m=>[val(m,f,1),val(m,f,5)]).filter(Number.isFinite):numeric;
  const max=Math.max(...domain,1e-9), min=numeric.length?Math.min(...domain):0;
  const area=['B1','B2','B3'].includes(f);
  const selPid=refresh?selectOptions(g):$('mall'+g).value;
  const sel=items.find(m=>m.pid===selPid)||(g==='A'?refByPid.get(selPid):studyByPid.get(selPid));
  const radius=local?state.scale*200:0,inside=p=>!radius||inBuffers(p,radius);
  const bounds=state.views[g]||(local?bufferRange:(g==='A'&&items===allPos?rangeRef:range80));
  const {ctx,t}=drawBase(c,bounds,g,f,radius?sampleCenters:[],radius);

  let poiHits=[];
  if(radius){
    const selected=t.to(sel.xy),rpx=radius*t.s;
    ctx.save();ctx.clip(bufferPath(sampleCenters,rpx,t.to),'nonzero');
    if(g==='C'&&(f==='C7'||f==='C8')){
      const pts=(D.transit?.[f]||[]).filter(inside);
      for(const p of pts){
        const [px,py]=t.to(p);if(px<0||px>c.width||py<0||py>c.height)continue;
        const rr=t.s<.1?(f==='C7'?2.0:1.15):(f==='C7'?3.8:2.6);
        circle(ctx,px,py,rr,f==='C7'?'#22578e':'#487fa2',t.s>.1&&f==='C7'?'#fff':'');
        poiHits.push([px,py,p[2]||'交通站点',rr]);
      }
    }else if(g==='D'&&D.destinationGrids?.[f]){
      const d=D.destinationGrids[f],ls=cityGrids(f,state.scale),maxn=d.cityMax||d.max||1;
      const ratio=t.s<.09?0.42:t.s<.18?0.72:1;
      for(const p of ls.slice().sort((a,b)=>a[2]-b[2])){
        const [px,py]=t.to(p);if(px<0||px>c.width||py<0||py>c.height)continue;
        const z=Math.sqrt(p[2]/maxn),r=Math.max(0.9,Math.min(14,Math.max(1.8,z*14)*ratio));
        circle(ctx,px,py,r,rgb([157,196,224],[15,65,126],Math.sqrt(z)));
        poiHits.push([px,py,'250 m 网格 · '+p[2]+' 条原始 POI',r]);
      }
    }
    ctx.restore();
    ctx.save();ctx.lineWidth=.8;ctx.strokeStyle='#7894a594';
    for(const center of sampleCenters){
      const [x,y]=t.to(center);if(x+rpx<0||x-rpx>c.width||y+rpx<0||y-rpx>c.height)continue;
      ctx.beginPath();ctx.arc(x,y,rpx,0,Math.PI*2);ctx.stroke();
    }
    ctx.beginPath();ctx.arc(selected[0],selected[1],rpx,0,Math.PI*2);ctx.strokeStyle='#a92543';ctx.lineWidth=1.9;ctx.setLineDash([5,4]);ctx.stroke();
    ctx.restore();
  }

  const sorted=rows.slice().sort((a,b)=>local&&a[0].pid===selPid?1:local&&b[0].pid===selPid?-1:typeof a[1]==='number'&&typeof b[1]==='number'?a[1]-b[1]:0);
  let hits=[],selHit=null;
  for(const [m,v] of sorted){
    const [x,y]=t.to(m.xy);if(x<0||y<0||x>c.width||y>c.height)continue;
    let height=0,r=3.8;
    if(g==='B'&&f==='B5'){const sh=drawShape(ctx,t,m,v,max,f);height=sh[2]}
    else if(f==='B4'){circle(ctx,x,y,5.6,gradeColors[grades.indexOf(v)]||'#8a9b83','#fff')}
    else{
      const pos=max>min?Math.max(0,(v-min)/(max-min)):0.5;
      r=local?(m.pid===selPid?6.2:4.3):area?Math.max(2.5,Math.sqrt(Math.max(0,v/max))*22):f==='A1'?Math.max(2.8,Math.sqrt(Math.max(0,v/max))*13):4.8+pos*4.8;
      circle(ctx,x,y,r,local?(m.pid===selPid?'#d21f42':'#b64e32'):gcolor(pos),'#fff');
    }
    const hObj={m,x,y,height,r};
    hits.push(hObj);
    if(m.pid===selPid) selHit=hObj;
  }
  if(selHit){
    const {m,x,y,height,r}=selHit;
    ctx.beginPath();ctx.arc(x,y,Math.max(r+5,13),0,Math.PI*2);ctx.strokeStyle=local?'#bd1635':'#182f27';ctx.lineWidth=local?3:2;ctx.stroke();
    ctx.font='bold 14.5px '+deckFont;
    const name=m.name,tw=ctx.measureText(name).width;
    const lx=Math.min(c.width-tw-14,Math.max(6,x+12)),ly=Math.max(26,y-height-12);
    ctx.fillStyle='#ffffffef';ctx.fillRect(lx-4,ly-15,tw+8,20);
    ctx.strokeStyle='#ccd6cc';ctx.lineWidth=.8;ctx.strokeRect(lx-4,ly-15,tw+8,20);
    ctx.fillStyle=local?'#9f1833':'#163e31';ctx.fillText(name,lx,ly);
  }
  if(g==='B'&&f==='B6'&&sel?.id&&D.forms[sel.id]&&t.s>.3){
    for(const gate of D.forms[sel.id].gates||[]){
      const [x,y]=t.to([sel.xy[0]+gate.xy[0]*.2,sel.xy[1]+gate.xy[1]*.2]);
      circle(ctx,x,y,3.5,'#bc6c45','#fff');
    }
  }

  const sweep=(()=>{
    if(g==='C') return '<div class="tiny" style="margin-top:3px">80 家 '+state.scale+' km 缓冲区并集'+(f==='C5'?' · 真实建筑轮廓':(f==='C7'||f==='C8')?' · 原始 POI':'')+'</div>';
    if(g==='D'){
      const d=D.destinationGrids?.[f];
      return '<div style="display:flex;align-items:center;gap:8px;margin-top:4px;font-size:12px"><span style="color:#c43142">● 选中</span><span style="color:#b64e32">● 样本</span><span style="color:#245a95">● 250m网格</span></div><div class="tiny">1/5 km 同色标 · 上限 '+(d?.cityMax||d?.max||'—')+' 条/格</div>';
    }
    if(f==='B3') return '<div class="tiny" style="margin-top:3px">面积与深浅 = 估算容积率</div>';
    if(f==='B5') return '<div class="tiny" style="margin-top:3px">源体块轮廓 · 高度视觉放大</div>';
    return '';
  })();
  $('key'+g).innerHTML='<b>'+esc(labelFor(f))+'</b>'+
    (f==='B4'
      ?'<div style="display:flex;flex-wrap:wrap;gap:6px 10px;margin-top:4px;font-size:12px">'+grades.map((gr,i)=>'<span><i style="display:inline-block;width:9px;height:9px;border-radius:2px;margin-right:4px;background:'+gradeColors[i]+'"></i>'+gr+'</span>').join('')+'</div>'
      :local?'<div class="tiny">选中商场：'+display(metricValue(sel,f,g),f)+'</div>'
      :'<div class="ramp"></div><div class="ends"><span>低 '+display(min,f)+'</span><span>高 '+display(max,f)+'</span></div>'
    )+sweep;

  if(refresh){
    $('scope'+g).textContent=(g==='A'&&items===allPos?'175 可定位 / 533 家':'80 家建模样本');
    $('distTitle'+g).textContent='样本分布';
    if(f==='B4'){
      $('median'+g).textContent='4 类商业等级';
      $('hist'+g).innerHTML=grades.map((gr,i)=>'<b style="height:'+(D.study.filter(m=>m.grade===gr).length/22*100)+'%;background:'+gradeColors[i]+'" title="'+gr+'"></b>').join('');
      $('range'+g).textContent=grades.join(' / ');
    }else{
      const vals=(g==='A'&&items===allPos)?D.reference.map(m=>metricValue(m,f,g)).filter(Number.isFinite):numeric;
      const lo=Math.min(...vals),hi=Math.max(...vals),hist=Array(12).fill(0);
      vals.forEach(v=>hist[Math.min(11,Math.floor((v-lo)/(hi-lo||1)*12))]++);
      const mMax=Math.max(...hist,1);
      $('hist'+g).innerHTML=hist.map(v=>'<b style="height:'+(v/mMax*100)+'%" title="'+v+' 个样本"></b>').join('');
      $('median'+g).textContent='中位数 '+display(median(vals),f);
      $('range'+g).textContent=display(lo,f)+' — '+display(hi,f)+' · '+vals.length+' 个样本';
    }
    setMapDetail(g,sel,f);
  }
  c.onmousemove=e=>{
    const a=getEvent(e,c);
    const hit=hits.filter(h=>Math.hypot(h.x-a[0],h.y-a[1])<Math.max(local?6:9,h.r+2)||(h.height&&Math.abs(h.x-a[0])<10&&a[1]>=h.y-h.height&&a[1]<=h.y+4)).sort((h,j)=>Math.hypot(h.x-a[0],h.y-a[1])-Math.hypot(j.x-a[0],j.y-a[1]))[0];
    if(hit) tip('tip'+g,c,e,'<b>'+esc(hit.m.name)+'</b><br>'+esc(labelFor(f))+'：'+display(metricValue(hit.m,f,g),f));
    else{
      const pt=poiHits.find(z=>Math.hypot(z[0]-a[0],z[1]-a[1])<Math.max(5,z[3]||0));
      if(pt) tip('tip'+g,c,e,esc(pt[2])); else hide('tip'+g);
    }
  };
  c.onmouseleave=()=>hide('tip'+g);
  c.onclick=e=>{
    const a=getEvent(e,c);
    let m=nearest(items,t,a,18);
    if(!m){const hit=hits.find(h=>h.height&&Math.abs(h.x-a[0])<10&&a[1]>=h.y-h.height&&a[1]<=h.y+4);m=hit?.m}
    if(m){state.mall=m.pid;renderMap(g)}
  };
  c.onwheel=e=>{
    e.preventDefault();
    const p=t.inv(getEvent(e,c)),q=e.deltaY>0?1.2:.8,bb=bounds.map((v,i)=>p[i%2]+(v-p[i%2])*q);
    if(bb[2]-bb[0]>150&&bb[2]-bb[0]<80000){state.views[g]=bb;renderMap(g,false)}
  };
}

function mapInit(g){
  const keys=fields.filter(f=>f[0]===g),box=$('metric'+g);
  box.innerHTML=keys.map(f=>'<button class="chip" data-f="'+f+'">'+f+' '+names[f].replace(/平均|估算/g,'')+'</button>').join('')+
    (g==='A'?'<select id="catSelect" style="width:100%;font-size:13px;margin-top:3px" aria-label="选择业态占比"><option value="">分业态构成比例…</option><optgroup label="一级业态">'+primary.map((k,i)=>'<option value="P'+i+'">'+esc(k)+'</option>').join('')+'</optgroup><optgroup label="二级业态">'+secondary.map((k,i)=>'<option value="S'+i+'">'+esc(k)+'</option>').join('')+'</optgroup></select>':'');
  function buttons(){
    box.querySelectorAll('[data-f]').forEach(b=>b.classList.toggle('sel',b.dataset.f===state.metrics[g]));
    if(g==='A') $('catSelect').value=state.metrics.A[0]==='A'?'':state.metrics.A;
    if(g==='C'||g==='D'){
      $('scale'+g).innerHTML=[1,5].map((s,idx)=>'<button class="tab '+(state.scale===s?'active':'')+'" data-scale="'+s+'"><kbd>'+(idx+1)+'</kbd>'+s+' km '+(s===1?'社区尺度':'片区尺度')+'</button>').join('');
    }
  }
  box.onclick=e=>{
    const f=e.target.dataset.f;if(!f)return;
    state.metrics[g]=f;delete state.views[g];state.localOnly[g]=false;
    if(g!=='A'&&!studyByPid.has(state.mall)) state.mall=D.study[0].pid;
    buttons();renderMap(g);
  };
  if(g==='A') $('catSelect').onchange=e=>{if(e.target.value){state.metrics.A=e.target.value;delete state.views.A;buttons();renderMap('A')}};
  if(g==='C'||g==='D'){
    $('scale'+g).onclick=e=>{
      const b=e.target.closest('[data-scale]');if(!b)return;
      state.scale=+b.dataset.scale;delete state.views.C;delete state.views.D;state.localOnly.C=false;state.localOnly.D=false;
      buttons();renderMap(g);
    };
  }
  $('mall'+g).onchange=e=>{
    state.mall=e.target.value;
    if(state.localOnly[g]) state.views[g]=bufferBounds(studyByPid.get(state.mall),state.scale);
    renderMap(g);
  };
  document.querySelectorAll('[data-g="'+g+'"][data-map-act]').forEach(b=>b.onclick=()=>{
    const act=b.dataset.mapAct,base=(g==='C'||g==='D')?bufferRange:(g==='A'&&getMapItems(g,state.metrics[g])===allPos?rangeRef:range80);
    const m=studyByPid.get(state.mall)||refByPid.get(state.mall);
    state.localOnly[g]=(act==='zoom');
    if(act==='fit') state.views[g]=base;
    else if(act==='city') state.views[g]=worldExtent;
    else if(act==='zoom'){
      if(!m?.xy){$('detail'+g).innerHTML+='<p class="tiny">该商场无空间坐标，无法定位。</p>';return}
      const r=(g==='C'||g==='D')?state.scale*200*1.2:(g==='B'?550:460);
      state.views[g]=[m.xy[0]-r,m.xy[1]-r,m.xy[0]+r,m.xy[1]+r];
    }else{
      const z=state.views[g]||base,cx=(z[0]+z[2])/2,cy=(z[1]+z[3])/2;
      state.views[g]=z.map((v,i)=>(i%2?cy:cx)+(v-(i%2?cy:cx))*1.35);
    }
    renderMap(g);
  });
  return ()=>{
    if(g!=='A'&&!studyByPid.has(state.mall)) state.mall=D.study.find(x=>x.name.includes('紫荆'))?.pid||D.study[0].pid;
    buttons();renderMap(g);
  };
}
const mapFns=Object.fromEntries(['A','B','C','D'].map(g=>[g,mapInit(g)]));

// P9 Enlarged Spatial vs Random 5-Fold SVG
function foldFigure(){
  const cols=['#2266a0','#cf513d','#27816f','#c38d28','#8067a5'];
  const xMin=320,xMax=380,yMin=3420,yMax=3475,pxPerKm=7.4;
  let out='<svg viewBox="0 0 1500 530" role="img" aria-label="上海80家商业综合体空间五折与随机五折分布"><rect width="1500" height="530" fill="#fff"/>'+
    '<text x="20" y="28" fill="#182c3d" font-size="20" font-weight="700">空间交叉验证与固定随机划分</text>'+
    '<text x="315" y="28" font-size="14" fill="#52687b">同一组 80 家真实坐标 · 五折各 16 家</text>';
  cols.forEach((color,i)=>{out+='<circle cx="'+(930+i*108)+'" cy="22" r="5.5" fill="'+color+'"/><text x="'+(942+i*108)+'" y="27" font-size="14" fill="#33465a">Fold '+(i+1)+'</text>'});
  for(const [idx,mode,title,detail] of [[0,'fold','(a) 空间五折','按地理位置聚类分组'],[1,'random','(b) 随机五折','固定随机均匀划分']]){
    const off=idx*750,x0=off+68,y0=74,W=(xMax-xMin)*pxPerKm,H=(yMax-yMin)*pxPerKm;
    const x=v=>x0+(v-xMin)*pxPerKm,y=v=>y0+(yMax-v)*pxPerKm;
    const nearestCross=D.study.reduce((cnt,m)=>{let near=null,ds=Infinity;for(const o of D.study){if(o===m)continue;const d=(m.xy[0]-o.xy[0])**2+(m.xy[1]-o.xy[1])**2;if(d<ds){ds=d;near=o}}return cnt+(m[mode]!==near[mode]?1:0)},0);
    out+='<text x="'+(off+20)+'" y="58" font-size="18" font-weight="700" fill="#243848">'+title+'</text><rect x="'+x0+'" y="'+y0+'" width="'+W+'" height="'+H+'" fill="#f7f9fb" stroke="#adbdc9"/>';
    for(let v=320;v<=380;v+=10) out+='<path d="M'+x(v)+' '+y0+' V'+(y0+H)+'" stroke="#e0e7ed" stroke-dasharray="3 3"/><text x="'+x(v)+'" y="'+(y0+H+19)+'" text-anchor="middle" font-size="13" fill="#53677a">'+v+'</text>';
    for(let v=3420;v<=3470;v+=10) out+='<path d="M'+x0+' '+y(v)+' H'+(x0+W)+'" stroke="#e0e7ed" stroke-dasharray="3 3"/><text x="'+(x0-10)+'" y="'+(y(v)+4)+'" text-anchor="end" font-size="13" fill="#53677a">'+v+'</text>';
    out+='<text x="'+(x0+W/2)+'" y="520" text-anchor="middle" font-size="14" fill="#455c70">东向坐标 E (km)</text>'+
         '<text x="'+(off+16)+'" y="'+(y0+H/2)+'" transform="rotate(-90 '+(off+16)+' '+(y0+H/2)+')" text-anchor="middle" font-size="14" fill="#455c70">北向坐标 N (km)</text>';
    for(const m of D.study){
      out+='<circle cx="'+x(350+m.xy[0]/200).toFixed(2)+'" cy="'+y(3455-m.xy[1]/200).toFixed(2)+'" r="5.6" stroke="#fff" stroke-width=".8" fill="'+cols[m[mode]]+'"><title>'+esc(m.name)+' · Fold '+(m[mode]+1)+'</title></circle>';
    }
    const pct=(nearestCross/D.study.length*100).toFixed(1),tx=off+542;
    out+='<line x1="'+(tx-16)+'" y1="95" x2="'+(tx-16)+'" y2="430" stroke="#cdd6de"/>'+
         '<text x="'+tx+'" y="146" fill="#50657a" font-size="15.5">'+detail+'</text>'+
         '<text x="'+tx+'" y="218" fill="'+(idx?'#a83f45':'#215a87')+'" font-size="52" font-weight="700">'+pct+'%</text>'+
         '<text x="'+tx+'" y="252" fill="#334e62" font-size="16">最近邻跨折率</text>'+
         '<text x="'+tx+'" y="280" fill="#52687a" font-size="16">'+nearestCross+' / 80 家</text>'+
         '<text x="'+tx+'" y="352" fill="#52687a" font-size="14">每折训练 64 · 测试 16</text>'+
         '<text x="'+tx+'" y="378" fill="#52687a" font-size="14">坐标投影 UTM 51N</text>';
  }
  out+='<line x1="749" y1="44" x2="749" y2="520" stroke="#d7e0e7"/></svg>';
  $('foldComparison').innerHTML=out;
}

// P10 Model Comparison & R² Matrix (3 views)
function renderMatrixHtml(compact=false){
  const ms=['均值','MLR','Ridge','RF','XGB','M5 CatB','SVR','LGBM'];
  const msFull=['均值基线','MLR','Ridge','随机森林','XGBoost','M5 CatBoost','SVR','LightGBM'];
  const td=(v,i,max)=>{
    const c=v>=0?rgb([248,250,253],[67,126,184],Math.min(1,v/.46)):rgb([253,248,249],[201,70,93],Math.min(1,Math.abs(v)/.75));
    return '<td title="'+msFull[i]+' 折外 R² = '+v.toFixed(4)+'" class="'+(v===max?'best ':'')+(i===5?'cat':'')+'" style="background:'+c+'">'+v.toFixed(3)+'</td>';
  };
  return [['人流密度（聚人）','Y1','Y2'],['停留时长（留人）','Y3','Y4']].map(([ttl,a,b])=>
    '<div class="panel accent" style="padding:'+(compact?'10px 12px':'14px 16px')+';justify-content:center">'+
      '<div class="panel-head" style="margin-bottom:6px;padding-bottom:6px"><strong>'+ttl+'</strong><span>8 种算法空间折外 R²</span></div>'+
      '<table class="matrix '+(compact?'compact':'')+'"><thead><tr><th>情景</th>'+ms.map((n,i)=>'<th style="'+(i===5?'color:#9c6118':'')+'">'+n+'</th>').join('')+'</tr></thead><tbody>'+
      [a,b].flatMap(y=>['1km','5km'].map(scale=>{
        const r=D.matrix.find(x=>x.scale===scale&&x.target===y),v=ms.map((_,i)=>r['M'+i]);
        return '<tr><td>'+(y===a?'周三':'周六')+' '+scale+'</td>'+v.map((z,i)=>td(z,i,Math.max(...v))).join('')+'</tr>';
      })).join('')+'</tbody></table>'+
    '</div>'
  ).join('');
}
function renderModel(){
  const v=state.modelView, main=$('modelMain');
  $('modelTabs').querySelectorAll('.tab').forEach(b=>b.classList.toggle('active',b.dataset.mv===v));
  if(v==='figure'){
    main.className='p10-main one';
    main.innerHTML='<article class="fig-card"><div class="fig-head"><div class="fig-title"><strong>八个独立任务的预测算法比较与统一解释模型选择</strong><span>原始科研图 · 点击可缩放或新窗口查看</span></div><div class="card-actions"><button class="mini-btn" data-zoom="choice" data-title="八个独立任务的预测算法比较与统一解释模型选择">放大 / 新窗口 ↗</button></div></div><div class="fig-canvas"><img src="'+D.figures.choice+'" alt="原始模型比较科研图" data-zoom="choice" data-title="八个独立任务的预测算法比较与统一解释模型选择"></div></article>';
    setFoot(9,'来源：figures/choice、results/spatial_r2_matrix.csv；80 家空间五折折外 R²。按 2/3 键可切至 8 种算法完整 R² 矩阵或同屏对照。');
  }else if(v==='table'){
    main.className='p10-main two';
    main.innerHTML=renderMatrixHtml(false);
    setFoot(9,'来源：results/spatial_r2_matrix.csv；深绿框线标示各情景最优模型，金黄双竖线标示统一解释模型 M5 CatBoost。');
  }else{
    main.className='p10-main split';
    main.innerHTML='<article class="fig-card"><div class="fig-head"><div class="fig-title"><strong>模型比较原始科研图</strong><span>点击放大</span></div><div class="card-actions"><button class="mini-btn" data-zoom="choice" data-title="八个独立任务的预测算法比较与统一解释模型选择">放大 ↗</button></div></div><div class="fig-canvas wide-img"><img src="'+D.figures.choice+'" alt="原始模型比较科研图" data-zoom="choice" data-title="八个独立任务的预测算法比较与统一解释模型选择"></div></article><div style="display:flex;flex-direction:column;gap:10px;min-height:0">'+renderMatrixHtml(true)+'</div>';
    setFoot(9,'来源：figures/choice 与 results/spatial_r2_matrix.csv；右表深绿框为情景最优，金黄双线为 M5 CatBoost。');
  }
}
$('modelTabs').onclick=e=>{const b=e.target.closest('[data-mv]');if(b){state.modelView=b.dataset.mv;renderModel()}};

// Pages 20–21. Keep display labels and event handlers local to these slides.
const studyResults=(()=>{
const names={A1:'在营品牌数',A2:'一级业态重合度',A3:'二级业态重合度',A4:'品牌组合相似度',B1:'商业建筑面积',B2:'项目范围面积',B3:'项目容积率',B4:'商业等级',B5:'建筑高度',B6:'底层入口候选数',C1:'住宅用地占比',C2:'办公用地占比',C3:'绿地覆盖率',C4:'水体覆盖率',C5:'周边平均容积率',C6:'道路密度',C7:'地铁站与线路数',C8:'公交站点数',D1:'周边商业场所数',D2:'体育场所数',D3:'文化场所数',D4:'开放空间数'};
const colors={A:'#237aa0',B:'#c88333',C:'#338373',D:'#8662a3'};
const groups={A:'商业配置',B:'建筑自身',C:'建成环境',D:'周边目的地'};
const keys=gradeKeys;
// Single-feature shares from figures/levels/importance.csv, excluding B4.
// Category totals in D.grades cannot supply individual feature shares.
const shares=[
  {
    "社区级": {
      "1km": {
        "A1": 0.14018658731417843,
        "D2": 0.12863297343992777
      },
      "5km": {
        "A1": 0.1397094565709915
      }
    },
    "地区级": {
      "1km": {
        "B5": 0.11249841009376578
      },
      "5km": {
        "C6": 0.128363702351971
      }
    },
    "市级": {
      "1km": {
        "A1": 0.15949743831561775
      },
      "5km": {
        "A1": 0.17289305076470057
      }
    },
    "国际级": {
      "1km": {
        "B5": 0.15777312656355777,
        "D4": 0.13340387691666214
      },
      "5km": {
        "B5": 0.1452232976244299,
        "D2": 0.13663935159738044
      }
    }
  },
  {
    "社区级": {
      "1km": {
        "A1": 0.21914527742884266,
        "D2": 0.11604705714466902
      },
      "5km": {
        "A1": 0.2636381603309248
      }
    },
    "地区级": {
      "1km": {
        "A1": 0.16936877057304534
      },
      "5km": {
        "A1": 0.20490717315847765,
        "C6": 0.08276480349234648
      }
    },
    "市级": {
      "1km": {
        "A1": 0.26183171881559625
      },
      "5km": {
        "A1": 0.32063326431151756
      }
    },
    "国际级": {
      "1km": {
        "A1": 0.1475777111568393,
        "D4": 0.14002626661631135
      },
      "5km": {
        "D2": 0.17959215022427855,
        "A1": 0.15835459090585752
      }
    }
  }
];
const gdata=[
 [
 ['A1 D2','A1','两个范围都是品牌数排第一。<br>1 公里内，体育场所数紧随其后。'],
 ['B5','C6','从 1 公里扩大到 5 公里，<br>首位从<strong>建筑高度</strong>变为<strong>道路密度</strong>。'],
 ['A1','A1','品牌数在两个范围都排第一，<br>在 5 公里范围内占比更高。'],
 ['B5 D4','B5 D2','建筑高度在两个范围都排第一。<br>第二名从开放空间变为体育场所。']
 ],
 [
 ['A1 D2','A1','近邻前两名和周三相同，<br>品牌数的领先幅度扩大了。'],
 ['A1','A1 C6','5 公里内，周三道路密度排第一，<br><strong>周六换成了品牌数。</strong>'],
 ['A1','A1','四次比较都是品牌数排第一。<br><strong>周六 5 公里达到 32.1%。</strong>'],
 ['A1 D4','D2 A1','近邻两项<strong>只差 0.8 个百分点</strong>。<br>5 公里内体育场所数排第一。']
 ]
];
const insights=[
 ['周三，附近体育场所数对人流预测的贡献最大','附近的体育场所数','对人流密度预测的贡献最大。','容积率越高，同样大小的地块上建成的楼面面积越大。','周边目的地贡献 <strong>38.9%</strong>，在四类因素中排第一。'],
 ['周三，5 公里范围内建筑高度与品牌数贡献接近','商场建筑高度','仅比排第二的品牌数高 0.1 个百分点。','','建成环境占 <strong>31.1%</strong>，建筑自身占 <strong>29.9%</strong>。'],
 ['周六，品牌数从周三的第三名升至第一','商场内的在营品牌数','比周三的 9.9% 高出 8.7 个百分点。','第二至第四名依次是体育场所、开放空间和周边商业。','周边目的地仍居首，周三 <strong>38.9%</strong>，周六 <strong>38.0%</strong>。'],
 ['周六，扩大到 5 公里后品牌数仍排第一','商场内的在营品牌数','贡献是第二名的两倍多。','品牌数与周边商业场所数相差 11.1 个百分点。','商业配置从周三的 <strong>15.5%</strong> 升至 <strong>31.6%</strong>。']
];
// Labels from figures/shap/interaction_matrix_{scale}_{target}.csv.
// Both axes use the canonical fields array. Display the same three significant
// digits as the image. Each cell already contains its own absolute mean.
const cellValues={
  Y1_1km:[
    [340,0.642,5.35,4.96,6.74,4.63,12.1,5.81,3.8,3.92,4.97,5.08,11.9,15.6,7.39,5.23,7.31,3.93,7.05,24.3,6.24,9.38],
    [0.642,38.9,1.17,2.65,0.28,0.938,6.19,2.03,5.23,0.751,1.31,1.24,1.09,2.93,0.522,0,0.574,0.471,3.29,1.39,0.882,2.63],
    [5.35,1.17,31,2.16,2.32,0.768,4.91,3.55,10.3,0.419,0,1.19,6.66,7.62,2.28,2.1,4.42,3.06,13.8,3.65,4.6,6.72],
    [4.96,2.65,2.16,49.3,1.51,3.21,6.48,1.25,11.4,0,1.96,3.85,3.03,1.22,2.28,2.08,5.02,2.46,7.44,11.9,1.39,6.17],
    [6.74,0.28,2.32,1.51,36.9,2.29,5.5,3.63,2.98,0,1.17,0.287,3.96,2.55,7.55,1.02,4.1,0.264,5.43,2.19,2.56,2.7],
    [4.63,0.938,0.768,3.21,2.29,34.3,9.33,2.41,12.1,2.32,2.64,2.64,4.7,7.35,3.18,2.28,14.4,2.02,16.6,8.2,3,8.3],
    [12.1,6.19,4.91,6.48,5.5,9.33,417,7.4,3.93,4.45,5.38,6.55,8,9.31,6.58,8.65,11.7,6.13,8.48,7.34,11.5,18.5],
    [5.81,2.03,3.55,1.25,3.63,2.41,7.4,188,3.69,0,3.76,3.79,8.79,9.58,8.9,2.11,1.44,2.43,11.3,6.93,8,3.82],
    [3.8,5.23,10.3,11.4,2.98,12.1,3.93,3.69,290,4.37,7.02,2.94,15.1,4.97,4.19,4.94,6.07,4.39,17.1,5.45,1.32,9.06],
    [3.92,0.751,0.419,0,0,2.32,4.45,0,4.37,30.1,0,2.72,1.98,0.212,0,1.29,2.71,0,2.3,3.99,1.63,8.35],
    [4.97,1.31,0,1.96,1.17,2.64,5.38,3.76,7.02,0,89.2,3.6,6.5,8.39,8.03,4.75,6.55,2.17,6.36,7.45,4.62,7.36],
    [5.08,1.24,1.19,3.85,0.287,2.64,6.55,3.79,2.94,2.72,3.6,89.8,1.44,0.659,2.13,1.07,11.6,1.64,4.49,5.68,5.87,4.21],
    [11.9,1.09,6.66,3.03,3.96,4.7,8,8.79,15.1,1.98,6.5,1.44,152,6.92,1.67,2.93,4.7,2.52,12.6,31.9,3.47,23.5],
    [15.6,2.93,7.62,1.22,2.55,7.35,9.31,9.58,4.97,0.212,8.39,0.659,6.92,228,13.9,3.06,8.79,8.72,13.2,10.7,3.06,7.66],
    [7.39,0.522,2.28,2.28,7.55,3.18,6.58,8.9,4.19,0,8.03,2.13,1.67,13.9,130,3.1,8.69,2.76,8.57,5.72,6.7,6.53],
    [5.23,0,2.1,2.08,1.02,2.28,8.65,2.11,4.94,1.29,4.75,1.07,2.93,3.06,3.1,52.3,5.08,5.47,2.78,0.0348,3.71,6.37],
    [7.31,0.574,4.42,5.02,4.1,14.4,11.7,1.44,6.07,2.71,6.55,11.6,4.7,8.79,8.69,5.08,246,4.88,22.2,6.27,5.81,11.3],
    [3.93,0.471,3.06,2.46,0.264,2.02,6.13,2.43,4.39,0,2.17,1.64,2.52,8.72,2.76,5.47,4.88,87.1,4.18,15.5,4.58,6.63],
    [7.05,3.29,13.8,7.44,5.43,16.6,8.48,11.3,17.1,2.3,6.36,4.49,12.6,13.2,8.57,2.78,22.2,4.18,348,32.3,3.82,7.18],
    [24.3,1.39,3.65,11.9,2.19,8.2,7.34,6.93,5.45,3.99,7.45,5.68,31.9,10.7,5.72,0.0348,6.27,15.5,32.3,494,6.93,17.9],
    [6.24,0.882,4.6,1.39,2.56,3,11.5,8,1.32,1.63,4.62,5.87,3.47,3.06,6.7,3.71,5.81,4.58,3.82,6.93,180,7.11],
    [9.38,2.63,6.72,6.17,2.7,8.3,18.5,3.82,9.06,8.35,7.36,4.21,23.5,7.66,6.53,6.37,11.3,6.63,7.18,17.9,7.11,362]
  ],
  Y1_5km:[
    [384,1.48,9.4,7.22,16.4,3.14,18.2,13,13.8,4.09,8.74,2.11,13.4,9.89,9.82,12.4,6.55,14.1,15.7,11.5,3.88,6.22],
    [1.48,72.9,8.44,6.39,6.78,0,8.77,4.43,17.3,1.18,2.37,0.554,5.46,4.34,0.919,3.95,1.92,1.69,5.21,5.63,2.79,0.105],
    [9.4,8.44,31.3,0,2.43,2.08,4.49,1.96,18.4,0,2.09,1.41,5.27,4.43,1.25,3.28,1.36,0.698,5.7,3.86,4.04,1.23],
    [7.22,6.39,0,50.7,9.41,2.28,6.73,7.75,8.27,0.152,5.88,5.05,3.86,0.96,10.7,9.33,4.47,3.03,19.1,17,3.9,2.42],
    [16.4,6.78,2.43,9.41,53,5.84,4.07,4.1,7.89,0,1.81,4.35,5.07,3.91,3.11,5.09,0.835,1.64,10.3,4.72,0.115,7.4],
    [3.14,0,2.08,2.28,5.84,59.7,3.11,8.06,11.5,0,2.55,3.21,6.2,7.63,3.26,11.7,5.84,16.9,8.3,2.62,2.69,14.6],
    [18.2,8.77,4.49,6.73,4.07,3.11,395,15.3,5.26,1.84,8.05,7.39,6.66,22.3,7.41,6.97,10.4,2.91,10.8,18.4,11.8,7.66],
    [13,4.43,1.96,7.75,4.1,8.06,15.3,324,7.08,3.03,4.79,5.45,9,7.07,5.21,14,11.4,3.77,8.81,5.86,19.6,10.7],
    [13.8,17.3,18.4,8.27,7.89,11.5,5.26,7.08,389,5.33,19.2,2.96,16.3,6.1,4.8,6.78,12.1,6.76,21.2,23.2,1.75,13],
    [4.09,1.18,0,0.152,0,0,1.84,3.03,5.33,28.6,3.82,4.36,3.35,0.666,0,3.98,2.58,0.654,2.85,2.9,1.57,5.55],
    [8.74,2.37,2.09,5.88,1.81,2.55,8.05,4.79,19.2,3.82,59,4.65,8.58,9.56,0.964,6.56,1.86,12.3,14.8,5.96,3.3,3.35],
    [2.11,0.554,1.41,5.05,4.35,3.21,7.39,5.45,2.96,4.36,4.65,69.1,7.2,2.81,2.38,1.16,0.989,2.37,2.69,2.1,1.26,1.24],
    [13.4,5.46,5.27,3.86,5.07,6.2,6.66,9,16.3,3.35,8.58,7.2,159,5.13,0,11.7,3.54,14.5,2.59,12.2,0.773,4.16],
    [9.89,4.34,4.43,0.96,3.91,7.63,22.3,7.07,6.1,0.666,9.56,2.81,5.13,144,2.87,19.6,9.86,1.47,4.21,3.5,4.33,10.6],
    [9.82,0.919,1.25,10.7,3.11,3.26,7.41,5.21,4.8,0,0.964,2.38,0,2.87,71.3,10.9,3.39,1.31,9.82,5.81,2.38,0],
    [12.4,3.95,3.28,9.33,5.09,11.7,6.97,14,6.78,3.98,6.56,1.16,11.7,19.6,10.9,396,7.74,7.51,8,14,10.8,7.08],
    [6.55,1.92,1.36,4.47,0.835,5.84,10.4,11.4,12.1,2.58,1.86,0.989,3.54,9.86,3.39,7.74,283,9.76,9.61,9.55,14.6,3.08],
    [14.1,1.69,0.698,3.03,1.64,16.9,2.91,3.77,6.76,0.654,12.3,2.37,14.5,1.47,1.31,7.51,9.76,169,5.12,15.5,2.94,7.25],
    [15.7,5.21,5.7,19.1,10.3,8.3,10.8,8.81,21.2,2.85,14.8,2.69,2.59,4.21,9.82,8,9.61,5.12,237,7.73,1.19,0.603],
    [11.5,5.63,3.86,17,4.72,2.62,18.4,5.86,23.2,2.9,5.96,2.1,12.2,3.5,5.81,14,9.55,15.5,7.73,231,4.19,4.64],
    [3.88,2.79,4.04,3.9,0.115,2.69,11.8,19.6,1.75,1.57,3.3,1.26,0.773,4.33,2.38,10.8,14.6,2.94,1.19,4.19,143,10.7],
    [6.22,0.105,1.23,2.42,7.4,14.6,7.66,10.7,13,5.55,3.35,1.24,4.16,10.6,0,7.08,3.08,7.25,0.603,4.64,10.7,144]
  ],
  Y2_1km:[
    [724,22.4,26.3,10.4,7.34,17,21.8,19.7,12.4,10.6,8.49,10.1,38.5,17.6,11.8,13.1,5.99,4.88,31.6,37.5,13.4,17],
    [22.4,94.4,18.7,5.51,13.3,0,8.48,6.28,11.2,3.25,1.18,1.34,7.42,8.53,0.847,0,1.91,0.631,4.2,3.43,0.624,9.04],
    [26.3,18.7,66.8,2.29,2.28,1.28,3.47,3.87,8.66,0.588,2.32,1,9.35,2.74,7.22,1.37,4.88,1.52,15,2.59,5.59,4.69],
    [10.4,5.51,2.29,63.8,4.6,0.945,9.2,0.434,2.92,0.639,2.15,3.29,1.84,3.26,1.25,1.1,2.32,7.68,10.1,8.52,3.83,9.49],
    [7.34,13.3,2.28,4.6,185,5.83,10.6,4.58,2.37,3.6,2.67,2.26,2.78,7.22,4.53,10.4,6.8,3.84,12.7,12.4,0,4.51],
    [17,0,1.28,0.945,5.83,59.9,1.76,5.65,12.5,5.66,3.9,2.43,5.49,5.65,3.79,3.2,2.1,2.91,26,7.42,0.563,12.9],
    [21.8,8.48,3.47,9.2,10.6,1.76,218,5.48,5.04,8.72,13,12.4,6.75,2.06,5.75,16.8,9.3,7.68,5.58,5.59,9.57,15.2],
    [19.7,6.28,3.87,0.434,4.58,5.65,5.48,192,6.42,5.74,8.99,8.94,11.1,9.72,4.67,3.03,9.8,4.08,14.3,4.45,9.03,10.5],
    [12.4,11.2,8.66,2.92,2.37,12.5,5.04,6.42,213,9.51,14.1,3.56,8.27,1.93,8.83,4.85,10.5,9.94,14.1,2.18,0.775,10.8],
    [10.6,3.25,0.588,0.639,3.6,5.66,8.72,5.74,9.51,118,3.97,2.95,0.897,3.13,0.792,2.23,6.65,3.81,3.86,11.3,3.43,4.44],
    [8.49,1.18,2.32,2.15,2.67,3.9,13,8.99,14.1,3.97,74.6,2.16,14.6,13.3,4.83,5.33,2.7,5.1,1.19,13.1,5.13,4.02],
    [10.1,1.34,1,3.29,2.26,2.43,12.4,8.94,3.56,2.95,2.16,74.4,4.95,4.14,3.41,4.6,10.1,1.42,8.5,12.3,7.26,5.99],
    [38.5,7.42,9.35,1.84,2.78,5.49,6.75,11.1,8.27,0.897,14.6,4.95,152,11.3,3.8,5.87,1.94,1.65,11.3,24.6,5.25,25.8],
    [17.6,8.53,2.74,3.26,7.22,5.65,2.06,9.72,1.93,3.13,13.3,4.14,11.3,185,11.1,1.86,2.64,2.57,14.6,10.2,0.404,9.08],
    [11.8,0.847,7.22,1.25,4.53,3.79,5.75,4.67,8.83,0.792,4.83,3.41,3.8,11.1,81.8,6.13,9.21,2.99,4.44,6.31,2.83,7.15],
    [13.1,0,1.37,1.1,10.4,3.2,16.8,3.03,4.85,2.23,5.33,4.6,5.87,1.86,6.13,61.6,3.44,10.4,3.07,4.38,6.86,8.09],
    [5.99,1.91,4.88,2.32,6.8,2.1,9.3,9.8,10.5,6.65,2.7,10.1,1.94,2.64,9.21,3.44,116,1.64,16.6,10.2,6.7,12.2],
    [4.88,0.631,1.52,7.68,3.84,2.91,7.68,4.08,9.94,3.81,5.1,1.42,1.65,2.57,2.99,10.4,1.64,84.4,3.53,19.3,0,28.1],
    [31.6,4.2,15,10.1,12.7,26,5.58,14.3,14.1,3.86,1.19,8.5,11.3,14.6,4.44,3.07,16.6,3.53,348,13.5,0.616,4.41],
    [37.5,3.43,2.59,8.52,12.4,7.42,5.59,4.45,2.18,11.3,13.1,12.3,24.6,10.2,6.31,4.38,10.2,19.3,13.5,399,1.98,16.4],
    [13.4,0.624,5.59,3.83,0,0.563,9.57,9.03,0.775,3.43,5.13,7.26,5.25,0.404,2.83,6.86,6.7,0,0.616,1.98,138,2.19],
    [17,9.04,4.69,9.49,4.51,12.9,15.2,10.5,10.8,4.44,4.02,5.99,25.8,9.08,7.15,8.09,12.2,28.1,4.41,16.4,2.19,357]
  ],
  Y2_5km:[
    [840,32.5,20.4,16.6,12.2,27.9,22.2,20.1,16.6,10.4,9.23,8.17,20.5,25.7,18.2,35.5,21.8,11.9,39.7,18.9,7.52,9.37],
    [32.5,115,13.7,11.9,6.77,3.17,12.4,5.44,7.61,6.17,2.94,0,6.46,3.87,5.09,1.48,1.83,0.495,18,4.92,0,9.08],
    [20.4,13.7,70,0.916,6.51,2.95,3.48,4.03,6.72,1.47,0,0.762,8.42,3.11,0,5.6,6.06,2.64,19.8,4.65,2.11,3.07],
    [16.6,11.9,0.916,71.5,25.5,10.5,1.68,4.47,1.61,2.17,2.06,1.25,0.379,0.704,1.19,11.2,0.113,3.17,29,8.69,0,1.56],
    [12.2,6.77,6.51,25.5,182,16.3,6.02,5.73,5.52,0,1.4,0,0.881,4.32,8.4,12.8,2.35,9.18,18.1,5.77,1.79,2.11],
    [27.9,3.17,2.95,10.5,16.3,151,5.74,5.62,14.2,5.33,0.714,2.35,2.76,6.36,3.37,8.57,9.42,4.91,35.2,3.26,0,3.4],
    [22.2,12.4,3.48,1.68,6.02,5.74,203,8.61,3.57,11.7,10.1,1.44,8.08,9.32,4.54,4.51,5.34,1.24,5.77,14.6,3.02,1.33],
    [20.1,5.44,4.03,4.47,5.73,5.62,8.61,235,5.35,2.9,1.73,3.41,2.51,8.61,6.98,10.2,3.28,2,12.1,5.49,4.93,12.6],
    [16.6,7.61,6.72,1.61,5.52,14.2,3.57,5.35,205,1.04,3.14,0,11.6,7.36,2.94,6.28,9.82,6.77,19.9,14.2,1.99,5.96],
    [10.4,6.17,1.47,2.17,0,5.33,11.7,2.9,1.04,99.4,5.57,6.4,1.22,0,0.143,2.38,0.0182,0.0733,7.27,3.67,1.01,0.393],
    [9.23,2.94,0,2.06,1.4,0.714,10.1,1.73,3.14,5.57,76.9,3.38,1.52,9.08,1.93,5.87,1.46,5.88,4.25,11.1,0.549,1.68],
    [8.17,0,0.762,1.25,0,2.35,1.44,3.41,0,6.4,3.38,52,7.95,1.36,4,0.548,1.43,4.5,4,7.34,0,2.62],
    [20.5,6.46,8.42,0.379,0.881,2.76,8.08,2.51,11.6,1.22,1.52,7.95,71.1,7.3,4.01,10.4,6.5,7.13,3.28,12.9,1.19,11.1],
    [25.7,3.87,3.11,0.704,4.32,6.36,9.32,8.61,7.36,0,9.08,1.36,7.3,106,4.16,17.9,12.3,6.02,0.614,7.24,0,4.29],
    [18.2,5.09,0,1.19,8.4,3.37,4.54,6.98,2.94,0.143,1.93,4,4.01,4.16,84.6,13.7,6.05,1.37,12.2,6.18,2.42,5.05],
    [35.5,1.48,5.6,11.2,12.8,8.57,4.51,10.2,6.28,2.38,5.87,0.548,10.4,17.9,13.7,249,2.36,2.2,4.85,5.78,4.92,5.15],
    [21.8,1.83,6.06,0.113,2.35,9.42,5.34,3.28,9.82,0.0182,1.46,1.43,6.5,12.3,6.05,2.36,165,3.58,1.58,17,4.48,0.123],
    [11.9,0.495,2.64,3.17,9.18,4.91,1.24,2,6.77,0.0733,5.88,4.5,7.13,6.02,1.37,2.2,3.58,106,4.16,6.6,0.0118,3.63],
    [39.7,18,19.8,29,18.1,35.2,5.77,12.1,19.9,7.27,4.25,4,3.28,0.614,12.2,4.85,1.58,4.16,380,5.88,1.75,1.87],
    [18.9,4.92,4.65,8.69,5.77,3.26,14.6,5.49,14.2,3.67,11.1,7.34,12.9,7.24,6.18,5.78,17,6.6,5.88,237,0,7.42],
    [7.52,0,2.11,0,1.79,0,3.02,4.93,1.99,1.01,0.549,0,1.19,0,2.42,4.92,4.48,0.0118,1.75,0,41.3,0.726],
    [9.37,9.08,3.07,1.56,2.11,3.4,1.33,12.6,5.96,0.393,1.68,2.62,11.1,4.29,5.05,5.15,0.123,3.63,1.87,7.42,0.726,82.8]
  ],
};
const topPair=[['D1','D2'],['B5','D2'],['C3','A1'],['D1','A1']];
const pairTitles=['周三，周边商业场所数与体育场所数的交互最强','周三，建筑高度与体育场所数量的交互最强','周六，品牌数与绿地覆盖率的交互最强','周六，品牌数与周边商业场所数量的交互最强'];
const range=s=>s===0?'1 km':'5 km';

const ranked=(t,s)=>D.shap.filter(r=>r.target===t&&r.scale===s).sort((a,b)=>a.rank-b.rank);
function scene(n){
 const tower=(x,y,w,h,cols=5)=>`<g transform="translate(${x} ${y})"><path d="M0 ${h}V0l${w} -12 25 10v${h+2}M0 0l25 10 ${w} -12 M25 10v${h-9}"/><path opacity=".65" d="${Array.from({length:Math.floor((h-10)/10)},(_,i)=>`M0 ${10*i+10}l25 10 ${w} -12`).join('')}${Array.from({length:cols-1},(_,i)=>`M${25+(i+1)*w/cols} ${10-(i+1)*12/cols}v${h-11}`).join('')}"/></g>`;
 const arena=`<g transform="translate(12 101) rotate(-10 110 26)"><ellipse cx="116" cy="29" rx="114" ry="34"/><ellipse cx="116" cy="27" rx="93" ry="24"/><ellipse cx="116" cy="29" rx="74" ry="17"/><path d="M2 29l14 30q10 28 103 28t98-31l13-27M44 32l6 5M185 29l-7 7M51 29l99-10 23 12-97 10Z M101 24l24 12"/><ellipse cx="113" cy="30" rx="10" ry="4"/>${Array.from({length:27},(_,i)=>{let a=Math.PI*i/26;return `<path d="M${116+114*Math.cos(a)} ${29+34*Math.sin(a)} L${116+100*Math.cos(a)} ${58+29*Math.sin(a)}"/>`}).join('')}</g>`;
 const shop=`<g transform="translate(29 88)"><path d="M0 90V11L112 0 136 8H226V98M0 11L28 23 136 8M28 23V100M0 30L28 42 136 27H226M0 49L28 61 136 46H226M0 68L28 80 136 65H226M0 87L28 99 136 84H226"/>${Array.from({length:10},(_,i)=>`<path d="M${38+i*10} ${22-i*1.4}v76"/>`).join('')}<path d="M136 8V90M156 8V90M176 8V90M196 8V90M216 8V90"/></g>`;
 return `<svg viewBox="0 0 254 214" width="254" height="214" fill="none" stroke="#9dd9bd" stroke-width="1" aria-hidden="true"><g opacity=".20"><circle cx="169" cy="119" r="101"/><circle cx="169" cy="119" r="125"/><path d="M22 160L239 8M22 67L252 174" stroke-dasharray="4 5"/></g><g opacity=".25">${tower(74,68,30,41)}${tower(117,51,41,45)}${tower(180,77,36,42)}</g><g opacity=".65">${n===0?arena:n===1?tower(64,34,60,147)+tower(145,84,58,96):shop}</g></svg>`;
}
function landmark(n){
 const blocks=[[[10,31,39,20]],[[6,27,22,24],[26,19,25,32]],[[5,24,23,27],[30,10,20,41]],[[6,30,15,21],[21,6,18,45],[40,17,12,34]]][n];
 return `<svg width="62" height="62" viewBox="0 0 60 60" fill="none" stroke="#235f55" stroke-width="1.55" stroke-linejoin="round" aria-hidden="true"><path d="M2 52H58"/>${blocks.map(([x,y,w,h])=>`<path fill="#e6f1e9" d="M${x} 51v-${h}h${w}v${h}z"/><path d="${Array.from({length:Math.floor(h/6)-1},(_,k)=>`M${x+4} ${y+5+6*k}h${w-7}`).join('')}"/>`).join('')}<path fill="#fff" d="M15 52v-9h22v9M24 43v9M29 43v9"/></svg>`
}
function metricBar(r,widthMax){
 return `<div class="rank"><span class="rname"><i>${r.rank}</i>${names[r.field]}</span><div class="ranktrack"><i style="--cat:${colors[r.field[0]]};width:${r.share/widthMax*100}%"></i></div><b>${percent(r.share)}</b></div>`
}

// Sample each source PNG once. The top of each cell is clear of labels and gridlines.
const matrixPalettes=new Map();
function matrixPalette(img,key){
  if(matrixPalettes.has(key))return matrixPalettes.get(key);
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=22;
  const ctx=canvas.getContext('2d');
  const step=914/22;
  for(let r=0;r<22;r++)for(let c=0;c<22;c++){
    ctx.drawImage(img,Math.round(280+(c+.5)*step),Math.round(148+(r+.2)*step),1,1,c,r,1,1);
  }
  const pixels=ctx.getImageData(0,0,22,22).data;
  const linear=v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4;
  const palette=Array.from({length:22*22},(_,n)=>{
    const [r,g,b]=pixels.subarray(n*4,n*4+3);
    const luminance=.2126*linear(r/255)+.7152*linear(g/255)+.0722*linear(b/255);
    return {color:'rgb('+r+', '+g+', '+b+')',light:luminance>.194};
  });
  matrixPalettes.set(key,palette);
  return palette;
}

// Each render owns its selectors and ranked field order, including during printing.
function render(i,detail=''){
 const root=document.getElementById('s'+i);
 const $=s=>root.querySelector(s), $$=s=>Array.from(root.querySelectorAll(s));
 const slot=i-10,day=state.studyDays[slot],mode=slot,t=day?'Y2':'Y1';
 const sc=state.studyScales[slot],scale=Number(sc==='5km'),ix=2*day+scale;
 const shapDay=day?'周六':'周三';
 const rows=ranked(t,sc),id=(suffix,s=sc)=>t+'_'+s+'_'+suffix;
function overall(){
 const [,main,explain,next,grp]=insights[ix],lead=rows[0],buckets=Object.keys(groups).map(k=>D.groups.find(r=>r.target===t&&r.scale===sc&&r.group===k));
 const fields=rows.map(r=>`<span class="field ${r.rank===1?'first':''}" style="--cat:${colors[r.field[0]]}"><b>${String(r.rank).padStart(2,'0')}</b><span class="code">${r.field}</span>${names[r.field]}<span class="fieldbar"><i style="width:${100*r.share/.22}%"></i></span><span class="num">${percent(r.share)}</span></span>`).join('');
 return `<div class="overall">
 <article class="study-panel bees"><div class="line"><h2>22 项指标的贡献排名</h2><span class="sub">每个点代表一家商场，零线右侧推高预测值，左侧拉低</span><button class="soft" data-view="all">放大原图 ↗</button></div>
 <button class="chart" data-view="all" title="放大查看完整蜂群图"><span class="beeimg"><img alt="80 家商场的指标分布" src="${D.figures[id('all')]}"></span>${fields}</button>
 <div class="axis">对预测人流密度的影响（人 / 公顷）</div>
 <div class="beelegend"><div>指标值　低<span class="spectrum"></span>高</div><div class="key">B4 商业等级 ${grades.map((g,i)=>`<span style="--cat:${['#19ac8d','#ea9712','#7269b2','#555'][i]}">${g}</span>`).join('')}</div></div></article>
 <aside class="notes"><div class="hero">${scene(ix)}<h2>${main}</h2><div class="study-big">${percent(lead.share).slice(0,-1)}<span>%</span></div><p>${explain}</p></div>
 <div class="study-panel"><h3>${['容积率和品牌数紧随其后','前四项的贡献都超过 9%','第二到第四名相差不到 1 个百分点','周边商业场所数排第二'][ix]}</h3>${rows.slice(1,ix===2||ix===1?4:3).map(r=>metricBar(r,lead.share)).join('')}<div class="ranknote">${ix===2?'':next}</div></div>
 <div class="study-panel"><div class="mini">把 22 项指标分成四类来看</div><div class="grouptext">${grp}</div><div class="stack">${buckets.map(r=>`<i style="--cat:${colors[r.group]};flex:${r.group_share}"></i>`).join('')}</div><div class="labelgrid">${buckets.map(r=>`<div><i style="--cat:${colors[r.group]}"></i>${r.group} ${groups[r.group]}<b>${percent(r.group_share)}</b></div>`).join('')}</div></div></aside></div>`
}
function gradeTable(){
 const measures=(idx,list,s)=>list.split(' ').map(k=>{
   const share=shares[day][grades[idx]][s][k];
   return `<div class="measure ${share>.32?'hot':''}"><div class="barlabel"><span>${names[k]}</span><b>${percent(share)}</b></div><div class="meter"><i style="--cat:${colors[k[0]]};width:${share/.35*100}%"></i></div></div>`;
 }).join('');
 return `<div class="study-panel grade"><div class="hrow"><p><b>哪些指标最能解释商场的人流差异？</b>　同一行对比两个范围，条形越长，贡献越大。</p><span class="sub">80 家商场　/　4 个商业等级</span></div>
 <table><thead><tr><th>商场等级<small>点击看原图</small></th><th>周边 1 km <small>近邻范围</small></th><th>周边 5 km <small>片区范围</small></th><th>${day?'与周三相比，哪些地方变了？':'两个范围有什么不同？'}</th></tr></thead><tbody>
 ${gdata[day].map(([near,far,note],j)=>`<tr><th><button data-view="${keys[j]}">${landmark(j)}<span>${grades[j]} ↗<small>${j===3?14:22} 家商场</small></span></button></th><td>${measures(j,near,'1km')}</td><td>${measures(j,far,'5km')}</td><td>${note}</td></tr>`).join('')}
 </tbody></table>
 <div class="hrow"><div class="key">${Object.keys(groups).map(k=>`<span style="--cat:${colors[k]}">${groups[k]}</span>`).join('')}</div><span class="sub">各行使用相同比例尺，条形满格为 35%　·　只列出关键指标</span></div></div>`;
}
function matrix(){
 return `<div class="study-panel study-matrix">
 <div class="rows">${rows.map(r=>`<span>${names[r.field]}<b>${r.field}</b></span>`).join('')}</div>
 <div class="board"><button class="heat" data-view="interaction" aria-label="放大查看原始矩阵"><img src="${D.figures[id('interaction')]}" alt="22 乘 22 交互矩阵"><i class="hlit"></i><i class="vlit"></i><i class="pin"></i></button>
 <div class="cols">${rows.map(r=>`<span>${r.field}</span>`).join('')}</div></div>
 <aside class="guide"><div class="mini read"></div><div class="study-pair"></div>
 <output class="cell-value"><b></b><span>人 / 公顷</span></output>
 <h2 class="guideTitle">什么是交互？</h2><p class="guideText"></p>
 <div class="heatkey"></div><div class="barlabel"><span>交互弱</span><span>交互强</span></div>
 <p>看行与列交叉的色格。红色越深，交互越强。灰色对角线只表示单项影响。</p>
 <button class="soft" data-view="interaction">放大完整矩阵 ↗</button></aside></div>`
}
// The original matrix uses SHAP rank on both axes. One row or column spans 30 stage pixels.
function bindMatrix(){
 const values=cellValues[t+'_'+sc],indices=rows.map(r=>fields.indexOf(r.field));
 const output=$('.cell-value b');
 const pos=k=>rows.findIndex(r=>r.field===k),[a,b]=topPair[ix],y=pos(a),x=pos(b);
 let last=-1,palette;
 const image=$('.heat img');
 function syncColor(){
   if(!palette||last<0)return;
   output.style.color=palette[last].color;
   output.classList.toggle('light-cell',palette[last].light);
 }
 function loadColors(){
   palette=matrixPalette(image,id('interaction'));
   syncColor();
 }
 if(image.complete&&image.naturalWidth)loadColors();
 else image.addEventListener('load',loadColors,{once:true});
 const read=(i,j)=>{
   if(last===i*22+j)return;
   last=i*22+j;
   const f=rows[i].field,g=rows[j].field;
   output.textContent=values[indices[i]][indices[j]];
   syncColor();
   $('.hlit').style.top=30*i+'px';$('.vlit').style.left=30*j+'px';
   $('.pin').style.top=30*i+'px';$('.pin').style.left=30*j+'px';
   $$('.rows span').forEach((el,n)=>el.classList.toggle('sel',n===i));$$('.cols span').forEach((el,n)=>el.classList.toggle('sel',n===j));
   $('.guideTitle').textContent=i===j?'为什么是灰色？':'什么是交互？';
   $('.guideText').textContent=i===j?'横坐标和纵坐标是同一个指标。这个格子表示它单独对预测的影响。':names[f]+'不同时，'+names[g]+'对人流预测的影响也可能不同。两者之间的这种关系就叫交互。';
   const strongest=(i===y&&j===x)||(i===x&&j===y);
   $('.read').textContent=(strongest?'交互最强的一组':i===j?'单项影响':'当前查看的组合')+'  ·  '+range(scale);
   $('.study-pair').innerHTML=`<div class="word"><i>${f}</i>${names[f]}</div>`+(i===j?'':`<div class="times">×</div><div class="word"><i>${g}</i>${names[g]}</div>`);
 };
 read(y,x);
 $('.heat').onpointermove=e=>{
   if(e.pointerType==='touch')return;
   const r=e.currentTarget.getBoundingClientRect(),cell=q=>Math.max(0,Math.min(21,Math.floor(q*22/r.width)));
   read(cell(e.clientY-r.top),cell(e.clientX-r.left));
 };
 $('.heat').onpointerleave=()=>read(y,x)
}
 const titles=[insights[ix][0],day?'周六，品牌数在四个等级都排第一（1 公里）':'周三，社区级和市级看品牌数，国际级看建筑高度',pairTitles[ix]];
 const nav=mode===1?`<button data-view="groups" class="soft">查看四类贡献原图 ↗</button>`:
 `<div class="choice">${[0,1].map(j=>`<button data-scale="${j}" aria-pressed="${scale===j}" class="${scale===j?'on':''}">周边 ${range(j)}</button>`).join('')}</div>`+(mode?'':'<button class="soft" data-view="dual">双图对比</button><button class="soft" data-view="bars">条形图</button>');
 $('header').innerHTML=`<div><div class="crumb"><b><em></em><em></em><em></em></b>上海 80 家商场<i></i>${day?'周六 · 周末':'周三 · 工作日'}<i></i>${['人流密度预测','商业等级对比','人流密度预测 · 两项指标的交互'][mode]}</div><h1>${titles[mode]}</h1></div><div class="switch">${nav}</div>`;
 if(!detail)$('.study-content').innerHTML=[overall,gradeTable,matrix][mode]();
 const feet=['百分比表示各因素对预测的相对贡献，不能当作客流增幅。单项与类别分别计算，不能直接相加。','按等级比较时，模型去掉了商业等级本身，保留 21 项指标。国际级只有 14 家，结论仅供组内参考。','将鼠标移到色格上可查看指标名称。颜色表示交互强度，不能据此判断人流增加还是减少。'];
 $('footer').innerHTML=`<span class="foot">${feet[mode]}</span><div class="nav" role="group" aria-label="切换日期">${['周三','周六'].map((n,j)=>`<button data-day="${j}" aria-pressed="${day===j}" class="${day===j?'on':''}">${n}</button>`).join('')}</div>
`;
 if(mode===2)bindMatrix();

 // Compare both ranges in the page. The existing full-resolution viewer still
 // provides wheel zoom, dragging and a separate-window option on every figure.
 if(detail){
   const idx=keys.indexOf(detail),bars=detail==='bars';
   const label=idx>=0?grades[idx]+'商场':bars?'22 项指标贡献':'全部 80 家商场';
   $('h1').textContent=(day?'周六':'周三')+' · '+label+' · 两种范围对比';
   $('.switch').innerHTML='<button class="soft" data-view="return">← 返回'+(mode===1?'四等级总览':'单图解读')+'</button>';
   $('.study-content').innerHTML='<div class="comparison">'+['1km','5km'].map((s,j)=>{
     const fk=id(idx>=0?detail:'all',s),label=range(j)+' · '+(idx>=0?grades[idx]:'全部商场');
     const content=bars?ranked(t,s).map(r=>metricBar(r,.22)).join(''):
        `<button data-zoom="${fk}" data-title="${shapDay} · ${label}" title="放大原图"><img src="${D.figures[fk]}" alt="${label}蜂群图"></button>`;
     return `<article class="study-panel"><h2>周边 ${range(j)}</h2>${content}</article>`;
   }).join('')+'</div>';
   $('.foot').textContent=bars?'两列使用相同比例尺。百分比表示预测贡献，不能当作客流增幅。':'点击任一张原图可放大查看。按 Esc 关闭放大或返回总览。';
 }
 root.onclick=e=>{
   const b=e.target.closest('button');
   if(!b||b.hasAttribute('data-zoom'))return;
   e.stopPropagation();
   const {day:chosenDay,scale:chosen,view}=b.dataset;
   if(chosenDay!==undefined){
     if(+chosenDay===day)return;
     state.studyDays[slot]=+chosenDay;
     render(i,detail);
     if(e.detail===0)root.querySelector('[data-day="'+chosenDay+'"]').focus({preventScroll:true});
   }else if(chosen!==undefined){
     state.studyScales[slot]=chosen==='1'?'5km':'1km';
     render(i);
     if(e.detail===0)root.querySelector('[data-scale="'+chosen+'"]').focus({preventScroll:true});
   }else if(view==='all'||view==='groups'||view==='interaction'){
     const key=view==='groups'?t+'_groups':id(view);
     const caption=view==='groups'?'四类贡献原图':range(scale)+(view==='all'?' · 22 项指标贡献':' · 交互矩阵');
     openZoom(D.figures[key],shapDay+' · '+caption);
   }else if(view){
     render(i,view==='return'?'':view);
   }
 };
}
function shortcut(root,key){
 const i=Number(root.id.slice(1));
 if(key==='Escape'){
   const back=root.querySelector('[data-view="return"]');
   if(back)back.click();
   return !!back;
 }
 if(!/^[1-5]$/.test(key))return false;
 const n=Number(key),mode=i-10;
 if(mode===1)render(i,n===1?'':keys[n-2]);
 else if(n<=2){state.studyScales[i-10]=n===1?'1km':'5km';render(i)}
 else if(mode===0&&n<=4)render(i,n===3?'dual':'bars');
 return true;
}
function gradeEvidence(i){
  return ['周三','周六'].map((day,j)=>{
    const text=['1km','5km'].map((sc,k)=>{
      const selected=gdata[j][i][k].split(' ').map(f=>names[f]+' '+percent(shares[j][grades[i]][sc][f]));
      return range(k)+' 内，'+selected.join('、');
    });
    return day+' · '+text.join('。')+'。';
  });
}
return {render,shortcut,landmark,gradeEvidence};
})();

// The final slide compares model contributions and two observed sample breakdowns.
const summaryDialog=$('summaryDialog');
function initFindings(){
  const gradeFindings=[
    '1 km 内，品牌数和体育场所数两天都排在前两位。',
    '5 km 内，周三道路密度居首，周六换成品牌数。',
    '品牌数四次均居首，周六 5 km 贡献达 <b>32.1%</b>。',
    '周三建筑高度居首，周六近邻开放空间与品牌数贡献接近。'
  ];
  $('summaryLevels').innerHTML=grades.map((g,i)=>
    `<button class="level" data-evidence="${i}">${studyResults.landmark(i)}<strong>${g}</strong><span>${gradeFindings[i]}</span><i>↗</i></button>`
  ).join('');
  const bars=(labels,values,max,format)=>values.map((v,i)=>
    `<span>${labels[i]}</span><i><em style="width:${100*v/max}%"></em></i><b>${format(v)}</b>`
  ).join('');
  $('summaryTrends').innerHTML=[['A','5km','5 km · 商业配置贡献'],['D','1km','1 km · 周边目的地贡献']].map(([group,scale,title])=>{
    const values=['Y1','Y2'].map(target=>D.groups.find(r=>r.target===target&&r.scale===scale&&r.group===group).group_share);
    return `<span class="pair"><strong>${title}</strong>${bars(['周三','周六'],values,.4,percent)}</span>`;
  }).join('');
  const brands=m=>m.fixed[0], sports=m=>m.around[0][9];
  const a=median(D.study.map(brands)), d=median(D.study.map(sports));
  const density=[false,true].map(high=>median(D.study
    .filter(m=>(brands(m)>a)===high&&(sports(m)>d)===high).map(m=>m.y[1])));
  $('sportBars').innerHTML=bars(['双低组','双高组'],density,Math.max(...density),v=>nfmt(v));
  const sorted=D.study.slice().sort((x,y)=>x.mix[0]-y.mix[0]);
  const size=sorted.length/4;
  $('familyBars').innerHTML=['最低组','第二组','第三组','最高组'].map((name,i)=>{
    const change=median(sorted.slice(i*size,(i+1)*size).map(m=>m.y[1]/m.y[0]-1));
    const height=Math.abs(change)*250;
    const top=94-Math.max(0,change)*250;
    return `<span><i style="top:${top}px;height:${height}px"></i><b style="top:${change<0?top+height+2:top-23}px">${change>0?'+':''}${percent(change)}</b><small>${name}</small></span>`;
  }).join('');
  const evidence={
    mix:['商业配置｜重复集中在哪里？',
      '533 家商场两两组成 141,778 对。按一级业态占比比较，平均重合度为 66.6%，细分到二级业态后降至 49.5%。餐饮和零售的占比先逐店计算，再取平均。',
      '在 80 家研究样本中，两家商场每共有一个品牌记一次。前 18 个品牌共出现 13,762 次，占 43,963 条共同记录的 31.3%。3,136 个不同品牌中，有 1,731 个只在一家出现。'],
    days:['日型比较｜哪些条件随周末变化？',
      '同一批 80 家商场，1 km 模型中，周三体育场所数贡献最高，周六在营品牌数从第三升至第一。周边目的地作为一类，两天的贡献均约 38%。',
      '5 km 模型中，周三建成环境和建筑自身贡献居前，周六商业配置升至首位。图中百分比表示模型贡献，不能直接当作客流增幅。'],
    sport:['品牌与体育｜两组商场怎样划分？',
      '以 80 家商场的在营品牌数中位数（101）和 1 km 内体育场所数中位数（41.5）分组。双高组与双低组各 18 家，周六人流密度中位数之比约为 2.6。',
      '运动后就餐、休息等需求可能延伸至商场。体育场所也可能集中在生活服务成熟的地区。更新前，可核查场馆出口到商场入口的步行联系。'],
    family:['亲子业态｜周末人流怎样比较？',
      '按儿童亲子品牌占比从低到高分成四组，每组 20 家。逐店计算（周六人流密度 ÷ 周三人流密度 − 1），再取每组的中位数。',
      '亲子活动可能伴随等候、就餐和购物。可结合家庭出行时段核查服务需求，不能据此推算增加亲子品牌后的客流增量。']
  };
  grades.forEach((g,i)=>{
    evidence[i]=[g+'｜周三与周六的关键指标',...studyResults.gradeEvidence(i),
      '先去掉商业等级本身，再按等级汇总其余 21 项的模型贡献。'+(i===3?'国际级只有 14 家，结果仅供组内参考。':'本组共 22 家商场。')];
  });
  document.querySelector('.findings').addEventListener('click',e=>{
    const source=e.target.closest('[data-evidence]');
    if(!source)return;
    const [heading,...lines]=evidence[source.dataset.evidence];
    $('evidenceTitle').textContent=heading;
    $('evidenceText').innerHTML=lines.map(line=>'<p>'+esc(line)+'</p>').join('');
    summaryDialog.showModal();
  });
}
initFindings();


function renderStudy(i){
  rendered.add(i);
  if(i===0) drawCover();
  else if(i===1) heatDraw();
  else if(i===2) brandRender();
  else if(i>=4&&i<=7) mapFns['ABCD'[i-4]]();
  else if(i===8) foldFigure();
  else if(i===9) renderModel();
  else if(i>=10&&i<=11) studyResults.render(i);
}

window.addEventListener('beforeprint',()=>{
  for(const page of [$('s0'),...research]){
    const k=Number(page.id.slice(1));
    if(!rendered.has(k)) renderStudy(k);
  }
});
route();
