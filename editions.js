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
      case 7: // The aircraft at the centre of the engineering poster.
        ring((u,t)=>{
          const r=.27*pow(sin(PI*u),.52)*(.51+.73*u);
          return [r*cos(t),r*sin(t),3.4*u-1.7];
        },40,30);
        for(const side of [-1,1]){
          for(const tail of [0,1])family(tail?10:23,38,(u,v)=>{
            const x=(tail ? .66 : 1.85)*u+.08;
            return [side*x,.06*x+(tail ? .19 : 0)+(.065-.042*u)*sin(tau*v),
              (tail?-1.10:.38)-x*.34+(tail ? .25 : .47)*(1-.57*u)*cos(tau*v)];
          });
          ring((u,t)=>[side*.69+.145*cos(t),-.19+.145*sin(t),.81*u-.13],13,26);
        }
        family(14,22,(u,v)=>[.04*sin(tau*v),u*.77,-1.06-u*.49+.34*(1-.6*u)*cos(tau*v)]);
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
  const angle=[0,.61,.52,-.73,.21,-.39,.48,-.68,.64];
  const ink=['','#bdeef0','#101e35','#102540','#fbe6b9','#fbe6b9','#102540','#101e35','#bdeef0'];
  const accent=['','#f6bb34','#7d2027','#7d2027','#85c9d3','#85c9d3','#7d2027','#7d2027','#f6bb34'];
  let panels=[];
  const canHover=matchMedia('(hover:hover)');
  // Scrolling a drawing under a stationary mouse should leave it intact.
  let pointerMotion=0;
  document.addEventListener('pointermove',e=>{
    if(e.pointerType!=='touch'&&(e.movementX||e.movementY))pointerMotion++;
  },{passive:true});
  // Cache projected positions to fit the rotating outline inside the type margins.
  const screen=new Float32Array(24000);
  function project(paths,ca,sa,cb,sb,w,h,id){
    let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity,n=0;
    for(const path of paths)for(const [x,y,z] of path){
      const rz=z*ca-x*sa,d=rz*cb+y*sb,scale=5/(5-d);
      const X=(x*ca+z*sa)*scale,Y=(rz*sb-y*cb)*scale;
      screen[n++]=X;screen[n++]=Y;screen[n++]=d;
      left=Math.min(left,X);right=Math.max(right,X);
      top=Math.min(top,Y);bottom=Math.max(bottom,Y);
    }
    const radius=Math.min(w,h)*scales[id]*1.05;
    return {left,right,top,base:bottom,radius};
  }
  function mount(){
    panels=Array.from(document.querySelectorAll(".sculpture, .frame-curve, .story-curve"),el=>{
      const id=Number(el.dataset.edition);
      const card=el.closest('.project-card');
      const next=el.classList.contains("next-art");
      const region=card||el.parentElement;
      if(id&&!next) el.style.setProperty('--link-name','edition-'+id);
      return {el,id,card,next,region,sample:region.querySelector(".work-sample"),mouse:pointerMotion,paths:id?model(id):null,c:el.getContext('2d'),x:0,y:0,p:0};
    });
  }
  function circle(c,x,y,r,fill){
    c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=fill;c.fill();
  }
  // A single thread arrives from the adjacent print. Each strand grows along
  // that thread, opens in depth, and can unfold back into its source material.
  function sculpture(s,w,h,t,mx,my,hit,still,dt){
    const {id,c,paths,card,next,region}=s;
    const dark=next||Boolean(card&&([1,4,5,8].includes(id)));
    const color=card?ink[id]:!next?"#102540":'#94e4f5',highlight=card?accent[id]:!next?"#7d2027":'#f6bb34';
    const active=hit&&!still&&!next;
    const sample=s.sample;
    const expanded=card?.classList.contains('previewing');
    // On touch screens the explicit Preview control replaces hover.
    const inside=active&&my>.15*h&&my<.86*h&&mx>w*.1&&mx<w*.9&&canHover.matches;
    if(!inside||s.scroll!==scrollY||expanded)s.entered=null;
    else if(s.mouse!==pointerMotion&&s.entered==null)s.entered=t;
    s.mouse=pointerMotion;
    s.scroll=scrollY;
    const hover=inside&&s.entered!=null&&t-s.entered>.38;
    const target=expanded||hover?1:0;
    const lag=1-expDecay(dt,target ? .28 : .20);
    s.p=still?Number(!!expanded):s.p+(target-s.p)*lag;
    if(Math.abs(s.p-target)<.001)s.p=target;
    const fold=s.p*s.p*(3-2*s.p);
    const inkIn=clamp((fold-.46)/.54);
    if(sample&&s.lastInk!==inkIn){
      s.lastInk=inkIn;
      sample.style.opacity=inkIn;
      sample.style.visibility=inkIn>0?'visible':'hidden';
    }
    if(fold===1&&expanded)return;
    const progress=still||next?1:card?Number(region.dataset.visible??0):clamp(t*.9);
    const follow=1-expDecay(dt,.15);
    s.x+=((active?mx/w*2-1:0)-s.x)*follow;
    s.y+=((active?my/h*2-1:0)-s.y)*follow;
    const depthShift=still?0:clamp((innerHeight-s.el.getBoundingClientRect().top)/(innerHeight+h))-.5;
    const a=angle[id]+.21*sin(t*.44+id*.57)+s.x*.62+.58*depthShift;
    const b=pitch[id]+.075*sin(t*.65)+s.y*.39-depthShift*.32;
    const {radius,left,right,top,base}=project(paths,cos(a),sin(a),cos(b),sin(b),w,h,id);
    const full=next ? .90 : .69;
    const unit=Math.min((full*h)/(base-top),w*(next ? .94 : .81)/(right-left),radius*1.65);
    const cx=w*.5-unit*(left+right)/2,cy=h*.503-unit*(top+base)/2;
    const weight=Math.max(.73,Math.min(1.28,h/340))*(next ? .65 : 1);
    const offset=h*.54;
    const lineAt=u=>offset+sin(PI*u)*h*(.15*sin(t*.74+u*6+id)+.08*cos(10*u-t*.51));
    // The marker and tail are drawn on the very same path as the entering ink.
    c.lineWidth=.85;c.lineJoin='round';c.strokeStyle=color;
    if(!next){
      c.beginPath();c.globalAlpha=.48*(1-fold);
      for(let i=0;i<=100;i++)c.lineTo(w*i/100,lineAt(i/100));
      c.stroke();
      const k=(t*.09+id*.35)%1;
      for(let i=0;i<26;i++){
        const u=(k-i*.006+1)%1;
        c.globalAlpha=(1-i/26)*(1-fold);
        circle(c,w*u,lineAt(u),i===0?3.3:1.1,highlight);
      }
      c.globalAlpha=.27*(1-fold);
      c.setLineDash([1,5]);c.beginPath();
      c.ellipse(w*.5,h*.51,w*.438,h*.258,-.23+.09*s.y,0,tau);c.stroke();
      c.setLineDash([]);
    }
    // A warm satellite throws a second colour through the geometric study.
    const moonAngle=-1.03+sin(.4*t+id)*.46+depthShift;
    const moonX=w*(.5+.38*cos(moonAngle)),moonY=h*(.51+.29*sin(moonAngle));
    if(!next){
      c.globalAlpha=progress*(1-fold);
      const R=Math.min(w,h)*.058;
      circle(c,moonX,moonY,R,highlight);
      c.save();c.translate(moonX,moonY);c.rotate(-.4);
      c.clip();c.lineWidth=.75;c.strokeStyle=color;
      for(let i=-R;i<R*.19;i+=3){c.beginPath();c.moveTo(i,-R);c.lineTo(i,R);c.stroke();}
      c.restore();c.strokeStyle=color;
    }
    const img=sample?.querySelector('img');
    const ratio=img?.naturalWidth?img.naturalWidth/img.naturalHeight:1.55;
    const H=Math.min(h*.65,w*.74/ratio),W=H*ratio;
    const specks=[];
    let count=0;
    for(let k=0;k<paths.length;k++){
      const path=paths[k],index=k/paths.length;
      const start=clamp((progress-.34*index)*1.54);
      // Give the different models a distinct rhythm without moving their frames.
      const thread=1-pow(1-start,3);
      const open=clamp(fold*1.37-.35*index);
      c.beginPath();
      let depth=0;
      for(let j=0;j<path.length;j++,count++){
        const v=j/(path.length-1),i=count*3,d=screen[i+2];
        const u=clamp(thread*1.68-v*.67);
        const settle=u*u*(3-2*u);
        const along=clamp(.5+.38*screen[i]/(right-left)+.36*(v-.5));
        const slice=k%2?v:1-v;
        let X=cx+unit*screen[i],Y=cy+unit*screen[i+1];
        const travel=id%3===0?sin(PI*v):id%3===1?cos(index*tau):sin(index*4*PI+v*6);
        X+=((along*w-X)+h*.31*travel*settle)*(1-settle);
        Y+=(lineAt(along)-Y)*(1-settle);
        // The vertices become a set of parallel print rows, then yield to the original.
        X+=(w*.5+W*(slice-.5)-X)*open;
        Y+=(h*.505+H*(index-.5)-Y)*open+sin(PI*open)*travel*H*.27;
        if(active){
          const dx=X-mx,dy=Y-my;
          const f=clamp(1-(dx*dx+dy*dy)/(.05*h*h))*(1-open);
          X+=dx*f*.36;Y+=dy*f*.36;
        }
        depth+=d;
        if(v>thread*1.4&&thread<.72)continue;
        c.lineTo(X,Y);
        const lit=(j===Math.floor((t*.114+k*.237)%1*path.length)&&path.length>10&&k%3===0);
        if(lit||count%9===0||j===0&&id===1)specks.push([X,Y,lit,d]);
      }
      const fade=(1-inkIn)*clamp(thread*3.8);
      c.globalAlpha=clamp(.58+depth/path.length*.24+.105*sin(k*.42+t))*fade;
      c.lineWidth=weight*(k%6===0?1.57:1);
      c.strokeStyle=k%11===0&&id!==1?highlight:color;
      c.stroke();
    }
    for(const [x,y,lit,d] of specks){
      c.globalAlpha=(1-inkIn)*clamp(.74+d*.22)*clamp(progress*5);
      if(lit)circle(c,x,y,2.45*weight,highlight);
      else{const r=weight*(1.4+d*.29);c.fillStyle=dark?'#fffbe8':color;c.fillRect(x-r/2,y-r/2,r,r);}
    }
    c.globalAlpha=1;
  }
  const expDecay=(dt,seconds)=>Math.exp(-Math.min(dt,.06)/seconds);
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
      c.strokeStyle=frame?'#1c2d956b':'#0087a599';c.lineWidth=.85;c.beginPath();
      for(let i=0;i<=100;i++)c.lineTo(...point(i/100));
      c.stroke();
      for(let j=0;j<6;j++)circle(c,...point((j/6+k*.04+t*.052)%1),j===0?2.8:1.35,j===0?'#e84a3c':'#007188');
    }
  }
  function render(t,pointer,still,dt){
    for(const s of panels){
      const {el,c}=s,box=el.getBoundingClientRect();
      if(box.top>innerHeight||box.bottom<0||!box.width){s.entered=null;s.mouse=pointerMotion;continue;}
      const w=el.clientWidth,h=el.clientHeight,d=Math.min(1.65,devicePixelRatio||1);
      const W=Math.round(w*d),H=Math.round(h*d);
      if(el.width!==W||el.height!==H){el.width=W;el.height=H;}
      c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,w,h);
      const mx=pointer.x-box.left,my=pointer.y-box.top,hit=mx>=0&&mx<w&&my>=0&&my<h&&!still;
      if(s.paths)sculpture(s,w,h,t,mx,my,hit,still,dt);
      else curve(s,w,h,t,mx,my,hit);
    }
  }
  window.editions={mount,render};
})();
