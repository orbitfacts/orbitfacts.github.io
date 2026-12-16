import {installDiscovery} from './discovery.js'
import {atlas} from './atlas.js'
import * as T from './three.js'

const $=s=>document.querySelector(s)
const canvas=$('canvas'), orbit=$('iframe'), audio=$('audio'), play=$('#play'), mute=$('#mute'), caption=$('#caption')
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
import guide from './audio/guide.js'
import {chart,facts} from './catalog.js'
import {track,show,clickSound} from './station.js'
let extraVoice=null,extraLevels=[]
installDiscovery(audio,(clip,amps)=>{extraVoice=clip;extraLevels=amps})
const destinations=Object.keys(guide)
let index=3,levels=[],updateScene=()=>{}
function choose(i,user=true){
 const impulse=user?Math.sign(i-index):0
 index=(i+25)%25
 const name=destinations[index], sky=index>=9
 audio.pause()
 audio.src='audio/'+name+'.mp3'
 levels=guide[name][1]
 caption.textContent=''
 play.textContent='▶  Hear Orbit'
 $('h1').textContent=name
 document.title='Orbit Facts · '+name
 $('small').textContent=sky?'CONSTELLATION  /  '+(index-8)+' OF 16':index===0?'OUR STAR':'0'+index+'  /  '+(index<5?'ROCKY PLANET':index<7?'GAS GIANT':'ICE GIANT')
 $('#star').textContent=sky?'Select a star for its coordinates.':''
 $('#chart').replaceChildren()
 if(sky)chart(index,$('#chart'))
 $('dialog').close()
 updateScene(index,name,impulse)
 if(user){track(sky?'constellation_view':'planet_view',{destination:name});clickSound()}
}
destinations.forEach((name,i)=>{
 const btn=document.createElement('button')
 btn.textContent=name
 btn.onclick=()=>choose(i)
 document.querySelectorAll('#dest div')[i<9?0:1].append(btn)
})
$('#explore').onclick=()=>{
 document.querySelectorAll('#dest button').forEach((b,i)=>b.setAttribute('aria-current',i===index))
 show('dest')
}
$('#prev').onclick=()=>choose(index-1)
$('#next').onclick=()=>choose(index+1)
$('#facts').onclick=()=>{
 const name=destinations[index]
 $('#notes h2').textContent=name
 $('#notes p').textContent=guide[name][0]
 $('dl').replaceChildren()
 for(const pair of facts(index))pair.forEach((value,i)=>{
  const el=document.createElement(i?'dd':'dt')
  el.textContent=value
  $('dl').append(el)
 })
 $('#scale').textContent=index>=9?'Conventional star patterns, not official constellation boundaries. North is up. Lower magnitudes appear brighter. Star distances vary.':'NASA visualization, adapted to WebP. Size, orientation, spin and lighting are illustrative. Colors are approximate. Cloud and storm patterns are not live observations.'
 if(index===3)$('#scale').textContent+=' NASA Blue Marble shows ocean relief. Clouds from Solar System Scope (CC BY 4.0).'
 if(index===2)$('#scale').textContent+=' The visible layer is cloud cover, not terrain.'
 if(index===8)$('#scale').textContent+=' This model emphasizes blue tones and cloud contrast.'
 const sources=index>=9?[['D3-Celestial · Olaf Frohn','https://github.com/ofrohn/d3-celestial'],['License','CATALOG-LICENSE.txt']]:[['NASA facts',index?'https://nssdc.gsfc.nasa.gov/planetary/factsheet/':'https://science.nasa.gov/sun/facts/'],['Blue Marble','https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/base-topography-bathymetry/'],['Solar System Scope','https://www.solarsystemscope.com/textures/'],['CC BY 4.0','https://creativecommons.org/licenses/by/4.0/']]
 if(index<9&&index!==3){
  const path=index===4?'resource/planet-mars':index===0?'learn/heat/resource/sun':'resource/'+name.toLowerCase()
  sources.splice(1,3,[index===4?'NASA/JPL-Caltech model':'NASA 3D model','https://science.nasa.gov/'+path+'-3d-model/'])
 }
 $('.credit').replaceChildren(...sources.map(([label,url])=>Object.assign(document.createElement('a'),{textContent:label,href:url,target:'_blank',rel:'noopener'})))
 show('notes')
}

play.onclick=async()=>{
 if(!audio.paused)return audio.pause()
 try{await audio.play()}catch{caption.textContent='The voice sample could not play.'}
}
audio.onerror=()=>{caption.textContent='Narration unavailable. Read Field notes for the transcript.'}
audio.onplaying=()=>{
 play.textContent='Ⅱ  Pause'
 caption.textContent=guide[destinations[index]][0];track('narration',{destination:destinations[index]})
}
audio.onpause=()=>{if(!audio.paused||audio.currentTime===0)return;play.textContent=audio.ended?'↻  Replay':'▶  Resume'}
audio.onended=()=>{caption.textContent='';play.textContent='↻  Replay'}
mute.onclick=()=>{
 audio.muted=!audio.muted
 mute.textContent=audio.muted?'Unmute':'Mute'
 mute.setAttribute('aria-pressed',audio.muted)
}
const scene=new T.Scene(), camera=new T.PerspectiveCamera(44,1,.1,100)
const small=Math.min(screen.width,screen.height,innerWidth,innerHeight)<=650||innerWidth<=820||navigator.connection?.saveData
if(!canvas.getContext('webgl2',{antialias:!small})){
 $('#notice').hidden=false
 $('#notice').textContent='3D view unavailable. Explore field notes, audio and star charts.'
 orbit.hidden=true
}
if(!orbit.hidden){
const renderer=new T.WebGLRenderer({canvas,antialias:!small})
renderer.setClearColor(0x030710)
const earth=new T.Group()
scene.add(earth,new T.AmbientLight(0x87aaff,.32))
const loadAtlas=atlas(earth,small||renderer.capabilities.maxTextureSize<4096,text=>{
 $('#notice').textContent=text
 $('#notice').hidden=false
})
updateScene=(i,name,impulse=0)=>{
 if(impulse)swim=impulse
 skyDirty=true
 $('#notice').hidden=true
 zoom=1
 pitch=i===6?.42:.14
 angle=i===3?-1:0
 earth.scale.setScalar(reduced.matches?1:.68)
 loadAtlas(i,name)
}
const sun=new T.DirectionalLight(0xfff7ea,3.4)
sun.position.set(-4,2,3)
scene.add(sun)
const stars=new T.BufferGeometry(), coords=[]
for(let i=0;i<(small?2600:5500);i++)coords.push((Math.random()-.5)*60,(Math.random()-.5)*40,-Math.random()*24-3)
stars.setAttribute('position',new T.Float32BufferAttribute(coords,3))
scene.add(new T.Points(stars,new T.PointsMaterial({size:.027,color:0xa8bfdf,transparent:true,opacity:.6})))
let zoom=1, swim=0, drift=0, previous=0, angle=-1, pitch=.2
let quality=Math.min(small?1.35:1.6,devicePixelRatio),slowFrames=0,lost=false
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;audio.pause();caption.textContent='Restoring graphics…'})
canvas.addEventListener('webglcontextrestored',()=>{lost=false;caption.textContent='';updateScene(index,destinations[index])})
let skyDirty=true
let mobileSize=.4
function resize(){
 skyDirty=true
 const w=canvas.clientWidth,h=canvas.clientHeight
 if(!w||!h)return
 camera.aspect=w/h
 if(w<=h){
  const top=$('#activities').getBoundingClientRect().bottom+8
  const space=Math.min(w*.79,h*.69-top)
  mobileSize=Math.min(.47,Math.max(120,space)/h*.79)
  const center=top+Math.max(120,space)*.5+Math.max(0,h*.69-top-space)*.28
  camera.setViewOffset(w,h,0,h/2-center,w,h)
  document.documentElement.style.setProperty('--sky-center',center+'px')
 }else camera.clearViewOffset()
 camera.updateProjectionMatrix()
 renderer.setPixelRatio(quality)
 renderer.setSize(w,h,false)
}
resize()
addEventListener('resize',resize)
if(window.ResizeObserver)new ResizeObserver(resize).observe(canvas)
window.visualViewport?.addEventListener('resize',resize)
function travel(d){
 zoom=T.MathUtils.clamp(zoom*Math.exp(d),.75,1.48)
 swim=Math.sign(d)
}
canvas.onwheel=e=>travel(e.deltaY*.001)
$('#chart').onwheel=canvas.onwheel
const touches=new Map()
const gap=()=>{const [a,b]=touches.values();return Math.hypot(a.x-b.x,a.y-b.y)}
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);touches.set(e.pointerId,e)}
canvas.onlostpointercapture=e=>touches.delete(e.pointerId)
canvas.onpointermove=e=>{
 const last=touches.get(e.pointerId)
 if(!last)return
 const before=touches.size===2?gap():0
 touches.set(e.pointerId,e)
 if(before) travel(Math.log(Math.max(1,gap())/before))
 else{
   angle+=(e.x-last.x)*.009
   pitch=T.MathUtils.clamp(pitch+(e.y-last.y)*.007,-1,1)
   if(e.y!==last.y)swim=Math.sign(last.y-e.y)
 }
}
onkeydown=e=>{
 if($('dialog').open)return
 if(e.key==='PageDown')choose(index+1)
 if(e.key==='PageUp')choose(index-1)
 if(e.key==='ArrowLeft')angle-=.2
 if(e.key==='ArrowRight')angle+=.2
 if(['+','=','ArrowDown'].includes(e.key))travel(.1)
 if(['-','ArrowUp'].includes(e.key))travel(-.1)
}
let nextFrame=0
function tick(ms){
 requestAnimationFrame(tick)
 if(document.hidden||lost||ms+.6<nextFrame)return
 // Carry fractional time forward on high refresh displays.
 const interval=1000/60
 nextFrame=(ms-nextFrame>interval?ms:nextFrame)+interval
 slowFrames=ms-previous>27?slowFrames+1:Math.max(0,slowFrames-1)
 if(slowFrames>12&&quality>1){quality=Math.max(1,quality-.3);resize();slowFrames=0}
 const dt=Math.min(.1,(ms-previous)/1000), t=ms/1000
 previous=ms
 const still=reduced.matches, portrait=camera.aspect<=1
 if(!still&&!touches.size&&index<9)angle+=dt*.035*([2,7].includes(index)?-1:1)
 const cloud=earth.getObjectByName("clouds")
 if(cloud&&!still)cloud.rotation.y+=dt*.007
 earth.rotation.set(pitch,angle,index===7?1.435:-.18,'ZXY')
 const size=(portrait?mobileSize:.60)*(index===6?.49:1)
 if(index>=9)$('#chart').style.transform='translate(-50%,-50%) scale('+zoom+')'
 camera.position.z=1.98/size
 earth.scale.setScalar(T.MathUtils.lerp(earth.scale.x,zoom,still?1:.13))
 earth.position.set((portrait?.045:.065)*camera.aspect*1.6/size,0,0)
 if(index<9||skyDirty){renderer.render(scene,camera);skyDirty=false}
 drift=still?0:drift+(swim-drift)*(1-Math.exp(-dt*12))
 swim*=Math.exp(-dt*1.65)
 const s=drift
 orbit.style.transform='translate(-50%,-50%) translateY('+(still?0:Math.sin(t*1.7)*7-s*20)+'px) rotate('+(-8+s*15)+'deg) scale('+(1+s*.09)+')'
 const voice=extraVoice||audio,amps=extraVoice?extraLevels:levels
 const stamp=voice.paused?-1:voice.currentTime
 orbit.contentWindow?.pose?.(t,amps[Math.floor(stamp*30)]||0,stamp,s,still)
}
requestAnimationFrame(tick)
}

choose(3,false)