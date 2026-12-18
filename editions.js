// Curves are sampled once in model space. Only visible covers are projected.
(() => {
  "use strict";
  const {sin,cos,PI,abs,pow}=Math, tau=2*PI;
  const clamp=x=>Math.max(0,Math.min(1,x));
  const models=new Map();
  function model(id){
    if(models.has(id))return models.get(id);
    const paths=[];
    const trace=(n,fn)=>paths.push(Array.from({length:n+1},(_,j)=>fn(j/n)));
    const family=(n,m,fn)=>{for(let i=0;i<n;i++)trace(m,t=>fn(i/(n-1),t));};
    const ring=(f,n=36,m=70)=>family(n,m,(u,v)=>f(u,tau*v));
    switch(id){
      case 1: // Blocks on a street grid, pitched roofs and staggered elevations
        for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
          const x=i*.52,z=j*.52, h=.32+1.22*Math.exp(-.35*(i*i+j*j))+.29*cos(i*7+j*4);
          const roof=[[-.21,0],[-.21,h],[0,h+.26],[.21,h],[.21,0],[-.21,0]];
          for(const d of [-.21,.21])paths.push(roof.map(([a,b])=>[x+a,b-.72,z+d]));
          for(const [a,b] of roof.slice(0,5))trace(3,t=>[x+a,b-.72,z+(t-.5)*.42]);
          for(let k=1;k<=3;k++)trace(5,t=>[x+.42*(t-.5),h*k/4-.72,z+.21]);
        }
        break;
      case 2: // Folded surface
        family(40,68,(u,v)=>[(v-.5)*3,.58*sin(6*v+3*u)*cos(5*u)+.48*cos(8*u-5*v),(u-.5)*2.6]);
        break;
      case 3: // A twisting stack of pages
        ring((u,t)=>{
          const a=u*1.75,x=Math.sign(cos(t))*pow(abs(cos(t)),.23),z=Math.sign(sin(t))*pow(abs(sin(t)),.23);
          return [x*cos(a)-z*sin(a),2.4*(u-.5),x*sin(a)+z*cos(a)];
        },32,60);
        break;
      case 4: // Interlocking network
        ring((u,t)=>{
          const r=.97+.31*cos(3*t)+.18*cos(u*tau);
          return [r*cos(2*t),r*sin(2*t),.52*sin(3*t)+.18*sin(u*tau)];
        },21,146);
        break;
      case 5: // An open atlas
        for(const side of [-1,1])family(20,64,(u,v)=>{
          const t=Math.min(v,1-v)*2;
          return [side*t*(1.48-.28*u),.38*sin(PI*t)+t*(u-.4)-.29,(v<.5?-1:1)*.89];
        });
        for(const side of [-1,1])family(14,29,(u,v)=>[side*(1.48-.28*u),u-.69,(v-.5)*1.78]);
        for(const side of [-1,1])family(17,31,(u,v)=>[side*v*1.2,.38*sin(PI*v)+v*.6-.29,(u-.5)*1.78]);
        break;
      case 6: // Circular inventory columns
        for(let k=0;k<60;k++){
          const a=k*tau/60,h=1+.48*sin(4*a)+.44*cos(7*a);
          trace(18,u=>[cos(a),h*u-.73,sin(a)]);
          trace(6,u=>[(1+.28*u)*cos(a),h-.73,(1+.28*u)*sin(a)]);
          trace(18,u=>[1.28*cos(a),h*u-.73,1.28*sin(a)]);
        }
        break;
      case 7: // Spirograph
        ring((u,t)=>{
          const r=.86+.43*cos(5*t+u*3)+u*.34;
          return [r*cos(t),r*sin(t),.64*sin(5*t+u*3)];
        },24,114);
        break;
      case 8: // A ribbon of frames
        family(29,96,(u,v)=>{
          const t=v*tau*1.44, r=.84+.36*cos(u*PI);
          return [r*cos(t),2.68*(v-.5)+.34*sin(u*PI),r*sin(t)];
        });
    }
    models.set(id,paths);
    return paths;
  }
  const scales=[0,.239,.243,.249,.295,.26,.27,.257,.241];
  const pitch=[0,.39,.48,.32,-.31,.4,.48,.43,.18];
  const angle=[0,.61,.52,-.73,.21,-.39,.48,-.24,.64];
  const ink=['','#eef6ff','#2032c6','#39165e','#e0ff83','#222e9c','#22302a','#ffe7ba','#c9dcff'];
  const accent=['','#dcfa6b','#db4013','#421ab5','#ff8853','#fc5c24','#264cf0','#deff62','#ff9259'];
  let panels=[];
  // Cache projected positions to fit the rotating outline inside the type margins.
  const screen=new Float32Array(18000);
  function project(paths,ca,sa,cb,sb,w,h,card,id){
    let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity,n=0;
    for(const path of paths)for(const [x,y,z] of path){
      const rz=z*ca-x*sa,d=rz*cb+y*sb,scale=5/(5-d);
      const X=(x*ca+z*sa)*scale,Y=(rz*sb-y*cb)*scale;
      screen[n++]=X;screen[n++]=Y;screen[n++]=d;
      left=Math.min(left,X);right=Math.max(right,X);
      top=Math.min(top,Y);bottom=Math.max(bottom,Y);
    }
    const margin=card?Math.max(40,h*.14):h*.06;
    const radius=Math.min(Math.min(w,h)*scales[id]*1.05,w*.83/(right-left),(h*.945-margin)/(bottom-top));
    return [radius,w*.5-radius*(left+right)/2,(h*.945+margin-radius*(top+bottom))/2,right-left];
  }
  function mount(){
    panels=Array.from(document.querySelectorAll(".sculpture, .frame-curve, .story-curve"),el=>{
      const id=Number(el.dataset.edition);
      const card=el.closest('.project-card');
      const next=el.classList.contains("next-art");
      const region=card||el.parentElement;
      if(id&&!next) el.style.setProperty('--link-name','edition-'+id);
      return {el,id,card,next,region,paths:id?model(id):null,c:el.getContext('2d'),x:0,y:0,p:0};
    });
  }
  function circle(c,x,y,r,fill){
    c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=fill;c.fill();
  }
  // The edge of each mask is also a path for the illuminated dust.
  function expose(s,w,h,t,progress,color,light){
    const {el,c,id}=s;
    if(progress>=1){
      if(el.parentNode.style.clipPath)el.parentNode.style.clipPath='';
      return;
    }
    const u=1-pow(1-clamp(progress*1.18),2.3);
    const poly=[],border=[];
    const add=(x,y)=>{poly.push(x+'px '+y+'px');border.push([x,y]);};
    switch(id){
      case 1:case 5:{ // Lunar iris
        const r=Math.hypot(w,h)*.52*u;
        for(let j=0;j<=96;j++)add(w*.5+r*cos(tau*j/96),h*.5+r*sin(tau*j/96));
        break;
      }
      case 2:case 6:{ // A wave rolls through the paper
        poly.push('0 100%');
        for(let j=0;j<=48;j++){
          const k=j/48;
          add(w*k,h*(1-u)+sin(PI*u)*h*(.19*sin(6*k+t)+.15*(k-.5)));
        }
        poly.push('100% 100%');
        break;
      }
      case 3:case 7:{ // Pages fan from the binding
        const edge=u*w,span=h*.2*sin(u*PI);
        poly.push('0 0');
        for(let j=0;j<=36;j++){
          const k=j/36;
          add(edge+span*(sin(PI*k)-k),k*h);
        }
        poly.push('0 100%');
        break;
      }
      default:{ // Cinema shutters
        const a=h*.5*(1-u),b=h-a;
        add(0,a);add(w,a);add(w,b);add(0,b);
      }
    }
    el.parentNode.style.clipPath='polygon('+poly.join(',')+')';
    c.save();c.globalAlpha=sin(PI*u);c.lineWidth=2;c.strokeStyle=color;c.beginPath();
    for(const [x,y] of border)c.lineTo(x,y);
    c.stroke();
    for(let i=0;i<105;i++){
      const v=(i*.618+t*.19)%1*(border.length-1),a=border[Math.floor(v)],b=border[Math.ceil(v)];
      const k=v%1,d=sin(i*47.6)*20;
      circle(c,a[0]+(b[0]-a[0])*k+cos(i)*d,a[1]+(b[1]-a[1])*k+sin(i)*d,i%7?.96:2.1,i%5?color:light);
    }
    c.restore();
  }
  function sculpture(s,w,h,t,mx,my,hit,still){
    const {id,c,paths,card,next}=s;
    const color=card?ink[id]:'#eef3ff',highlight=card?accent[id]:'#dcfa6b';
    const active=hit&&!still;
    const target=card?.classList.contains("previewing")?1:0;
    s.p=still?target:s.p+(target-s.p)*.115;
    if(s.p>.998){if(card)s.el.parentNode.style.clipPath="";return;}
    const scatter=s.p,visible=Number(s.region.dataset.visible??1);
    const reach=(x)=>Math.min(1,Math.max(-1,x));
    s.x+=((active?reach((mx/w-.5)*2):0)-s.x)*.095;
    s.y+=((active?reach((my/h-.5)*2):0)-s.y)*.095;
    const a=angle[id]+.25*sin(t*.42+id*.57)+s.x*.66+(1-visible)*1.7;
    const b=pitch[id]+.09*sin(t*.65)+s.y*.4;
    const ca=cos(a),sa=sin(a),cb=cos(b),sb=sin(b);
    const area=w, height=card?h*.82:h;
    const [radius,px,py,span]=project(paths,ca,sa,cb,sb,area,height,false,id);
    const scaleX=next?1:w*.96/(radius*span);
    const cx=w*.5+(px-area*.5)*scaleX,cy=py+(h-height)*.51;
    const midX=w-area*.5,midY=h*.5;
    const focus=Math.min(area,height)*.25;
    const bursts=[];
    const arrival=still||card||next?0:pow(clamp(1-t/.85),3);
    const drift=(1-visible)*.48+scatter+arrival;
    const fade=(1-scatter)*(1-scatter)*(next?1:.56);
    // The same orbit tracks each project from its cover to its title.
    c.lineWidth=.8;
    c.strokeStyle=color;
    c.globalAlpha=.33*fade;
    c.beginPath();
    c.ellipse(midX,midY,Math.min(area*.48,height*.94),height*.23,-.29+.1*s.y,0,tau);c.stroke();
    const phase=t*.48+id;
    const ox=Math.min(area*.48,height*.94)*cos(phase),oy=height*.23*sin(phase), tilt=-.29+.1*s.y;
    c.globalAlpha=fade;
    circle(c,midX+ox*cos(tilt)-oy*sin(tilt),midY+ox*sin(tilt)+oy*cos(tilt),next?2:3.5,highlight);
    const weight=next ? .65 : Math.min(1.15,Math.max(.75,height/355));
    c.lineJoin="round";c.lineWidth=weight;
    let count=0,connections=0;
    for(let k=0;k<paths.length;k++){
      const path=paths[k];
      c.beginPath();
      let depth=0;
      for(let j=0;j<path.length;j++){
        const n=count*3,d=screen[n+2];
        let X=cx+screen[n]*radius*scaleX,Y=cy+screen[n+1]*radius*1.04;
        depth+=d;
        if(hit&&!still){
          const dx=X-mx,dy=Y-my;
          const f=clamp(1-(dx*dx+dy*dy)/(focus*focus));
          X+=dx*f*.32;Y+=dy*f*.32;
          if(f>.32&&count%23===0&&connections<8){bursts.push([X,Y,2,true]);connections++;}
        }
        if(drift>.002){
          X+=w*drift*sin(count*93.7)*.62;
          Y+=h*drift*cos(count*46.1)*.72;
        }
        if(count%7===0 || (j===0&&id===1))bursts.push([X,Y,(1.33+d*.39)*weight,false]);
        c.lineTo(X,Y);
        count++;
      }
      c.globalAlpha=clamp(.55+depth/path.length*.22+.12*sin(k*.42+t*1.2))*fade*clamp(1-drift*5);
      c.stroke();
      if(path.length>22&&drift<.04){
        const n=3*(count-path.length+Math.floor((t*.088+k*.236)%1*path.length));
        bursts.push([cx+screen[n]*radius*scaleX,cy+screen[n+1]*radius*1.04,2.05*weight,true]);
      }
    }
    c.globalAlpha=.92*(1-scatter);
    for(const [x,y,r,lit] of bursts){
      if(lit&&hit&&!still&&(mx-x)**2+(my-y)**2<focus*focus){
        c.globalAlpha=.48*fade;c.beginPath();c.moveTo(mx,my);c.lineTo(x,y);c.stroke();
        c.globalAlpha=.92*(1-scatter);
      }
      if(lit)circle(c,x,y,r,highlight);
      else{c.fillStyle=color;c.fillRect(x-r*.6,y-r*.6,r*1.2,r*1.2);}
    }
    c.globalAlpha=1;
    if(card)expose(s,w,h,t,visible,color,highlight);
  }
  function curve(s,w,h,t,mx,my,hit){
    const {c,el}=s,frame=el.classList.contains('frame-curve');
    const index=frame?0:Array.from(s.region.parentNode.children).indexOf(s.region);
    const wave=frame?Math.min(11,h*.03):h*.28;
    for(let k=0;k<4;k++){
      const point=u=>{
        const x=u*w,near=hit?clamp(1-abs(mx-x)/105):0;
        const bend=frame?0:near*(my-h/2)*.38;
        const a=sin(u*PI)*(sin(u*(7+index*3)+k*.43+t+index*2)+.33*cos(u*15-t));
        const offset=wave*a*(.54+.34*near);
        return [x,frame?(k<2?15+k*3:h-15-(k-2)*3)+offset:h*.5+offset+(k-1.5)*4+bend];
      };
      c.strokeStyle=frame?'#1c2d956b':'#2336b999';c.lineWidth=.85;c.beginPath();
      for(let i=0;i<=100;i++)c.lineTo(...point(i/100));
      c.stroke();
      for(let j=0;j<6;j++)circle(c,...point((j/6+k*.04+t*.052)%1),j===0?2.8:1.35,j===0?'#fa7041':'#2534ae');
    }
  }
  function render(t,pointer,still){
    for(const s of panels){
      const {el,c}=s,box=el.getBoundingClientRect();
      if(box.top>innerHeight||box.bottom<0||!box.width)continue;
      const w=el.clientWidth,h=el.clientHeight,d=Math.min(1.65,devicePixelRatio||1);
      const W=Math.round(w*d),H=Math.round(h*d);
      if(el.width!==W||el.height!==H){el.width=W;el.height=H;}
      c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,w,h);
      const mx=pointer.x-box.left,my=pointer.y-box.top,hit=mx>=0&&mx<w&&my>=0&&my<h&&!still;
      if(s.paths)sculpture(s,w,h,t,mx,my,hit,still);
      else curve(s,w,h,t,mx,my,hit);
    }
  }
  window.editions={mount,render};
})();
