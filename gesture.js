// Three original engravings projected on a moving shoulder, forearm and head.
// All landmarks use source pixels. The head is rigid – in particular there is
// no procedurally displaced eye, cheek or glasses texture.
(() => {
  'use strict';
  const plate=document.querySelector('.gesture'), print=plate.parentElement;
  const images=[print.querySelector('.engraving'),new Image(),new Image()];
  images[1].src='assets/joya-turn.png';
  images[2].src='assets/joya-palm.png';
  const {sin,cos,PI}=Math, size=1254;
  const smooth=(a,b,t)=>{const s=Math.max(0,Math.min(1,(t-a)/(b-a)));return s*s*(3-2*s)};
  const mix=(a,b,p)=>a+(b-a)*p;
  // Cross sections of each pose, from fingertips through wrist to shoulder.
  // The visible sleeve shortens as the elbow travels towards the viewer.
  const sleeves=[
    [[180,164,217,164],[156,211,223,218],[75,242,215,248],[82,292,209,301],[88,350,202,340],[106,391,188,367],[83,397,209,355],[106,486,230,435],[76,513,251,446],[117,637,287,542],[172,726,302,589],[245,763,337,573],[331,770,421,537]],
    [[16,368,51,327],[34,410,107,351],[61,450,155,355],[104,466,215,391],[146,490,236,448],[183,527,237,487],[146,528,256,473],[181,612,290,540],[155,632,317,556],[205,728,331,622],[254,785,353,601],[290,800,380,575],[335,806,421,537]],
    [[35,631,55,584],[71,659,89,583],[117,670,127,580],[170,677,186,589],[201,685,251,599],[230,697,275,652],[192,706,286,628],[220,774,327,693],[210,796,349,702],[246,871,352,761],[286,909,362,767],[302,922,378,753],[324,940,389,727]]
  ];
  // Corresponding rims of glasses, hairline, nose and jaw. Allow the drawings
  // themselves to change the perspective and expression as the neck turns.
  const rows=[
    [0,0,0],[142,143,143],[223,225,242],[270,271,292],[320,320,341],
    [367,364,384],[433,431,441],[528,528,528],[620,620,620],[710,710,710],
    [770,806,921],[935,935,958],[1080,1080,1080],[1254,1254,1254]
  ];
  const faceX=[[370,446,497,543,587,641,687,753,862,1254],
               [370,446,493,531,570,623,665,753,862,1254],
               [370,446,494,531,569,618,656,749,862,1254]];
  const nodes=[],indices=[];
  function grid(nx,ny,fn){
    for(let y=0;y<=ny;y++)for(let x=0;x<=nx;x++){
      const n=nodes.length;
      nodes.push([0,1,2].map(i=>fn(i,x,y)));
      if(x<nx&&y<ny)indices.push(n,n+1,n+nx+1,n+nx+1,n+1,n+nx+2);
    }
  }
  grid(27,rows.length-1,(i,k,j)=>{
    const col=Math.min(8,Math.floor(k/3)),u=k/3-col;
    const x= mix(faceX[0][col],faceX[0][col+1],u);
    const fall=smooth(120,240,rows[j][0])*smooth(510,380,rows[j][0]);
    let X=mix(x,mix(faceX[i][col],faceX[i][col+1],u),fall);
    const Y=mix(rows[j][0],rows[j][i],j<7?smooth(450,500,x)*smooth(790,666,x)*fall:smooth(474,374,x));
    // Join the scarf to the sleeve, including the foreshortened upper arm.
    if(j>=7 && j<=11){
      const edge=[[420,392,355,330,219],[420,392,355,330,219],[410,367,363,306,213]][i][j-7];
      X+=(edge-370)*smooth(510,370,x);
    }else if(j===12) X-=230*smooth(510,370,x);
    else if(j===13) X-=365*smooth(510,370,x);
    const Z=95*Math.exp(-(((x-660)/318)**2+((Y-723)/331)**2));
    return [X,Y,Z];
  });
  grid(10,12,(i,k,j)=>{
    const [x,y,X,Y]=sleeves[i][j],u=k/10;
    const z=[46,168,300][i]*(1-smooth(9,12,j))+35*sin(PI*u);
    // Match the pointing index to the long finger on the open hand.
    const center=[[.48,.52,.8,.53],[.51,.45,.39,.5],[.5,.52,.53,.54]][i][j]??.5;
    const across=u<.5?u*2*center:center+(u-.5)*2*(1-center);
    return [mix(x,X,across),mix(y,Y,across),z];
  });
  const gl=plate.getContext('webgl',{alpha:false,antialias:true});
  const xyz=new Float32Array(nodes.length*3);
  let draw;
  function renderer(){
    if(!gl)return;
    const program=gl.createProgram();
    function shader(kind,code){
      const s=gl.createShader(kind);gl.shaderSource(s,code);gl.compileShader(s);
      if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
      gl.attachShader(program,s);
    }
    shader(gl.VERTEX_SHADER,`
      attribute vec3 position;
      attribute vec2 first,second,third;
      varying vec2 a,b,c;
      void main(){
        a=first; b=second; c=third;
        gl_Position=vec4(position.x/627.-1.,1.-position.y/627.,-position.z/1600.,1.);
      }`);
    shader(gl.FRAGMENT_SHADER,`
      precision highp float;
      varying vec2 a,b,c;
      uniform sampler2D gaze,turn,palm;
      uniform vec2 weight;
      void main(){
        float f=texture2D(gaze,a).r, g=texture2D(turn,b).r, h=texture2D(palm,c).r;
        // Short iris saccade, longer turn. Keep only one set of pupils visible.
        float eyes=1.-smoothstep(.019,.036,length((a-vec2(.474,.217))*vec2(.52,1.)));
        float w=mix(weight.x,smoothstep(.39,.61,weight.x),eyes);
        float v=mix(weight.y,smoothstep(.30,.70,weight.y),eyes);
        // Turn the knuckles over progressively from fingertip to cuff.
        float hand=(1.-smoothstep(.2,.27,a.x))*(1.-smoothstep(.30,.37,a.y));
        float roll=clamp((a.y-.14)*4.,0.,1.);
        w=mix(w,smoothstep(.23+.27*roll,.39+.27*roll,weight.x),hand);
        v=mix(v,smoothstep(.23+.27*roll,.48+.27*roll,weight.y),hand);
        float ink=mix(mix(f,g,w),h,v);
        if(ink<.012)discard;
        gl_FragColor=vec4(vec3(ink),1.);
      }`);
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    function attribute(name,n,data){
      const loc=gl.getAttribLocation(program,name);
      gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER,data,name==='position'?gl.DYNAMIC_DRAW:gl.STATIC_DRAW);
      gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,n,gl.FLOAT,false,0,0);
    }
    images.forEach((img,i)=>{
      attribute(['first','second','third'][i],2,new Float32Array(nodes.flatMap(node=>[node[i][0]/size,node[i][1]/size])));
      gl.activeTexture(gl.TEXTURE0+i);
      gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
      gl.uniform1i(gl.getUniformLocation(program,['gaze','turn','palm'][i]),i);
    });
    attribute('position',3,xyz);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW);
    const weight=gl.getUniformLocation(program,'weight');
    gl.enable(gl.DEPTH_TEST);
    return (a,b)=>{
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.uniform2f(weight,a,b);gl.bufferSubData(gl.ARRAY_BUFFER,0,xyz);
      gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0);
    };
  }
  function start(){
    try{draw=renderer()}catch(err){console.warn('Using still poses',err)}
    if(!draw){
      const c=plate.getContext('2d');
      if(c)draw=(a,b)=>c.drawImage(images[b>.5?2:a>.5?1:0],0,0,size,size);
    }
    window.lunar?.refresh();
  }
  Promise.all(images.map(img=>img.decode())).then(start,()=>print.classList.remove('performing'));
  plate.addEventListener('webglcontextlost',e=>{e.preventDefault();draw=null;print.classList.remove('performing')});
  plate.addEventListener('webglcontextrestored',start);
  window.drawGesture=(q,t,still)=>{
    if(!draw||still){print.classList.remove('performing');return {x:68,y:60}}
    if(!gl)q=q<.26?0:q<.76?.5:1;
    // Ease through the middle pose without coming to a stop there.
    const a=Math.min(1,q*2),b=Math.max(0,q*2-1);
    const breath=sin(t*1.65), arc=sin(q*PI);
    const tilt=.037*arc-.018*q+.004*sin(t*.87),yaw=-.112*arc-.09*q;
    const neck=-.03*arc-.045*b+.004*breath;
    const value=(x,y,z)=>mix(mix(x,y,a),z,b);
    function project(x,y,z,index){
      const head=smooth(550,412,y)*smooth(390,478,x);
      const dx=x-636,dy=y-455, nod=neck*head;
      const u=636+cos(nod)*dx-sin(nod)*dy-612;
      const v=455+sin(nod)*dx+cos(nod)*dy-1010;
      const depth=cos(yaw)*z-sin(yaw)*u;
      const foreshorten=2850/(2850+z-depth);
      const side=u*cos(yaw)+z*sin(yaw);
      const wind=smooth(775,1010,x)*smooth(575,374,y)*sin(2*t-x*.009)*9;
      xyz[index]=612+(side*cos(tilt)-v*sin(tilt))*foreshorten+23*q;
      xyz[index+1]=1010+(side*sin(tilt)+v*cos(tilt))*foreshorten+wind-3.5*breath*smooth(1120,480,y);
      xyz[index+2]=depth;
    }
    nodes.forEach(([f,g,h],i)=>{
      project(value(f[0],g[0],h[0]),value(f[1],g[1],h[1]),value(f[2],g[2],h[2]),3*i);
    });
    draw(smooth(.17,.80,a),smooth(.20,.82,b));
    print.classList.add('performing');
    project(value(198,147,149),value(175,375,605),value(46,168,300),0);
    return {x:xyz[0]*430/size,y:xyz[1]*430/size};
  };
})();
