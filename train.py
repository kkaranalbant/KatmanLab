from pathlib import Path
import numpy as np
import json

ROOT = Path(__file__).parent / 'dist' / 'models'
N, H, STEPS, INTERVAL = 240, 12, 200, 5
KINDS = ['moons','rings','xor','line']
ACTS = ['linear','relu','tanh','sigmoid']

def dataset(kind):
    rng = np.random.default_rng(42)
    y = np.repeat([0,1], N//2).astype(float)
    if kind == "moons":
        t = np.tile(np.linspace(-0.07, np.pi+.07, N//2),2)
        x = np.column_stack((np.cos(t)*(1-2*y)+y-.5, (np.sin(t)-.22)*(1-2*y)))
        x += rng.normal(0,.085,x.shape)
        x *= [1,1.38]
    elif kind == "rings":
        t = np.tile(np.arange(N//2)*np.pi*4/N,2) + rng.normal(0,.016,N)
        r = 1.34 - .73*y + rng.normal(0,.097,N)
        x = r[:,None]*np.column_stack((np.cos(t),np.sin(t)))
    elif kind == "xor":
        x = rng.uniform(.17,1.45,(N,2))
        x *= np.repeat([[1,1],[-1,-1],[1,-1],[-1,1]], N//4, axis=0)
    else:
        x = np.column_stack([(2*y-1)*rng.uniform(.1,1.35,N), rng.uniform(-1.18,1.18,N)])
        x = x @ np.array([[.86,-.51],[.51,.86]])
    return np.round(x,6),y[:,None]

def sigmoid(x): return 1/(1+np.exp(-np.clip(x,-70,70)))
def train(kind,act,d,seed=37):
    x,y = dataset(kind)
    rng=np.random.default_rng(seed)
    sizes=[2]+[H]*d+[1]
    params=[]
    for j,(a,b) in enumerate(zip(sizes,sizes[1:])):
        scale = np.sqrt(2/(a+b))
        if j<d:
            if act=='relu': scale=np.sqrt(1.6/a)
            if act=='sigmoid': scale=np.sqrt(4.5/a)
        w = rng.normal(0,scale,(a,b))
        bias = np.zeros(b)
        if act=='relu' and j<d: bias = rng.uniform(-.2,.48,b)
        if act=='sigmoid' and j>0: bias = -.5*np.sum(w,axis=0)
        params.extend([w,bias])
    m=[np.zeros_like(p) for p in params]
    v=[np.zeros_like(p) for p in params]
    seq=[]
    for epoch in range(STEPS+1):
        if epoch%INTERVAL==0:
            seq.append(np.concatenate([p.ravel() for p in params]))
        feats=[x]
        for j in range(d+1):
            z=feats[-1] @ params[2*j] + params[2*j+1]
            if j==d: break
            if act=='relu': z=np.maximum(0,z)
            if act=='tanh': z=np.tanh(z)
            if act=='sigmoid': z=sigmoid(z)
            feats.append(z)
        if epoch == STEPS:
            break
        delta=(sigmoid(z)-y)/N
        grads=[None]*len(params)
        for j in reversed(range(d+1)):
            grads[j*2]=feats[j].T @ delta + .00004 * params[j*2]
            grads[j*2+1]=delta.sum(0)
            if j>0:
                delta=delta @ params[j*2].T
                h=feats[j]
                if act=='relu': delta *= h>0
                if act=='tanh': delta *= 1-h*h
                if act=='sigmoid': delta *= h*(1-h)
        lr={'linear':.014,'relu':.014,'sigmoid':.052,'tanh':.018}[act]
        t=epoch+1
        for i,g in enumerate(grads):
            m[i]=.9*m[i]+.1*g
            v[i]=.999*v[i]+.001*g*g
            params[i] -= lr * (m[i]/(1-.9**t))/(np.sqrt(v[i]/(1-.999**t))+1e-8)
    return np.asarray(seq,dtype='<f4'),np.mean((z>=0)==y),feats

if __name__=='__main__':
    ROOT.mkdir(exist_ok=True)
    data={}
    for k in KINDS:
        x,y=dataset(k)
        data[k]=np.hstack([x,y]).tolist()
        for a in ACTS:
            for d in range(1,6):
                seed = 37
                seq,acc,hs=train(k,a,d,seed)
                assert np.all(np.isfinite(seq))
                seq.tofile(ROOT / f'{k}-{a}-{d}.bin')
                print(k,a,d,seed,round(acc,3))
    (ROOT / 'points.json').write_text(json.dumps(data,separators=(',',':')))
