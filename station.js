const project='https://mequhvsuhadmvplcxijg.supabase.co';
const publicKey='sb_publishable_i6PlIJBbwHv1gKjinBDoMA_zYAPQLMM';
const measurement='G-F9EMBQ6WXP';
const $=s=>document.querySelector(s)
export function show(id){
 document.querySelectorAll('section').forEach(s=>s.hidden=s.id!==id)
 if(!$('dialog').open)$('dialog').showModal()
 $('dialog').scrollTop=0
}
$('#more').onclick=()=>show('settings')
let enabled=false,loaded=false,fx=false,ctx
window.dataLayer=window.dataLayer||[]
function send(){window.dataLayer.push(arguments)}
export function track(event,params={}){
 if(enabled)send('event',event,params)
}
function consent(ok){
 enabled=ok
 window['ga-disable-'+measurement]=!ok
 $('#state').textContent=ok?'Analytics enabled':'Analytics off'
 if(ok&&!loaded){
  loaded=true
  const tag=document.createElement('script')
  tag.src='https://www.googletagmanager.com/gtag/js?id='+measurement
  tag.async=true
  document.head.append(tag)
  send('js',new Date())
  send('config',measurement,{allow_google_signals:false,allow_ad_personalization_signals:false})
 }
}
function save(value){
 try{localStorage.setItem('orbitV8Consent',value?'yes':'no')}catch{}
 consent(value)
}
let prior=false
try{prior=localStorage.getItem('orbitV8Consent')==='yes'}catch{}
consent(prior)
$('#yes').onclick=()=>save(true)
$('#no').onclick=()=>save(false)
document.querySelectorAll('#settings a').forEach(a=>a.onclick=()=>track('social_click',{platform:a.getAttribute('aria-label')}))
export function clickSound(){
 if(!fx||!window.AudioContext)return
 ctx??=new AudioContext()
 const tone=ctx.createOscillator(),gain=ctx.createGain(),now=ctx.currentTime
 tone.frequency.value=620
 tone.frequency.exponentialRampToValueAtTime(900,now+.08)
 gain.gain.value=.026
 gain.gain.exponentialRampToValueAtTime(.0001,now+.13)
 tone.connect(gain).connect(ctx.destination)
 tone.start()
 tone.stop(now+.14)
}
$('#fx').onclick=()=>{fx=!fx;$('#fx').textContent=fx?'Effects on':'Effects off';clickSound()}
const endpoint=project+'/rest/v1/comments'
const status=$('#status'),form=$('#entry'),posts=$('#posts')
const headers={apikey:publicKey}
$('#book').onclick=async()=>{
 show('guest')
 posts.replaceChildren()
 status.textContent='Loading approved posts…'
 try{
  const r=await fetch(endpoint+'?select=id,name,comment,created_at&order=created_at.desc&limit=30',{headers})
  if(!r.ok)throw Error()
  const rows=await r.json()
  status.textContent=rows.length?'Approved posts':'No approved posts yet.'
  for(const row of rows){
   const title=document.createElement('strong'),body=document.createElement('p')
   title.textContent=row.name
   body.textContent=row.comment
   posts.append(title,body)
  }
 }catch{status.textContent='Unable to load the guestbook.'}
}
let last=0
form.onsubmit=async e=>{
 e.preventDefault()
 const name=form.elements.nickname.value.trim(),comment=form.elements.comment.value.trim()
 if(!name||!comment||name.length>50||comment.length>500){status.textContent='Enter a name and a message.';return}
 if(Date.now()-last<60000){status.textContent='Wait a minute before posting again.';return}
 const button=form.querySelector('button')
 button.disabled=true
 try{
  const r=await fetch(endpoint,{method:'POST',headers:{...headers,'Content-Type':'application/json',Prefer:'return=minimal'},body:JSON.stringify({name,comment})})
  if(!r.ok)throw Error()
  last=Date.now()
  form.reset()
  status.textContent='Received. Your message is awaiting review.'
  track('guestbook_submit')
 }catch{status.textContent='Could not send your message. Try again later.'}
 finally{button.disabled=false}
}
