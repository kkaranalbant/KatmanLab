import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import * as f from '../dist/math.mjs'
const points=JSON.parse(readFileSync('dist/models/points.json'))
let maxDiff=0,maxCov=0,count=0
const result={}
for(const [kind,data] of Object.entries(points)){
 assert.equal(data.length,240)
 for(const [x,y] of data)assert.ok(Math.abs(x)<1.99&&Math.abs(y)<1.78,[x,y,kind].join(','))
 for(const act of Object.keys(f.names))for(let depth=1;depth<=5;depth++){
  const key=[kind,act,depth].join('-')
  const raw=readFileSync('dist/models/'+key+'.bin')
  const weights=new Float32Array(new Uint8Array(raw).buffer)
  for(let epoch=0;epoch<=f.LAST;epoch+=f.STEP){
   const model=f.network(weights,act,depth,epoch)
   const exp=f.analyze(data,model)
   const {acc,loss,logits,views,hidden}=exp
   count++
   assert.ok(Number.isFinite(loss)&&loss>=0)
   assert.equal(views.length,depth+1)
   assert.ok(logits.every(Number.isFinite))
   const summary=[acc,loss,logits[7]]
   if(act==='linear'){
    const single=f.collapse(model)
    for(let j=0;j<data.length;j++){
     const [x,y]=data[j]
     maxDiff=Math.max(maxDiff,Math.abs(single.score(x,y)-logits[j]))
    }
    for(const v of views.slice(1))assert.ok(v.proj.ratio>1-1e-10)
   }
   for(let j=1;j<views.length;j++){
    const v=views[j]
    assert.ok(v.points.every(p=>p.every(Number.isFinite)&&Number.isFinite(v.score(...p))))
    assert.ok(v.proj.ratio>=0&&v.proj.ratio<=1+1e-10)
    const cov=v.points.reduce((s,[x,y])=>s+x*y,0)/239
    maxCov=Math.max(maxCov,Math.abs(cov))
    const [x,y]=v.points[7]
    for(let k=0;k<240;k++){
     const [u,w]=v.points[k]
     assert.equal(Math.hypot(x-u,y-w),Math.hypot(u-x,y-w))
    }
    summary.push(v.proj.ratio,Math.abs(x),Math.abs(y))
   }
   if(epoch%50===0)result[key+'-'+epoch]=summary
   if(epoch===200 && depth===3)console.log(key,exp.correct,loss.toPrecision(4))
  }
 }
}
assert.ok(maxDiff<1e-10)
assert.ok(maxCov<1e-9)
console.log({count,maxDiff,maxCov})
if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(result))
