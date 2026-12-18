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
  let pointer={x:-1000,y:-1000}, pulse=-10, flash=-10;
  let seed=9231;
  const random=()=>((seed=seed*16807%2147483647)/2147483647);
  const stars=Array.from({length:450},()=>[random(),random(),random(),random()]);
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
  // Cache the printed sky and ridgelines. Only the water and starlight move.
  const landscape=$(".nocturne"), music=$("#soundtrack");
  let print, breath=0;
  const ink="#101e35";
  function printNight(w,h,x,y,r,horizon,mobile,d){
    const layer=document.createElement("canvas");
    layer.width=Math.round(w*d);layer.height=Math.round(h*d);
    const c=layer.getContext("2d");
    c.scale(d,d);
    const glow=c.createRadialGradient(x,y,r*.7,x,y,Math.max(h,w*.4)*.74);
    glow.addColorStop(0,"#26617b");glow.addColorStop(.6,"#12324f");glow.addColorStop(1,ink);
    c.fillStyle=glow;c.fillRect(0,0,w,h);
    // A pair of fine broken arcs echoes the orbit on the cover.
    for(let k=0;k<3;k++){
      c.setLineDash(k===1?[1,5]:[]);
      c.strokeStyle=k===1?"#a8dad988":"#a8dad942";
      c.lineWidth=.8;c.beginPath();
      c.arc(x,y,r*[1.21,1.26,1.54][k],2.3,6.6);c.stroke();
    }
    c.setLineDash([]);
    const gold=c.createLinearGradient(0,y-r,0,y+r);
    gold.addColorStop(0,"#fff0be");gold.addColorStop(.6,"#ffd06a");gold.addColorStop(1,"#ed7138");
    dot(c,x,y,r,gold);
    c.save();
    c.beginPath();c.arc(x,y,r,0,tau);c.clip();
    for(let i=0;i<100;i++){
      const p=i/100;
      line(c,x-r,y-r+2*r*p,x+r,y-r+2*r*p,'rgba(224,84,36,'+.44*p*p+')',p*1.6);
    }
    c.restore();
    // Broken cloud ribbons and banks of hills, cut from successively darker inks.
    for(const [u,v,size] of [[-1.44,-.34,.83],[.38,.08,1.15],[-1.23,.34,.7]]){
      for(let j=0;j<7;j++){
        const yy=y+r*v+j*r*.013;
        line(c,x+r*(u+.16*cos(j)),yy,x+r*(u+size+.22*sin(j*3.4)),yy,"#ffe2a390",r*.006);
      }
    }
    const span=mobile?w*1.12:Math.max(w*.69,h*.93),start=x-span*.5;
    const ranges=[
      [[.38,.32,.22,.37,.53,.61,.5,.41,.55,.67,.57,.44,.59,.4,.33,.43,.31],"#599da9","#b8e2d9"],
      [[.45,.5,.42,.56,.69,.64,.74,.78,.66,.83,.69,.65,.51,.58,.4,.36,.43],"#22647b","#80c6cf"],
      [[.47,.35,.46,.53,.66,.74,.79,.88,.93,.87,.79,.68,.75,.66,.56,.52,.41],"#143e58","#4ca6b4"],
      [[.51,.55,.63,.72,.76,.86,.9,.97,1.03,1.01,.96,.94,.9,.81,.72,.67,.56],"#0d263f","#358498"]
    ];
    c.save();c.beginPath();c.rect(0,0,w,horizon);c.clip();
    ranges.forEach(([a,fill,stroke],k)=>{
      const ridge=p=>{
        const q=clamp(p)*15.999,j=Math.floor(q);
        const z=mix(a[j],a[j+1],mix(q-j,ease(0,1,q-j),.54));
        return horizon+(z-1)*r*1.99 + r*(.017*sin(79*p+k)+.009*cos(212*p-k)+.004*sin(440*p));
      };
      c.beginPath();c.moveTo(start,horizon);
      for(let j=0;j<=580;j++)c.lineTo(start+j/580*span,ridge(j/580));
      c.lineTo(w,ridge(1));c.lineTo(w,horizon);c.closePath();c.fillStyle=fill;c.fill();
      c.save();c.clip();
      for(let i=0;i<52;i++){
        path(c,360,p=>[start+p*span,ridge(p+.001*i*sin(5*p+k))+.022*r*i],stroke+(i===0?"d0":"62"),i===0?1:.65);
      }
      c.restore();
    });
    c.restore();
    const lake=c.createLinearGradient(0,horizon,0,h);
    lake.addColorStop(0,"#35798a");lake.addColorStop(.31,"#164964");lake.addColorStop(1,"#0b203a");
    c.fillStyle=lake;c.fillRect(0,horizon,w,h-horizon);
    // Fine paper grain. Use a local seed so resizing never changes the starfield.
    const tile=document.createElement("canvas");tile.width=tile.height=192;
    const g=tile.getContext("2d"),pixels=g.createImageData(192,192);
    let s=73;
    for(let i=0;i<pixels.data.length;i+=4){
      s=s*16807%2147483647;
      pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=s%2?255:0;
      pixels.data[i+3]=s%29;
    }
    g.putImageData(pixels,0,0);c.fillStyle=c.createPattern(tile,"repeat");c.fillRect(0,0,w,h);
    return layer;
  }
  function nocturne(){
    const rect=landscape.getBoundingClientRect();
    if(!rect.width||rect.bottom<0||rect.top>innerHeight)return;
    const [c,w,h]=canvas(landscape),mobile=innerWidth<=800,still=paused();
    const x=w*(mobile ? .54 : .743), y=h*(mobile ? .435 : .408);
    const r=Math.min(h*.237,w*(mobile ? .205 : .136)), horizon=h*.66;
    const d=c.getTransform().a;
    if(!print||print.width!==landscape.width||print.height!==landscape.height||print.mobile!==mobile){
      print=printNight(w,h,x,y,r,horizon,mobile,d);
      print.mobile=mobile;
    }
    const progress=still?1:ease(0,Math.min(innerHeight*.64,h*.78),innerHeight-rect.top);
    c.drawImage(print,0,0,w,h);
    const mx=pointer.x-rect.left,my=pointer.y-rect.top, radius=Math.min(r*.94,130);
    const t=clock*.47,beat=still?0:breath;
    for(let i=0;i<210;i++){
      const [u,v,z,a]=stars[i],X=w*(mobile?u:.36+.64*u),Y=v*h*.47;
      if(Math.hypot(X-x,Y-y)<r*1.03)continue;
      const near=still?0:clamp(1-Math.hypot(X-mx,Y-my)/radius);
      if(near>0)line(c,X,Y,mx,my,'rgba(163,220,231,'+near*.74+')');
      dot(c,X,Y,.28+z*.92+near*1.7,'rgba(255,248,216,'+(.63+.3*sin(a*28+t*3))+')');
    }
    for(const [u,v,size] of [[-1.45,-.84,.109],[-1.67,-.64,.038],[1.11,-1.03,.07],[1.54,-.44,.029],[-.57,-1.12,.027]]){
      spark(c,x+r*u,y+r*v,r*size*(1+.12*sin(t*3+u)+beat*.16),size>.08?lime:paper);
    }
    // Five trails travel together like a staff. Notes float between the lines.
    const skyPath=(p,k)=>{
      const a=x+(p-.5)*r*5.2;
      const high=.61+.59*sin(4.63*p-1.55)+.24*p+.043*sin(t+p*8);
      return [a,y-r*(high+k*.039)+beat*r*.026*sin(18*p+t*6+k*.4)];
    };
    for(let k=-2;k<=2;k++){
      const point=p=>skyPath(p*progress,k);
      const fade=c.createLinearGradient(x-r*2.6,0,x+r*2.6,0);
      fade.addColorStop(0,"#f9c47300");fade.addColorStop(.34,"#fece78b8");fade.addColorStop(.66,"#ffe3a2af");fade.addColorStop(1,"#ffcb7600");
      path(c,140,point,fade,k===0?1.15:.66);
      for(let i=0;i<7;i++){
        const p=(i/7+t*.033+k*.228+2)%1;
        dot(c,...point(p),(.9+1.6*sin(i*4+k)**2+beat)*sin(p*Math.PI),k?paper:lime);
      }
    }
    // Short strokes of moonlight expand with the recorded dynamics of the score.
    for(let i=0;i<stars.length;i++){
      const [u,v,z,a]=stars[i],q=v*v,Y=horizon+(h-horizon)*q;
      const light=i%3!==0;
      const drift=(.025+q*.18)*(1+beat*.36)*sin(t*3+v*22+u*3);
      const X=x+r*(light?(u-.5)*(.69+1.8*q)+drift:(u-.5)*5.4);
      const reach=(.012+.14*z*z+q*.08)*r*(.74+.23*sin(t*4+a*20)+beat*.25);
      const alpha=(light ? .94-.6*q : .42)*(.78+.22*sin(t*3+i));
      line(c,X-reach,Y,X+reach,Y,(light?(a<.26?'rgba(255,130,60,':'rgba(255,219,130,'):'rgba(132,214,222,')+alpha+')',.6+z*1.45+q);
    }
    // A small folded sail provides a sense of scale.
    c.save();c.translate(x+r*(.73+.09*sin(t)),horizon+r*(.49+.009*cos(t*3)));c.scale(r/150,r/150);
    c.rotate(.022*sin(t*4));
    const sail=(color,...points)=>{c.fillStyle=color;c.beginPath();for(const p of points)c.lineTo(...p);c.closePath();c.fill();};
    sail("#f46b3b",[-3,-66],[-4,-7],[-34,-7]);sail("#ffcc80",[0,-57],[21,-7],[0,-7]);
    sail("#0b1a2a",[-38,-4],[32,-4],[24,3],[-28,3]);
    line(c,-46,5,40,5,"#ffe0a5",1.1);
    for(let i=0;i<8;i++)line(c,-24+sin(i+t)*7,8+i*3,15-i*2,8+i*3,"#fa905f99",1.2);
    c.restore();
    const veil=mobile?c.createLinearGradient(0,0,0,h*.19):c.createLinearGradient(w*.38,0,w*.641,0);
    veil.addColorStop(0,ink);veil.addColorStop(.31,"#101e35ef");veil.addColorStop(1,"#101e3500");
    c.fillStyle=veil;c.fillRect(0,0,w,h);
    if(progress<1){c.globalAlpha=1-progress;c.fillStyle=ink;c.fillRect(0,0,w,h);c.globalAlpha=1;}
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
      spark(c,bounds.left+size*.86,top+.105*size,.044*size*shine,lime);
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
    c.fillText(String(window.PORTFOLIO_PROJECTS.length).padStart(2,"0")+" SELECTED PROJECTS",w*.5,h*.84);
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
      const soundtrack=el.dataset.reveal==="music";
      const start=ease(0,soundtrack?60:Math.min(h*.32,ht*.65+60),h-y);
      const end=ease(0,Math.min(h*.28,ht*.6+40),y+ht-bar);
      const show=paused()||el.matches(":focus-within")?1:Math.min(start,end);
      if(el.dataset.visible===String(show)) continue;
      el.dataset.visible=show;
      const v=1-show, dir=start<end?1:-1;
      el.style.opacity=show;
      if(show===1){el.style.transform="";el.style.clipPath="";continue;}
      if(card){
        el.style.transform='translateY('+dir*v*12+'px)';
      } else if(soundtrack||el.matches(".finale")){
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

  // RMS envelope of the final track, at about 16 samples per second.
  const levels=Array.from("a9988888767877668765555543443336a98877665566545aa987aa876aa865cdcba9877788766ba87665544a9865dccaaa988799887bccb987655443335988779baa89bccaccddbddab78898accbbbbaa97aa988acccccbb99aa96bbbbbcbcbbcbbcaa9877adec8aaa98cddccddcddddcbadeefeeeeb88776998889bbb88bbbabcbbbaaa979a988dcddcddbcecdebabcddddddb9aaa8accdcccbb99bcca9bbbbcbbb78abc9bcccbbbcbbbcccaaaaa99776543333449a9989ca99bbba8bcba887755aa876ddba898877bb978cb98777657ba98aedcaaa9989bcb9bcba9987659dddceedcba87766665557765556776589987bbbbccbbaddcbacddedfebabba8acbbbb9aaabba99bdcccdccaccc9eeeefeeecadefcbdddddcc98bab9efffefffeffefffffc9988776659eeedccccadefebbabbbbb989997bdcbccbba9bbb9ceddcccc99cddbdefeeeedbbddd9defdbddb7accabeeedddddddedcb9aa987bddd99bba6bcdedcedceecdecbdcba9a9879aba9bbaaa999779aba89999aaaa78abb8baabaaaa99bbaa988888cefeabcba8bbbbabba98aaa879bcccdccceedebbaa98abccb9bbaa9abcdbddbcb88887bbccbcccbaaaaa979a988888886788759bbbbbbbbbbbbccbbbbbcbbbaaba9a954444368776665655554455554449a987543333322211111111111111100000000000000000000000000000000000000000000000",v=>parseInt(v,16)/15);
  function player(){
    const range=$(".scrub input"), wave=$(".scrub canvas");
    const buttons=all("[data-music]"), film=$(".source-stage video");
    const time=$("#elapsed"),error=$(".audio-error");
    const format=t=>Math.floor(t/60)+":"+String(Math.floor(t%60)).padStart(2,"0");
    function update(){
      const playing=!music.paused;
      const action=playing?"Pause":"Play";
      for(const button of buttons){
        const title=blocked&&!playing&&wanted?"Click to play music. Autoplay was blocked.":action+" music";
        if(button.title===title && button.getAttribute("aria-label"))continue;
        button.classList.toggle("playing",playing);
        button.setAttribute("aria-label",action+" music, Moonlit Current");
        button.title=title;
        const verb=button.querySelector(".music-label span");
        if(verb)verb.textContent=action+" ";
        else button.textContent=action+" music";
      }
      if(!wave)return;
      const duration=Number.isFinite(music.duration)?music.duration:64.35;
      range.max=duration;
      range.value=music.currentTime;
      const current=clamp(music.currentTime/duration);
      time.textContent=format(music.currentTime)+" / "+format(duration);
      range.setAttribute("aria-valuetext",time.textContent.replace(" / "," of "));
      const [c,w,h]=canvas(wave);
      const n=Math.floor(w/4);
      c.lineCap="round";
      for(let i=0;i<n;i++){
        const a=Math.floor(i*levels.length/n), b=Math.floor((i+1)*levels.length/n);
        const rms=levels.slice(a,b).reduce((total,v)=>total+v*v,0)/(b-a);
        const size=1+Math.min(1,rms*1.46)*(h*.36);
        const x=(i+.5)*w/n;
        line(c,x,h/2-size,x,h/2+size,i/n<current?lime:"#98c7d3",2);
      }
      if(current>0)line(c,w*current,2,w*current,h-2,paper,1.65);
      refresh();
    }
    const preference="joya-music";
    const position="joya-track-time";
    const read=key=>{try{return sessionStorage.getItem(key);}catch{return null;}};
    const save=(key,value)=>{try{sessionStorage.setItem(key,String(value));}catch{}};
    let wanted=read(preference)!=="off", active=true, blocked=false;
    const failed=()=>{error.textContent="Music unavailable. Try reloading the page.";};
    function resume(){
      if(!active||!wanted||!music.src||!music.paused||(film&&!film.paused))return;
      music.play().catch(e=>{
        if(e.name==="NotAllowedError")blocked=true;
        else if(e.name!=="AbortError")failed();
        update();
      });
    }
    function restore(){
      wanted=read(preference)!=="off";
      const at=Number(read(position));
      if(music.duration && at>=0 && at<music.duration)music.currentTime=at;
      update();
      resume();
    }
    for(const button of buttons)button.addEventListener("click",()=>{
      wanted=music.paused;
      save(preference,wanted?"on":"off");
      error.textContent="";
      if(!wanted){blocked=false;music.pause();update();return;}
      if(film&&!film.paused)film.pause();
      resume();
    });
    // A blocked autoplay request can be retried on a trusted interaction.
    function unlock(e){
      if(!blocked||!e.isTrusted||e.target.closest?.("[data-music],video,[data-time]"))return;
      if(e.type==="keydown"&&(e.repeat||e.metaKey||e.ctrlKey||e.altKey||["Tab","Escape","Shift","Control","Alt","Meta"].includes(e.key)))return;
      resume();
    }
    document.addEventListener("pointerdown",e=>{
      if(e.pointerType==="mouse" && e.button===0)unlock(e);
    },true);
    document.addEventListener("pointerup",e=>{
      if(e.pointerType!=="mouse")unlock(e);
    },true);
    document.addEventListener("click",unlock,true);
    document.addEventListener("keydown",unlock);
    music.addEventListener("playing",()=>{blocked=false;error.textContent="";});
    film?.addEventListener("play",()=>music.pause());
    film?.addEventListener("pause",resume);
    range?.addEventListener("input",()=>{
      if(music.readyState)music.currentTime=+range.value;
      update();
    });
    music.addEventListener("loadedmetadata",restore,{once:true});
    ["timeupdate","play","pause","seeked"].forEach(name=>music.addEventListener(name,update));
    music.addEventListener("error",failed);
    if(wave)new ResizeObserver(update).observe(wave);
    window.addEventListener("pagehide",()=>{
      active=false;
      if(music.readyState)save(position,music.currentTime);
      music.pause();
    });
    window.addEventListener("pageshow",e=>{
      if(e.persisted){active=true;restore();}
    });
    // Local previews have no byte-range support. A blob keeps the waveform seekable.
    const src=music.dataset.src;
    function loadTrack(url){
      music.src=url;
      resume();
    }
    if(["localhost","127.0.0.1","[::1]"].includes(location.hostname)){
      fetch(src).then(response=>{
        if(!response.ok)throw new Error("Missing soundtrack");
        return response.blob();
      }).then(blob=>loadTrack(URL.createObjectURL(blob))).catch(()=>loadTrack(src));
    }else loadTrack(src);
    update();
    moon?.addEventListener("click",()=>{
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
    if(hero){
      const pos=music.currentTime/(music.duration||64.35)*(levels.length-1);
      const value=music.paused||still?0:mix(levels[Math.floor(pos)]||0,levels[Math.ceil(pos)]||0,pos%1);
      breath=still?0:mix(breath,value,1-Math.exp(-dt*15));
      overture(dt);nocturne();
    }
    moveScenes(...canvas(score),dt);
    window.editions.render(clock,pointer,still,dt);
    if(!still)refresh();
  }
  function refresh(){
    if(started&&!frame)frame=requestAnimationFrame(paint);
  }
  function start(){
    started=true;
    player();
    if(hero)readInk();
    setScenes();
    window.addEventListener("resize",refresh);
    window.addEventListener("scroll",refresh,{passive:true});
    window.addEventListener("pageshow",refresh);
    // Taps briefly connect the nearest stars without intercepting page scroll.
    document.addEventListener("pointerdown",e=>{
      if(e.pointerType!=="touch"||paused()||e.target.closest("button,a")||
          !e.target.closest(".hero,.about-section,.detail-hero,.story-block,.detail-visual-frame"))return;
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
