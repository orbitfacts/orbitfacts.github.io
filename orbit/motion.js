for(const canvas of document.querySelectorAll('canvas')){
 canvas.addEventListener('webglcontextlost',event=>event.preventDefault())
 canvas.addEventListener('webglcontextrestored',()=>layers.delete(canvas))
}
let level=0,wave=0,point=0,phase=0,last=0,drive=0,direction=1
window.pose=(time,volume,speech,swim,reduced)=>{
 const dt=Math.min(.075,Math.max(0,time-last))
 last=time
 level=volume
 const t=reduced?0:time
 if(Math.abs(swim)>.15)direction=Math.sign(swim)
 drive=reduced?0:drive+(Math.abs(swim)-drive)*(1-Math.exp(-dt*9))
 phase=reduced?0:phase+dt*direction*(1.85+drive*3.6)
 const stroke=Math.sin(phase),kick=Math.cos(phase)
 const talking=speech>=0
 const targetWave=Math.max(0,Math.min(1,speech*4,(1.6-speech)*3))
 const reach=(1-Math.cos(phase))*.5*drive
 wave=reduced?0:wave+(targetWave-wave)*(1-Math.exp(-dt*21))
 const targetPoint=talking?Math.max(0,Math.min(1,(speech-1.8)*3,(4.4-speech)*2)):0
 point=reduced?0:point+(targetPoint-point)*(1-Math.exp(-dt*15))
 const legs=[1,-1].map(side=>{
  const lift=side*kick
  // The knee follows the hip. The foot trails the shin during recovery.
  const bend=(1+side*Math.cos(phase-.82))*.5
  return [
   side*(2.5+1.7*lift+drive*(5+6*lift)),
   side*(1.7+2*bend+drive*(4+14*bend)),
   -side*(2+2*Math.cos(phase-1.2)+drive*(6+10*bend))
  ]
 })
 Object.assign(S,{
  t,legs,point,lean:2.4*Math.sin(t*1.4)+drive*stroke*6+wave*3-point*4,
  pelvis:-2*Math.sin(t*1.4-.4)-drive*stroke*5,
  blink:Math.max(0,1-Math.abs(t%3.6-3.3)*11),
  lu:30*wave+6+reach*35,lf:wave*(105+12*Math.sin(t*14))+8+drive*(20+17*stroke),
  ru:-7-32*point-reach*28*(1-point),rf:-12-81*point-drive*(20-17*stroke)*(1-point),
  lh:drive*kick*14,rh:point*13-drive*kick*14,
  hr:Math.sin(t)*3-4*wave+5*point-drive*stroke*4,
  bL:wave,bR:volume+point*.7,px:4*Math.sin(t*.9)+point*5,smug:speech>1.7?1:0
 })
 upd()
}
