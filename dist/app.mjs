import { lessons, enterLesson, resetLesson, discover, lessonHelp } from './experiments.mjs'
import {percent,fmt,phi,network,metrics,collapse,analyze,names,datasets,LAST,STEP} from './math.mjs'
import {bind,clean,focusPoint,plotHTML,plotSetup,redraw} from './plots.mjs'
import {icons,svg,curveIcon} from './icons.mjs'
const $=id=>document.getElementById(id)
const opts={kind:'moons',act:'relu',depth:3,epoch:LAST,boundary:true}
const defaults={...opts}
const headings={
  lab:['Aktivasyon Laboratuvarı','Bir MLP’nin veriyi katman katman nasıl dönüştürdüğünü keşfet.'],
  linear:['Doğrusal katmanlar','Aktivasyon eklemeden derinliği artır. Ağın tek bir afin dönüşüme nasıl indirgendiğini gör.'],
  pca:['PCA rehberi','Aynı örneğin farklı grafiklerde neden farklı koordinatları olduğunu incele.']
}
const texts={
  relu:['Negatif değerleri sıfırlar, pozitif değerleri korur. Bu kırılma, ağın parçalı doğrusal sınırlar öğrenmesini sağlar.','f(x) = max(0, x)'],
  tanh:['Girdileri −1 ile 1 arasına sıkıştırır. Sıfıra yakın farkları korur, uçlardaki farkları küçültür.','f(x) = tanh(x)'],
  sigmoid:['Girdileri 0 ile 1 arasına sıkıştırır. Mutlak değeri büyük girdilerde eğri yataylaşır.','f(x) = 1 / (1 + e⁻ˣ)'],
  linear:['Gelen değeri aynen aktarır. Ağırlık ve bias içeren tüm katmanlar tek bir afin dönüşümde birleşir.','f(x) = x']
}
const cache=new Map()
let all,points,page='lab',running=false,timer,selected=null,current,serial=0,cmpSerial=0,pcaIndex=3,pcaSample=7,flipped=true,proofSample=7
const measure=v=>v===0?'0':v<.0001?'< 0,0001':fmt(v,v<.01?4:3)
function readModel(key){
  if(!cache.has(key))cache.set(key,fetch('./models/'+key+'.bin').then(r=>{
    if(!r.ok)throw Error()
    return r.arrayBuffer()
  }).then(buf=>new Float32Array(buf)).catch(e=>{cache.delete(key);throw e}))
  return cache.get(key)
}
async function getModel({kind,act,depth,epoch}){
  return network(await readModel([kind,act,depth].join('-')),act,depth,epoch)
}
function mini(){
  let body=''
  for(let c=0;c<2;c++){
    const colors=['var(--purple)','var(--orange)']
    for(let i=0;i<12;i++){
      let x,y,t=i/11*Math.PI
      if(opts.kind==='moons'){x=13+12*c+10*Math.cos(t);y=14-3*c-9*Math.sin(t)*(1-2*c)}
      if(opts.kind==='rings'){x=19+Math.cos(2*t)*(11-6*c);y=13+Math.sin(2*t)*(11-6*c)}
      if(opts.kind==='xor'){x=5+18*(i%2)+i%3*3;y=4+(c+i%2)%2*12+Math.floor(i/6)*4}
      if(opts.kind==='line'){x=4+14*c+i%4*4+Math.floor(i/4)*2;y=6+Math.floor(i/4)*7-2*c}
      body+=`<circle cx="${x}" cy="${y}" r="1.55" fill="${colors[c]}"/>`
    }
  }
  $('mini').innerHTML=body
}
function controls(){
  $('activationField').hidden=page==='linear'
  $('dataset').value=opts.kind
  $('depth').value=opts.depth
  $('minus').disabled=opts.depth<=1
  $('plus').disabled=opts.depth>=5
  $('boundary').checked=opts.boundary
  $('epoch').value=opts.epoch
  $('epochNow').textContent=opts.epoch
  $('epoch').style.setProperty('--progress',opts.epoch/LAST*100+'%')
  for(const btn of $('activations').children)btn.setAttribute('aria-pressed',btn.dataset.act===opts.act)
  mini()
}
function startStop(next){
  running=next
  clearInterval(timer)
  $('play').innerHTML=`<i data-i="${next?'pause':'play'}">${svg(next?'pause':'play')}</i>`
  $('play').title=next?'Duraklat':'Eğitimi oynat'
  $('play').setAttribute('aria-label',$('play').title)
  if(next){
    if(opts.epoch===LAST){opts.epoch=0;render()}
    timer=setInterval(()=>{
      opts.epoch=Math.min(opts.epoch+STEP,LAST)
      render()
      if(opts.epoch>=LAST)startStop(false)
    },210)
  }
}
async function render(){
  if(Object.hasOwn(lessons,page))return
  const id=++serial
  $('compare').disabled=true
  controls()
  if(!all)return
  const config={...opts,act:page==='linear'?'linear':opts.act}
  const data=all[config.kind]
  $('error').hidden=true
  try{
    const model=await getModel(config)
    if(id!==serial)return
    points=data
    current=analyze(points,model)
    $('compare').disabled=false
    if(page==='lab')lab()
    if(page==='linear')linearPage()
    if(page==='pca')pcaPage()
    icons()
    clean()
  }catch(e){
    if(id!==serial)return
    startStop(false)
    showError(e)
  }
}
function showError(e){
  console.error(e)
  $('error').hidden=false
  $('error').innerHTML='Deney yüklenemedi. <button class="accent" id="again">Tekrar dene</button>'
  $('again').onclick=()=>location.reload()
}
function lab(){
  const plots=$('plots'),n=current.views.length
  if(plots.dataset.count!==String(n)){
    plots.dataset.count=n
    plots.style.setProperty('--count',n)
    plots.innerHTML=current.views.map((v,i)=>plotHTML(v,true,i<n-1)).join('')
  }
  current.views.forEach((view,i)=>{
    const el=plots.children[i]
    if(i)el.querySelector('.plotfoot b').textContent=percent(view.proj.ratio)
    el.querySelector('.plotfoot span').textContent=i?'Açıklanan varyans':opts.boundary?'Model sınırı':'Giriş verisi'
    bind(el.querySelector('canvas'),view,opts.boundary)
  })
  $('acc').textContent=percent(current.acc)
  $('loss').textContent=measure(current.loss)
  $('acc').parentElement.title=current.correct+' / '+points.length+' doğru (eğitim verisi)'
  $('functionTitle').textContent=opts.act==='linear'?'Doğrusal aktivasyon':names[opts.act]+' fonksiyonu'
  $('functionText').textContent=texts[opts.act][0]
  $('formula').textContent=texts[opts.act][1]
  $('curve').innerHTML=curve(opts.act)
  $('insight').innerHTML=opts.act==='linear'?'Katmanlar noktaları döndürebilir, uzatabilir veya öteleyebilir. Girişteki karar sınırı yine bir doğrudur. <a href="#linear" class="accent">Tek katman eşdeğerini gör.</a>':
    'Girişteki çizgi ağın karar sınırıdır. PCA, her katmandaki 12 özelliği iki boyuta indirir. Kesikli çizgiler bu düzlemlere ayrı ayrı uydurulan doğrulardır. Bir noktaya tıklayıp onu tüm katmanlarda izle.'
  if(!opts.boundary)$('insight').textContent='Bir noktayı seç ve her katmanda hangi örneklerle komşu olduğuna bak. PCA, 12 özelliği iki boyuta indirir. Karar sınırını açarak sınıfların ne kadar ayrıldığını incele.'
  sample()
}
function curve(k){
  const sig=k==='sigmoid',span=['linear','relu'].includes(k)?3:5
  const y0=sig?117:73,ys=sig?92:span===3?20:51
  const xs=95/span
  let d='',grid=''
  for(let i=-100;i<=100;i++){
    const x=i*span/100
    d+=(i===-100?'M':'L')+(112+x*xs).toFixed(1)+' '+(y0-ys*phi[k](x)).toFixed(1)+' '
  }
  for(let i=17;i<=207;i+=23.75)grid+='M'+i+' 9v127 '
  for(let i=13;i<=133;i+=20)grid+='M13 '+i+'h198 '
  return `<svg viewBox="0 0 224 148" aria-label="${names[k]} eğrisi" role="img">
  <path d="${grid}" stroke="var(--grid)"/>
  <path d="M9 ${y0}h206m-5 -4 5 4-5 4M112 139V6m-4 5 4-5 4 5" stroke="var(--muted)" stroke-width="1.2" fill="none"/>
  <path d="${d}" stroke="var(--purple)" stroke-width="3.5" stroke-linecap="round" fill="none"/>
  <g fill="var(--muted)" font-size="13"><text x="205" y="${y0+18}">x</text><text x="82" y="14">f(x)</text><text x="98" y="${y0+17}">0</text></g></svg>`
}
function sample(){
  const box=$('sample')
  box.hidden=selected===null
  if(box.hidden)return
  const l=points[selected][2],s=current.logits[selected]
  box.innerHTML=`<div class="samplehead"><h2><b class="dot ${l?'orange':''}"></b>Örnek ${selected+1} · Sınıf ${l}</h2><button class="icon" id="clear" aria-label="Seçimi kaldır"><i data-i="close"></i></button></div>
  <div class="coordinate">${current.views.map(v=>`<div><small>${v.title} · ${v.index?'PC1, PC2':'x₁, x₂'}</small><b>${fmt(v.points[selected][0])} &nbsp;·&nbsp; ${fmt(v.points[selected][1])}</b></div>`).join('')}<div><small>Model tahmini</small><b>Sınıf ${Number(s>=0)} · ${percent(phi.sigmoid(Math.abs(s)))}</b></div></div>
  <p>PCA her katmanda farklı eksenler seçebilir. Koordinatları çıkararak örneğin ne kadar yer değiştirdiğini ölçemezsin.</p>`
  $('clear').onclick=()=>choose(null)
  icons(box)
}
function choose(id){
  if(id===null && page!=='lab')id=page==='linear'?proofSample:pcaSample
  selected=id
  focusPoint(id)
  if(page==='lab')sample()
  if(page==='pca'&&id!==null){pcaSample=id;updatePcaNumbers()}
  if(page==='linear'&&id!==null){proofSample=id;updateProof()}
  if($('detailReadout'))updateReadout()
}
function change(updates){
  startStop(false)
  if(updates.kind&&updates.kind!==opts.kind){
    selected=null
    pcaSample=proofSample=7
    focusPoint(null)
  }
  Object.assign(opts,updates)
  pcaIndex=Math.min(pcaIndex,opts.depth)
  render()
}
function pageChange(){
  const key=location.hash.slice(1)
  const lesson=Object.hasOwn(lessons,key)
  page=lesson||Object.hasOwn(headings,key)?key:'lab'
  serial++
  $('controls').hidden=lesson
  $('compare').hidden=lesson
  $('experiments').hidden=!lesson
  document.body.dataset.page=page
  $('dialog').close()
  startStop(false)
  document.querySelectorAll('nav a').forEach(el=>{
    if(el.hash==='#'+page||(lesson && el.id==='moreLabs'))el.setAttribute('aria-current','page')
    else el.removeAttribute('aria-current')
  })
  for(const id of Object.keys(headings)){
    $(id).hidden=page!==id
    if(id!==page && id!=='lab')$(id).innerHTML=''
  }
  if(page!=='lab'){$('plots').innerHTML='';$('plots').removeAttribute('data-count')}
  if(lesson){
    const topic=lessons[key]
    $('heading').textContent=topic.heading
    $('subtitle').textContent=topic.subtitle
    document.title=topic.heading+' · KatmanLab'
    clean()
    enterLesson(key)
    window.scrollTo(0,0)
    return
  }
  $('experiments').replaceChildren()
  document.title=headings[page][0]+' · KatmanLab'
  $('heading').textContent=headings[page][0]
  $('subtitle').textContent=headings[page][1]
  if(selected!==null)pcaSample=proofSample=selected
  focusPoint(page==='lab'?selected:page==='linear'?proofSample:pcaSample)
  render()
  window.scrollTo(0,0)
}
function theme(dark){
  document.documentElement.dataset.theme=dark?'dark':'light'
  $('theme').innerHTML=svg(dark?'sun':'moon')
  $('theme').title=dark?'Açık temaya geç':'Koyu temaya geç'
  $('theme').setAttribute('aria-label',$('theme').title)
  redraw()
}
function init(){
  $('activations').innerHTML=Object.entries(names).map(([k,label])=>`<button class="act" data-act="${k}">${curveIcon(k)}${label}</button>`).join('')
  discover()
  icons()
  plotSetup(choose)
  theme(false)
  $('theme').onclick=()=>theme(document.documentElement.dataset.theme!=='dark')
  $('dataset').onchange=e=>change({kind:e.target.value})
  $('plus').onclick=()=>change({depth:Math.min(5,opts.depth+1)})
  $('minus').onclick=()=>change({depth:Math.max(1,opts.depth-1)})
  $('activations').onclick=e=>{
    const el=e.target.closest('button')
    if(el)change({act:el.dataset.act})
  }
  $('epoch').oninput=e=>change({epoch:+e.target.value})
  $('boundary').onchange=e=>change({boundary:e.target.checked})
  $('play').onclick=()=>startStop(!running)
  $('reset').onclick=()=>{
    if(Object.hasOwn(lessons,page))return resetLesson(page)
    pcaIndex=3;pcaSample=proofSample=7;flipped=true;selected=null
    Object.assign(opts,defaults)
    pageChange()
  }
  $('compare').onclick=compare
  $('help').onclick=()=>Object.hasOwn(lessons,page)?modal(lessons[page].heading,lessonHelp(page)):help('intro')
  $('close').onclick=()=>$('dialog').close()
  $('dialog').addEventListener('click',e=>{
    if(e.target===$('dialog')){
      const r=e.target.getBoundingClientRect()
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close()
    }
  })
  $('dialog').onclose=()=>{
    cmpSerial++
    $('body').innerHTML=''
    document.body.append($('tip'))
    clean()
  }
  document.addEventListener('click',e=>{
    const button=e.target.closest('[data-expand],[data-help]')
    if(!button)return
    if(button.dataset.help) help(button.dataset.help)
    else expand(+button.dataset.expand)
  })
  window.addEventListener('hashchange',pageChange)
  pageChange()
  fetch('./models/points.json').then(r=>r.json()).then(data=>{all=data;render()}).catch(showError)
}
const helpText={
 intro:['Kullanım rehberi',[
 ['Bir deney kur','Veri setini, aktivasyonu ve 1–5 gizli katmanı seç. Her gizli katmanda 12 nöron var. Ayarları değiştirince aynı veri üzerinde ayrı eğitilmiş bir ağ açılır.'],
 ['Eğitimi izle','Oynat düğmesiyle 0–200 arasındaki kayıtları izle veya epoch çubuğunu sürükle. Her adım, aynı 240 örneğin 5 kez daha işlenmesine karşılık gelir.'],
 ['Bir noktayı takip et','Üzerine gelerek noktayı tüm grafiklerde bul. Tıklayarak sabitle. Klavyede grafiğe odaklanıp yön tuşlarıyla örnek seçebilirsin. Bir grafiği büyütmek için köşesindeki simgeyi kullan.'],
 ['Deneyler','Tek nöron, geri yayılım, evrişim ve padding deneylerini menüden aç. Her deneyin sonunda kendini sınayabilirsin.'],
 ['Karşılaştır','Aynı veride iki aktivasyonu yan yana incele. Doğrusal katmanlar bölümünde eşdeğer tek katmanı, PCA rehberinde eksen işaretinin etkisini dene.']
 ]],
 boundary:['Karar sınırları',[
 ['Giriş · Modelin gerçek kararı','Düz veya kıvrımlı kesintisiz çizgi, ağın çıkış skorunun sıfır olduğu yeri gösterir. Mor bölgede ağ sınıf 0, turuncuda sınıf 1 tahmin eder. Noktanın kendi rengi gerçek etikettir.'],
 ['Gizli katman · İki boyutta ayırma','Kesikli çizgi, o katmanın ilk iki ana bileşeniyle ayrıca eğitilmiş bir lojistik regresyonun sınırıdır. Bu yardımcı sınıflandırıcı ağın parçası değildir.'],
 ['Neden farklı görünebilir?','PCA, 12 özelliği iki eksene indirirken sınıf ayrımı için gerekli bilgiyi kaybedebilir. Tam ağın başarısını giriş grafiği ve eğitim doğruluğuyla değerlendir.']
 ]],
 metrics:['Eğitim ölçümleri',[
 ['Doğruluk','Ağın doğru sınıflandırdığı eğitim örneklerinin oranı. Skor sıfır veya üzerindeyse model sınıf 1 tahmin eder.'],
 ['Kayıp','240 örnekteki ortalama ikili çapraz entropi. Model doğru sınıfa yüksek olasılık verdikçe kayıp küçülür. Çok küçük değerler yuvarlanır.'],
 ['Tekrarlanabilir deney','Veri tohumu 42, ağırlık tohumu 37. Tüm ağlar tam veriyle Adam kullanılarak 200 epoch eğitildi. Çubukta 5 epoch aralıklı ağırlık kayıtları var. Bu ölçümler eğitim verisine aittir. Yeni verideki başarıyı ölçmez.']
 ]]
}
function modal(title,content,wide=false){
  startStop(false)
  $('dialogTitle').textContent=title
  $('dialog').className=wide?'wide':''
  $('body').innerHTML=content
  $('dialog').append($('tip'))
  icons($('dialog'))
  if(!$('dialog').open)$('dialog').showModal()
  $('dialog').scrollTop=0
}
function help(k){
  const [title,rows]=helpText[k]
  modal(title,rows.map(([a,b])=>`<div class="explain"><h3>${a}</h3><p>${b}</p></div>`).join(''))
}
let detail=0
function updateReadout(){
  const v=current.views[detail]
  if(selected===null){$('detailReadout').textContent=v.index?'12 nöronun çıkışını ve PCA koordinatlarını görmek için bir nokta seç.':'Koordinatları görmek için bir nokta seç.';return}
  const [x,y,l]=v.points[selected]
  $('detailReadout').textContent=`Örnek ${selected+1} · Sınıf ${l}  |  ${v.index?'PC1':'x₁'} = ${fmt(x,3)}  ·  ${v.index?'PC2':'x₂'} = ${fmt(y,3)}`
  if(v.index){
    const features=current.hidden[detail-1][selected]
    $('detailReadout').innerHTML+='<span class="neurons">'+features.map((value,j)=>`<span><small>Nöron ${j+1}</small><b>${fmt(value,3)}</b></span>`).join('')+'</span>'
  }
}
function expand(i){
  if(!current)return
  detail=i
  const v=current.views[i]
  modal(v.title+(i?' · PCA':' · Giriş uzayı'),`<div class="detail"><canvas tabindex="0" aria-label="Büyütülmüş grafik"></canvas></div>
    <div class="comparehead"><strong>${i?'2B sınıflandırıcı':'Model'} · ${percent(v.acc)} doğru</strong>
    <label class="toggle"><input type="checkbox" role="switch" id="largeBoundary" ${opts.boundary?'checked':''}><i></i>Karar sınırı</label></div>
    <p id="detailReadout"></p>
    <p>${i?`İlk iki bileşenin açıkladığı varyans ${percent(v.proj.ratio)}. Kesikli çizgi, bu iki bileşene uydurulmuş yardımcı sınıflandırıcının sınırıdır.`:'Kesintisiz çizgi modelin karar sınırıdır. Zemin tahmini, noktalar gerçek sınıfları gösterir.'}</p>`,true)
  const redrawLarge=()=>bind($('body').querySelector('canvas'),v,$('largeBoundary').checked)
  $('largeBoundary').onchange=redrawLarge
  redrawLarge()
  updateReadout()
}
function compare(){
  if(!current)return
  const act=page==='linear'?'linear':opts.act
  modal('Aktivasyonları karşılaştır',`<div class="comparehead"><span>${datasets[opts.kind]} · ${opts.depth} gizli katman · Epoch ${opts.epoch}</span></div>
    <div class="duo comparison">${[act==='linear'?act:'linear',act==='linear'?'relu':act].map((initial,i)=>
      `<div><div class="choice"><select id="compare${i}" aria-label="${i?'Sağ':'Sol'} aktivasyon">${Object.entries(names).map(([k,n])=>`<option value="${k}" ${k===initial?'selected':''}>${n}</option>`).join('')}</select><i data-i="down"></i></div>
      <canvas tabindex="0" aria-label="${i?'Sağ':'Sol'} ağın karar sınırı"></canvas><div class="result" aria-live="polite"></div></div>`).join('')}</div>
    <p>Her iki grafik aynı 240 eğitim örneğini giriş uzayında gösteriyor. Ağlar ayrı ayrı eğitildi. Yanlış sınıflandırılan noktaların rengi zeminden farklıdır.</p>`,true)
  $('compare0').onchange=$('compare1').onchange=loadComparison
  loadComparison()
}
async function loadComparison(){
  const id=++cmpSerial
  const controls=[$('compare0'),$('compare1')]
  const boxes=Array.from($('body').querySelectorAll('.result'))
  boxes.forEach(el=>el.textContent='Hesaplanıyor…')
  try{
    const models=await Promise.all(controls.map(el=>getModel({...opts,act:el.value})))
    if(id!==cmpSerial||!$('dialog').open)return
    models.forEach((model,i)=>{
      const m=metrics(points,model)
      const box=boxes[i]
      box.innerHTML=`<b>${percent(m.acc)} doğru</b><span>${points.length-m.correct} hata</span>`
      bind(box.previousElementSibling,{points,score:model.score,index:0})
    })
  }catch(e){
    if(id===cmpSerial)boxes.forEach(box=>box.textContent='Model yüklenemedi. Tekrar seç.')
  }
}
function linearPage(){
  const m=current.model,flat=collapse(m)
  const err=Math.max(...points.map(([x,y])=>Math.abs(m.score(x,y)-flat.score(x,y))))
  const plus=n=>n<0?' − ':' + '
  const formula=`s = ${fmt(flat.cx,4)} x₁${plus(flat.cy)}${fmt(Math.abs(flat.cy),4)} x₂${plus(flat.offset)}${fmt(Math.abs(flat.offset),4)}`
  $('linear').innerHTML=`<article class="card study">
    <div class="sectionhead"><h2><i data-i="layers"></i>${opts.depth} gizli katman, tek bir karar sınırı</h2><span class="caption">${datasets[opts.kind]} · Epoch ${opts.epoch}</span></div>
    <div class="duo proof">
      <div><h3>Doğrusal ağ</h3><p>${[2,...Array(opts.depth).fill(12),1].join(' → ')}</p><canvas tabindex="0" aria-label="Doğrusal ağ grafiği"></canvas></div>
      <div><h3>Birleştirilmiş tek katman</h3><p>${formula}</p><canvas tabindex="0" aria-label="Tek katman grafiği"></canvas></div>
    </div>
    <div id="proofnumbers" class="coordinate"></div>
    <p>240 örnekte en büyük skor farkı <b>${err===0?'0':err.toExponential(2).replace('.',',')}</b>. Denklemi ekranda yuvarladık. Hesaplamalarda tam katsayıları kullandık.</p>
  </article>
  <div class="bottom lesson">
    <article class="card"><h2><i data-i="fn"></i>Katmanlar neden birleşir?</h2>
    <p>Aktivasyon yoksa her katman bir matris ile çarpıp bias ekler. İkinci katmanda ilkini yerine yaz.</p>
    <code>h₁ = W₁x + b₁<br>h₂ = W₂(W₁x + b₁) + b₂<br>h₂ = (W₂W₁)x + (W₂b₁ + b₂)</code>
    <p>Aynı adımı sonuna kadar tekrarla. Tek skor <b>W x + b</b> kalır. İki girişte bu skorun sıfır olduğu yer bir doğrudur. Ağırlıklar sıfırsa skor sabittir.</p></article>
    <article class="card"><h2><i data-i="bulb"></i>XOR neden ayrılamaz?</h2><p>Sınıf 0 için (1, 1) ve (−1, −1), sınıf 1 için (1, −1) ve (−1, 1) noktalarını al. İki çiftin de orta noktası (0, 0).</p>
    <p>Afin bir fonksiyon orta noktada iki skorun ortalamasını verir. Kusursuz ayrım için merkezdeki aynı skor hem negatif hem de sıfır veya pozitif olmalıydı. Bu imkânsızdır.</p>
    <button id="xorDemo" class="btn primary">XOR üzerinde karşılaştır</button></article>
  </div>`
  const els=$('linear').querySelectorAll('canvas')
  bind(els[0],current.views[0]);bind(els[1],{index:0,score:flat.score,points})
  focusPoint(proofSample)
  updateProof()
  $('xorDemo').onclick=async()=>{
    opts.kind='xor';opts.epoch=LAST
    selected=null
    await render()
    if(page==='linear' && current)compare()
  }
}
function updateProof(){
  const i=proofSample,[x,y]=points[i],f=collapse(current.model)
  $('proofnumbers').innerHTML=`<div><small>Örnek ${i+1} · x₁, x₂</small><b>${fmt(x,3)} &nbsp; ${fmt(y,3)}</b></div><div><small>Ağ skoru</small><b>${fmt(current.logits[i],6)}</b></div><div><small>Tek katman skoru</small><b>${fmt(f.score(x,y),6)}</b></div><div><small>Doğruluk</small><b>${percent(current.acc)}</b></div>`
}
function pcaPage(){
  const v=current.views[pcaIndex]
  const mirror={...v,points:v.points.map(([x,y,l])=>[flipped?-x:x,y,l]),score:(x,y)=>v.score(flipped?-x:x,y)}
  $('pca').innerHTML=`<article class="card study">
    <div class="sectionhead"><h2><i data-i="box"></i>Aynı veri, iki geçerli eksen seçimi</h2>
    <div class="choice"><select id="pcIndex" aria-label="PCA katmanı">${current.views.slice(1).map(s=>`<option value="${s.index}" ${s.index===pcaIndex?'selected':''}>${s.title}</option>`).join('')}</select><i data-i="down"></i></div></div>
    <div class="duo proof">
      <div><h3>Orijinal PCA</h3><canvas tabindex="0" aria-label="Orijinal PCA"></canvas></div>
      <div><label class="toggle"><input type="checkbox" role="switch" id="flip" ${flipped?'checked':''}><i></i>PC1 yönünü ters çevir</label><canvas tabindex="0" aria-label="İkinci PCA görünümü"></canvas></div>
    </div>
    <div id="pcnumbers" class="coordinate"></div>
    <p>Her ana eksen için iki yön de geçerlidir. PC1’in işaretini değiştirince görüntü aynalanır. Noktalar arasındaki uzaklıklar ve açıklanan varyans aynı kalır.</p></article>
  <div class="bottom lesson">
  <article class="card"><h2><i data-i="layers"></i>Her katmanın eksenleri farklı</h2>
  <p>Her katmanda 240 örneğin 12 özelliğinden ortalamayı çıkarırız. PCA, o katmandaki en yüksek varyans yönünü PC1, ona dik en yüksek varyans yönünü PC2 seçer.</p>
  <p>Sonraki katmanda ortalama ve yönler yeniden hesaplanır. Eksenler dönebilir, işaret değiştirebilir, benzer varyanslarda sıraları değişebilir. Grafik ölçekleri de ayrı ayarlanır.</p></article>
  <article class="card"><h2><i data-i="bulb"></i>Tek bir örneği nasıl izlersin?</h2>
  <p>PCA’yı tek örneğe uyduramazsın. Önce tüm örneklerle katmanın merkezini ve eksenlerini bul. Sonra seçtiğin örneği yansıt. Örneğin 100 nöronlu bir katmanda 240 × 100 boyutlu matris, iki bileşenle 240 × 2 olur.</p>
  <code>PC1 = (h − ortalama) · v₁</code>
  <p>Katmanlar arasında aynı örneğin komşularına ve sınıfların ayrımına bak. Ayrı PCA koordinatlarını çıkararak hareket mesafesi hesaplama.</p></article></div>`
  $('pcIndex').onchange=e=>{pcaIndex=+e.target.value;render()}
  $('flip').onchange=e=>{flipped=e.target.checked;render().then(()=>$('flip')?.focus({preventScroll:true}))}
  const els=$('pca').querySelectorAll('canvas')
  bind(els[0],v);bind(els[1],mirror)
  focusPoint(pcaSample)
  updatePcaNumbers()
}
function updatePcaNumbers(){
  const v=current.views[pcaIndex],x=v.points[pcaSample][0],y=v.points[pcaSample][1]
  $('pcnumbers').innerHTML=`<div><small>Örnek ${pcaSample+1} · PC1</small><b>${fmt(x,3)}</b></div><div><small>İkinci grafikte PC1</small><b>${fmt(flipped?-x:x,3)}</b></div><div><small>İki grafikte PC2</small><b>${fmt(y,3)}</b></div><div><small>Açıklanan varyans</small><b>${percent(v.proj.ratio)}</b></div>`
}
init()
