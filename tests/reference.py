import sys,json
import numpy as np
from pathlib import Path
root=Path('dist/models')
pts=json.loads((root/'points.json').read_text())
ref=json.loads(Path(sys.argv[1]).read_text())
diff=[]
for key,series in ref.items():
    kind,a,d,t=key.split('-')
    d,t=int(d),int(t)
    rows=np.array(pts[kind])
    h=rows[:,:2]
    y=rows[:,2]
    wfile=root/f'{kind}-{a}-{d}.bin'
    weights=np.fromfile(wfile,dtype='<f4').reshape(41,-1)[t//5].astype('float64')
    r=[]
    for n in [12]*d+[1]:
        length=h.shape[-1]*n
        h=h @ weights[:length].reshape(-1,n)+weights[length:length+n]
        weights=weights[length+n:]
        if n==1: break
        if a=='relu': h=h.clip(min=0)
        if a=='tanh': h=np.tanh(h)
        if a=='sigmoid': h=1/(1+np.exp(-h))
        z=h-h.mean(0)
        u,s,vt=np.linalg.svd(z,full_matrices=False)
        r.extend([(s[:2]**2).sum()/(s**2).sum(),*abs((z[7]@vt.T)[:2])])
    assert len(weights)==0
    l=h.ravel()
    res=np.array([np.mean((l>=0)==y),np.mean(np.logaddexp(0,l)-y*l),l[7],*r])
    diff.extend(abs(res-series))
    assert np.allclose(res,series,atol=1e-8,rtol=1e-8),(key,res,series)
print(len(ref),'checkpoints,',len(diff),'independent NumPy/SVD checks, worst absolute error:',max(diff))
