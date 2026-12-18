// A jointed drawing in the coordinate system of the engraving. The shoulder and
// elbow describe arcs of constant length. A rolled palm turns the knuckles in depth.
(() => {
  const { cos,sin,PI }=Math, lerp=(a,b,u)=>a+(b-a)*u;
  const clamp=u=>Math.min(1,Math.max(0,u));
  const ctx=document.querySelector('.gesture').getContext('2d');
  const print=document.querySelector('.print');
  const still=print.querySelector('.rest-arm');
  let previous=-1;
  const shade=['#172045','#7684b6','#dee7ff','#8c9ccd','#464e81','#151933'];
  function stroke(points,color,width){
    ctx.beginPath();
    for(const [x,y] of points)ctx.lineTo(x,y);
    ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke();
  }
  // Draw the contour, lit cross sections and woven ribs of a tapered form.
  function etch(rows,skin=false,ribs=0){
    const [x,y,r]=rows[0], [X,Y]=rows.at(-1);
    const len=Math.hypot(X-x,Y-y)||1,dx=(Y-y)/len,dy=(x-X)/len;
    const rim=(row,a)=>[row[0]+dx*row[2]*a,row[1]+dy*row[2]*a];
    const poly=rows.map(row=>rim(row,1)).concat(rows.map(row=>rim(row,-1)).reverse());
    const breadth=Math.max(...rows.map(p=>p[2]));
    const shadeLine=ctx.createLinearGradient(x-breadth*dx,y-breadth*dy,x+breadth*dx,y+breadth*dy);
    (skin?['#222c53','#b1bfe2','#f8f7ff','#d8e6ff','#8899c6','#424a72']:shade)
      .forEach((color,i)=>shadeLine.addColorStop(i/5,color));
    ctx.save();
    stroke(poly,skin?'#e0e6fb':'#acbadd',2);
    ctx.closePath();ctx.fillStyle=shadeLine;ctx.fill();ctx.clip();
    if(ribs){
      for(let i=-ribs;i<=ribs;i++){
        const a=i/ribs;
        stroke(rows.map((row,j)=>rim(row,a+.026*sin(j*1.6+a*2))),i%2?'#eff4ff88':'#05091fc9',i%2?1.7:2.6);
      }
    }
    let count=0;
    for(let j=1;j<rows.length;j++){
      const a=rows[j-1],b=rows[j],steps=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/(skin?2.9:3.25));
      for(let k=0;k<steps;k++){
        const t=k/steps,section=a.map((v,i)=>lerp(v,b[i],t)),[u,v]=rim(section,-1),[U,V]=rim(section,1);
        const bend=section[2]*(skin?.22:.34);
        ctx.beginPath();ctx.moveTo(u,v);
        ctx.quadraticCurveTo(section[0]+bend*dy,section[1]-bend*dx,U,V);
        ctx.strokeStyle=skin?'#0a164ba3':count%3?'#11143477':'#fff5';
        ctx.lineWidth=skin?1.35:1.6;ctx.stroke();count++;
      }
    }
    ctx.restore();
  }
  function sleeve(x,y,X,Y,profile){
    etch(profile.map(([u,r])=>[lerp(x,X,u),lerp(y,Y,u),r]),false,24);
  }
  // A finger is a chain of phalanges. The trailing fingers uncurl slightly later.
  function hand(x,y,q){
    const theta=.08-1.38*q,roll=.99*q;
    function project(u,v,z=0){
      const side=u*cos(roll)+z*sin(roll);
      return [x+v*sin(theta)+side*cos(theta),y-v*cos(theta)+side*sin(theta)];
    }
    const joint=(u,v,r,z)=>[...project(u,v,z),r];
    const fingers=[[30,110,99],[5,113,101],[-18,106,94],[-38,95,75]];
    function digit(i){
      let [u,v,len]=fingers[i],z=0;
      const f=clamp((q-.052*i)*1.25),curl=i===0?0:(1-f*f*(3-2*f));
      const radius=10.4-i*.62;
      const rows=[joint(u,v,radius,z)];
      for(let k=0;k<3;k++){
        const bend=curl*[.72,2.03,3.26][k],span=len*[.45,.31,.24][k];
        const spread=(i===0?.016:(i-1)*-.055)+q*(k-.45)*.19;
        u+=span*sin(spread)-curl*(k===0?10:-6);
        v+=span*cos(spread)*cos(bend);z+=span*sin(bend)+q*k*1.65;
        rows.push(joint(u,v,radius*(1-.071*k),z));
      }
      rows.push(joint(u,v+5*cos(curl*3.26),radius*.58,z+3),joint(u,v+8*cos(curl*3.26),1,z+4));
      for(let k=0;k<rows.length-1;k++){
        const a=rows[k],b=rows[k+1];
        ctx.beginPath();ctx.arc(a[0],a[1],a[2]*.98,0,2*PI);
        ctx.fillStyle='#9cacd7';ctx.fill();
        etch([a,b],true);
      }
    }
    const thumb=()=>etch([joint(10,35,21,0), joint(25,60,19,6),
      joint(lerp(7,54,q),lerp(78,79,q),16,18),joint(lerp(-24,77,q),lerp(100,101,q),13,19),
      joint(lerp(-43,84,q),lerp(109,116,q),10,17),joint(lerp(-49,85,q),lerp(114,122,q),2,15)],true);
    thumb();
    etch([joint(0,-14,30),joint(0,12,34),joint(-2,36,32),
      joint(-3,66,45-6*q),joint(-3,90,47-13*q),joint(0,109,40-18*q)],true);
    for(let i=0;i<4;i++)digit(i);
    ctx.save();ctx.globalAlpha=1-clamp((q-.28)*2.6);thumb();ctx.restore();
  }

  window.drawGesture=(q,ink)=>{
    const a=.245+.705*q,b=.297+.168*q-.23*sin(PI*q);
    const ex=520-288*cos(a),ey=597+288*sin(a);
    const wx=ex-295*sin(b),wy=ey-295*cos(b);
    if(q!==previous){
      previous=q;
      ctx.clearRect(0,0,1254,1254);
      {
        ctx.lineJoin='round';ctx.lineCap='round';
        sleeve(520,597,ex,ey,[[0,88],[.3,108],[.54,96],[.59,102],[.67,91],[.8,86],[.86,92],[1,80],[1.14,72],[1.24,42],[1.28,6]]);
        sleeve(ex,ey,wx,wy,[[-.26,6],[-.23,34],[-.19,51],[-.1,70],[.05,80],[.18,75],[.23,78],[.32,68],[.5,63],[.58,66],[.68,71],[.72,68],[.78,60]]);
        hand(wx,wy,q);
        sleeve(ex,ey,wx,wy,[[.71,59],[.78,53],[.9,47],[.994,50],[1,49]]);
      }
    }
    // The original still is revealed only at rest, before the wrist starts moving.
    still.style.opacity=1-ink;
    ctx.canvas.style.opacity=ink;
    return {wx,wy};
  };
})();
