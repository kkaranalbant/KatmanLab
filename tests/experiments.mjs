import assert from 'node:assert/strict'
import { activationSlope, neuron, gradient, spatial, batch, image } from '../dist/experiments-math.mjs'
import { phi } from '../dist/math.mjs'

function close(actual, expected, tolerance = 1e-7) {
  assert.ok(Number.isFinite(actual) && Math.abs(actual - expected) < tolerance,
    'expected '+expected+', received '+actual)
}
const derivative = (fn, x, eps = 1e-5) => (fn(x+eps) - fn(x-eps)) / (2*eps)

const base = {x1:2,x2:1,w1:.8,w2:-1.2,b:-.8,act:'relu'}
close(neuron(base).z, -.4)
close(neuron(base).output, 0)
close(neuron({...base, b:4}).output, 4.4)
close(neuron({...base, b:-.4}).slope, 0)
for (const act of Object.keys(phi)) {
  for (const x of [-2.5,-1,-.3,.2,1.2,2.7]) {
    close(activationSlope(act,x), derivative(phi[act],x))
    for (const eta of [.05,.1,.6]) {
      const out=gradient(x,act,eta)
      const numeric=derivative(w=>(phi[act](2*w)-1)**2/2,x)
      close(out.grad,numeric)
      close(out.next,x-eta*numeric)
      close(out.nextLoss,gradient(out.next,act,eta).loss)
    }
  }
}
const first=gradient(-.6,'linear',.1)
close(first.grad,-4.4)
close(first.next,-.16)
close(first.nextLoss,.8712)
assert.ok(gradient(-.6,'linear',.6).nextLoss>first.loss)
close(gradient(-.6,'relu',.1).grad,0)
console.log('Neuron, activation slopes, and gradient descent passed')

const defaults={a:210,b:50,limit:200,dynamic:false}
const fixed=batch(defaults)
assert.equal(fixed.rows[0].cut,10)
assert.equal(fixed.totalPad,150)
assert.equal(fixed.rows[1].unmaskedMean,.5)
assert.deepEqual(fixed,batch({...defaults,dynamic:true}))
const short=batch({...defaults,a:80,dynamic:true})
assert.equal(short.length,80)
assert.equal(short.totalPad,30)
close(short.rows[1].unmaskedMean,1.25)
let cases=0
for (const a of [1,50,80,150,210,256])
for (const b of [1,35,50,210,256])
for (const limit of [1,32,128,200,256])
for (const dynamic of [true,false]) {
  const {length,rows}=batch({a,b,limit,dynamic})
  assert.equal(length,dynamic?Math.min(limit,Math.max(a,b)):limit)
  rows.forEach(r=>{
    assert.equal(r.kept+r.pad,length)
    assert.equal(r.kept+r.cut,r.original)
    assert.equal(r.mask.length,length)
    assert.equal(r.mask.reduce((s,x)=>s+x,0),r.kept)
    assert.equal(r.pad*r.cut,0)
  })
  cases++
}
console.log(cases+' batch and mask combinations passed')

const settings={mode:'conv',stride:1,kernel:'edge',padding:0}
assert.deepEqual(spatial(settings).cells.map(c=>c.value),[7,18,16,9,19,14,7,20,12])
const testImage=image.map((row,r)=>row.map((v,c)=>v+(r*5+c)*.001))
let derivatives=0
for(const mode of ['conv','max','avg'])
for(const kernel of mode==='conv'?['edge','blur','sharp']:['edge'])
for(const stride of [1,2])
for(const padding of mode==='conv'?[0,1]:[0]) {
  const cfg={mode,kernel,stride,padding}
  const {size,side,cells,k}=spatial(cfg,testImage)
  assert.equal(side,Math.floor((5+padding*2-k)/stride)+1)
  cells.forEach(({ids,weights},pos)=>{
    for(let r=0;r<5;r++)for(let c=0;c<5;c++) {
      const j=ids.indexOf((r+padding)*size+c+padding)
      const numeric=derivative(v=>{
        const changed=testImage.map(row=>row.slice())
        changed[r][c]=v
        return spatial(cfg,changed).cells[pos].value
      },testImage[r][c])
      close(numeric,j<0?0:weights[j])
      derivatives++
    }
  })
}
const tied=spatial({...settings,mode:'max'},[[1,2],[2,0]])
assert.deepEqual(tied.cells[0].weights,[0,1,0,0])
console.log(derivatives+' spatial input derivatives passed')

