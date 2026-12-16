// Rest coordinates in the owner's 4096 × 2304 T-pose. Each leg has a separate
// seam below the crotch, with a common pelvis above it.
const identity=[1,0,0,1,0,0]
const waist=[2046,1480]
const layers=new Map()
const bones={}
const smooth=(a,b,x)=>{
 const f=Math.min(1,Math.max(0,(x-a)/(b-a)))
 return f*f*(3-2*f)
}
function lowerMesh(side){
 const V=[],T=[],W=[],box=[1676,670,2416,2292]
 const cols=12, rows=82
 for(let j=0;j<=rows;j++){
  const y=j/rows
  const waistWeight=smooth(.39,.53,y)
  const hip=smooth(.59,.673,y), knee=smooth(.675,.765,y), foot=smooth(.843,.906,y)
  for(let i=0;i<=cols;i++){
   const u=(side+i/cols)*.5
   V.push([1676+740*u,670+1622*y])
   W.push([1-waistWeight,waistWeight-hip,hip-knee,knee-foot,foot])
   if(i&&j){
    const k=j*(cols+1)+i
    T.push(k-cols-2,k-1,k,k-cols-2,k,k-cols-1)
   }
  }
 }
 return {V,T,W,box}
}
const legs=[lowerMesh(0),lowerMesh(1)]
// GPU linear blend skinning. The arm meshes retain the original three weights.
// Two more channels cover the knee and ankle chains on the body mesh.
function setup(cv){
 const gl=cv.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false})
 if(!gl)return null
 const program=gl.createProgram()
 function shader(type,code){
  const s=gl.createShader(type)
  gl.shaderSource(s,code);gl.compileShader(s)
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s))
  gl.attachShader(program,s);gl.deleteShader(s)
 }
 shader(gl.VERTEX_SHADER,`attribute vec4 xyuv,w;
 attribute float ankle;
 uniform mat3 m[5];
 varying vec2 uv;
 void main(){
  vec3 v=vec3(xyuv.xy,1.);
  vec3 p=w.x*(m[0]*v)+w.y*(m[1]*v)+w.z*(m[2]*v)+w.w*(m[3]*v)+ankle*(m[4]*v);
  gl_Position=vec4((p.x-2100.)/1300.,1.-p.y/1200.,0.,1.);
  uv=xyuv.zw;
 }`)
 shader(gl.FRAGMENT_SHADER,'precision mediump float; varying vec2 uv; uniform sampler2D tex; void main(){gl_FragColor=texture2D(tex,uv);}')
 gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
 gl.useProgram(program)
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
 gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true)
 const attrs=['xyuv','w','ankle'].map(n=>gl.getAttribLocation(program,n))
 attrs.forEach(i=>gl.enableVertexAttribArray(i))
 const loc=gl.getUniformLocation(program,'m[0]'),mat=new Float32Array(45)
 const meshes=new Map(),textures=new Map()
 function bind(type,data){
  const buffer=gl.createBuffer()
  gl.bindBuffer(type,buffer);gl.bufferData(type,data,gl.STATIC_DRAW)
  return buffer
 }
 function draw(mesh,img,chain){
  if(!img.naturalWidth||gl.isContextLost())return
  if(!meshes.has(mesh)){
   const [x,y,r,b]=mesh.box
   const vertices=mesh.V.flatMap(([a,c],i)=>{
    const w=mesh.W[i]
    return [a,c,(a-x)/(r-x),(c-y)/(b-y),w[0],w[1],w[2],w[3]||0,w[4]||0]
   })
   meshes.set(mesh,[bind(gl.ARRAY_BUFFER,new Float32Array(vertices)),bind(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(mesh.T))])
  }
  if(!textures.has(img)){
   const tx=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tx)
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img)
   for(const key of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,key,gl.LINEAR)
   for(const key of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,key,gl.CLAMP_TO_EDGE)
   textures.set(img,tx)
  }
  gl.bindTexture(gl.TEXTURE_2D,textures.get(img))
  const [vb,ib]=meshes.get(mesh)
  gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib)
  attrs.forEach((a,i)=>gl.vertexAttribPointer(a,i===2?1:4,gl.FLOAT,false,36,i*16))
  chain.forEach(([a,b,c,d,x,y],i)=>mat.set([a,c,0,b,d,0,x,y,1],9*i))
  gl.uniformMatrix3fv(loc,false,mat)
  gl.drawElements(gl.TRIANGLES,mesh.T.length,gl.UNSIGNED_SHORT,0)
 }
 return {gl,draw}
}
function drawSkeleton(){
 const hipFrame=rot(S.pelvis-S.lean,waist)
 for(const suffix of ['','c','f']){
  const cv=$('cvL'+suffix)
  if(!layers.has(cv))layers.set(cv,setup(cv))
  const layer=layers.get(cv)
  if(!layer){document.documentElement.hidden=true;return}
  const {gl,draw}=layer
  gl.clear(gl.COLOR_BUFFER_BIT)
  for(const side of ['L','R'])draw(RIG[side],$('tex'+side+suffix),bones[side])
  if(suffix)continue
  for(let i=0;i<2;i++){
   const dir=i?1:-1
   const [hip,knee,ankle]=S.legs[i]
   const upper=mul(hipFrame,rot(hip,[2046+dir*142,1585]))
   const shin=mul(upper,rot(knee,[2046+dir*163,1855]))
   const shoe=mul(shin,rot(ankle,[2046+dir*165,2068]))
   draw(legs[i],$('body').firstElementChild,[identity,hipFrame,upper,shin,shoe])
  }
 }
}
