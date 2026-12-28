function sizeStage(){
  const scale=Math.min(innerWidth/1600,innerHeight/900);
  stage.style.transform='translate(-50%,-50%) scale('+scale+')';
}
addEventListener('resize',sizeStage);
sizeStage();

const deckFont=getComputedStyle(document.body).fontFamily;
const PRE_COUNT = 10;
// 研究图索引保持不变，展示顺序由文案中的 original 对应。
const original32=[...slides.querySelectorAll(':scope > .slide')];
const manuscript32=__EDITABLE_PAGES__;
const text32=manuscript32.flatMap((c,j)=>c.rows.map(row=>({...row,chapter:j})));
if(original32.length!==24||text32.length!==28)throw Error('源页数不匹配');
const rendered=new Set();
const pages=text32.map(row=>{
 let p=row.original?original32[row.original-1]:null;
 if(!p){
  p=document.createElement('section');p.className='slide fresh32';p.id='added'+row.slot;
  p.innerHTML=topbar('',row.title,'')+'<div class="content32"></div>';
 }
 if(p.classList.contains('mechanism'))p.querySelector('header').innerHTML='<h1></h1>';
 p.dataset.page=row.n;p.setAttribute('aria-label',row.n+' '+row.title);slides.appendChild(p);return p;
});
const studyIndex32=pages.map(p=>original32.indexOf(p)-PRE_COUNT);
$('tocGrid').innerHTML=manuscript32.map(c=>'<div class="tocGroup32"><h3>'+c.k+'　'+c.title+'</h3><div class="toc-grid">'+c.rows.map(r=>'<button class="toc-item '+(r.summary?'isrecap':'')+'" data-slide="'+(r.n-1)+'"><span class="tnum">'+String(r.n).padStart(2,'0')+'</span><span>'+esc(r.title.replace(/第.章结论　/,''))+'</span></button>').join('')+'</div></div>').join('');
const links=[...$('tocGrid').querySelectorAll('.toc-item')];


function go(i){
  if(!findingsPage.hidden)toggleFindings(false);
  const jOpen=startsV.indexOf(i+1);
  const forward=state.slide===i-1;
  closeOpening();
  i=Math.max(0,Math.min(pages.length-1,i));
  closeZoom();intro.close();$('toc').classList.remove('open');$('brandModal').classList.remove('open');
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
  if(pages[i].classList.contains('pairModeV')){
   const g='ABCD'[i-15];state.mall='31470';state.compare='32705';state.scale=1;state.metrics[g]=g+'1';delete state.views[g];state.localOnly[g]=false;
  }
  if(studyIndex32[i]>=0)renderStudy(studyIndex32[i]);
  refresh5();
  if(openingsOn&&jOpen>=0&&forward)showOpening(jOpen);
}
function route(){const n=Number(location.hash.slice(1));go(Number.isInteger(n)&&n>=1&&n<=pages.length?n-1:0)}
window.addEventListener('hashchange',route);
$('prevBtn').onclick=()=>go(state.slide-1);
$('nextBtn').onclick=()=>{if(opener.hidden)go(state.slide+1);else closeOpening()};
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
  const all=(q,root)=>root ? [...root.querySelectorAll(q)] : original32.slice(0,PRE_COUNT).flatMap(p=>[...p.querySelectorAll(q)]);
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
      $('p',zoom).textContent += '。案例照片用于说明上海存量商业的更新背景。';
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
  // 四栏与六段是多对多关系；悬停临时预览，再次点击或 Esc 解除锁定。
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
    const dest=[11,15,19,22,24,26][i];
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
document.addEventListener('keydown',e=>{
 if(summaryDialog.open)return;
  if(pages[state.slide].id==="s1"&&state.heat!=="概览"&&e.key==="Escape"){$("heatChoices").firstElementChild.click();return}
  if(!findingsPage.hidden && e.key==="Escape"){toggleFindings(false);e.preventDefault();return}
  if(e.defaultPrevented||e.isComposing||e.ctrlKey||e.metaKey||e.altKey)return;
  const overlay=[zoomBox,$('photoZoom'),$('brandModal'),$('toc')].find(el=>el.id==='photoZoom'?!el.hidden:el.classList.contains('open'));
  const slide=pages[state.slide];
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
    else if(pages[state.slide]===original32[9] && intro.unlock())return;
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
    case 'ArrowRight':case 'ArrowDown':case 'PageDown':case ' ':if(opener.hidden)go(state.slide+1);else closeOpening();break;
    case 'ArrowLeft':case 'ArrowUp':case 'PageUp':go(state.slide-1);break;
    case 'Home':go(0);break;
    case 'End':go(pages.length-1);break;
    case 'f':case 'F':$('fullBtn').click();break;
    default:
      if(!/^[1-5]$/.test(e.key))return;
      pages[state.slide].querySelectorAll('.topbar .tabs .tab')[+e.key-1]?.click();
  }
  e.preventDefault();
});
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
  if(c.id!=='checkMap32'&&c.clientWidth&&c.clientHeight){c.width=c.clientWidth;c.height=c.clientHeight;}const ctx=clean(c),t=mapTransform(c,bounds);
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
state.heat='概览';
function heatDraw(){
  const show=state.heat==='概览';
  $('overlapSummary').hidden=!show;
  $('s1').querySelector('.p2-grid').hidden=show;
  $('heatChoices').querySelectorAll('[data-heat]').forEach(b=>{
    b.classList.toggle('active',b.dataset.heat===state.heat);
    b.setAttribute('aria-pressed',String(b.dataset.heat===state.heat));
  });
  if(show)return;
  $('heatInfo').textContent='将鼠标移至矩阵，查看两座商场的业态重合度。';
  const c=$('heat'),ctx=c.getContext('2d'),a=state.heat==='一级'?'primary':'secondary',n=heatRefs.length,img=ctx.createImageData(n,n);
  for(let i=0;i<n;i++)for(let j=0;j<n;j++){
    const v=similarity(heatRefs[i][a],heatRefs[j][a]),p=(i*n+j)*4;
    const col=v<.5?[Math.round(242-v*2*117),Math.round(242-v*2*59),Math.round(215-v*2*84)]:[Math.round(125-(v-.5)*2*102),Math.round(183-(v-.5)*2*93),Math.round(131-(v-.5)*2*58)];
    img.data.set([...col,255],p);
  }
  ctx.putImageData(img,0,0);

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

// Scatter Axes Helper (P4)
function scatterAxes(c,xlabel,ylabel,xlim,ylim){
  const ctx=clean(c),W=c.width,H=c.height,pad={l:80,r:24,t:24,b:52};
  const xx=x=>pad.l+(x-xlim[0])/(xlim[1]-xlim[0])*(W-pad.l-pad.r);
  const yy=y=>H-pad.b-(y-ylim[0])/(ylim[1]-ylim[0])*(H-pad.t-pad.b);
  ctx.fillStyle='#fff';ctx.fillRect(0,0,W,H);
  ctx.font='13.5px '+deckFont;ctx.textAlign='center';ctx.fillStyle='#637469';
  for(let i=0;i<=5;i++){
    const v=xlim[0]+(xlim[1]-xlim[0])*i/5,x=xx(v);
    ctx.strokeStyle='#e5eae4';ctx.beginPath();ctx.moveTo(x,pad.t);ctx.lineTo(x,H-pad.b);ctx.stroke();
    ctx.fillText(nfmt(v,Math.abs(xlim[1]-xlim[0])<4?1:0),x,H-pad.b+20);
  }
  ctx.textAlign='right';
  for(let i=0;i<=4;i++){
    const v=ylim[0]+(ylim[1]-ylim[0])*i/4,y=yy(v);
    ctx.strokeStyle='#e5eae4';ctx.beginPath();ctx.moveTo(pad.l,y);ctx.lineTo(W-pad.r,y);ctx.stroke();
    ctx.fillText(nfmt(v,Math.abs(ylim[1]-ylim[0])<4?1:0),pad.l-9,y+4);
  }
  ctx.textAlign='center';ctx.fillStyle='#41574e';ctx.font='14px '+deckFont;
  ctx.fillText(xlabel,(W+pad.l-pad.r)/2,H-10);
  ctx.save();ctx.translate(18,(H-pad.b+pad.t)/2);ctx.rotate(-Math.PI/2);ctx.fillText(ylabel,0,0);ctx.restore();
  return {ctx,xx,yy,pad};
}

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
    const desc=f==='B6'?'入口数据为候选门点，非完整实地核查。':f==='B5'?'建筑轮廓为原资料估算形态，三维高度作视觉放大。':f==='B3'?'圆点面积与色彩深浅共同表达估算容积率，非建筑实际高度。':f==='B2'?'B2 表示按项目边界计算的面积。':'圆点面积按商业建筑面积比例编码。';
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
  if(c.closest('.pairModeV'))markPairV(ctx,c,hits);
  else if(selHit){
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
  box.innerHTML=keys.map(f=>'<button class="chip" data-f="'+f+'">'+f+' '+names[f].replace(/平均/g,'')+'</button>').join('')+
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
    '<text x="315" y="28" font-size="14" fill="#52687b">同一批 80 家商场 · 每折 16 家</text>';
  cols.forEach((color,i)=>{out+='<circle cx="'+(930+i*108)+'" cy="22" r="5.5" fill="'+color+'"/><text x="'+(942+i*108)+'" y="27" font-size="14" fill="#33465a">Fold '+(i+1)+'</text>'});
  for(const [idx,mode,title,detail] of [[0,'fold','(a) 空间五折','按地理位置聚类分组'],[1,'random','(b) 随机五折','随机分为等大五组']]){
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
      '<div class="panel-head" style="margin-bottom:6px;padding-bottom:6px"><strong>'+ttl+'</strong><span>8 种方案的空间折外 R²</span></div>'+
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

// Pages 21–23. Keep display labels and event handlers local to these slides.
function drawSigned28(o,canvasId,tipId,statsId,quadId){
  const xs=o.values.map(x=>x[0]),ys=o.values.map(x=>x[1]),xmed=median(xs),ymed=median(ys);
  const max=Math.max(...o.values.map(x=>Math.abs(x[3])),1e-6);
  const meanAbs=o.values.reduce((s,x)=>s+Math.abs(x[3]),0)/o.values.length;
  const meanSig=o.values.reduce((s,x)=>s+x[3],0)/o.values.length;
  const c=$(canvasId);
  const fx=units[o.u]==='%'?100:1, fy=units[o.v]==='%'?100:1;
  const xlo=Math.min(...xs)*fx, xhi=Math.max(...xs)*fx, ylo=Math.min(...ys)*fy, yhi=Math.max(...ys)*fy;
  const {ctx,xx,yy}=scatterAxes(
    c,
    names[o.u]+(units[o.u]?'（'+units[o.u]+'）':''),
    names[o.v]+(units[o.v]?'（'+units[o.v]+'）':''),
    [Math.max(0,xlo-(xhi-xlo)*.05),xhi+(xhi-xlo)*.05],
    [Math.max(0,ylo-(yhi-ylo)*.05),yhi+(yhi-ylo)*.05]
  );
  ctx.setLineDash([4,4]);ctx.strokeStyle='#62786b';ctx.lineWidth=1.2;
  ctx.beginPath();ctx.moveTo(xx(xmed*fx),yy(ylo));ctx.lineTo(xx(xmed*fx),yy(yhi));ctx.moveTo(xx(xlo),yy(ymed*fy));ctx.lineTo(xx(xhi),yy(ymed*fy));ctx.stroke();
  ctx.setLineDash([]);
  const groups={'低 × 高':[],'高 × 高':[],'低 × 低':[],'高 × 低':[]};
  for(const v of o.values){
    circle(ctx,xx(v[0]*fx),yy(v[1]*fy),3.2+Math.sqrt(Math.abs(v[3])/max)*6.2,v[3]>=0?'#ca3958C2':'#246bb3C2','#fff');
    groups[(v[0]>=xmed?'高':'低')+' × '+(v[1]>=ymed?'高':'低')].push(v);
  }
  const nums=[...o.values].map(v=>v[3]);
  $(statsId).innerHTML='<h3>80 家商场的交互方向</h3><p><strong>'+nums.filter(x=>x>0).length+'</strong> 家为正　　<strong>'+nums.filter(x=>x<0).length+'</strong> 家为负</p>';
  $(quadId).innerHTML='<thead><tr><th>两项指标水平</th><th>样本数</th><th>密度中位数</th><th>负交互数</th></tr></thead><tbody>'+['低 × 低','低 × 高','高 × 低','高 × 高'].map(k=>{const a=groups[k];return '<tr><td>'+k+'</td><td>'+a.length+'</td><td>'+nfmt(median(a.map(v=>v[2])),1)+'</td><td>'+a.filter(v=>v[3]<0).length+'</td></tr>'}).join('')+'</tbody>';
  c.onmousemove=e=>{
    const p=getEvent(e,c),hit=o.values.find(v=>Math.hypot(p[0]-xx(v[0]*fx),p[1]-yy(v[1]*fy))<10);
    if(hit) tip(tipId,c,e,'<b>'+esc(hit[4])+'</b><br>人流密度：'+nfmt(hit[2])+' 人/ha<br>交互值：'+nfmt(hit[3],1));
    else hide(tipId);
  };
  c.onmouseleave=()=>hide(tipId);
}


function scatterView28(o,slot){
 const first=slot===0;
 const left=names[o.u],right=names[o.v];
 return '<div class="signedview"><article class="study-panel"><h2>'+left+' × '+right+'</h2><div class="pointBox"><canvas id="int28" width="836" height="528"></canvas><div class="tooltip" id="tip28"></div></div><p class="signcolor"><b>红色为正交互</b>　<strong>蓝色为负交互</strong>　点的面积反映交互幅度，虚线为中位数。</p></article><aside class="study-panel"><div id="count28"></div><h3>四组项目的人流密度对照</h3><table id="quad28"></table><p>依次按'+left+'和'+right+'分组。达到样本中位数计入高组。密度单位为人/公顷。</p><p class="signex">'+(first?'周三 1 公里内，本图所示组合的交互强度排名第二。':'本图对应当前交互强度排名第一的组合。')+'</p></aside></div>'
}

const studyResults=(()=>{
const names={A1:'在营品牌数',A2:'一级业态重合度',A3:'二级业态重合度',A4:'品牌组合相似度',B1:'商业建筑面积',B2:'项目范围面积',B3:'估算容积率',B4:'商业等级',B5:'估计建筑高度',B6:'底层入口候选数',C1:'住宅用地占比',C2:'办公用地占比',C3:'绿地覆盖率',C4:'水体覆盖率',C5:'周边平均容积率',C6:'道路密度',C7:'地铁站与线路数',C8:'公交站点数',D1:'周边商业场所数',D2:'体育场所数',D3:'文化场所数',D4:'开放空间数'};
const colors={A:'#237aa0',B:'#c88333',C:'#338373',D:'#8662a3'};
const groups={A:'商业配置',B:'建筑自身',C:'建成环境',D:'城市设施'};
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
 ['周三，附近体育场所数对人流预测的贡献最大','附近的体育场所数','对人流密度预测的贡献最大。','容积率越高，同样大小的地块上建成的楼面面积越大。','城市设施贡献 <strong>38.9%</strong>，在四类因素中排第一。'],
 ['周三，5 公里范围内建筑高度与品牌数贡献接近','商场建筑高度','仅比排第二的品牌数高 0.1 个百分点。','','建成环境占 <strong>31.1%</strong>，建筑自身占 <strong>29.9%</strong>。'],
 ['周六，品牌数从周三的第三名升至第一','商场内的在营品牌数','比周三的 9.9% 高出 8.7 个百分点。','第二至第四名依次是体育场所、开放空间和周边商业。','城市设施仍居首，周三 <strong>38.9%</strong>，周六 <strong>38.0%</strong>。'],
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
// 只取上三角，排除主效应和对称的重复组合。四个情境共用零起点和同一上限。
function rankPairs(){
 const values=cellValues[t+'_'+sc];
 const pairs=values.flatMap((row,j)=>row.slice(j+1).map((value,k)=>({a:fields[j],b:fields[j+k+1],value})));
 pairs.sort((p,q)=>q.value-p.value);
 const top=pairs.slice(0,5);
 const o=D.interactions.find(item=>item.target===t&&item.scale===sc);
 const mx=median(o.values.map(v=>v[0])),my=median(o.values.map(v=>v[1]));
 const high=o.values.filter(v=>v[0]>=mx&&v[1]>=my);
 const neg=high.filter(v=>v[3]<0).length;
 const pos=high.filter(v=>v[3]>0).length;
 const rank=top.findIndex(p=>[p.a,p.b].includes(o.u)&&[p.a,p.b].includes(o.v))+1;
 return `<div class="pairView">
 <section class="pairList"><h2>交互强度排名前五的指标组合</h2>
 <div class="pairScale"><span>指标组合</span><div>${[0,10,20,30,40].map(x=>`<span>${x}</span>`).join('')}</div><span>人/公顷</span></div>
 ${top.map(({a,b,value},j)=>`<div class="pairBar"><div><i>${j+1}</i>${names[a]} × ${names[b]}</div><div class="measure"><b style="width:${value/40*100}%"></b></div><strong>${value.toFixed(1)}</strong></div>`).join('')}
 <p>${['周边商业场所的数量不同，体育场所数对客流预测的贡献也随之变化。','建筑高度不同，周边体育场所数对客流预测的贡献也有差异。','绿地覆盖率不同，品牌数量对客流预测的贡献也有差异。','周边商业场所的数量不同，品牌数量对客流预测的贡献也随之变化。'][ix]}</p></section>
 <aside><h3>排名第 ${rank} 的组合 · 项目表现</h3>
 <h2>${names[o.u]} × ${names[o.v]}</h2>
 <p><b>${high.length} 家</b>商场的两项指标均达到或超过各自的中位数。</p>
 <div class="direction"><strong>${neg} <small>家负交互</small></strong><strong>${pos} <small>家正交互</small></strong></div>
 <div class="directionBar"><i style="width:${100*neg/high.length}%"></i><i style="width:${100*pos/high.length}%"></i></div>
 <p>负交互表示两项指标的共同贡献低于各自贡献之和，正交互则相反。</p>
 </aside></div>`;
}

function matrix(){
 return `<div class="study-panel study-matrix">
 <div class="rows">${rows.map(r=>`<span>${names[r.field]}<b>${r.field}</b></span>`).join('')}</div>
 <div class="board"><button class="heat" data-view="interaction" aria-label="放大查看原始矩阵"><img src="${D.figures[id('interaction')]}" alt="22 乘 22 交互矩阵"><i class="hlit"></i><i class="vlit"></i><i class="pin"></i></button>
 <div class="cols">${rows.map(r=>`<span>${r.field}</span>`).join('')}</div></div>
 <aside class="guide"><div class="mini read"></div><div class="study-pair"></div>
 <output class="cell-value"><b></b><span>人 / 公顷</span></output>
 <h2 class="guideTitle">如何理解交互？</h2><p class="guideText"></p>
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
   $('.guideTitle').textContent=i===j?'灰色对角线':'如何理解交互？';
   $('.guideText').textContent=i===j?'横坐标和纵坐标是同一个指标。这个格子表示它单独对预测的影响。':names[f]+'不同时，'+names[g]+'对人流密度预测的贡献也会变化。';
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
 const rec=text32[+root.dataset.page-1];
 const toggleDay='<div class="nav" role="group" aria-label="切换观测日">'+['周三','周六'].map((n,j)=>'<button data-day="'+j+'" aria-pressed="'+(day===j)+'" class="'+(day===j?'on':'')+'">'+n+'</button>').join('')+'</div>';
 const toggleRange='<div class="choice" role="group" aria-label="切换空间尺度">'+['1 km','5 km'].map((n,j)=>'<button data-scale="'+j+'" aria-pressed="'+(scale===j)+'" class="'+(scale===j?'on':'')+'">'+n+'</button>').join('')+'</div>';
 const isPoint=mode===2&&detail==='points',isMatrix=mode===2&&detail==='matrix';
 const action=mode===0?'<button class="soft" data-view="dual">双图对比</button><button class="soft" data-view="bars">条形图</button>':mode===1?'<button data-view="groups" class="soft">四类贡献原图</button>':(detail?'<button data-view="return" class="soft">返回排名</button>':'')+(isMatrix?'':'<button class="soft" data-view="matrix">完整矩阵</button>')+(isPoint?'':'<button data-view="points" class="soft">'+(ix===0?'第 2 名散点':'查看项目散点')+'</button>');
 const crumb=mode===0?'':'<div class="crumb">04　聚人因素分析<i></i>上海 80 家商业综合体</div>';
 $('header').innerHTML='<div>'+crumb+'<h1>'+esc(rec.title)+'</h1></div><div class="switch">'+toggleDay+(mode===1?'':toggleRange)+action+'</div>';
 if(!detail)$('.study-content').innerHTML=[overall,gradeTable,rankPairs][mode]();
 const feet=['左图按单项指标贡献排序，右下图汇总商业配置、建筑自身、建成环境和城市设施四组贡献。','分等级比较采用 21 项指标。国际级商场 14 家，其余三个等级各 22 家。',isPoint?'散点合并矩阵中对称的两格，保留正负方向。数值与排名中的单格强度不同。':isMatrix?'悬停查看单格数值。灰色对角线表示单项影响，点击矩阵可放大。':'按单格平均绝对交互值排序。22 项指标两两配对，共 231 种组合。'];
 $('footer').innerHTML='<span class="foot">'+feet[mode]+'</span><strong>'+shapDay+'　'+(mode===1||detail&&!isPoint&&!isMatrix?'1 km 与 5 km':range(scale))+'</strong>';
 if(mode===2){
  if(isPoint){
   const o=D.interactions.find(g=>g.target===t&&g.scale===sc);
   $('.study-content').innerHTML=scatterView28(o,ix);
   drawSigned28(o,'int28','tip28','count28','quad28');
  }else if(isMatrix){$('.study-content').innerHTML=matrix();bindMatrix()}
 }
 const scenario=mode===0?(detail?t+'_both':t+'_'+sc):mode===1?(detail?t+'_'+detail:t):t+'_'+sc+(isPoint?'_points':'');
 const conclusion=$('.bottom32 p');
 conclusion.textContent=rec.findings[scenario]||rec.copy;
 conclusion.dataset.scenario=scenario;
 root.dataset.view=detail||'main';
 // Compare both ranges in the page. The existing full-resolution viewer still
 // provides wheel zoom, dragging and a separate-window option on every figure.
 if(detail&&!isPoint&&!isMatrix){
   const idx=keys.indexOf(detail),bars=detail==='bars';
   const label=idx>=0?grades[idx]+'商场':bars?'22 项指标贡献':'全部 80 家商场';
   $('h1').textContent=rec.title+'　'+(idx>=0?grades[idx]:(bars?'条形图':'双图对比'));
   $('.switch').innerHTML=toggleDay+'<button class="soft" data-view="return">← 返回'+(mode===1?'四等级总览':'单图解读')+'</button>';
   $('.study-content').innerHTML='<div class="comparison">'+['1km','5km'].map((s,j)=>{
     const fk=id(idx>=0?detail:'all',s),label=range(j)+' · '+(idx>=0?grades[idx]:'全部商场');
     const content=bars?ranked(t,s).map(r=>metricBar(r,.22)).join(''):
        `<button data-zoom="${fk}" data-title="${shapDay} · ${label}" title="放大原图"><img src="${D.figures[fk]}" alt="${label}蜂群图"></button>`;
     return `<article class="study-panel"><h2>周边 ${range(j)}</h2>${content}</article>`;
   }).join('')+'</div>';
   $('.foot').textContent=bars?'两列使用相同比例尺。百分比表示各项指标对人流密度预测的贡献。':'点击任一张原图可放大查看。按 Esc 关闭放大或返回总览。';
 }
 root.onclick=e=>{
   const b=e.target.closest('button');
   if(!b||b.hasAttribute('data-zoom')||b.closest('.chapterV'))return;
   e.stopPropagation();
   const {day:chosenDay,scale:chosen,view}=b.dataset;
   if(chosenDay!==undefined){
     if(+chosenDay===day)return;
     state.studyDays[slot]=+chosenDay;
     render(i,detail);
     if(e.detail===0)root.querySelector('[data-day="'+chosenDay+'"]').focus({preventScroll:true});
   }else if(chosen!==undefined){
     state.studyScales[slot]=chosen==='1'?'5km':'1km';
     render(i,mode===2?detail:'');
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
 else if(n<=2){state.studyScales[i-10]=n===1?'1km':'5km';render(i,mode===2&&root.dataset.view!=='main'?root.dataset.view:'')}
 else if(mode===2&&n===3)render(i,root.dataset.view==='points'?'':'points')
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

function renderStudy(i){
  rendered.add(i);
  if(i===0) drawCover();
  else if(i===1) heatDraw();
  else if(i===2) brandRender();
  else if(i>=4&&i<=7) mapFns['ABCD'[i-4]]();
  else if(i===8) foldFigure();
  else if(i===9) renderModel();
  else if(i>=10&&i<=12) studyResults.render(i);
}

window.addEventListener('beforeprint',()=>{
  for(let k=0;k<titles.length;k++) if(!rendered.has(k)){
    if(k>=4&&k<=7&&original32[10+k].classList.contains('pairModeV')){state.mall='31470';state.scale=1;}
    renderStudy(k);
  }
});
// 章节页面和图件说明
const page32=n=>pages[text32.findIndex(r=>r.slot===n)],pick32=(n,q)=>page32(n).querySelector(q),set32=(n,sel,s)=>{const el=pick32(n,sel);if(el)el.textContent=s};
const label32=manuscript32.map(c=>c.title);
const subtitles32={
 4:'场外通行、商场到访与场内停留',6:'上海来福士广场与周浦万达广场',7:'成都西村大院与广州花城汇',8:'四座城市的八个商业项目',9:'上海商业更新案例',10:'项目内外部条件的联合分析',13:'上海 533 家商场',14:'品牌覆盖率以533家参照项目为分母',15:'上海 80 家样本 · 2023 年 6 月',17:'4项指标',18:'6项指标',19:'8项指标',20:'4项指标',21:'2个空间尺度、4项预测任务与8种方法',22:'空间五折交叉验证',24:'周三样本',25:'周三样本，分组汇总',26:'周三样本，按中位数划分象限',27:'周六样本',28:'周六样本，分组汇总',29:'周六样本，按中位数划分象限'
};
const cites32={
 1:'资料来源为课程组的上海商业综合体研究。图示为商场内外空间关系。',2:'案例图像沿用课程组原始汇报。研究样本包含上海80家商业综合体。',3:'课程组案例照片。图示为上海徐家汇空中连廊。',4:'图示为街道与商场出入口的空间关系。',5:'课程组原始汇报中的商业综合体中庭照片。',6:'品牌数为在营品牌数。轨交数据按1公里缓冲区内站点与线路的组合计数。同一站点可对应多条线路。',7:'两个案例的不同阶段照片拍摄位置有差异，仅用于观察空间使用和业态配置。',8:'图像记录了不同类型商业项目的空间使用情况。',9:'案例资料取自课程组整理的上海商业更新项目。',10:'案例比较涵盖街区通行、商业配置与场内活动。',11:'商业配置来自赢商网参照库，设施与行为分别采用2024年POI与2023年6月LBS资料。',12:'来源为533家商业参照库与80家行为样本。国际级14家，市级、地区级及社区级各22家。',13:'将两个项目各业态比例中的较小值相加，得到业态重合度，再对不重复配对取均值。',14:'品牌出现的综合体数量除以参照库项目数。地图仅展示可定位的175家项目。',15:'2023年6月LBS样本。人流密度与人均停留时长都以周六减周三，按变化方向分组。',16:'一级和二级业态采用533家参照项目，客流比较采用80家建模项目。',17:'赢商网商业配置参照库，品牌资料主要来自2026年。',18:'课程组项目表与建筑空间数据。高度和容积率包含估计值，入口数为候选点统计。',19:'1公里和5公里指环境统计半径。两个模型采用同一批80家综合体。',20:'2024年城市设施资料。地图按网格展示原始记录，建模指标剔除项目内设施并按目的地口径汇总。',21:'每次以64家项目训练、16家项目测试。空间划分有助于减少相邻样本分散于训练集与测试集的情况。',22:'每个任务报告空间五折验证最高分。统一解释模型单独选择。',23:'表中为各任务最佳折外R²，包含均值基线。R²为负表示折外预测误差高于以总体观测均值计算的参照误差。',30:'贡献占比来自80家样本的CatBoost折外SHAP值。分组后取绝对值与直接相加单项占比的结果不同。',31:'对应第23至26页。全样本贡献采用22项指标，分等级比较采用去掉商业等级后的21项模型。',32:'决策台按项目提供画像、问题识别、影响因素、更新方向和行动方案。地图使用本研究80家样本坐标。'
};
for(const n of [24,27])cites32[n]='单项按平均绝对SHAP值归一化。分组先对每家项目加总组内有符号SHAP值，再取绝对值、跨项目平均并归一化。';
for(const n of [25,28])cites32[n]='移除商业等级变量后，按四个等级汇总同一模型的解释贡献。国际级14家，其余各22家。分组结果用于探索。';
for(const n of [26,29])cites32[n]='矩阵呈现单格的平均绝对交互值。散点合并对称两格，保留正负方向，以各指标中位数分组。周三1公里散点为排名第二的绿地与体育组合。';
const total32=(n)=>manuscript32[text32[text32.findIndex(r=>r.slot===n)].chapter];
const head32=(n)=>total32(n).k+'　/　'+total32(n).title;
function insert32(n,html){pick32(n,'.content32').innerHTML=html}
function replace32(n,sel,html){pick32(n,sel).innerHTML=html}
function legend32(){return '<div class="legend32">'+Object.keys(colors).map(k=>'<span style="--key:'+colors[k]+'">'+k+'　'+groupNames[k]+'</span>').join('')+'</div>'}
const priorPhotos=pick32(1,'.costs');
priorPhotos.classList.add('extraShots');
[...priorPhotos.querySelectorAll('button')].forEach((b,j)=>{
 b.title='查看照片　'+b.querySelector('img').alt;
 b.querySelector('p').textContent=['百货闭店后的整体更新','既有商业建筑的拆除与重建','既有商业空间的改造'][j];
});
priorPhotos.insertAdjacentHTML('afterbegin','<span>补充案例</span>');
pick32(9,'.topbar').append(priorPhotos);
pick32(1,'.subline').remove();

set32(1,'.sub','');
set32(1,'.wallLabel','项目用地红线');
set32(1,'.party h2','城市设计与管理');
set32(1,'.inside h2','商业运营');
[...page32(1).querySelectorAll('.toggle button')].forEach((b,j)=>b.innerHTML='<kbd>'+(j+1)+'</kbd>'+['空间关系','研究问题'][j]);
set32(3,'.roleCopy b','项目红线外');set32(5,'.roleCopy b','项目红线内');
pick32(3,'.roleCopy h1').insertAdjacentHTML('afterend','<p class="role32">街道与商业入口如何衔接？</p>');
pick32(5,'.roleCopy h1').insertAdjacentHTML('afterend','<p class="role32">业态组合与周边需求如何匹配？</p>');
const desk32=[['项目红线外','城市设计与管理','街道、公共空间及交通接驳共同构成顾客到达商场的外部条件。'],['联合分析','商业综合体的空间活力','在同一项目上分别观察人流密度与人均停留时长。'],['项目红线内','建筑与商业运营','建筑体量、出入口与商业配置描述项目内部的空间和经营条件。']];
[...page32(10).querySelectorAll('.desk article')].forEach((el,j)=>['.eyebrow','h2','p'].forEach((q,i)=>el.querySelector(q).textContent=desk32[j][i]));
pick32(10,'.flow').remove();
pick32(11,'.kicker').innerHTML=head32(11)+'<span>双击页段进入相应分析</span>';
pick32(11,'.subline').firstChild.nodeValue='研究步骤与正文页码';
[...page32(11).querySelectorAll('.rail button')].forEach((b,j)=>b.innerHTML='<span>'+['P12–15','P16–19','P20–22','P23–24','P25–26','P27–28'][j]+'</span>'+['现象分析','双尺度指标','空间验证','指标与等级','交互与结论','研究应用'][j]);
const cases32=D.study.map(m=>[m.y[1]-m.y[0],m.y[3]-m.y[2]]), count32=(v,w)=>cases32.filter(([x,y])=>v*x>0&&w*y>0).length;
const similarity32=key=>{let a=0;D.reference.forEach((m,i)=>{for(let j=0;j<i;j++)a+=similarity(m[key],D.reference[j][key])});return (200*a/D.reference.length/(D.reference.length-1)).toFixed(1)};
const levels32=['primary','secondary'].map(similarity32);
// 左图为所有不重复配对的均值。右表用地图章节的两个项目演示算法。
const [mallA,mallB]=['31470','32705'].map(pid=>D.reference.find(m=>m.pid===pid));
const overlapRows=primary.map((label,i)=>({label,a:mallA.primary[i],b:mallB.primary[i]})).sort((x,y)=>Math.min(y.a,y.b)-Math.min(x.a,x.b));
$('overlapSummary').innerHTML=`<section class="avgOverlap">
 <h2>全市商场的平均业态重合度</h2>
 <p>533 家商场，共 ${(D.reference.length*(D.reference.length-1)/2).toLocaleString('en-US')} 对，每对只算一次。</p>
 <div class="overlapPlot">
 ${levels32.map((v,i)=>`<div class="ovRow"><div>${i?'二级业态 · 26 类':'一级业态 · 6 类'}<strong>${v}%</strong></div><div class="ovTrack"><i style="width:${v}%"></i></div></div>`).join('')}
 <div class="ticks"><span>0%</span><span>25%</span><span>50%</span><span>75%</span><span>100%</span></div>
 </div>
 <div class="ovDelta">两种分类的平均重合度相差 <b>${(levels32[0]-levels32[1]).toFixed(1)}</b> 个百分点</div>
 </section>
 <section class="sampleOverlap"><h2>尚嘉中心与百联滨江的业态重合度</h2>
 <p>将两家商场各类业态占比的较小值相加。</p>
 <table><thead><tr><th>一级业态</th><th>尚嘉中心</th><th>百联滨江</th><th>重合部分</th></tr></thead>
 <tbody>${overlapRows.map(({label,a,b})=>`<tr><th>${label}</th><td>${percent(a)}</td><td>${percent(b)}</td><td>${percent(Math.min(a,b))}</td></tr>`).join('')}</tbody>
 <tfoot><tr><th colspan="3">这两家商场的一级业态重合度</th><td>${percent(similarity(mallA.primary,mallB.primary))}</td></tr></tfoot></table>
 <small>按原始占比求和，表中各项已四舍五入。</small></section>`;

function line32(name,val){return '<div class="line32"><span>'+name+'</span><div class="track32"><div style="width:'+val+'%"></div></div><strong>'+val+'%</strong></div>'}
insert32(16,'<div class="twins32"><div><h2>业态构成的平均配对重合度</h2><p>533家商业综合体，共141,778个不重复配对</p><div class="pair32">'+line32('一级业态',levels32[0])+line32('二级业态',levels32[1])+'</div><small>一级业态分为6类，二级业态细分为26类。</small></div><div><h2>人流密度与停留时长的变化方向</h2><p>80家商业综合体，样本周六与周三相比，单位为家</p><table class="quad32"><thead><tr><th>人流密度</th><th>停留缩短</th><th>停留延长</th><th>合计</th></tr></thead><tbody>'+[1,-1].map(j=>'<tr><th>'+(j===1?'上升':'下降')+'</th><td class="'+(j===1?'key32':'')+'">'+count32(j,-1)+'</td><td>'+count32(j,1)+'</td><td>'+(count32(j,-1)+count32(j,1))+'</td></tr>').join('')+'</tbody></table><small>仅比较2023年6月的两个观测日。</small></div></div>');
function winner32(t,s){
 const m=D.matrix.find(m=>m.target===t&&m.scale===s+'km');
 const [k,val]=Object.entries(m).filter(([k])=>/^M\d$/.test(k)).sort((a,b)=>b[1]-a[1])[0];
 return '<td><b>'+val.toFixed(3).replace('-','−')+'</b><span>'+({M0:'均值基线',M2:'岭回归',M5:'CatBoost',M6:'支持向量回归'}[k]||k)+'</span></td>';
}
insert32(23,'<div class="test32"><div><h2>各预测任务的最高空间折外 R²</h2><table class="score32"><thead><tr><th>观测指标</th><th>样本日</th><th>1公里模型</th><th>5公里模型</th></tr></thead><tbody>'+[1,2,3,4].map((k)=>'<tr><th>'+(k<3?'人流密度':'人均停留时长')+'</th><td>'+(k%2?'周三':'周六')+'</td>'+winner32('Y'+k,1)+winner32('Y'+k,5)+'</tr>').join('')+'</tbody></table><small>八种方法含均值基线。每折使用64家项目训练，16家项目测试。</small></div><aside><h2>两类预测结果</h2><h3>人流密度</h3><p>四种情形的最高折外 R² 介于 0.321 与 0.454 之间，周六均高于周三。</p><h3>人均停留时长</h3><p>周三两个尺度均以均值基线得分最高。周六，1 公里与 5 公里的最高折外 R² 分别为 0.025 和 0.038。</p></aside></div>');
function share32(t,s){
 let gs=['A','B','C','D'].map(g=>D.groups.find(k=>k.target===t&&k.scale===s+'km'&&k.group===g));
 return '<div class="stack32"><span>'+s+' 公里</span><div>'+gs.map(r=>'<span style="background:'+colors[r.group]+';width:'+(100*r.group_share)+'%">'+(100*r.group_share).toFixed(1)+'%</span>').join('')+'</div></div>'
}
insert32(30,'<div class="compare32"><div class="row32"><h2>人流密度模型的分组贡献占比</h2>'+legend32()+'</div>'+['Y1','Y2'].map((t,j)=>'<div class="day32"><h3>'+(j?'周六':'周三')+'</h3><div>'+share32(t,1)+share32(t,5)+'</div></div>').join('')+'<small>80家综合体。贡献占比按各组折外SHAP值计算，反映指标组在模型中的相对重要性。</small></div>');
const bridgeArea=pick32(31,'.stage-body');bridgeArea.className='content32';
bridgeArea.innerHTML=`__EDITABLE_BRIDGE__`;
insert32(32,`__EDITABLE_PRODUCT__`);
function drawBridge(){
 const c=$('studyBridge'),{ctx,t}=drawBase(c,range80,'cover');
 for(const m of D.study){const [x,y]=t.to(m.xy);circle(ctx,x,y,6.5,'#13564d','#ffffff')}
}
drawBridge();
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
      '5 km 模型中，周三建成环境和建筑自身贡献居前，周六商业配置升至首位。图中百分比为各组在模型中的贡献占比。'],
    sport:['品牌与体育｜两组商场怎样划分？',
      '以 80 家商场的在营品牌数中位数（101）和 1 km 内体育场所数中位数（41.5）分组。双高组与双低组各 18 家，周六人流密度中位数之比约为 2.6。',
      '运动后就餐、休息等需求可能延伸至商场。体育场所也可能集中在生活服务成熟的地区。更新前，可核查场馆出口到商场入口的步行联系。'],
    family:['亲子业态｜周末人流怎样比较？',
      '按儿童亲子品牌占比从低到高分成四组，每组 20 家。逐店计算（周六人流密度 ÷ 周三人流密度 − 1），再取每组的中位数。',
      '亲子业态占比最低的一组，人流密度变化率中位数为 −15.8%。最高一组为 +27.6%。']
  };
  grades.forEach((g,i)=>{
    evidence[i]=[g+'｜周三与周六的关键指标',...studyResults.gradeEvidence(i),
      '先去掉商业等级本身，再按等级汇总其余 21 项的模型贡献。'+(i===3?'国际级共 14 家商场。':'本组共 22 家商场。')];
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
const findingsPage=$('findingsPage');
function toggleFindings(open){
 findingsPage.hidden=!open;
 if(summaryDialog.open)summaryDialog.close();
 if(pages[state.slide]===page32(31))$(open?'findingsClose':'findingsOpen').focus({preventScroll:true});
}
$('findingsOpen').onclick=()=>toggleFindings(true);
$('findingsClose').onclick=()=>toggleFindings(false);

page32(32).classList.add('closeStudy');

const chapterShort32=['第一章结论','第二章结论','第三章结论','第四章结论','05　/　从研究到应用'];
text32.forEach((r,i)=>{
 const p=pages[i],n=r.slot,h=p.querySelector('h1'),sub=p.querySelector('.h1-row .sub'),k=p.querySelector('.kicker-pill');
 if(r.summary)p.classList.add('sum32');
 if(n===12)return; // 地图封面使用独立的两行标题。
 else h.textContent=r.title.replace(/^第.章结论　/,'');
 if(k&&n!==1)k.textContent=r.summary?chapterShort32[r.chapter]:head32(n);
 if(sub&&n!==1)sub.textContent=subtitles32[n]||'';
 if(r.summary&&sub)sub.textContent='';
 const summary=document.createElement('div');summary.className='bottom32';
 summary.innerHTML='<b>'+(r.summary?(n===32?'研究结论':'本章结论'):n===1?'研究视角':n<10?'案例启示':n===11||n===12?'研究设计':n===21?'验证依据':n===31?'综合结论':'分析结论')+'</b><p>'+esc(r.copy)+'</p>';
 p.append(summary);
});
$('tocBtn').onclick=()=>{$('toc').classList.add('open');links[state.slide].focus({preventScroll:true});links[state.slide].scrollIntoView({block:'nearest'})};
// 用研究问题开启每章，保留原研究页序。
const startsV=[2,11,16,23,27];
const qsV=["如何区分路过商场、进店与停留？","商场里人流更密，顾客就会停留更久吗？","商场及周边特征能否预测人流密度和停留时长？","观察时间和范围改变后，哪些指标对预测最重要？","一座商场的更新重点应如何确定？"];
const introV=['空间与运营的联合评价','业态相似性与行为分化','观测范围与预测能力','双尺度下的聚人特征','单体更新的核查依据'];
const labelV=['案例启示','实证结论','方法判断','实证结论','更新启示'];
startsV.forEach((n,j)=>{
 const p=pages[n-1];p.classList.add('startV');
 const h=document.createElement('div');h.className='chapterV';
 h.innerHTML='<button title="选择页面"><span>0'+(j+1)+'</span>'+manuscript32[j].title+'</button><b>'+qsV[j]+'</b>';
 h.querySelector('button').onclick=()=>$('tocBtn').click();p.prepend(h);
});

page32(3).querySelector('.role32').textContent='从轨交出站口到商场入口';
page32(5).querySelector('.role32').textContent='从品牌组合到实际客群';
page32(11).querySelector('.kicker').firstChild.nodeValue='';
page32(11).querySelector('.subline').firstChild.nodeValue='正文导航';
const lastSteps28=page32(11).querySelectorAll('.rail button');
lastSteps28[3].dataset.guide='比较两个观测日下的指标贡献，并核对不同商业等级的差异。';
lastSteps28[4].dataset.guide='用交互排名和项目散点考察指标组合，再对照各等级的分组贡献。';
page32(11).querySelector('.rail button:last-child').dataset.guide='将总体研究结论用于项目比较，借助综合体更新决策台识别需要核查的问题。';
$('pairedChange').innerHTML='<div class="pairedBars"><h2>80 家商场周六与周三的人均停留时长对比</h2>'+
 [1,-1].map(v=>{
   const short=count32(v,-1),long=count32(v,1),total=short+long;
   return '<div><h3>人流密度'+(v>0?'上升':'下降')+'的 '+total+' 家</h3><div class="duration"><span style="width:'+100*short/total+'%">停留缩短　'+short+' 家</span><span style="flex:1"></span><strong>延长 '+long+' 家</strong></div></div>';
 }).join('')+'<p>80 家商场中，71 家的人均停留时长缩短，9 家延长。</p></div>';
page32(16).querySelector('.twins32>div:last-child small').textContent='停留时长缩短的比例分别为42/50（84.0%）和29/30（96.7%）。';
page32(16).querySelector('.twins32>div:first-child small').textContent='从6类细分至26类，平均配对重合度下降17.1个百分点。';
page32(13).querySelector('.p2-right .note').textContent='横轴为业态重合度，纵轴为该区间内的商场配对数量。';
const rankLineV=document.createElement('div');rankLineV.className='leadersV';
const groupKeyV={A:'商业配置',B:'建筑自身',C:'建成环境',D:'城市设施'};
const bestV=(y,s,l)=>D.grades.filter(g=>g.target===y&&g.scale===s&&g.level_label===l).sort((a,b)=>b.group_share-a.group_share)[0];
const glV=['社区级','地区级','市级','国际级'];
rankLineV.innerHTML='<span>各等级首位贡献组</span>'+glV.map(g=>'<span>'+g+'</span>').join('')+[['Y1','1km'],['Y1','5km'],['Y2','1km'],['Y2','5km']].map(([y,s])=>'<b>'+(y==='Y1'?'周三':'周六')+'　'+s[0]+'公里</b>'+glV.map(l=>{const k=bestV(y,s,l);return '<strong style="--c:'+colors[k.group]+'">'+groupKeyV[k.group]+'　'+(100*k.group_share).toFixed(1)+'%</strong>'}).join('')).join('');
pick32(30,'.compare32 small').before(rankLineV);
pick32(30,'.compare32 small').textContent='上图为全样本22项指标的分组贡献。下表移除商业等级变量后，分别汇总各等级样本的贡献。';
// 四幅地图共用两家市级项目，保留原版完整浏览及全部图层。
const pairV=['31470','32705'].map(pid=>D.study.find(x=>x.pid===pid));
const labsV=['业态结构','项目范围','环境尺度','商业目的地'];
const pairDefsV=[
 [['在营品牌数',m=>m.fixed[0]+'个'],['零售品牌数',m=>m.brands[4]+'个'],['零售品牌占比',m=>(100*m.mix[4]).toFixed(1)+'%']],
 [['商业建筑面积',m=>m.fixed[4].toLocaleString('en-US')],['项目范围面积',m=>Math.round(m.fixed[5]).toLocaleString('en-US')],['商业等级',m=>m.grade]],
 [['1公里住宅占比',m=>(100*m.around[0][0]).toFixed(1)+'%'],['5公里住宅占比',m=>(100*m.around[1][0]).toFixed(1)+'%']],
 [['1公里住宅占比',m=>(100*m.around[0][0]).toFixed(1)+'%'],['商业目的地',m=>m.around[0][8].toLocaleString('en-US')+'处'],['体育目的地',m=>m.around[0][9]+'处']]
];
const factsV=['12.7','28.6','8.2','505'],unitsV=['个百分点','%','个百分点','处'],legendV=['两项目零售品牌占比的差距','百联滨江的项目范围面积比尚嘉中心大','5公里内的住宅用地占比差距，1公里内为23.2个百分点','1公里内尚嘉中心多出的商业目的地数量'];
const footV=['两者均为市级项目。零售占比以各自的在营品牌数为分母。','面积单位为平方米。项目范围按 GIS 边界计算。','占比为住宅用地面积占缓冲区面积的比例。差值按未四舍五入的原始数据计算。','两类目的地均按1公里口径计算，并剔除项目范围内的设施。'];
const switchPairV=(j,on)=>{
 const n=j+17,p=page32(n),g='ABCD'[j];
 p.classList.toggle('pairModeV',on);
 const ctl=p.querySelector('.switchV');ctl.setAttribute('aria-pressed',String(on));
 ctl.textContent=on?'浏览全部指标':'返回双项目对照';
 if(on){state.mall='31470';state.compare='32705';state.scale=1;state.metrics[g]=g+'1';delete state.views[g];state.localOnly[g]=false}
 mapFns[g]();
};
pairDefsV.forEach((rows,j)=>{
 let p=page32(j+17),m=p.querySelector('.maplayout');p.classList.add('pairModeV');
 p.querySelector('.topbar').insertAdjacentHTML('beforeend','<button class="switchV" aria-pressed="true">浏览全部指标</button>');
 p.querySelector('.switchV').onclick=e=>{switchPairV(j,!p.classList.contains('pairModeV'));e.currentTarget.blur()};
 const board=document.createElement('aside');board.className='detailV';
 board.innerHTML='<div class="smallV">同等级项目对照　 /　市级</div><h2>'+labsV[j]+'</h2><table><thead><tr><th>比较指标</th><th>尚嘉中心</th><th>百联滨江</th></tr></thead><tbody>'+rows.map(([name,f])=>'<tr><td>'+name+'</td>'+pairV.map(m=>'<td>'+esc(f(m))+'</td>').join('')+'</tr>').join('')+'</tbody></table><div class="takeV"><strong>'+factsV[j]+'</strong><b>'+unitsV[j]+'</b><p>'+legendV[j]+'</p></div><small>'+footV[j]+'</small>';m.append(board);
 p.querySelector('.h1-row .sub').textContent='尚嘉中心与百联滨江购物中心';
 cites32[j+17]+=' 两家商场均为市级商业综合体。';
});
function markPairV(ctx,c,hits){
 ctx.save();ctx.font='bold 17px '+deckFont;
 ['31470','32705'].forEach((pid,index)=>{
 const v=hits.find(q=>q.m.pid===pid);if(!v)return;
 const name=index?'百联滨江购物中心':'尚嘉中心',w=ctx.measureText(name).width+22;
 const x=v.x,y=v.y,l=index?x+23:x-w-23,t=index?y-40:y+12;
 ctx.strokeStyle='#16463c';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(index?l:l+w,t+16);ctx.stroke();
 ctx.fillStyle='#123f38';ctx.fillRect(l,t,w,32);ctx.fillStyle='#fff';ctx.fillText(name,l+11,t+22);
 circle(ctx,x,y,8,'#b54d2a','#fff');
 });ctx.restore();
}
const chapterList5=manuscript32.map((c,j)=>[startsV[j]-1,label32[j]]);
const chapter5=document.createElement('nav'),notes5=document.createElement('aside');
chapter5.id='chapter5';chapter5.setAttribute('aria-label','汇报章节');
notes5.id='talk5';notes5.hidden=true;notes5.setAttribute('aria-label','当前页讲稿和图表说明');
notes5.innerHTML='<header><b></b><div>方向键翻页　N 收起　T 计时　R 归零<button id="hide5">关闭</button></div></header><p></p><small></small>';
stage.append(chapter5,notes5);
$('controls').insertAdjacentHTML('afterbegin','<button id="read5" class="navbtn" aria-pressed="false" title="显示口播和数据说明 (N)，投影也会显示">讲稿</button><button id="watch5" class="navbtn" title="开始或暂停计时 (T)，按 R 归零" aria-pressed="false">计时 00:00</button>');
chapterList5.forEach(([n,name],i)=>{
 if(i)chapter5.append(document.createElement('i'));
 const b=document.createElement('button');
 b.innerHTML='<span>0'+(i+1)+'</span>'+name;
 b.onclick=()=>{go(n);if(openingsOn)showOpening(i);b.blur()};chapter5.append(b)
});
const ch5=i=>chapterList5.reduce((k,v,j)=>v[0]<=i?j:k,0);
function refresh5(){
 const i=state.slide;
 [...chapter5.querySelectorAll('button')].forEach((b,j)=>{if(i>=1&&ch5(i)===j)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current')});
 const {spoken:body,start,end}=text32[i],span=start+'–'+end;
 notes5.querySelector('b').textContent='第 '+(i+1)+' 页　·　计划 '+span+'　/　05:30';
 notes5.querySelector('p').textContent=body;
 notes5.querySelector('small').textContent=(text32[i].cue?text32[i].cue+'　':'')+(cites32[text32[i].slot]||'上海商业综合体研究');
}
function toggle5(){notes5.hidden=!notes5.hidden;$('read5').setAttribute('aria-pressed',String(!notes5.hidden));refresh5()}
$('read5').onclick=()=>{toggle5();$('read5').blur()};$('hide5').onclick=toggle5;
let start5=null,hold5=0;
function clock5(){
 const sec=Math.floor((hold5+(start5===null?0:performance.now()-start5))/1000),w=$('watch5');
 w.textContent=(start5===null?(sec?'继续 ':'计时 '):'暂停 ')+String(Math.floor(sec/60)).padStart(2,'0')+':'+String(sec%60).padStart(2,'0');
 w.classList.toggle('hot',sec>=330);w.setAttribute('aria-pressed',String(start5!==null));
}
$('watch5').onclick=()=>{
 if(start5===null)start5=performance.now();else{hold5+=performance.now()-start5;start5=null}
 clock5();$('watch5').blur()
};
setInterval(()=>{if(start5!==null)clock5()},300);
document.addEventListener('keydown',e=>{
 if(summaryDialog.open)return;
 if(e.ctrlKey||e.metaKey||e.altKey||e.isComposing||e.repeat||e.target.closest('input,select,textarea,[contenteditable=true]'))return;
 if($('toc').classList.contains('open')||$('brandModal').classList.contains('open')||!$('photoZoom').hidden||zoomBox.classList.contains('open'))return;
 const key=e.key.toLowerCase();
 if(key==='n'&&!opener.hidden)closeOpening();
 if(key==='n'||(key==='escape'&&!notes5.hidden))toggle5();
 else if(key==='t')$('watch5').click();
 else if(key==='r'){hold5=0;start5=null;clock5()}
 else return;
 e.preventDefault();e.stopImmediatePropagation();
},true);
/* 章首页采用手动翻页，正文与图表的编号始终不变。 */
const mcToggle=document.createElement('button');
mcToggle.className='navbtn';mcToggle.id='openingToggle';
mcToggle.title='显示或跳过各章开场画面（C）';
$('controls').prepend(mcToggle);
const opener=document.createElement('section');
opener.id='chapterOpening';opener.hidden=true;
opener.tabIndex=-1;opener.setAttribute('aria-label','章节首页');
stage.append(opener);
let openingsOn=false;
function closeOpening(){opener.hidden=true;pages[state.slide].inert=false}
function showOpening(j){
 opener.innerHTML='<div class="ocLabel">第'+('一二三四五'[j])+'章</div><h1>'+manuscript32[j].title+'</h1><p>'+qsV[j]+'</p>';
 opener.hidden=false;pages[state.slide].inert=true;
 if(!notes5.hidden)toggle5();
 opener.focus({preventScroll:true})
}
function changeOpenings(v){
 openingsOn=v;mcToggle.setAttribute('aria-pressed',String(v));mcToggle.textContent='章首页 '+(v?'开':'关');
 if(!v)closeOpening();
 else if(startsV.includes(state.slide+1))showOpening(startsV.indexOf(state.slide+1));
 mcToggle.blur()
}
mcToggle.onclick=()=>changeOpenings(!openingsOn);
opener.onclick=closeOpening;
changeOpenings(false);
document.addEventListener('keydown',e=>{
 if(summaryDialog.open)return;
 if(e.ctrlKey||e.metaKey||e.altKey||e.isComposing||e.target.closest('input,select,textarea,[contenteditable=true]'))return;
 if($('toc').classList.contains('open')||$('brandModal').classList.contains('open')||!$('photoZoom').hidden||zoomBox.classList.contains('open'))return;
 if(e.key.toLowerCase()==='c'){if(!e.repeat)changeOpenings(!openingsOn)}
 else if(!opener.hidden && ['Escape','Enter'].includes(e.key))closeOpening();
 else return;
 e.preventDefault();e.stopImmediatePropagation()
},true);

route();
