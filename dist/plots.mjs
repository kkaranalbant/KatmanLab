import {fmt,percent} from './math.mjs'
export const charts=new Map()
let palette,tip,selectPoint,focused=null,hover=null
const cssVars=['purple','orange','outline','zone0','zone1','grid','axis','chart','bound','text','ink','surface','muted']
export function paletteUpdate(){
  const styles=getComputedStyle(document.documentElement)
  palette=Object.fromEntries(cssVars.map(k=>[k,styles.getPropertyValue('--'+k).trim()]))
}
export function plotSetup(onSelect){
  tip=document.querySelector('#tip')
  selectPoint=onSelect
  paletteUpdate()
}
export function plotHTML(view,expand=true,arrow=false,caption=''){
  return '<div class="plot"><div class="plottitle">'+view.title+'<span class="tag">'+(view.index?'PCA':'2B')+'</span>'+
    (expand?'<button class="icon expand" data-expand="'+view.index+'" aria-label="'+view.title+' grafiğini büyüt" title="Grafiği büyüt"><i data-i="expand"></i></button>':'')+
    '</div><div class="plotbox"><canvas tabindex="0" aria-label="'+view.title+' dağılım grafiği. Bir örnek seçmek için yön tuşlarını kullan."></canvas>'+
    (arrow?'<i class="next" data-i="next"></i>':'')+'</div>'+
    '<div class="plotfoot">'+(caption||(view.index?'<span>Açıklanan varyans</span><b>'+percent(view.proj.ratio)+'</b>':'<span>Model sınırı</span><b>'+view.points.length+' örnek</b>'))+'</div></div>'
}
function limits(view,w,h){
  return [0,1].map(k=>{
    if(!view.index) return k?[-1.78,1.78]:[-1.99,1.99]
    const t=view.points.map(row=>row[k]),lo=Math.min(...t),hi=Math.max(...t)
    const span=hi-lo||1,mid=(lo+hi)/2
    const pad=k===1?Math.max(.606,.5/(1-44/h)):.606
    return [mid-pad*span,mid+pad*span]
  })
}
function region(g,w,h,bounds,view){
  const [[x1,x2],[y1,y2]]=bounds
  const holes=new Path2D(),line=new Path2D()
  const n=view.index?1:Math.min(144,Math.max(68,Math.ceil(w/4)))
  const dx=w/n,dy=h/n
  const samples=Array.from({length:n+1},(_,j)=>Array.from({length:n+1},(_,i)=>{
    return [i*dx,j*dy,view.score(x1+(x2-x1)*i/n,y2-(y2-y1)*j/n)]
  }))
  function clip(poly){
    let p=poly[poly.length-1],first=true,prev=null
    for(const q of poly){
      if((p[2]<0)!==(q[2]<0)){
        const t=p[2]/(p[2]-q[2]),x=p[0]+(q[0]-p[0])*t,y=p[1]+(q[1]-p[1])*t
        if(prev){line.moveTo(...prev);line.lineTo(x,y)}
        else prev=[x,y]
        if(first){holes.moveTo(x,y);first=false}else holes.lineTo(x,y)
      }
      if(q[2]<0){
        if(first){holes.moveTo(q[0],q[1]);first=false}else holes.lineTo(q[0],q[1])
      }
      p=q
    }
    if(!first)holes.closePath()
  }
  for(let j=0;j<n;j++){
    let start=-1
    for(let i=0;i<n;i++){
      const a=samples[j][i],b=samples[j][i+1],c=samples[j+1][i+1],d=samples[j+1][i]
      const count=Number(a[2]<0)+Number(b[2]<0)+Number(c[2]<0)+Number(d[2]<0)
      if(count===4){
        if(start===-1)start=i
      }else{
        if(start!==-1){holes.rect(start*dx,j*dy,(i-start)*dx,dy);start=-1}
        if(count){
          if(count===2 && (a[2]<0)===(c[2]<0)){
            clip([a,b,c]);clip([a,c,d])
          }else clip([a,b,c,d])
        }
      }
    }
    if(start!==-1) holes.rect(start*dx,j*dy,(n-start)*dx,dy)
  }
  g.fillStyle=palette.zone1;g.fillRect(0,0,w,h)
  g.fillStyle=palette.zone0;g.fill(holes)
  return line
}
function dot(g,x,y,r,fill,stroke,width){
  g.beginPath();g.arc(x,y,r,0,2*Math.PI)
  if(fill){g.fillStyle=fill;g.fill()}
  if(stroke){g.lineWidth=width;g.strokeStyle=stroke;g.stroke()}
}
function draw(el){
  const item=charts.get(el)
  if(!item||!el.isConnected)return
  const {view,boundary}=item,w=el.clientWidth,h=el.clientHeight
  if(!w||!h)return
  const dpr=Math.max(2,Math.min(3,window.devicePixelRatio||1))
  const bg=document.createElement('canvas'),g=bg.getContext('2d')
  el.width=bg.width=Math.round(w*dpr)
  el.height=bg.height=Math.round(h*dpr)
  g.scale(dpr,dpr)
  const bounds=limits(view,w,h),[[x1,x2],[y1,y2]]=bounds
  const fx=x=>w*(x-x1)/(x2-x1),fy=y=>h*(y2-y)/(y2-y1)
  const px=view.points.map(([x,y])=>[fx(x),fy(y)])
  let contour
  if(boundary) contour=region(g,w,h,bounds,view)
  else {g.fillStyle=palette.chart;g.fillRect(0,0,w,h)}
  const gridX=Math.max(6,Math.round(w/35)),gridY=Math.max(5,Math.round(h/35))
  const ticks=(min,max,count)=>{
    const approximate=(max-min)/count
    const base=10**Math.floor(Math.log10(approximate))
    const step=base*([1,2,2.5,5,10].find(q=>q>=approximate/base)||10)
    const result=[]
    for(let i=Math.ceil(min/step);i<=Math.floor(max/step);i++)result.push(i*step)
    return result
  }
  const tx=ticks(x1,x2,Math.max(w/46,6)),ty=ticks(y1,y2,Math.max(h/44,5))
  g.beginPath()
  if(w>440){
    for(const v of tx){g.moveTo(fx(v),0);g.lineTo(fx(v),h)}
    for(const v of ty){g.moveTo(0,fy(v));g.lineTo(w,fy(v))}
  }else{
    for(let i=1;i<gridX;i++){g.moveTo(i*w/gridX,0);g.lineTo(i*w/gridX,h)}
    for(let i=1;i<gridY;i++){g.moveTo(0,i*h/gridY);g.lineTo(w,i*h/gridY)}
  }
  g.strokeStyle=palette.grid;g.lineWidth=.85;g.stroke()
  g.beginPath();g.moveTo(fx(0),0);g.lineTo(fx(0),h);g.moveTo(0,fy(0));g.lineTo(w,fy(0))
  g.strokeStyle=palette.axis;g.lineWidth=1;g.stroke()
  if(contour){
    g.lineWidth=w>400?2:1.75;g.strokeStyle=palette.bound
    if(view.index)g.setLineDash([5,4])
    g.stroke(contour)
    g.setLineDash([])
  }
  const r=Math.min(5.7,Math.max(2.45,Math.min(w,h)*.0165))
  for(let i=0;i<px.length;i++){
    dot(g,...px[i],r,view.points[i][2]?palette.orange:palette.purple,palette.outline,Math.min(r*.25,1.25))
  }
  g.fillStyle=palette.muted;g.font='500 '+(w>440?14:12)+'px Inter, sans-serif'
  g.fillText(view.index?'PC2':'x₂',10,18)
  g.textAlign='right';g.fillText(view.index?'PC1':'x₁',w-10,h-10)
  if(w>440){
    g.font='12px Inter, sans-serif'
    const label=v=>Number(v.toPrecision(4)).toString().replace('.',',').replace('-','−')
    g.textAlign='center'
    for(const v of tx)if(fx(v)>30&&fx(v)<w-50)g.fillText(label(v),fx(v),h-9)
    g.textAlign='left'
    for(const v of ty)if(fy(v)>34&&fy(v)<h-24)g.fillText(label(v),7,fy(v)+4)
  }
  Object.assign(item,{bg,px,r,dpr,w,h})
  mark(el,item)
}
function mark(el,item){
  if(!item.bg)return
  const g=el.getContext('2d')
  g.drawImage(item.bg,0,0)
  const index=hover??focused
  if(index==null)return
  g.save();g.scale(item.dpr,item.dpr)
  const [x,y]=item.px[index]
  dot(g,x,y,item.r+5,null,palette.surface,4.75)
  dot(g,x,y,item.r+5,null,palette.ink,2.25)
  dot(g,x,y,item.r+1,item.view.points[index][2]?palette.orange:palette.purple,palette.surface,1.5)
  g.restore()
}
function highlight(){
  for(const [el,item] of charts)mark(el,item)
}
export function focusPoint(id){focused=id;hover=null;tip.hidden=true;highlight()}
function nearest(el,event){
  const item=charts.get(el)
  if(!item?.px)return null
  const rect=el.getBoundingClientRect(),x=event.clientX-rect.left-1,y=event.clientY-rect.top-1
  let best=event.pointerType==='touch'?25:15,id=null
  item.px.forEach(([u,v],i)=>{
    const d=Math.hypot(x-u,y-v)
    if(d<best){best=d;id=i}
  })
  return id
}
function move(e){
  const el=e.currentTarget,id=nearest(el,e)
  if(hover!==id){hover=id;highlight()}
  tip.hidden=id===null
  if(id!==null){
    const {view}=charts.get(el),[x,y,label]=view.points[id]
    tip.innerHTML='<b>Örnek '+(id+1)+' · Sınıf '+label+'</b><br>'+(view.index?'PC1':'x₁')+' = '+fmt(x)+' &nbsp; '+(view.index?'PC2':'x₂')+' = '+fmt(y)
    tip.style.left=Math.max(4,Math.min(e.clientX+12,window.innerWidth-tip.offsetWidth-8))+'px'
    tip.style.top=(e.clientY>96?e.clientY-tip.offsetHeight-12:e.clientY+14)+'px'
  }
}
function clearHover(){tip.hidden=true;hover=null;highlight()}
function click(e){
  const id=nearest(e.currentTarget,e)
  selectPoint(focused===id?null:id)
}
function keydown(e){
  const n=charts.get(e.currentTarget).view.points.length
  if(['ArrowRight','ArrowLeft','ArrowUp','ArrowDown','Enter',' '].includes(e.key)){
    e.preventDefault()
    const step=e.key==='ArrowLeft'||e.key==='ArrowDown'?-1:1
    selectPoint(focused===null?0:(e.key==='Enter'||e.key===' ')?null:(focused+step+n)%n)
  }
  if(e.key==='Escape')selectPoint(null)
}
const resize=new ResizeObserver(entries=>{
  for(const {target:el} of entries){
    const item=charts.get(el)
    if(item && (el.clientWidth!==item.w||el.clientHeight!==item.h))draw(el)
  }
})
export function bind(el,view,boundary=true){
  if(!charts.has(el)){
    el.addEventListener('pointermove',move)
    el.addEventListener('pointerleave',clearHover)
    el.addEventListener('click',click)
    el.addEventListener('keydown',keydown)
    resize.observe(el)
  }
  charts.set(el,{view,boundary})
  draw(el)
}
export function clean(){
  for(const [el] of charts)if(!el.isConnected){charts.delete(el);resize.unobserve(el)}
  clearHover()
}
export function redraw(){paletteUpdate();for(const [el] of charts)draw(el)}
