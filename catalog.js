import sky from './sky.js'
export const groups=Object.keys(sky)
const stats=[
 null,
 [4879,57.9,167,3.7,88,1407.6,'Sparse exosphere with oxygen and sodium'],
 [12104,108.2,464,8.9,224.7,-5832.5,'Mostly carbon dioxide, with nitrogen'],
 [12756,149.6,15,9.8,365.2,23.9,'Nitrogen and oxygen'],
 [6792,228,-65,3.7,687,24.6,'Thin, mostly carbon dioxide'],
 [142984,778.5,-110,23.1,4331,9.9,'Hydrogen and helium'],
 [120536,1432,-140,9,10747,10.7,'Hydrogen and helium'],
 [51118,2867,-195,8.7,30589,-17.2,'Hydrogen, helium and methane'],
 [49528,4515,-200,11,59800,16.1,'Hydrogen, helium and methane']
]
const fmt=(n,d=0)=>n.toLocaleString('en-US',{maximumFractionDigits:d})
export function facts(i){
 if(i===0)return [['Type','G-type star'],['Visible layer','Photosphere'],['Photosphere temperature','About 10,000 °F'],['Fuel','Hydrogen']]
 if(i>=9)return [['Reference frame','J2000 · sky as seen from Earth'],['Stars in this drawing','Apparent visual magnitude ↓ brighter']].concat(
 sky[groups[i-9]].stars.slice().sort((a,b)=>(a[2]??10)-(b[2]??10)).filter(p=>p[3]).map(([x,y,m,name])=>[name,'mag '+m+' · RA '+fmt((x+360)%360,2)+'° · Dec '+fmt(y,2)+'°']))
 const [diam,dist,temp,g,year,spin,air]=stats[i]
 return [['Equatorial diameter',fmt(diam/1.609344)+' mi'],['Mean solar distance',fmt(dist/1.609344,1)+' million mi'],[i>4?'Mean temperature at 1 bar':'Mean surface temperature',fmt(temp*1.8+32)+' °F'],['Equatorial gravity'+(i>4?' at 1 bar':''),fmt(g/.3048,1)+' ft/s²'],['Orbit',fmt(year,1)+' Earth days'],['Rotation',fmt(Math.abs(spin),1)+' hours'+(spin<0?' · retrograde':'')],['Atmosphere',air]]
}
// Project catalog directions onto the local tangent plane, east to the left.
export function chart(index,svg){
 const {stars,paths}=sky[groups[index-9]]
 const rad=Math.PI/180
 const xyz=stars.map(([a,d])=>[Math.cos(a*rad)*Math.cos(d*rad),Math.sin(a*rad)*Math.cos(d*rad),Math.sin(d*rad)])
 const sum=i=>xyz.reduce((v,p)=>v+p[i],0)
 const a=Math.atan2(sum(1),sum(0)),d=Math.atan2(sum(2),Math.hypot(sum(0),sum(1)))
 const xy=xyz.map(([x,y,z])=>{
  const h=x*Math.cos(a)+y*Math.sin(a), depth=h*Math.cos(d)+z*Math.sin(d)
  return [(x*Math.sin(a)-y*Math.cos(a))/depth,(h*Math.sin(d)-z*Math.cos(d))/depth]
 })
 const range=i=>{const v=xy.map(p=>p[i]);return [Math.min(...v),Math.max(...v)]}
 const [l,r]=range(0),[t,b]=range(1),k=Math.min(670/(r-l),460/(b-t))
 const pts=xy.map(([x,y])=>[420+(x-(l+r)/2)*k,280+(y-(b+t)/2)*k])
 svg.replaceChildren()
 function draw(tag,attrs){
  const el=document.createElementNS('http://www.w3.org/2000/svg',tag)
  for(const [key,val] of Object.entries(attrs))el.setAttribute(key,val)
  svg.append(el)
  return el
 }
 for(const path of paths)draw('polyline',{points:path.map(i=>pts[i].join(',')).join(' '),fill:'none',stroke:'#77ccee','stroke-width':2})
 const labels=stars.map((s,i)=>i).filter(i=>stars[i][3]).sort((i,j)=>stars[i][2]-stars[j][2])
 const used=[]
 for(const i of [...labels,...stars.map((s,i)=>i).filter(i=>!stars[i][3])]){
  const [x,y]=pts[i],m=stars[i][2],name=stars[i][3]
  const dot=draw('circle',{cx:x,cy:y,r:Math.max(4,11-(m??6)*1.35),fill:'#fff'})
  const description=(name||'Catalog point')+' · '+(m==null?'Magnitude unavailable':'mag '+m)+' · RA '+fmt((stars[i][0]+360)%360,2)+'° · Dec '+fmt(stars[i][1],2)+'°'
  dot.setAttribute('role','button')
  dot.setAttribute('tabindex','0')
  dot.setAttribute('aria-label',description)
  dot.onclick=()=>{
   svg.querySelector('.selected')?.classList.remove('selected')
   dot.classList.add('selected')
   document.querySelector('#star').textContent=description
  }
  dot.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();dot.onclick()}}
  if(name && used.length<3 && !used.some(([a,b])=>Math.abs(a-x)<220&&Math.abs(b-y)<48)){
   draw('text',{x,y:y-19,'text-anchor':x>660?'end':x<150?'start':'middle'}).textContent=name
   used.push([x,y])
  }
 }
}
