import { names } from './math.mjs'
import { svg, icons } from './icons.mjs'
import { neuron, gradient, batch, spatial } from './experiments-math.mjs'

export const lessons = {
  noron: {
    label:'Tek nöron', icon:'neuron', heading:'Bir nöron nasıl hesap yapar?',
    subtitle:'İki girdinin çıktıya katkısını ağırlıklar ve bias üzerinden izle.',
    initial:{ x1:2, x2:1, w1:0.8, w2:-1.2, b:-0.8, act:'relu' },
    guide:['Önce yalnızca bias değerini değiştir. Çarpımlar sabit kalırken toplam değişir.',
      'Aynı toplamı farklı aktivasyonlardan geçir. Türev, toplamda küçük bir değişimin çıktıyı yerel olarak ne kadar etkilediğini gösterir.'],
    quiz:['Bir nöronda x₁ = 0 ise yalnızca w₁ değerini artırmak z toplamını nasıl etkiler?',
      ['Artırır','Değiştirmez','Azaltır'],1,'x₁ sıfır olduğunda w₁ · x₁ çarpımı her ağırlık için sıfırdır.']
  },
  gradyan: {
    label:'Geri yayılım', icon:'gradient', heading:'Geri yayılım ve gradyan inişi',
    subtitle:'Zincir kuralıyla gradyanı hesapla. Öğrenme oranının kayba etkisini tek adımda gör.',
    initial:{ w:-0.6, act:'linear', eta:0.1, history:[] },
    guide:['Bir adım at düğmesi, ağırlıktan öğrenme oranı ile gradyanın çarpımını çıkarır.',
      'Büyük adım örneğini dene. Sonra ReLU ile sıfır gradyanı incele. Grafikte mor işaret güncel ağırlığı, turuncu halka bir sonraki ağırlığı gösterir.'],
    quiz:['Gradyan −4 ve öğrenme oranı 0,1 ise ağırlık bir adımda nasıl değişir?',
      ['0,4 artar','0,4 azalır','4 artar'],0,'Güncelleme miktarı −η · gradyan olduğundan −0,1 × (−4) = +0,4.']
  },
  cnn: {
    label:'Evrişim ve havuzlama', icon:'cnn', heading:'Evrişim ve havuzlama',
    subtitle:'Bir çıktı hücresi seç. Girişte hangi değerlerin kullanıldığını ve gradyanın nereye gittiğini gör.',
    initial:{ mode:'conv', kernel:'edge', stride:1, padding:0, pos:4, backward:false },
    guide:['Çıktıdaki hücreler birer düğme. Seçtiğin hücreye katkı yapan giriş penceresi mor çerçeveyle işaretlenir.',
      'Geri geçişte yalnızca seçili çıkışa 1 gradyan verilir. Tüm çıkışlardan gradyan geldiğinde örtüşen katkılar toplanır.'],
    quiz:['2 × 2 Average Pooling penceresine yukarıdan 2 gradyan gelirse her girdinin payı kaçtır?',
      ['2','0,25','0,5'],2,'Ortalama dört elemanın toplamının dörtte biridir. Her girdiye 2 / 4 = 0,5 düşer.']
  },
  padding: {
    label:'Padding ve maske', icon:'tokens', heading:'Padding ve maskeleme',
    subtitle:'Farklı uzunluktaki iki cümlenin aynı batch içinde nasıl bir tensöre dönüştüğünü incele.',
    initial:{ a:210, b:50, limit:200, dynamic:false, mask:true },
    guide:['Sayılar, varsa özel token’lar eklendikten sonraki uzunlukları temsil eder. Önce sağdan kesme, sonra sağdan doldurma uygulanır.',
      'Kısa batch örneğinde sabit ve dinamik padding arasında geçiş yap. Maskeyi kapattığında B cümlesinin ortalamasına bak.'],
    quiz:['Üst sınır 200 iken 80 ve 50 token’lık iki örneğe dinamik padding uygularsan B’ye kaç PAD eklenir?',
      ['30','150','0'],0,'Bu batch’in en uzun örneği 80 token. B için 80 − 50 = 30 yer doldurulur.']
  }
}

const states = new Map()
const answers = new Map()
const el = id => document.getElementById(id)
const number = (value, digits=3) => {
  if (value && Math.abs(value) < 0.5 * 10**-digits)
    return value.toExponential(1).replace('.',',').replace('-','−')
  return Number(value.toFixed(digits)).toLocaleString('tr-TR',{maximumFractionDigits:digits})
}
const signed = x => x < 0 ? '− '+number(-x) : '+ '+number(x)
const tag = icon => `<i data-i="${icon}">${svg(icon)}</i>`
const heading = (icon, text) => `<h2>${tag(icon)}${text}</h2>`
const stat = (label, value) => `<div><small>${label}</small><strong>${value}</strong></div>`
const block = (title, text) => `<div class="hint">${tag('bulb')}<div><b>${title}</b><p>${text}</p></div></div>`
let key, state

export function discover() {
  el('discover').innerHTML = heading('grid','Diğer deneyler')+
    '<div class="lessonlist">'+Object.entries(lessons).map(([id,t])=>
    `<a class="card" href="#${id}">${tag(t.icon)}<h3>${t.label}</h3><p>${t.subtitle}</p></a>`).join('')+'</div>'
}
export function lessonHelp(id) {
  return lessons[id].guide.map(line=>`<p>${line}</p>`).join('')+
    '<p>Her deney kendi ayarlarını sekmeler arasında korur. Sıfırla düğmesi yalnızca açık deneyi başlangıç durumuna getirir.</p>'
}
function slider(field, label, min, max, step) {
  return `<div class="knob"><label for="input-${field}">${label} <output id="out-${field}"></output></label>
  <input id="input-${field}" type="range" min="${min}" max="${max}" step="${step}" value="${state[field]}" aria-label="${label}" data-slider="${field}"></div>`
}
function buttons(field, label, items, cls='') {
  return `<div class="switches ${cls}"><span>${label}</span>
  <div role="group" aria-label="${label}">${Object.entries(items).map(([value,name])=>
    `<button data-field="${field}" data-set="${value}" aria-pressed="${String(state[field])===value}">${name}</button>`).join('')}</div></div>`
}
function action(id, text, primary=false) {
  return `<button id="${id}" class="btn${primary?' primary':''}" data-action="${id}">${text}</button>`
}
function sync() {
  for(const input of el('settings').querySelectorAll('[data-slider]')) {
    const f=input.dataset.slider
    input.value=state[f]
    input.setAttribute('aria-valuetext',number(state[f]))
    input.style.setProperty('--pct',100*(state[f]-Number(input.min))/(Number(input.max)-Number(input.min))+'%')
    el('out-'+f).value=number(state[f])
  }
  for(const btn of el('experiments').querySelectorAll('[data-field]'))
    btn.setAttribute('aria-pressed',String(state[btn.dataset.field])===btn.dataset.set)
}
function quiz() {
  const [question,options,correct,why]=lessons[key].quiz
  const chosen=answers.get(key)
  el('challenge').innerHTML=`<div>${heading('help','Kendini sına')}<p>${question}</p></div>
    <div class="answer-options">${options.map((t,i)=>`<button data-choice="${i}" class="btn" aria-pressed="${chosen===i}">${t}</button>`).join('')}</div>
    <div class="feedback" role="status" ${chosen===undefined?'hidden':''}>${chosen===correct?'<b>Doğru.</b> '+why:'Tekrar dene. '+['İlk çarpımı hesapla.','Gradyanın işaretini ve çıkarma işlemini birlikte düşün.','Gelen gradyanı pencerenin eleman sayısına böl.','Önce batch içindeki en uzun örneği bul.'][Object.keys(lessons).indexOf(key)]}</div>`
}
function makeSettings() {
  const activation=buttons('act','Aktivasyon',names,'four')
  switch(key) {
    case 'noron':
      return heading('tune','Nöron ayarları')+activation+
        slider('x1','Girdi x₁',-3,3,.1)+slider('x2','Girdi x₂',-3,3,.1)+
        slider('w1','Ağırlık w₁',-3,3,.1)+slider('w2','Ağırlık w₂',-3,3,.1)+
        slider('b','Bias b',-4,4,.1)
    case 'gradyan':
      return heading('tune','Eğitim ayarları')+activation+
        slider('w','Ağırlık w',-3,3,.01)+slider('eta','Öğrenme oranı η',.01,.65,.01)+
        `<div class="presets"><span>Hazır örnekler</span>${action('slow','Uygun adım')}${action('fast','Büyük adım')}${action('dead','Sıfır gradyan')}</div>
        <div class="runbar">${action('undo','Geri al')}${action('step','Bir adım at',true)}</div>`
    case 'cnn':
      return heading('tune','İşlem ayarları')+
        buttons('mode','Katman',{conv:'Conv2D',max:'Max Pool',avg:'Avg Pool'},'three')+
        (state.mode==='conv'?buttons('kernel','Filtre',{edge:'Dikey kenar',blur:'Ortalama',sharp:'Keskinlik'},'three')+
        buttons('padding','Kenar dolgusu',{0:'Yok',1:'1 piksel'}):'')+
        buttons('stride','Adım (stride)',{1:'1 piksel',2:'2 piksel'})+
        buttons('backward','Hesaplama',{false:'İleri geçiş',true:'Geri geçiş'})+
        `<div class="runbar">${action('prev','Önceki hücre')}${action('next','Sonraki hücre',true)}</div>`
    case 'padding':
      return heading('tune','Batch ayarları')+
        buttons('dynamic','Padding yöntemi',{false:'Sabit',true:'Dinamik'})+
        slider('a','A cümlesi · token',1,256,1)+slider('b','B cümlesi · token',1,256,1)+
        slider('limit','Üst sınır · max_length',1,256,1)+
        buttons('mask','Ortalama alırken maske',{true:'Açık',false:'Kapalı'})+
        `<div class="runbar">${action('long','210 ve 50')}${action('short','80 ve 50')}</div>`
  }
}

export function resetLesson(id) {
  answers.delete(id)
  states.delete(id)
  enterLesson(id)
}
export function enterLesson(id) {
  key=id
  if(!states.has(id))states.set(id,structuredClone(lessons[id].initial))
  state=states.get(id)
  const root=el('experiments')
  root.innerHTML=`<div class="lessonbar card" role="navigation" aria-label="Deney konuları">
    ${Object.entries(lessons).map(([k,t])=>`<a href="#${k}" ${key===k?'aria-current="page"':''}>${tag(t.icon)}${t.label}</a>`).join('')}</div>
    <div class="workbench"><div class="card" id="settings">${makeSettings()}</div>
    <article class="card" id="figure"></article></div>
    <section class="card" id="challenge"></section>`
  root.oninput=e=>{
    const field=e.target.dataset.slider
    if(!field)return
    state[field]=Number(e.target.value)
    if(field==='w')state.history=[]
    draw()
  }
  root.onclick=e=>{
    const btn=e.target.closest('button')
    if(!btn)return
    const {field,set,action,choice,cell}=btn.dataset
    if(choice!==undefined) {
      answers.set(key,Number(choice))
      quiz()
      el('challenge').querySelector('[data-choice="'+choice+'"]').focus({preventScroll:true})
      return
    }
    if(field) {
      const old=state[field]
      if(String(old)===set)return
      state[field]=typeof old==='boolean'?set==='true':typeof old==='number'?Number(set):set
      if(field==='act' && key==='gradyan')state.history=[]
      if(['mode','stride','padding'].includes(field)){
        const n=spatial(state).side
        state.pos=Math.floor((n*n-1)/2)
        if(field==='mode')el('settings').innerHTML=makeSettings()
      }
    }
    if(cell!==undefined)state.pos=Number(cell)
    if(action)act(action)
    draw()
    if(cell!==undefined)el('figure').querySelector('[data-cell="'+cell+'"]').focus({preventScroll:true})
    if(field==='mode')el('settings').querySelector('[data-field="mode"][aria-pressed="true"]').focus({preventScroll:true})
  }
  draw()
  quiz()
  icons(root)
}

function act(action) {
  if(['slow','fast','dead'].includes(action)) {
    Object.assign(state,{w:-.6,history:[],act:action==='dead'?'relu':'linear',eta:action==='fast'?.6:.1})
  }
  if(action==='undo' && state.history.length) state.w=state.history.pop()
  if(action==='step') {
    const g=gradient(state.w,state.act,state.eta)
    if(Math.abs(g.next)<=3 && Math.abs(g.grad)>1e-10) {
      state.history.push(state.w)
      state.w=g.next
    }
  }
  if(action==='prev')state.pos--
  if(action==='next')state.pos++
  if(action==='short'||action==='long')Object.assign(state,{a:action==='short'?80:210,b:50,limit:200})
}
function draw() {
  sync()
  el('figure').innerHTML=({noron:drawNeuron,gradyan:drawGradient,cnn:drawSpatial,padding:drawBatch})[key]()
}
function viewBox(w,h,label,content) {
  return `<svg class="labviz" role="img" aria-label="${label}" viewBox="0 0 ${w} ${h}">${content}</svg>`
}
function text(x,y,value,color='ink',size=17,weight=600) {
  return `<text x="${x}" y="${y}" fill="var(--${color})" text-anchor="middle" dominant-baseline="middle" font-size="${size}" font-weight="${weight}">${value}</text>`
}
function drawNeuron() {
  const {x1,x2,w1,w2,b,act}=state
  const {terms,z,output,slope}=neuron(state)
  const diagram=[x1,x2,b].map((v,i)=>{
    const y=48+90*i, highlight=terms[i]<0?'orange':'purple', label=['x₁','x₂','b'][i]
    return `<path d="M94 ${y}H273Q300 ${y} 337 138" stroke="var(--${highlight})" fill="none" stroke-width="${1.6+Math.min(Math.abs(terms[i]),4)*.72}"/>
      <circle cx="65" cy="${y}" r="31" fill="var(--surface)" stroke="var(--${highlight})" stroke-width="2"/>
      ${text(65,y-8,label,'muted',15)}${text(65,y+12,number(v))}
      ${text(188,y-16,i===2?'Bias':(i===0?'w₁ = ':'w₂ = ')+number(i===0?w1:w2),'muted',16,400)}
      ${text(188,y+18,number(terms[i]),'ink',17)}`
  }).join('')
  const outputLabel=act==='linear'?'Doğrusal':names[act]
  const sumChart=viewBox(702,276,'İki ağırlıklı girdinin ve bias değerinin toplamı aktivasyondan geçer.',
    diagram+`<path d="M337 138H626" stroke="var(--purple)" stroke-width="3"/>
      <circle cx="357" cy="138" r="47" fill="var(--tone)" stroke="var(--purple)" stroke-width="2"/>
      ${text(357,126,'Σ','accent',24)}${text(357,154,number(z))}
      <rect x="453" y="111" width="107" height="54" rx="14" fill="var(--surface)" stroke="var(--purple)" stroke-width="2"/>
      ${text(507,139,outputLabel,'accent',17)}
      <circle cx="640" cy="138" r="45" fill="var(--violet)"/>
      <text x="640" y="145" text-anchor="middle" fill="#fff" font-weight="700" font-size="19">${number(output)}</text>
      ${text(357,68,'Toplam z','muted',16,400)}${text(640,68,'Çıktı','muted',16,400)}`)
  const info=act==='relu'?(z>0?'Pozitif toplam aynen geçiyor. Bias’ı azaltarak çıkışın ne zaman sıfırlandığını bul.':z===0?'ReLU sıfırda türevlenemez. Bu deneyde geri yayılım için sıfır seçilir.':'Toplam negatif olduğu için ReLU çıkışı ve gradyanı sıfır. Bias’ı artırıp z değerini pozitif yap.'):
    act==='linear'?'Doğrusal aktivasyon çıktıyı aynen geçirir. Toplamdaki küçük bir değişim, çıktıya aynı miktarda yansır.':
    'Toplamın mutlak değeri büyüdükçe eğri yataylaşır. Türev küçüldüğünde geriye daha az gradyan iletilir.'
  return heading('neuron','İleri geçiş')+sumChart+
    `<div class="calc">z = w₁x₁ + w₂x₂ + b = ${number(terms[0])} ${signed(terms[1])} ${signed(b)} = <b>${number(z)}</b></div>
    <div class="readings">${stat('Toplam z',number(z))}${stat('Çıktı f(z)',number(output))}${stat(act==='relu'&&z===0?'Seçilen gradyan':'Türev f′(z)',number(slope))}</div>`+
    block('Çıktıyı ne belirledi?',info)
}

function lossChart(g) {
  const {w,act,eta,history}=state
  const span=history.reduce((m,v)=>Math.max(m,Math.abs(v)*1.08),Math.max(1.75,Math.abs(w)*1.15,Math.abs(g.next)*1.1))
  const at=value=>gradient(value,act,eta).loss
  const top=Math.max(at(-span),at(span),at(0))*1.08
  const X=v=>58+305*(1+v/span)
  const Y=v=>226-195*v/top
  const points=Array.from({length:181},(_,i)=>i*span/90-span)
  const line=points.map((v,i)=>(i?'L':'M')+X(v)+' '+Y(at(v))).join(' ')
  const grid=Array.from({length:5},(_,j)=>{
    const y=Y(top*j/4),x=X(span*(j-2)/2)
    return `<path d="M58 ${y}H668 M${x} 31V226" stroke="var(--grid)" />
      ${text(26,y,number(top*j/4,2),'muted',14,400)}
      ${text(x,247,number(span*(j-2)/2,2),'muted',14,400)}`
  }).join('')
  const old=history.slice(-10).map(h=>`<circle cx="${X(h)}" cy="${Y(at(h))}" r="4.5" fill="var(--dim)"/>`).join('')
  const x=X(w),y=Y(g.loss),nx=X(g.next),ny=Y(g.nextLoss)
  return viewBox(702,264,'Kayıp fonksiyonu, son adımlar ve bir sonraki ağırlık',
    `<defs><clipPath id="clipplot"><rect x="58" y="20" width="610" height="206"/></clipPath></defs>
    ${grid}${text(77,15,'L(w)','muted',16)}${text(690,225,'w','muted',16)}
    <path d="M58 226H668M363 31V226" stroke="var(--axis)" stroke-width="1.4"/>
    <path d="${line}V226H58Z" fill="var(--purple)" opacity=".07"/>
    <path d="${line}" fill="none" stroke="var(--purple)" stroke-width="3.3"/>
    <path clip-path="url(#clipplot)" d="M${X(-span)} ${Y(g.loss+g.grad*(-span-w))} L${X(span)} ${Y(g.loss+g.grad*(span-w))}" stroke="var(--muted)" stroke-width="1.7" stroke-dasharray="6 5"/>
    <path d="M${x} ${y}V226M${nx} ${ny}V226" stroke="var(--muted)" stroke-width="1.3" stroke-dasharray="4 5"/>
    ${old}<circle cx="${x}" cy="${y}" r="7.8" fill="var(--purple)" stroke="var(--surface)" stroke-width="2"/>
    <circle cx="${nx}" cy="${ny}" r="10" fill="none" stroke="var(--orange)" stroke-width="3.4"/>`)
}
function drawGradient() {
  const {w,act,eta,history}=state
  const g=gradient(w,act,eta)
  const stopped=Math.abs(g.grad)<1e-10, beyond=Math.abs(g.next)>3
  el('undo').disabled=!history.length
  el('step').disabled=stopped||beyond
  const reason=act==='relu' && w===0?'ReLU sıfır noktasında türevlenemez. Bu örnekte geri yayılım için 0 seçildi. Ağırlığı artırarak devam edebilirsin.':beyond?'Sonraki ağırlık [−3, 3] aralığını aşar. Öğrenme oranını azalt veya bir adım geri al.':
    stopped?(g.loss<1e-8?'Hedefe ulaştın. Gradyan artık sıfıra çok yakın.':'ReLU bu girdide sıfır gradyan iletiyor. Ağırlığı elle pozitif yaparak tekrar dene.'):
    Math.abs(g.loss-g.nextLoss)<1e-10?'Kayıp aynı kalıyor. Daha küçük bir öğrenme oranı dene.':
    g.nextLoss>g.loss?'Adım çok büyük. Güncelleme kaybı artırıyor. Öğrenme oranını küçültüp farkı izle.':
    'Sonraki adım kaybı azaltıyor. Kesikli eğik çizginin eğimi, mevcut ağırlıktaki kayıp gradyanıdır.'
  return `<div class="sectionhead">${heading('gradient','Kayıp eğrisi')}
    <div class="key"><span><b class="dot"></b>Şimdi</span><span><b class="dot orange"></b>Sonraki adım</span></div></div>
    <p class="guide">x = 2 &nbsp;·&nbsp; b = 0 &nbsp;·&nbsp; Hedef y = 1 &nbsp;·&nbsp; ŷ = f(2w) &nbsp;·&nbsp; L = (ŷ − y)² / 2</p>
    ${lossChart(g)}
    <div class="calc">∂L/∂w = (ŷ − y) × f′(z) × x = ${number(g.residual)} × ${number(g.slope)} × 2 ≈ <b>${number(g.grad,4)}</b>
    <br>w′ = w − η × ∂L/∂w = ${number(w,4)} − ${number(eta)} × (${number(g.grad,4)}) ≈ <b>${number(g.next,4)}</b></div>
    <div class="readings">${stat('Adım',history.length)}${stat('Tahmin ŷ',number(g.prediction,4))}${stat('Kayıp',number(g.loss,5))}${stat('Sonraki kayıp',number(g.nextLoss,5))}</div>
    ${block('Güncellemenin etkisi',reason)}`
}
function matrix(side,body) {
  return `<div class="matrix" style="--side:${side}">${body}</div>`
}
function tile(v,scale,extra='',hint='') {
  const color=v<0?'orange':'purple'
  return `<span class="tile ${extra}" title="${hint}" style="--shade:var(--${color});--strength:${.05+Math.abs(v)/scale*.31}">${number(v,2)}</span>`
}
function drawSpatial() {
  const {mode,stride,pos,backward,kernel}=state
  const {pixels,size,side,k,p,cells}=spatial(state)
  const active=cells[pos]
  const conv=mode==='conv'
  el('prev').disabled=pos===0
  el('next').disabled=pos===cells.length-1
  const maxWeight=Math.max(1,...active.weights.map(Math.abs))
  const inputs=pixels.map((value,i)=>{
    const j=active.ids.indexOf(i)
    const row=Math.floor(i/size),col=i%size
    const pad=row<p||col<p||row>=size-p||col>=size-p
    const c=j<0?'':('picked '+(j%k===0?'west ':'')+(j%k===k-1?'east ':'')+(j<k?'north ':'')+(j>=k*k-k?'south ':''))
    if(backward && pad)return '<span class="tile empty '+c+'">·</span>'
    return tile(backward?(j<0?0:active.weights[j]):value,backward?maxWeight:9,c+(pad?' empty':''),pad?'Sıfır dolgusu':'Satır '+(row-p+1)+', sütun '+(col-p+1))
  }).join('')
  const maxOut=Math.max(1,...cells.map(c=>Math.abs(c.value)))
  const outputs=cells.map(({value},i)=>{
    const v=backward?Number(i===pos):value
    const color=v<0?'orange':'purple'
    return `<button class="tile" style="--shade:var(--${color});--strength:${.05+.26*Math.abs(v)/(backward?1:maxOut)}" data-cell="${i}" aria-pressed="${pos===i}" aria-label="Satır ${Math.floor(i/side)+1}, sütun ${i%side+1}, değer ${number(v)}">${number(v,2)}</button>`
  }).join('')
  const middle=active.weights.map(v=>kernel==='blur' && conv?'<span class="tile">1/9</span>':tile(v,maxWeight)).join('')
  const how=conv?'Filtre döndürülmeden uygulanır. Giriş penceresi ve filtre eleman eleman çarpılıp toplanır. Bias sıfırdır.':
    mode==='max'?'Her pencereden yalnızca en büyük değer geçer. Eşit en büyük değerler varsa ilkini seçiyoruz.':
    'Penceredeki dört değer eşit ağırlıkla ortalamaya katılır.'
  const backText=conv?'Girişe giden gradyan, seçilen çıkışın gradyanı ile filtre katsayılarının çarpımıdır. Dolgu hücreleri giriş tensörüne ait değildir.':
    mode==='max'?'Gradyanın tamamı en büyük değeri seçilen hücreye gider. Diğer hücrelere sıfır düşer.':
    'Dört girişin her birine 1 / 4 gradyan gider. Paylar giriş değerlerinden bağımsızdır.'
  const fwd=conv?(kernel==='blur'?'('+active.window.join(' + ')+') / 9':active.window.map((v,j)=>v+'×('+active.weights[j]+')').join(' + ')):
    mode==='max'?'max('+active.window.join(', ')+')':'('+active.window.join(' + ')+') / 4'
  const middleTitle=conv?'Filtre':mode==='max'?'Seçim maskesi':'Paylar'
  return `<div class="sectionhead">${heading('cnn',backward?'Gradyan dağılımı':'Özellik haritası')}<span class="caption">${Math.floor(pos/side)+1}. satır · ${pos%side+1}. sütun</span></div>
    <p class="guide">${backward?'Seçilen çıkışa 1, diğerlerine 0 gradyan veriyoruz.':'Çıktıdan başka bir hücre seçerek mor pencereyi hareket ettir.'}</p>
    <div class="matrices">
      <div><h3>${backward?'Giriş gradyanı':'Giriş'} <small>5 × 5</small></h3>${matrix(size,inputs)}</div>
      <div><h3>${middleTitle} <small>${k} × ${k}</small></h3>${matrix(k,middle)}</div>
      <div><h3>${backward?'Çıkış gradyanı':'Çıktı'} <small>${side} × ${side}</small></h3>${matrix(side,outputs)}</div>
    </div>
    <div class="calc">${backward?'Seçilen pencere = ['+active.window.join(', ')+']<br>Penceredeki gradyan = 1 × '+(conv?'filtre':mode==='max'?'seçim maskesi':'paylar'):'Çıktı = '+fwd+' ≈ <b>'+number(active.value)+'</b>'}</div>
    <p class="guide">Çıkış kenarı = ⌊(5 + 2 × ${p} − ${k}) / ${stride}⌋ + 1 = <b>${side}</b></p>
    ${block(backward?'Tek hücreden geriye':conv?'Conv2D işlemi':'Havuzlama',backward?backText+' Birden çok çıkıştan gelen katkılar örtüşürse toplanır.':how)}`
}
function drawBatch() {
  const {length,rows,totalPad}=batch(state)
  const {mask,limit,dynamic}=state
  const full=Math.max(length,state.a,state.b)
  const unit=Math.ceil(full/60)
  const stripes=rows.map(({original,kept,pad,cut},i)=>{
    const width=100/full
    const label=i?'B':'A'
    return `<div class="stripe"><div><b>${label} · ${original} token</b><span>${kept} gerçek · ${pad} PAD · ${cut} kesilen</span></div>
      <div class="strip" role="img" aria-label="${label} cümlesinde ${kept} gerçek, ${pad} dolgu ve ${cut} kesilen token">
      <div class="token" style="width:${width*kept}%"></div><div class="pad" style="width:${width*pad}%"></div>
      <div class="cut" style="width:${width*cut}%"></div>
      <div class="ruler" style="--unit:${width*unit}%"></div><i style="left:min(calc(100% - 2px),${length*width}%)"></i></div>
      <small>Maske &nbsp; ${kept} tane 1${pad?' · '+pad+' tane 0':''}</small></div>`
  }).join('')
  const b=rows[1]
  const short=Math.min(state.limit,Math.max(state.a,state.b))
  const saving=(limit-short)*2
  const mean=mask?2:b.unmaskedMean
  const explain=short===limit?'En uzun cümle üst sınıra ulaştığı için iki yöntem aynı şekli üretir. 80 ve 50 örneğini açıp yöntemleri karşılaştır.':
   'Sabit padding ile uzunluk '+limit+', dinamik padding ile '+short+' olur. Dinamik yöntemde bu batch için '+saving+' daha az PAD kullanılır.'
  return `<div class="sectionhead">${heading('tokens','Batch tensörü')}<b class="tensor">[2, ${length}]</b></div>
    <p class="guide">${dynamic?'Uzunluk = min(üst sınır, batch içindeki en uzun cümle)':'Uzunluk = üst sınır'} = <b>${length}</b>. Kesme ve dolgu sağdan uygulanır.</p>
    <div class="tokenkey"><span><i class="token"></i>Gerçek token</span><span><i class="pad"></i>PAD</span><span><i class="cut"></i>Kesilen</span></div>
    ${stripes}
    <p class="strip-note">Her tam aralık ${unit} token gösterir. Siyah çizgi tensörün sonunu işaretler.</p>
    <div class="readings">${stat('Toplam PAD',totalPad)}${stat('Kesilen token',rows[0].cut+b.cut)}${stat('B ortalaması',number(mean,4))}</div>
    <div class="calc">B ortalaması = (${b.kept} × 2) / ${mask?b.kept:length} ≈ <b>${number(mean,4)}</b></div>
    <p class="guide">Örnekte gerçek token’ın tek özellik değeri 2, PAD değeri 0. ${mask?'Maskeli ortalama, toplamı gerçek token sayısına böler.':'Maskesiz ortalama PAD konumlarını da sayar.'} Kesilen token’lar tensöre girmez.</p>
    ${block('Neden iki farklı uzunluk?',explain)}`
}
