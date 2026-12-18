// The original print supplies the ink for a shallow articulated figure.
// Coordinates are in a 430-unit plate. +Z points towards the reader.
(() => {
  'use strict';
  const plate=document.querySelector('.gesture'), image=document.querySelector('.engraving');
  const {sin,cos,exp,PI}=Math;
  const clamp=x=>Math.max(0,Math.min(1,x));
  const smooth=(a,b,x)=>{const v=clamp((x-a)/(b-a));return v*v*(3-2*v)};
  const gl=plate.getContext('webgl',{alpha:false,antialias:true,preserveDrawingBuffer:true});
  const scale=430, steps=gl?86:24, pitch=scale/steps;
  const mesh=[], elements=[], stride=steps+1;
  const positions=new Float32Array(stride*stride*5);
  const uv=new Float32Array(stride*stride*2);
  const shoulder=[154,198,0], elbow=[82,232,12], wrist=[53,132,24];
  const hip=[202,365,0],neck=[219,158,12];
  // Bone weights are attached to the print, not to screen positions.
  function vertex(x,y){
    const head=smooth(198,142,y)*smooth(121,165,x);
    const face=exp(-(((x-209)/54)**2+((y-102)/62)**2));
    const hair=smooth(252,348,x)*smooth(211,147,y);
    const sleeve=smooth(164,110,x+(y-180)*.30)*smooth(301,274,y);
    const fore=smooth(117,65,x+(y-222)*.58);
    const hand=smooth(154,122,y);
    const depth=52*face+16*head+24*exp(-(((x-221)/112)**2+((y-275)/112)**2))
       +18*exp(-(((x-319)/40)**2+((y-290)/65)**2));
    const z=depth*(1-sleeve)+sleeve*(12+12*fore);
    return {x,y,z,head,hair,sleeve,fore,hand,free:smooth(258,336,x)*smooth(182,286,y)*smooth(377,307,y)};
  }
  for(let j=0;j<=steps;j++)for(let i=0;i<=steps;i++){
    const n=j*stride+i;
    mesh.push(vertex(i*pitch,j*pitch)); uv[n*2]=i/steps;uv[n*2+1]=j/steps;
    if(i<steps&&j<steps)elements.push(n,n+1,n+stride,n+1,n+stride+1,n+stride);
  }
  const tip=vertex(68,60);
  let ready=false,renderer;
  function gpu(){
    const program=gl.createProgram();
    function compile(type,src){
      const shader=gl.createShader(type);
      gl.shaderSource(shader,src);gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program,shader);
    }
    compile(gl.VERTEX_SHADER,`
      attribute vec3 position; attribute vec2 tex; attribute vec2 light;
      varying vec2 vUV; varying vec2 vLight;
      void main(){
        vUV=tex;vLight=light;
        gl_Position=vec4(position.x/215.-1.,1.-position.y/215.,-position.z/500.,1.);
      }`);
    compile(gl.FRAGMENT_SHADER,`
      precision mediump float;
      varying vec2 vUV; varying vec2 vLight;
      uniform sampler2D ink;
      void main(){
        vec2 p=vUV*430.;
        // Move the gaze inside the frames, keeping the glasses fixed.
        vec2 delta=min(abs(p-vec2(189.,95.5)),abs(p-vec2(220.,89.)));
        float eyes=1.-smoothstep(0.8,5.8,length(delta*vec2(.53,1.)));
        float shade=texture2D(ink,vUV+vec2(.006,-.0015)*eyes*vLight.y).r;
        if(shade<.014)discard;
        gl_FragColor=vec4(vec3(shade*vLight.x),1.);
      }`);
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    function attribute(name,size,stride,offset){
      const loc=gl.getAttribLocation(program,name);
      gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,size,gl.FLOAT,false,stride,offset);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,uv,gl.STATIC_DRAW); attribute('tex',2,0,0);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,positions.byteLength,gl.DYNAMIC_DRAW);
    attribute('position',3,20,0);attribute('light',2,20,12);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(elements),gl.STATIC_DRAW);
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
    gl.enable(gl.DEPTH_TEST);
    return ()=>{
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.bufferSubData(gl.ARRAY_BUFFER,0,positions);
      gl.drawElements(gl.TRIANGLES,elements.length,gl.UNSIGNED_SHORT,0);
    };
  }
  // Software renderer for browsers without WebGL. Same skeleton and joint angles.
  function software(){
    plate.width=plate.height=860;
    const c=plate.getContext('2d'), texels=image.naturalWidth/steps;
    return ()=>{
      c.setTransform(2,0,0,2,0,0);c.clearRect(0,0,430,430);
      for(let i=0;i<elements.length;i+=3){
        const a=elements[i]*5,b=elements[i+1]*5,d=elements[i+2]*5,p=positions;
        const x=p[a],y=p[a+1],dir=i%6?-1:1;
        const X=dir===1?b:d,Y=dir===1?d:b;
        const u=uv[a/5*2]*image.naturalWidth,v=uv[a/5*2+1]*image.naturalHeight;
        c.save();c.translate(x,y);
        c.transform((p[X]-x)*dir/texels,(p[X+1]-y)*dir/texels,(p[Y]-x)*dir/texels,(p[Y+1]-y)*dir/texels,0,0);
        const start=dir>0?0:-texels;
        c.beginPath();c.moveTo(-dir,-dir);c.lineTo(dir*(texels+2),-dir);c.lineTo(-dir,dir*(texels+2));c.clip();
        c.drawImage(image,u+start-1,v+start-1,texels+2,texels+2,start-1,start-1,texels+2,texels+2);c.restore();
      }
    };
  }
  function start(){
    try{renderer=gl?gpu():software();ready=true}
    catch{ready=false}
    window.lunar?.refresh();
  }
  if(image.naturalWidth)start();else image.addEventListener('load',start,{once:true});
  plate.addEventListener('webglcontextlost',e=>{e.preventDefault();ready=false;plate.parentElement.classList.remove('performing')});
  plate.addEventListener('webglcontextrestored',start);
  // Compose local rotations from wrist to pelvis, with a separate neck joint.
  function joint([x,y,z],roll,yaw,pitch){
    const c=cos(roll),s=sin(roll),a=cos(yaw),b=sin(yaw),m=cos(pitch),n=sin(pitch);
    return (p,k)=>{
      if(!k)return;
      const u=p.x-x,v=p.y-y,w=p.z-z;
      const h=m*v-n*w,l=m*w+n*v,r=u*a+l*b;
      p.x+=(c*r-s*h-u)*k;p.y+=(s*r+c*h-v)*k;p.z+=(a*l-b*u-w)*k;
    };
  }
  const pos={};
  window.drawGesture=(q,t,still)=>{
    if(!ready||still){
      plate.parentElement.classList.remove('performing');
      return {x:68,y:60};
    }
    const arc=sin(PI*q),breath=sin(1.9*t),sway=sin(.89*t);
    const look=smooth(.01,.68,q);
    const body=joint(hip,-.065*q+.059*arc+.009*sway,-.147*q+.016*sway,-.065*q+.009*breath);
    const head=joint(neck,.19*look-.09*arc+.019*sin(t*1.25),-.24*look,.065*arc-.155*q+.016*breath);
    const upper=joint(shoulder,-.48*q+.046*arc,-.24*q,.018*breath);
    const lower=joint(elbow,.59*q-.17*arc+.017*breath,.18*q,-.69*q);
    const palm=joint(wrist,-.22*q+.13*arc,.04*arc,.49*q);
    const other=joint([280,203,0],.148*q+.024*breath,-.26*q,0);
    function pose(v,n){
      const p=pos;
      p.x=v.x;p.y=v.y;p.z=v.z;
      palm(p,v.sleeve*v.hand);lower(p,v.sleeve*v.fore);upper(p,v.sleeve);
      other(p,v.free);head(p,v.head);body(p,1);
      const wind=sin(2*t-v.x*.025)+arc*2;
      p.y+=v.hair*wind*5-1.3*breath*smooth(385,176,v.y);
      const projection=1050/(1050+v.z-p.z);
      positions[n]=(p.x-215)*projection+215+q*26+arc*8;
      positions[n+1]=(p.y-215)*projection+215+q*7;
      positions[n+2]=p.z;
      positions[n+3]=1+.12*arc*cos(v.x*.018)+.045*breath*v.head;
      positions[n+4]=look;
    }
    for(let i=0;i<mesh.length;i++)pose(mesh[i],5*i);
    renderer();
    plate.parentElement.classList.add('performing');
    pose(tip,0);
    return {x:positions[0],y:positions[1]};
  };
})();
