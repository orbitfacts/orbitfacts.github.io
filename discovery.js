import clips from './audio/extras/clips.js'
import {show,track,clickSound} from './station.js'

const questions=[
 [['Earth','Jupiter','Mars'],1,'Jupiter'],
 [['Mercury','Venus','Neptune'],0,'Mercury'],
 [['Time','Distance','Mass'],1,'Light-year'],
 [['Mars','Saturn','Earth'],1,'Saturn'],
 [['Andromeda','Triangulum','Milky Way'],2,'Milky Way']
]
const facts=Object.keys(clips).filter(k=>!k.startsWith('q'))
const $=s=>document.querySelector(s)

export function installDiscovery(mainAudio,setVoice){
 const player=new Audio(),next=$('#continue'),buttons=$('#answers'),listen=$('#listen')
 const dialog=$('dialog')
 let q=0,score=0,mode='',active='',order=[],previous=''
 function stop(){
  player.pause()
  player.removeAttribute('src')
  player.load()
  listen.textContent='Hear Orbit'
  setVoice(null,[])
 }
 function speak(key){
  stop()
  active=key
  if(mainAudio.muted)return
  player.src='audio/extras/'+encodeURIComponent(key)+'.mp3'
  setVoice(player,clips[key][1])
  player.play().catch(()=>{})
 }
 player.onplaying=()=>listen.textContent='Pause voice'
 player.onpause=player.onended=()=>listen.textContent='Replay voice'
 listen.onclick=()=>{
  if(!player.paused){player.pause();return}
  if(!player.hasAttribute('src')){
   player.src='audio/extras/'+encodeURIComponent(active)+'.mp3'
   setVoice(player,clips[active][1])
  }
  player.play().catch(()=>listen.textContent='Try again')
 }
 dialog.addEventListener('close',()=>{if(mode){stop();mode=''}})
 function start(kind){
  mainAudio.pause()
  mode=kind
  q=score=0
  show('discovery')
  $('#activity').textContent=kind==='quiz'?'Mission quiz':'Surprise me'
  listen.hidden=false
  buttons.replaceChildren()
  track(kind==='quiz'?'quiz_start':'surprise_open')
  if(kind==='quiz')question()
  else surprise()
 }
 function question(){
  const [options,correct,fact]=questions[q],key='q'+(q+1)
  $('#progress').textContent='Question '+(q+1)+' / '+questions.length+'   ·   Score '+score
  $('#prompt').textContent=clips[key][0]
  $('#explain').textContent=''
  next.hidden=true
  buttons.replaceChildren()
  options.forEach((label,i)=>{
   const button=document.createElement('button')
   button.textContent=label
   button.onclick=()=>{
    const right=i===correct
    if(right)score++
    for(const b of buttons.children)b.disabled=true
    buttons.children[correct].className='correct'
    if(!right)button.className='incorrect'
    $('#progress').textContent='Question '+(q+1)+' / 5   ·   Score '+score
    $('#explain').textContent=(right?'Correct! ':'Answer — '+options[correct]+'. ')+clips[fact][0]
    track('quiz_answer',{correct:right,question:q+1})
    next.hidden=false
    next.textContent=q===questions.length-1?'See score':'Next question'
    next.onclick=()=>{if(++q===questions.length)finish();else question()}
    speak(fact)
    next.focus({preventScroll:true})
   }
   buttons.append(button)
  })
  speak(key)
  dialog.scrollTop=0
  buttons.firstElementChild.focus({preventScroll:true})
 }
 function finish(){
  stop()
  listen.hidden=true
  buttons.replaceChildren()
  $('#progress').textContent='Mission complete'
  $('#prompt').textContent=score+' / '+questions.length
  $('#explain').textContent=score===5?'Perfect score. I owe you a floating high five.':'My coffee escaped again. Ready for another round?'
  next.textContent='Play again'
  next.onclick=()=>start('quiz')
  track('quiz_complete',{score})
  clickSound()
 }
 function surprise(){
  if(!order.length){
   order=[...facts]
   for(let i=order.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1))
    ;[order[i],order[j]]=[order[j],order[i]]
   }
   if(order.at(-1)===previous)order.unshift(order.pop())
  }
  previous=order.pop()
  $('#progress').textContent='Space facts   ·   '+(facts.length-order.length)+' / '+facts.length
  $('#prompt').textContent=previous
  $('#explain').textContent=clips[previous][0]
  next.hidden=false
  next.textContent='Another fact'
  next.onclick=surprise
  speak(previous)
  dialog.scrollTop=0
  track('surprise_fact',{topic:previous})
 }
 $('#quiz').onclick=()=>start('quiz')
 $('#fact').onclick=()=>start('fact')
}
