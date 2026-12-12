export const WIDTH=12, LAST=200, STEP=5
export const names={linear:'Doğrusal',relu:'ReLU',tanh:'tanh',sigmoid:'Sigmoid'}
export const datasets={moons:'İki hilal',rings:'Eş merkezli çemberler',xor:'XOR',line:'Doğrusal ayrım'}
export const phi={linear:x=>x,relu:x=>Math.max(0,x),tanh:Math.tanh,sigmoid:x=>1/(1+Math.exp(-x))}
export const fmt=(n,k=2)=>n.toFixed(k).replace('.',',').replace(/^−0,00$/,'0,00').replace(/^-0,00$/,'0,00').replace('-','−')
export const percent=x=>'%'+(Math.round(x*1000)/10).toString().replace('.',',')
export function network(params,activation,depth,epoch) {
  const size = 3*WIDTH+(depth-1)*WIDTH*(WIDTH+1)+WIDTH+1
  if(params.length!==size*(LAST/STEP+1) || epoch%STEP || epoch<0 || epoch>LAST) throw Error('Ağırlıklar okunamadı.')
  let start=size*epoch/STEP
  const layers=[]
  for(let i=0;i<=depth;i++){
    const a=i?WIDTH:2,b=i===depth?1:WIDTH
    const w=params.subarray(start,start+a*b)
    start+=a*b
    const bias=params.subarray(start,start+b)
    start+=b
    layers.push({w,bias,a,b})
  }
  const f=phi[activation], one=new Float64Array(WIDTH), two=one.slice()
  function score(x,y,save) {
    let input=one,out=two
    input[0]=x
    input[1]=y
    for(let i=0;i<=depth;i++) {
      const {w,bias,a,b}=layers[i]
      for(let j=0;j<b;j++){
        let s=bias[j]
        for(let k=0;k<a;k++) s+=input[k]*w[k*b+j]
        out[j]=i===depth?s:f(s)
      }
      if(save && i<depth) save[i].push(Array.from(out))
      const tmp=out
      out=input
      input=tmp
    }
    return input[0]
  }
  return {score,layers,activation,depth,epoch}
}
export function metrics(points,model,hidden) {
  const logits=points.map(p=>model.score(p[0],p[1],hidden))
  let correct=0,loss=0
  logits.forEach((s,i)=>{
    const y=points[i][2]
    correct+=Number((s>=0?1:0)===y)
    loss+=Math.max(s,0)-s*y+Math.log1p(Math.exp(-Math.abs(s)))
  })
  return {acc:correct/logits.length,correct,loss:loss/logits.length,logits}
}
export function collapse(model){
  if(model.activation!=='linear') throw Error('Yalnızca doğrusal ağlar birleştirilebilir.')
  let cx=[1,0],cy=[0,1],b0=[0,0]
  for(const {w,bias,a,b} of model.layers){
    const mul=v=>Array.from({length:b},(_,j)=>v.reduce((sum,h,k)=>sum+h*w[k*b+j],0))
    cx=mul(cx)
    cy=mul(cy)
    b0=mul(b0).map((v,i)=>v+bias[i])
  }
  return {cx:cx[0],cy:cy[0],offset:b0[0],score:(x,y)=>cx[0]*x+cy[0]*y+b0[0]}
}
function eigen(A){
  const n=A.length
  const V=Array.from({length:n},(_,i)=>Array.from({length:n},(_,j)=>Number(i===j)))
  for(let sweep=0;sweep<40;sweep++){
    let change=false
    for(let i=0;i<n-1;i++)for(let j=i+1;j<n;j++){
      const a=A[i][i],b=A[j][j],u=A[i][j]
      if(!u || Math.abs(u)<1e-14*(Math.abs(a)+Math.abs(b)+1e-16))continue
      change=true
      const tau=(b-a)/(2*u)
      const t=(tau>=0?1:-1)/(Math.abs(tau)+Math.sqrt(1+tau*tau))
      const c=1/Math.sqrt(1+t*t),s=t*c
      for(let k=0;k<n;k++) {
        if(k!==i && k!==j){
          let x=A[k][i],y=A[k][j]
          A[i][k]=A[k][i]=c*x-s*y
          A[j][k]=A[k][j]=s*x+c*y
        }
        const x=V[k][i],y=V[k][j]
        V[k][i]=c*x-s*y
        V[k][j]=s*x+c*y
      }
      A[i][i]=a-t*u
      A[j][j]=b+t*u
      A[i][j]=A[j][i]=0
    }
    if(!change)break
  }
  return A.map((row,i)=>{
    const vec=V.map(r=>r[i])
    const pivot=vec.reduce((p,v)=>Math.abs(v)>Math.abs(p)?v:p)
    return {value:Math.max(0,row[i]),vec:vec.map(x=>pivot<0?-x:x)}
  }).sort((a,b)=>b.value-a.value)
}
export function pca(h){
  const n=h[0].length
  const mean=h[0].map((_,k)=>h.reduce((s,row)=>s+row[k],0)/h.length)
  const z=h.map(row=>row.map((v,k)=>v-mean[k]))
  const cov=mean.map((_,i)=>mean.map((_,j)=>z.reduce((s,r)=>s+r[i]*r[j],0)/(z.length-1)))
  const e=eigen(cov),total=e.reduce((s,v)=>s+v.value,0)
  const components=e.slice(0,2).map(x=>x.vec)
  const xy=z.map(row=>components.map(vec=>vec.reduce((s,v,i)=>s+v*row[i],0)))
  return {xy,components,mean,values:e.map(x=>x.value),ratio:total?(e[0].value+e[1].value)/total:0}
}
function solve3(m){
  for(let i=0;i<3;i++){
    for(let j=i+1;j<3;j++)if(Math.abs(m[j][i])>Math.abs(m[i][i]))[m[i],m[j]]=[m[j],m[i]]
    const div=m[i][i]
    for(let k=i;k<4;k++)m[i][k]/=div
    for(let j=0;j<3;j++)if(i!==j){
      const v=m[j][i]
      for(let k=i;k<4;k++)m[j][k]-=m[i][k]*v
    }
  }
  return m.map(row=>row[3])
}
export function probe(points){
  const scale=[0,1].map(k=>Math.sqrt(points.reduce((s,r)=>s+r[k]*r[k],0)/points.length)||1)
  const z=points.map(([x,y])=>[x/scale[0],y/scale[1],1])
  const b=[0,0,0]
  for(let iter=0;iter<24;iter++){
    const m=[[.05,0,0,.05*b[0]],[0,.05,0,.05*b[1]],[0,0,1e-8,0]]
    for(let ind=0;ind<points.length;ind++){
      const row=z[ind],p=phi.sigmoid(row[0]*b[0]+row[1]*b[1]+b[2])
      for(let j=0;j<3;j++){
        for(let k=0;k<3;k++)m[j][k]+=p*(1-p)*row[k]*row[j]
        m[j][3]+=(p-points[ind][2])*row[j]
      }
    }
    const delta=solve3(m)
    delta.forEach((v,i)=>b[i]-=v)
    if(delta.every(x=>Math.abs(x)<1e-8))break
  }
  const score=(x,y)=>x*b[0]/scale[0]+y*b[1]/scale[1]+b[2]
  return {score,acc:points.filter(([x,y,l])=>Number(score(x,y)>=0)===l).length/points.length}
}
export function analyze(points,model){
  const hidden=Array.from({length:model.depth},()=>[])
  const measures=metrics(points,model,hidden)
  const views=[{title:'Giriş',points,score:model.score,index:0,acc:measures.acc}]
  hidden.forEach((h,i)=>{
    const proj=pca(h)
    const pts=proj.xy.map((row,k)=>[...row,points[k][2]])
    views.push({title:(i+1)+'. katman',points:pts,index:i+1,proj,...probe(pts)})
  })
  return {model,views,hidden,...measures}
}
