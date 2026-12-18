(() => {
  "use strict";
  const $ = (s, root = document) => root.querySelector(s);
  const all = s => Array.from(document.querySelectorAll(s));
  const tau = Math.PI * 2, sin = Math.sin, cos = Math.cos;
  const mix = (a,b,t) => a + (b-a)*t;
  const clamp = t => Math.max(0,Math.min(1,t));
  const ease = (a,b,t) => { const q=clamp((t-a)/(b-a)); return q*q*(3-2*q); };
  const sky = $("#sky"), score = $("#score"), hero = $(".hero"), moon = $("#moon");
  const cover = $(".cover"), copy = $(".hero-copy"), cue = $(".scroll-cue");
  const head = $(".site-header"), root = document.documentElement;
  const blue="#102540", lime="#f6bb34", paper="#fff8e9";
  const paused=()=>root.classList.contains("paused");
  let frame, started=false, scenes=[], art=[], links=[], clock=0, last=0, phaseIndex=4;
  let pointer={x:-1000,y:-1000}, pulse=-10, activeKey=-1, flash=-10;
  let seed=9231;
  const random=()=>((seed=seed*16807%2147483647)/2147483647);
  const stars=Array.from({length:450},()=>[random(),random(),random(),random()]);
  const notes=["D5","F5","A5","G5","E5","C5","E5","D5"];
  const pitches=[587.33,698.46,880,783.99,659.26,523.25,659.26,587.33];
  const phases=["New moon","Waxing crescent","First quarter","Waxing gibbous","Full moon","Waning gibbous","Last quarter","Waning crescent"];

  // An elliptical terminator changes sides after the full moon.
  function phase(i) {
    const side=i<=4?1:0, bend=Math.cos(i*tau/8);
    const line=Math.abs(bend)<.001?"L12 2":'A'+Math.abs(10*bend)+' 10 0 0 '+(bend>0?1-side:side)+' 12 2';
    return '<svg class="phase" aria-hidden="true" viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="12" r="10" fill="none" stroke="currentColor"/><path d="M12 2 A10 10 0 0 '+side+' 12 22 '+line+'Z"/></svg>';
  }

  function canvas(el) {
    const w=el.clientWidth, h=el.clientHeight, d=Math.min(devicePixelRatio||1,1.65);
    const ctx=el.getContext("2d");
    if(el.width!==Math.round(w*d)||el.height!==Math.round(h*d)){
      el.width=Math.round(w*d);el.height=Math.round(h*d);
    }
    ctx.setTransform(d,0,0,d,0,0);
    ctx.clearRect(0,0,w,h);
    return [ctx,w,h];
  }
  function dot(c,x,y,r,color) {
    c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,tau);c.fill();
  }
  function line(c,x,y,X,Y,color,width=1) {
    c.lineWidth=width;c.strokeStyle=color;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke();
  }
  function path(c,n,point,color,width=1){
    c.lineWidth=width;c.strokeStyle=color;c.beginPath();
    for(let i=0;i<=n;i++) c.lineTo(...point(i/n));
    c.stroke();
  }
  function spark(c,x,y,r,color){
    c.fillStyle=color;c.beginPath();c.moveTo(x-r,y);
    for(const [dx,dy] of [[0,-1],[1,0],[0,1],[-1,0]]) c.quadraticCurveTo(x,y,x+r*dx,y+r*dy);
    c.fill();
  }
  // Generate a grainy lunar surface once, then shade it with the phase mask.
  let surface;
  function lunarTexture(){
    const t=document.createElement("canvas");t.width=t.height=420;
    const g=t.getContext("2d");
    g.fillStyle="#ffdc74";g.fillRect(0,0,420,420);
    for(let i=0;i<1300;i++){
      const x=random()*420,y=random()*420,r=2+random()**6*45;
      const sea=sin(x/34)+sin(y/47)+cos((x-y)/32);
      dot(g,x,y,r,sea>.5?"#a2452230":"#de581410");
      if(i%5===0)dot(g,x+r*.22,y,r*.82,"#fffdf030");
    }
    for(let i=0;i<24000;i++)dot(g,random()*420,random()*420,random()*1.55,"#7d202734");
    return t;
  }
  let phaseFrom=3,phaseAt=-10;
  function drawMoon(){
    const [c,w,h]=canvas($("canvas",moon));
    const r=w/2-1;
    if(r<=0)return;
    surface ||= lunarTexture();
    const a=mix(phaseFrom,phaseFrom+1,paused()?1:ease(0,.6,clock-phaseAt))*tau/8;
    c.save();c.translate(w/2,h/2);
    c.beginPath();c.arc(0,0,r,0,tau);c.clip();
    c.drawImage(surface,-r,-r,r*2,r*2);
    c.fillStyle="#10243bea";
    for(let y=-r;y<r;y++){
      const b=Math.sqrt(r*r-y*y),edge=b*cos(a);
      c.fillRect(sin(a)>=0?-b:-edge,y,b+edge,1.05);
    }
    c.restore();c.strokeStyle="#101931";c.lineWidth=1.5;c.stroke();
  }
  const points=hero?window.joya.dots().map(([x,y])=>[x,y,random(),random()]):[];
  const portrait=$('.engraving'), marks=[];
  let touchAt=-10;
  function readInk(){
    const img=portrait;
    function sample(){
      const size=184, stamp=document.createElement('canvas');
      stamp.width=stamp.height=size;
      const g=stamp.getContext("2d");
      g.drawImage(img,0,0,size,size);
      try{
        const rgba=g.getImageData(0,0,size,size).data;
        for(let i=0;i<size*size;i++){
          if(rgba[i*4]>84 && random()<.42)
            marks.push([(i%size)/size,Math.floor(i/size)/size,random(),random()]);
        }
      }catch{} // file:// can block pixel reads; keep the illustration.
      refresh();
    }
    if(img.naturalWidth)sample();else img.addEventListener("load",sample,{once:true});
  }
  function scatter(c,box,leave,xTarget,yTarget,turn,hand){
    const ink=marks;
    if(!ink.length||paused())return;
    const rect=portrait.getBoundingClientRect();
    const px=pointer.x,py=pointer.y-box.top;
    const time=clock-pulse;
    const jump=time<1.2?sin(Math.PI*time/1.2):0;
    const alpha=sin(leave*Math.PI);
    if(!alpha&&!jump&&!turn&&(px<rect.left-90||pointer.y<rect.top-90||px>rect.right+90))return;
    c.globalAlpha=1-leave*.7;
    for(let i=0;i<ink.length;i++){
      const [u,v,z,q]=ink[i];
      if(u<.33&&v<.63&&hand>.02)continue;
      const x=rect.left+u*rect.width,y=rect.top-box.top+v*rect.height;
      const dx=x-px,dy=y-py,ds=dx*dx+dy*dy;
      const dust=u>.66&&v<.47?turn*.48:0;
      if(!alpha&&!jump&&!dust&&ds>8100)continue;
      const push=ds<8100?(1-Math.sqrt(ds)/90)**2:0;
      const d=alpha*(15+z*box.width*.13)+jump*q*38+push*36+dust*z*52;
      const a=q*tau+clock*.38;
      const X=mix(x,xTarget,leave)+cos(a)*d+dx*push,Y=mix(y,yTarget,leave)+sin(a)*d+dy*push;
      const amplitude=Math.max(alpha,jump*.6,push,dust*.75);
      if(i%12===0)line(c,X,Y,X+cos(a)*amplitude*16,Y+sin(a)*amplitude*16,"#cfe1ff99",.85);
      c.fillStyle=i%9?z>.5?"#fffbde":"#5fe2ee":lime;
      const r=(1.1+z*2)*amplitude;
      c.fillRect(X,Y,r,r);
    }
    c.globalAlpha=1;
  }
  // Draw an arc from the period after Zhang to the moon, in the same coordinates as the artwork.
  function signature(c,w,box,x,y,p,leave){
    const stop=$('.hero-stop').getBoundingClientRect();
    const ax=stop.left+stop.width*.5,ay=stop.top-box.top+stop.height*.5;
    const progress=ease(.005,.278,p),mobile=w<=800;
    const bend=Math.min(w*.052,90);
    const hem=mobile?cover.getBoundingClientRect().bottom-box.top:0;
    const curve=(u,k)=>{
      const swell=sin(Math.PI*u),a=clock*.55+u*6;
      if(mobile){
        // Skirt the name and the portrait on stacked layouts.
        const v=1-u;
        return [v**3*ax+3*v*v*u*w*1.13-3*v*u*u*w*.32+u**3*x+swell*(k-2)*4,
          v**3*ay+3*v*v*u*(hem-12)+3*v*u*u*(hem+8)+u**3*y+swell*(4*sin(a)+(k-2)*5)];
      }
      return [mix(ax,x,u)+swell*(k-2)*2,
        mix(ay,y,u)+swell*(bend*(.22*sin(a)-.63)+(k-2)*(4+progress*3))];
    };
    c.save();c.globalAlpha=(1-leave)*(mobile?.28:1);
    for(let k=0;k<5;k++){
      path(c,80,u=>curve(u,k),k===2?'#101931da':'#007795ab',k===2?1.15:.74);
      for(let j=0;j<5;j++){
        const u=(clock*.062+j*.2+k*.11)%1;
        dot(c,...curve(u,k),k===2?1.85:1,k===2?'#d24923':blue);
      }
    }
    c.globalAlpha=1-leave;
    if(progress>0){
      c.globalAlpha*=1-ease(.76,.98,progress);
      for(let i=0;i<15;i++)dot(c,...curve(Math.max(0,progress-i*.012),2),stop.width*.36*(1-i/15),'#d24923');
      spark(c,...curve(progress,2),stop.width*.77+5*progress,'#ffca83');
    }
    c.restore();
  }
  let breath=0, pitchTime=-5, scorePhase=4, previousPhase=4, phaseStart=-5;
  const aqua="#85c9d3", orange="#ef6531", night="#101e35";

  // A continuous phase angle makes the terminator travel across the disc.
  function currentPhase(){
    return mix(previousPhase,scorePhase,paused()?1:ease(0,.38,clock-phaseStart));
  }
  function selectPhase(i){
    previousPhase=currentPhase();
    scorePhase=i+8*Math.round((previousPhase-i)/8);
    phaseStart=clock;
  }
  function disc(c){
    surface ||= lunarTexture();
    c.save();
    dot(c,20,13,252,orange);
    c.beginPath();c.arc(0,0,252,0,tau);c.clip();
    c.drawImage(surface,-252,-252,504,504);
    c.fillStyle="#ffbc1270";c.fillRect(-252,-252,504,504);
    // One semicircle and one elliptical arc form the unlit part.
    const a=currentPhase()*tau/8, direction=sin(a)>=0?1:-1;
    c.scale(direction,1);
    c.beginPath();c.arc(0,0,252,Math.PI/2,1.5*Math.PI);
    c.ellipse(0,0,252*Math.abs(cos(a)),252,0,-Math.PI/2,Math.PI/2,cos(a)<0);
    c.fillStyle="#092b48ef";c.fill();
    c.restore();
    c.strokeStyle="#fff0bfaa";c.lineWidth=1.5;c.beginPath();c.arc(0,0,252,0,tau);c.stroke();
  }

  // Draw the instrument in its own coordinate system. Eight pads respond to the keyboard.
  function silverFlute(c,energy){
    c.save();
    c.rotate(-.46+.018*sin(clock*.64));
    const metal=c.createLinearGradient(0,-19,0,19);
    ["#497991",paper,"#bce8eb","#547993","#152d49","#86c8da",paper].forEach((v,i)=>metal.addColorStop(i/6,v));
    const band=(x,width,height,fill)=>{
      c.fillStyle=fill;c.strokeStyle=night;c.lineWidth=2;
      c.fillRect(x,-height/2,width,height);c.strokeRect(x,-height/2,width,height);
    };
    band(-448,896,37,metal);
    line(c,-446,-11,445,-11,"#ffffff",2);
    for(const x of [-448,-438,-348,-340,143,150,213,219,432,441])band(x,6,42,x===441?lime:metal);
    for(const y of [-20,-15]){
      line(c,-420,y,133,y,night,5);line(c,-421,y-1,133,y-1,paper,2);
    }
    for(const x of [-416,-347,-272,-165,-89,-17,54,131]){
      dot(c,x,-18,6,night);dot(c,x,-19,4,paper);
    }
    for(const [i,x] of [-396,-367,-315,-276,-238,-195,-152,-107,-66,-26,20,63,104].entries()){
      const selected=[2,3,4,6,7,8,10,11].indexOf(i);
      const lit=activeKey>=0&&selected===activeKey;
      const y=(i%3===1?-4:2)+ (lit?3:0), r=i>1?17:12;
      line(c,x-8,-19,x,y,night,7);line(c,x-8,-19,x,y,paper,3);
      if(lit)dot(c,x,y,r+11+12*energy,"#fef7c466");
      dot(c,x,y,r+2,night);dot(c,x,y,r,metal);dot(c,x,y,r-3,night);
      dot(c,x,y,r-5,lit?orange:paper);dot(c,x,y,r-8,lit?lime:"#aacacd");
      dot(c,x-3,y-3,2.8,paper);
      if(lit)spark(c,x,y,11,paper);
    }
    c.beginPath();c.ellipse(363,-4,37,21,0,0,tau);
    c.fillStyle=metal;c.fill();c.stroke();
    c.beginPath();c.ellipse(363,-6,17,9,0,0,tau);c.fillStyle=night;c.fill();
    c.restore();
  }

  function flute(){
    const el=$(".harmonics");
    const rect=el.getBoundingClientRect();
    if(!rect.width||rect.bottom<0||rect.top>innerHeight)return;
    const [c,w,h]=canvas(el),still=paused(),energy=still?0:breath;
    const entry=still?1:ease(0,rect.height*.76,innerHeight-rect.top);
    const drift=still?0:clamp((pointer.x-rect.left)/rect.width)-.5;
    c.save();c.translate(w/2,h/2);c.scale(w/1000,w/1000);
    for(let i=0;i<125;i++){
      const [u,v,z]=stars[i];
      const x=950*(u-.5),y=625*(v-.5);
      const near=still?0:clamp(1-Math.hypot(rect.left+w/2+x*w/1000-pointer.x,rect.top+h/2+y*w/1000-pointer.y)/105);
      if(near>0)line(c,x,y,(pointer.x-rect.left-w/2)*1000/w,(pointer.y-rect.top-h/2)*1000/w,'rgba(133,201,211,'+near*.6+')',1.2);
      dot(c,x,y,1+z*1.4,i%4?"#c0e8ea90":lime);
    }
    c.save();
    c.scale(.75+.25*entry,.75+.25*entry);
    for(let i=0;i<144;i++){
      const a=i*tau/144+clock*.023;
      const r=(i%6===0?302:290)+energy*18*(1+sin(i*.7));
      line(c,282*cos(a),282*sin(a),r*cos(a),r*sin(a),i%6===0?lime:"#85c9d396",1.5);
    }
    // Five orbiting lines form the musical staff, behind and in front of the moon.
    const orbit=(t,k)=>{
      const r=456+k*7;
      const y=(135+k*11)*sin(t)+energy*22*sin(8*t+clock*7+k*.35);
      const x=r*cos(t);
      return [x*.97-y*.22,y*.97+x*.22];
    };
    function staffHalf(front){
      const offset=front?0:Math.PI;
      for(let k=-2;k<=2;k++){
        const track=u=>orbit(offset+u*Math.PI,k);
        path(c,100,track,front?(k===0?paper:"#8ed4dcdb"):"#85c9d385",k===0?2.4:1.4);
        for(let i=0;i<10;i++){
          const u=(clock*.043+i/10+k*.131+1)%1;
          dot(c,...track(u),i%4?2.1:4.2,i%4?paper:orange);
        }
        if(energy>0)dot(c,...track(clamp((clock-pitchTime)*2.1)),energy*12+2,paper);
      }
    }
    staffHalf(false);
    disc(c);
    staffHalf(true);
    c.restore();
    spark(c,-333,-189,46+5*sin(clock*1.4),lime);
    spark(c,-386,-137,12,aqua);
    spark(c,322,202,30+energy*24,paper);
    spark(c,383,248,13,orange);
    c.rotate((entry-1)*.33);
    c.translate(0,4*sin(clock*.85)+drift*7);
    silverFlute(c,energy);
    c.restore();
  }
  const trail=[];
  function cursor(c,dark){
    if(paused()||pointer.x<0||touchAt>=0)return;
    const {x,y}=pointer;
    const ink=dark?"#ffdc74":"#7d2027";
    for(let i=0;i<trail.length;i++){
      const p=trail[i],life=1-(clock-p.time)/.46;
      if(life<=0)continue;
      c.globalAlpha=life*.85;
      dot(c,p.x+sin(i)*6*(1-life),p.y-16*(1-life),1.6*life,ink);
    }
    c.globalAlpha=1;
    for(let i=0;i<19;i++){
      const a=stars[i][0]*tau+clock*.56,r=11+stars[i][1]*18+sin(clock*2+i)*3;
      dot(c,x+r*cos(a),y+r*sin(a),i%4?.98:1.36,i%4?ink:"#ff774c");
    }
  }
  function staff(c,w,y,t,amp,color,spread=7) {
    function height(u,k) {
      return y+(k-2)*spread+amp*(sin(8*u+t+.24*k)+.36*sin(16*u-t))*(.45+.55*sin(Math.PI*u));
    }
    for(let k=0;k<5;k++){
      path(c,130,u=>[w*u,height(u,k)],color,.9);
      for(let i=0;i<7;i++){
        const u=(i/7+t*.031+k*.203)%1;
        dot(c,w*u,height(u,k),i===0?3:1.5,color);
      }
    }
    return height;
  }

  let scrollBeat;
  function overture(dt){
    const box=hero.getBoundingClientRect();
    if(box.bottom<0){scrollBeat=1;return;}
    const [c,w,h]=canvas(sky);
    const target=paused()?0:clamp(scrollY/Math.max(1,$("#overture").offsetHeight-h));
    // Dampen wheel steps without taking over native scrolling or navigation.
    if(scrollBeat==null||paused()||box.top<0)scrollBeat=target;
    scrollBeat+=(target-scrollBeat)*(1-Math.exp(-dt/.135));
    if(Math.abs(target-scrollBeat)<.00008)scrollBeat=target;
    const p=scrollBeat;
    const leave=ease(.279,.41,p), zoom=ease(.28,.458,p);
    const hand=ease(.003,.264,p),turn=sin(hand*Math.PI);
    const narrow=w<=800;
    if(leave<1){
      const tip=window.drawGesture(hand,clock,paused());
      // Both anchors use the same 430-unit space as the engraving.
      const radius=44-6*hand;
      const X=tip.x-5*turn,Y=tip.y-radius-2-6*turn;
      moon.style.transform='translate('+((X-67.37)*.9/.86)+'%, '+((Y-11)*.9/.86)+'%) scale('+radius/47.78+')';
    }
    copy.style.transform='translate3d('+(narrow?0:leave*23)+'%, '+(-leave*64)+'px,0)';
    cover.style.transform='translate3d('+(-leave*13)+'%, '+(leave*5)+'%,0)';
    const anchor=moon.getBoundingClientRect();
    const x=mix(anchor.left+anchor.width/2,w*.5,zoom);
    const y=mix(anchor.top-box.top+anchor.height/2,h*.47,zoom);
    const r=anchor.width*.5;
    copy.style.opacity=cover.style.opacity=1-leave;
    cue.style.opacity=1-ease(0,.095,p);
    $('.hero-stop').style.opacity=1-ease(.012,.045,p);
    cover.style.visibility=copy.style.visibility=cue.style.visibility=leave===1?'hidden':'visible';
    if(leave<1){
      const bounds=$(".print img").getBoundingClientRect();
      // Printed registration stars follow the outer edge of the portrait.
      c.save();
      c.globalAlpha=1-leave;
      const size=bounds.width, top=bounds.top-box.top;
      const shine=1+.09*sin(clock*1.5);
      spark(c,bounds.left+size*.86,top+.105*size,.044*size*shine,paper);
      spark(c,bounds.left+size*.925,top+.078*size,.013*size,'#7d2027');
      spark(c,bounds.left+size*.058,top+.84*size,.026*size*shine,'#7d2027');
      c.restore();
      const inkX=bounds.left, inkY=bounds.top-box.top, span=bounds.width;
      // Carry the illustrated strands through the seam and into the sky.
      c.globalAlpha=(1-leave)*.8;
      for(let k=0;k<5;k++){
        const wind=u=>[inkX+span*(.71+.47*u),
          inkY+span*(.34+.026*k-.09*u+.037*sin(u*7+clock*.57+k*.22))];
        const hem=u=>[inkX+span*(1.14-u*1.32),
          inkY+span*(.91+.013*k+.046*sin(u*7.5-clock*.55+k*.15)+.12*u*u)];
        for(const curve of [wind,hem]){
          path(c,78,curve,"#5dd9ed8c",.88);
          for(let n=0;n<14;n++){
            const u=(n*.071+clock*.045+.11*k)%1;
            dot(c,...curve(u),.7+u,n===0?lime:"#f6f5ffad");
          }
        }
      }
      c.globalAlpha=1;
      signature(c,w,box,x,y,p,leave);
      scatter(c,box,leave,x,y,turn,hand);
      drawMoon();
      c.globalAlpha=1-leave;
      for(const [u,v,z,q] of stars){
        const X=u*w+sin(clock*.38+q*20)*7,Y=v*h+cos(clock*.4+z*30)*8;
        const dx=X-pointer.x,dy=Y-pointer.y+box.top,d=Math.hypot(dx,dy);
        if(d<126&&!paused()&&z>.45){
          line(c,X,Y,pointer.x,pointer.y-box.top,'rgba(0,97,124,'+(.57*(1-d/126))+')');
          dot(c,X,Y,1.5,blue);
        }
        if(u<.46&&v>.15&&v<.87)continue;
        if(z>.989)spark(c,X,Y,6+sin(clock+u*10)*3,"#d24923");
        else dot(c,X,Y,.35+z*.98,'rgba(22,55,84,'+(.43+.35*cos(clock+q*15))+')');
      }
      c.save();c.translate(x,y);c.rotate(-.34+sin(clock*.5)*.07);
      for(let i=0;i<3;i++){
        const orbit=a=>[r*(1.76+.14*i)*cos(a),r*(.38+.045*i)*sin(a)];
        path(c,130,t=>orbit(-.95+t*5.04),i===0?"#10324c":"#007991bd",.86);
        const a=-.95+((clock*.7+i*1.8)%5.04);
        dot(c,...orbit(a),3-i*.45,i===1?"#7d2027":paper);
      }
      c.restore();
      if(clock-pulse<1){
        const b=clock-pulse;
        for(let i=0;i<85;i++){
          const a=i*2.4,s=r*(1+b*(.8+stars[i][0]));
          line(c,x+s*cos(a),y+s*sin(a),x+(s+14)*cos(a),y+(s+14)*sin(a),'rgba(232,74,60,'+(1-b)+')');
        }
      }
      c.globalAlpha=1;
    }
    if(!p)return;
    // The orbit expands into the paper behind the wordmark.
    const aperture=ease(.325,.515,p), flight=sin(Math.PI*zoom);
    if(zoom>0 && zoom<1){
      for(const [a,b,z] of stars){
        const d=(b+zoom*.75)%1* Math.hypot(w,h)*.65;
        const dx=cos(a*tau),dy=sin(a*tau);
        line(c,x+d*dx,y+d*dy,x+(d+flight*z*110)*dx,y+(d+flight*z*110)*dy,'rgba(0,97,124,'+(.64*flight)+')',.5+z);
      }
    }
    if(aperture>0){
      const radius=aperture*Math.hypot(w,h)*.56;
      if(aperture===1){c.fillStyle=paper;c.fillRect(0,0,w,h);}
      else{
        c.save();
        for(let j=6;j>=1;j--){
          c.beginPath();c.arc(x,y,radius+j*7,0,tau);
          c.strokeStyle=j===2?'#f6bb34':'#fbf8f097';c.lineWidth=j===2?1.7:.8;c.stroke();
          const theta=j*5.1+aperture*4.5+clock*.23;
          dot(c,x+(radius+j*7)*cos(theta),y+(radius+j*7)*sin(theta),3,j%2?lime:'#ff8959');
        }
        dot(c,x,y,radius,paper);
        c.restore();
      }
    }
    if(p<.36)return;
    const join=ease(.348,.522,p),release=ease(.719,.978,p);
    const size=Math.min(w*.74,h*1.15,1050), base=h*(.45+.05*release);
    c.globalAlpha=join;
    const scoreIn=ease(.416,.633,p);
    // Wide harmonics surround the lettering, then draw into one score.
    const amp=Math.min(h*.15,w*.165);
    const time=clock*.23;
    const height=staff(c,w,base,time,amp,'rgba(0,129,158,'+(.69*release)+')',size*.027);
    if(scoreIn>0){
      c.save();
      for(let k=0;k<16;k++){
        const band=k/15;
        const strand=u=>{
          const loop=(band-.5)*amp*(.35+1.35*cos(5*u-time)) + amp*(sin(u*8+time)+.2*sin(14*u-time));
          const side=k<8?-1:1;
          const around=side*(size*(side>0?.255:.205)+10)+loop*.45;
          const offset=mix(around,loop,ease(.715,.975,p));
          return [w*u,base+offset];
        };
        c.globalAlpha=scoreIn*(.94-.42*release);
        path(c,160,strand,k===8||k===7?'#d24923':k%4===0?'#00a6c7':'#00a6c794',k%4===0?1.7:1.05);
        const u=(clock*.033+k*.078)%1;
        dot(c,...strand(u),k%4===0?3.2:1.75,k%3===0?'#f06c42':blue);
      }
      c.restore();
    }
    const hold=join*(1-release);
    const reach=Math.min(86,size*.28);
    const solid=ease(.49,.536,p)*(1-ease(.707,.80,p));
    if(solid){
      c.globalAlpha=solid;
      window.joya.draw(c,w/2,base,size,blue,"#d24923");
      c.globalAlpha=1-solid*.91;
    }
    for(const [a,b,u,v] of points){
      const angle=u*tau+clock*.07;
      const originX=x+cos(angle)*(v*w*.7),originY=y+sin(angle)*v*h;
      const X=mix(mix(originX,w/2+a*size,join),w*u,release);
      const Y=mix(mix(originY,base+b*size,join),height(u,Math.floor(v*5)),release);
      const j=sin(release*Math.PI)*Math.min(h*.068,w*.08);
      const dx=X-pointer.x,dy=Y+box.top-pointer.y;
      const pull=hold*clamp(1-(dx*dx+dy*dy)/(reach*reach))**2;
      c.fillStyle=v>.95?'#d24923':blue;
      const d=Math.max(1.5,size*.006)*(1-.56*release);
      const px=X+sin(u*41)*j+pull*(dx+cos(angle)*10);
      const py=Y+cos(v*82)*j+pull*(dy+sin(angle)*10);
      c.fillRect(px,py,d,d);
      if(pull>.06&&v>.96) line(c,px,py,pointer.x,pointer.y-box.top,'rgba(0,129,158,'+(.55*pull)+')',.85);
    }
    if(hold>.01){
      c.globalAlpha=hold;
      const orbit=a=>[w*.5+size*.61*cos(a),base+size*(.212*sin(a)-.093*cos(a))];
      c.save();
      c.setLineDash([2,5]);
      path(c,220,u=>orbit(u*tau),'#2139af57',1);
      c.restore();
      const theta=clock*.42+2;
      for(let i=0;i<38;i++){
        dot(c,...orbit(theta-i*.013),(1-i/38)*Math.min(4,size*.009),blue);
      }
      spark(c,...orbit(theta),Math.min(size*.028,16),"#d24923");
    }
    c.textAlign='center';c.fillStyle=blue;
    c.font='600 12px Menlo, monospace';
    c.globalAlpha=join*(1-ease(.01,.28,release));
    c.fillText("J I A Y U E    Z H A N G",w/2,base+size*.34+34);
    c.globalAlpha=ease(.55,1,release);
    c.fillText("08 PHASES    /    08 PROJECTS",w*.5,h*.84);
    c.globalAlpha=1;
  }

  // A still crescent. Only the broken reflection responds to the breeze.
  function lagoon(c,w,h,t,el){
    const d=Math.min(w,h), X=w*.5, Y=h*.374, r=d*.239, sea=h*.67;
    if(!d)return;
    const rect=el.getBoundingClientRect();
    const px=pointer.x-rect.left,py=pointer.y-rect.top;
    const breeze=paused()?0:clamp(1-Math.hypot(px-X,py-sea)/(d*.55));
    const haze=c.createRadialGradient(X,Y,r*.55,X,Y,r*1.54);
    haze.addColorStop(0,'#a7bbff49');haze.addColorStop(.45,'#899cff26');haze.addColorStop(1,'#6582ff00');
    c.fillStyle=haze;c.fillRect(0,0,w,h);
    c.save();
    for(const [u,v,z,q] of stars.slice(0,158)){
      const x=w*u,y=h*v*.685;
      if(Math.hypot(x-X,y-Y)<r*1.1)continue;
      c.globalAlpha=clamp(1.4-Math.hypot(x-X,y-Y)/(d*.4))*(.66+.31*cos(t*.72+q*12));
      if(z>.945)spark(c,x,y,d*.014*z,paper);
      else dot(c,x,y,z+0.35,paper);
    }
    c.restore();
    c.save();c.translate(X,Y);c.rotate(-.63);
    c.beginPath();c.arc(0,0,r,-Math.PI/2,Math.PI/2,true);
    c.bezierCurveTo(-.78*r,.67*r,-.78*r,-.67*r,0,-r);
    c.closePath();c.shadowColor='#fdf6c87a';c.shadowBlur=d*.036;
    c.fillStyle=lime;c.fill();c.shadowBlur=0;c.clip();
    surface ||= lunarTexture();
    c.globalAlpha=.57;c.drawImage(surface,-r,-r,r*2,r*2);c.restore();
    const sx=X+r*.22+breeze*(px-X)*.13, sy=Y-r*.19;
    spark(c,sx,sy,r*(.144+.02*sin(t)+.055*breeze),'#ff916a');
    spark(c,sx,sy,r*.07,paper);
    spark(c,sx+r*.27,sy-r*.3,r*.055,lime);
    c.save();
    for(let j=0;j<28;j++){
      const v=j/28,y=sea+h*.224*v**1.39;
      const wave=sin(t*.88-j*1.8)*.08+sin(t*.54+j*.65)*.06;
      const center=X+r*(wave-.27+.2*v)+breeze*(px-X)*v*.3;
      const spread=r*(.89-v*.71+.1*sin(t*.57+j*4));
      for(let i=0;i<15;i++){
        const [a,b,z,q]=stars[j*15+i];
        const x=X+d*(a-.5)*(.96-.54*v)+r*.08*sin(t*.4+q*14);
        const width=d*(.014+.075*b)*(1-.63*v);
        const light=clamp(1-Math.abs(x-center)/spread);
        c.globalAlpha=(1-v)*(.19+.8*light)*(.72+.28*sin(t+q*18));
        line(c,x-width/2,y+z*3,x+width/2,y+z*3,light>.17?'#fff9d1':'#00a6c7',.7+z*1.4);
      }
    }
    c.restore();
  }

  // Draw the three diagrams from the same set of points.
  function diagram(el,index,t){
    const [c,w,h]=canvas(el);
    const color=index===0?lime:blue, r=Math.min(w,h)*.36;
    if(index===0){
      for(let k=0;k<14;k++){
        const a=t*.31+k*.21;
        const orbit=u=>[w/2+r*(cos(a)*cos(tau*u)-.6*sin(a)*sin(tau*u)),h/2+r*(sin(a)*cos(tau*u)+.6*cos(a)*sin(tau*u))];
        path(c,84,orbit,color,.7);
        dot(c,...orbit((t*.12+k*.09)%1),2.3,paper);
      }
    } else if(index===1) {
      for(let i=0;i<51;i++){
        const u=i/50,x=w*.09+w*.82*u,y=h*.68-r*.7*sin(Math.PI*u)*(1+.55*cos(8*u-t));
        line(c,x,h*.82,x,y,color,1.4);
        dot(c,x,y-6,1.8,color);
      }
    } else if(index===2){
      for(let j=0;j<24;j++)for(let k=0;k<24;k++){
        const u=j/23,v=k/23,z=cos(t+u*7+v*3)*.6+sin(6*v+t*.7)*.4;
        dot(c,w*(.5+(u-v)*.42),h*(.5+.22*(u+v-1)+.16*z),1.45+.6*z,color);
      }
    } else {
      lagoon(c,w,h,t,el);
    }
  }

  function setScenes(){
    scenes=all(".reveal,.detail-credit,.detail-story-head,.detail-next,.detail-video,.detail-hero h1,.detail-subtitle,.finale");
    art=all(".approach-card canvas,.finale canvas");
    links=all('.site-nav a[href^="#"]').map(a=>[a,$(a.hash)]);
    window.editions.mount();
    refresh();
  }
  function moveScenes(c,w,h,elapsed){
    const bar=head.offsetHeight;
    for(const [a,part] of links){
      const rect=part.getBoundingClientRect();
      a.classList.toggle("current",rect.top<h*.49 && rect.bottom>h*.49);
    }
    // Measure layout before writing transforms so a card cannot chase its own animation.
    const readings=scenes.map(el=>{
      let y=-scrollY;
      for(let node=el;node;node=node.offsetParent)y+=node.offsetTop;
      return [el,y,el.offsetHeight];
    });
    for(const [el,y,ht] of readings){
      
      const card=el.matches(".approach-card,.story-block");
      if(el.matches('.project-card')){
        // Finish revealing the work even if the reader stops scrolling.
        const inView=y<h-Math.min(55,ht*.08)&&y+ht>bar+16;
        const focused=el.matches(':focus-within');
        const target=inView||focused?1:0;
        const prior=Number(el.dataset.visible||0);
        const progress=paused()||focused?1:target?Math.min(1,prior+elapsed*.65):0;
        if(el.dataset.visible!==String(progress)){
          el.dataset.visible=progress;
          
          el.style.setProperty('--intro-text',ease(.0,.3,progress));
        }
        continue;
      }
      if(el.matches('.work-toolbar'))continue;
      const keyboard=el.dataset.reveal==="keys";
      const start=ease(0,keyboard?60:Math.min(h*.32,ht*.65+60),h-y);
      const end=ease(0,Math.min(h*.28,ht*.6+40),y+ht-bar);
      const show=paused()||el.matches(":focus-within")?1:Math.min(start,end);
      if(el.dataset.visible===String(show)) continue;
      el.dataset.visible=show;
      const v=1-show, dir=start<end?1:-1;
      el.style.opacity=show;
      if(show===1){el.style.transform="";el.style.clipPath="";continue;}
      if(card){
        el.style.transform='translateY('+dir*v*12+'px)';
      } else if(keyboard||el.matches(".finale")){
        el.style.transform='translateY('+dir*v*18+'px)';

      } else if(el.dataset.reveal==="wipe" || el.matches(".detail-credit,.detail-next")){
        el.style.clipPath='inset(0 '+(dir>0?v*100:0)+'% 0 '+(dir<0?v*100:0)+'%)';
      } else el.style.transform='translateY('+dir*v*45+'px)';
    }
    art.forEach((el,i)=>{
      const rect=el.getBoundingClientRect();
      if(rect.top<h&&rect.bottom>0) diagram(el,i,clock+(paused()?0:(h-rect.top)/h*1.8));
    });
    const progress=clamp(scrollY/Math.max(1,root.scrollHeight-h));
    head.style.setProperty("--read",progress*100+"%");
    const work=$("#work"), detail=$(".detail-hero");
    if(!work&&!detail)return;
    const top=(work||detail).getBoundingClientRect().top;
    if(activeKey>=0&&!paused()){
      const p=$(".keys .on")?.getBoundingClientRect();
      if(p && p.top>bar && p.top<h+50){
        const center=p.left+p.width/2;
        for(let j=0;j<28;j++){
          const a=(clock*1.7+j/28)%1;
          dot(c,center+sin(j*7+a*2)*a*38,p.top-a*66,1.7*(1-a),lime);
        }
      }
    }
    if(top<h+100 && top> -100){
      const y=detail?detail.getBoundingClientRect().bottom-29:top+49;
      const amp=(detail?11:w<600?14:22)*(1+Math.max(0,1-(clock-flash)));
      staff(c,w,y,clock*.75,amp,detail?"#10254080":"#00a6c799",5);
    }
    const about=$("#about")?.getBoundingClientRect();
    const dark=(about&&pointer.y>=about.top&&pointer.y<about.bottom)||pointer.y<bar||Boolean($('.project-image:is([data-edition-id="01"],[data-edition-id="04"],[data-edition-id="05"],[data-edition-id="08"]):hover,.detail-next:hover,.print:hover'))||
      Boolean($("#contact")&&pointer.y>$("#contact").getBoundingClientRect().top);
    cursor(c,dark);
    // Vertical rhythm in the margins. The score bends towards the pointer.
    const t=clock*.64 + progress*17;
    // A single score joins each pair of prints through the centre gutter.
    if(work&&top<innerHeight&&work.getBoundingClientRect().bottom>0){
      const covers=all('.project-image').map(el=>el.getBoundingClientRect());
      const cols=innerWidth>600?2:1;
      for(let k=0;k<covers.length;k+=cols){
        const card=covers[k],y=card.top+card.height*.54;
        if(y<bar||y>h)continue;
        const other=covers[k+1];
        if(cols===2&&other){
          const x=(card.right+other.left)*.5;
          line(c,card.right,y,other.left,y,blue,.9);
          dot(c,x,y,6,blue);dot(c,x+3*cos(k+clock*.6),y-2,4.6,paper);
        }
      }
    }
    const contactY=$("#contact")?.getBoundingClientRect().top??Infinity;
    for(const side of [-1,1]){
      for(let i=0;i<h;i+=6){
        const x=side<0?0:w;
        const proximity=paused()?0:clamp(1-Math.hypot(x-pointer.x,i-pointer.y)/185);
        const beat=paused()?0:breath*Math.abs(sin(i*.053+clock*6))*Math.abs(cos(i*.019-t*2));
        const length=(.006+.012*(1+cos(i*.036+t))*Math.abs(sin(i*.009-t))+.017*proximity+.022*beat)*Math.min(w,1150);
        const tint=i>contactY||i<bar||(about&&i>=about.top&&i<about.bottom);
        const color=tint?'247,197,103':'0,82,115';
        line(c,x,i,x-side*length,i,'rgba('+color+','+(.26+proximity*.36+beat*.28)+')',1.2);
        if(i%18===0)dot(c,x-side*(length+3),i,1+beat,tint?'#eef6ff87':'#2238ad73');
      }
    }
    if(!paused() && clock-flash<.8 && work){
      const b=(clock-flash)/.8;
      const y=$(".work-toolbar").getBoundingClientRect().bottom;
      for(const [u,v,z] of stars.slice(0,146)){
        const X=u*w,Y=y+b*(28+v*126);
        line(c,X,Y,X,Y+z*27*(1-b),'rgba(0,129,158,'+(.75*(1-b))+')',1.4);
      }
    }
  }
  let swapping;
  function swap(grid, update){
    swapping?.cancel();
    flash=clock;
    if(paused()||!grid.animate){update();return;}
    const leave=grid.animate([{opacity:1},{opacity:0,transform:'translateY(-14px)'}],{duration:155,easing:'ease-in'});
    swapping=leave;
    leave.onfinish=()=>{
      update();
      grid.animate([{opacity:0,transform:'translateY(22px)'},{opacity:1,transform:'none'}],{duration:360,easing:"ease-out"});
    };
  }

  function instrument(){
    const keys=$(".keys"), play=$("#play"), pitch=$("#pitch");
    keys.innerHTML=notes.map((note,i)=>'<button type="button" aria-label="'+phases[i]+', play '+note+'">'+phase(i)+note+'</button>').join("");
    const buttons=all(".keys button");
    let audio, voice, timer, sequencing=false;
    function stop(){
      clearTimeout(timer);
      if(voice){
        const t=audio.currentTime;
        voice.gain.cancelScheduledValues(t);
        voice.gain.setTargetAtTime(0,t,.012);
        voice=null;
      }
      buttons.forEach(b=>b.classList.remove('on'));
      activeKey=-1;sequencing=false;
      play.classList.remove('playing');
      play.textContent="Play melody";
      refresh();
    }
    function sound(i,sequence){
      if(!window.AudioContext){pitch.textContent="Audio unavailable";return;}
      audio ||= new AudioContext();
      if(audio.state==='suspended')audio.resume();
      const t=audio.currentTime,d=i===7?.92:.53;
      activeKey=i;pitchTime=clock;selectPhase(i);
      buttons.forEach((b,n)=>{
        b.classList.toggle("on",n===i);
        b.classList.toggle("selected",n===i);
        if(n===i)b.setAttribute("aria-current","true");
        else b.removeAttribute("aria-current");
      });
      pitch.parentElement.style.setProperty("--played",(i+1)/notes.length);
      pitch.textContent=phases[i]+' · '+notes[i];
      const out=audio.createGain();
      voice=out;
      out.connect(audio.destination);
      out.gain.setValueAtTime(0,t);
      out.gain.linearRampToValueAtTime(.095,t+.065);
      out.gain.exponentialRampToValueAtTime(.058,t+d*.65);
      out.gain.exponentialRampToValueAtTime(.0001,t+d);
      // A breath-shaped envelope, weak upper harmonics and slight vibrato.
      const lfo=audio.createOscillator(),depth=audio.createGain();
      lfo.frequency.value=5;depth.gain.value=4;lfo.connect(depth);lfo.start(t);lfo.stop(t+d);
      [1,.12,.045].forEach((v,k)=>{
        const osc=audio.createOscillator(),gain=audio.createGain();
        gain.gain.value=v;osc.frequency.value=pitches[i]*(k+1);
        depth.connect(osc.detune);osc.connect(gain).connect(out);osc.start(t);osc.stop(t+d);
      });
      timer=setTimeout(()=>sequence&&i<7?sound(i+1,true):stop(),d*1000);
      refresh();
    }
    buttons.forEach((b,i)=>b.addEventListener("click",()=>{stop();sound(i,false);}));
    play.addEventListener("click",()=>{
      const playing=sequencing;stop();
      if(!playing && window.AudioContext){
        sequencing=true;
        play.classList.add("playing");
        play.textContent="Stop melody";
        sound(0,true);
      } else if(!window.AudioContext) pitch.textContent="Audio unavailable";
    });
    $("#about").addEventListener("keydown",e=>{
      if(e.key==="Escape")stop();
    });
    window.addEventListener("pagehide",stop);
    document.addEventListener("visibilitychange",()=>{if(document.hidden)stop();});
    moon.addEventListener("click",()=>{
      phaseFrom=phaseIndex;
      phaseIndex=(phaseIndex+1)%8;
      phaseAt=pulse=clock;
      $("span",moon).textContent=phases[phaseIndex];
      refresh();
    });
  }

  function paint(now){
    frame=0;
    const still=paused();
    const dt=Math.max(.001,Math.min(60,now-last)/1000);
    if(!still)clock+=dt;
    last=now;
    if(touchAt>=0 && (still||clock-touchAt>.75)){
      touchAt=-10;
      pointer={x:-1000,y:-1000};
    }
    breath=activeKey<0?0:Math.min(1,(clock-pitchTime)*16)*Math.exp(-3*(clock-pitchTime));
    if(hero){overture(dt);flute();}
    moveScenes(...canvas(score),dt);
    window.editions.render(clock,pointer,still,dt);
    if(!still)refresh();
  }
  function refresh(){
    if(started&&!frame)frame=requestAnimationFrame(paint);
  }
  function start(){
    started=true;
    if(hero){instrument();readInk();}
    setScenes();
    window.addEventListener("resize",refresh);
    window.addEventListener("scroll",refresh,{passive:true});
    window.addEventListener("pageshow",refresh);
    // Taps briefly connect the nearest stars without intercepting page scroll.
    document.addEventListener("pointerdown",e=>{
      if(e.pointerType!=="touch"||paused()||e.target.closest("button,a")||
          !e.target.closest(".hero,.detail-hero,.story-block,.detail-visual-frame"))return;
      pointer={x:e.clientX,y:e.clientY};
      touchAt=clock;
    },{passive:true});
    document.addEventListener("pointermove",e=>{
      if(e.pointerType==="touch")return;
      touchAt=-10;
      if(!paused()&&pointer.x>=0&&Math.hypot(e.clientX-pointer.x,e.clientY-pointer.y)>3){
        trail.push({...pointer,time:clock});
        if(trail.length>24)trail.shift();
      }
      pointer={x:e.clientX,y:e.clientY};
    });
    document.addEventListener("pointerleave",e=>{if(e.pointerType!=="touch")pointer={x:-1000,y:-1000};});
    document.addEventListener("focusin",refresh);
    document.fonts.ready.then(refresh);
    new ResizeObserver(refresh).observe(document.body);
  }
  window.lunar={phase,start,refresh,swap,setScenes};
})();
