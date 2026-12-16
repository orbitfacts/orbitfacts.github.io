import * as T from './three.js'

// The glTF texture origin is top left. Keep each original atlas paired with its UVs.
async function geometry(name,signal){
 const response=await fetch('atlas/'+name+'.mesh',{signal})
 if(!response.ok)throw Error('Missing geometry')
 const raw=await response.arrayBuffer(),n=new DataView(raw).getUint32(0,true)
 const vertices=new T.InterleavedBuffer(new Float32Array(raw,4,n*8),8)
 const mesh=new T.BufferGeometry()
 mesh.setAttribute('position',new T.InterleavedBufferAttribute(vertices,3,0))
 mesh.setAttribute('normal',new T.InterleavedBufferAttribute(vertices,3,3))
 mesh.setAttribute('uv',new T.InterleavedBufferAttribute(vertices,2,6))
 mesh.setIndex(new T.BufferAttribute(new Uint16Array(raw,4+32*n),1))
 return mesh
}
export function atlas(group,small,report){
 let request
 const loader=new T.TextureLoader()
 const sphere=new T.SphereGeometry(1,small?64:96,small?40:64)
 function release(){
  request?.abort()
  for(const part of [...group.children]){
   const mat=part.material
   mat.map?.dispose()
   mat.alphaMap?.dispose()
   mat.dispose()
   if(part.geometry!==sphere)part.geometry.dispose()
   group.remove(part)
  }
 }
 async function add(key,signal){
  const clouds=key==='clouds', globe=key==='earth'||clouds
  const file='atlas/'+key+(small?'-small':'')+'.webp'
  const [shape,map]=await Promise.all([globe?sphere:geometry(key,signal),loader.loadAsync(file)])
  if(signal.aborted){map.dispose();if(!globe)shape.dispose();return}
  map.flipY=globe
  if(!clouds)map.colorSpace=T.SRGBColorSpace
  let mat
  if(clouds)mat=new T.MeshLambertMaterial({alphaMap:map,opacity:.65,transparent:true,depthWrite:false})
  else if(key==='sun')mat=new T.MeshBasicMaterial({map})
  else if(key==='rings')mat=new T.MeshLambertMaterial({map,side:T.DoubleSide,transparent:true,depthWrite:false})
  else mat=new T.MeshPhongMaterial({map,specular:0x050505})
  const part=new T.Mesh(shape,mat)
  part.name=key
  if(globe)part.scale.set(1,.99665,1).multiplyScalar(clouds?1.009:1)
  group.add(part)
 }
 return async(i,name)=>{
  release()
  group.visible=i<9
  if(!group.visible)return
  request=new AbortController()
  const {signal}=request
  const keys=[name.toLowerCase()]
  if(i===3)keys.push('clouds')
  if(i===6)keys.push('rings')
  try{await Promise.all(keys.map(k=>add(k,signal)))}
  catch{if(!signal.aborted){release();report('Map unavailable. Select another destination or try again.')}}
 }
}
