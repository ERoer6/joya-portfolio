// One set of custom outlines for the masthead and the particle title sequence.
(() => {
  const outline = [
    'M 26 4 H 94 V 50 Q 94 87 50 87 H 41 Q 3 87 3 54 V 49 H 26 V 54 Q 26 69 45 69 H 51 Q 71 69 71 50 V 22 H 15 Z',
    'M 139 23 C 165 23 180 33 180 55 S 165 87 139 87 S 98 77 98 55 S 113 23 139 23 Z M 139 39 Q 120 39 120 55 T 139 71 T 158 55 T 139 39 Z',
    'M 184 25 H 206 V 56 Q 206 69 221 69 H 239 V 25 H 261 V 78 Q 261 111 224 111 H 128 L 153 95 H 222 Q 238 95 239 84 H 218 Q 184 84 184 57 Z',
    'M 280 25 H 313 Q 346 25 346 51 V 85 H 289 Q 265 85 265 66 Q 265 47 290 47 H 324 Q 324 40 312 40 H 270 Z M 324 60 H 296 Q 286 60 286 66 Q 286 71 296 71 H 324 Z'
  ].join(' ');
  const flare='M 139 1 Q 139 14 153 15 Q 139 16 139 30 Q 138 16 125 15 Q 138 14 139 1';
  const mark='<svg viewBox="0 0 377 115" role="img" aria-label="Joya"><g transform="translate(26 0) skewX(-13)"><path fill="currentColor" fill-rule="evenodd" d="'+outline+'"/><path fill="#f5c51b" transform="translate(219 1)" d="'+flare+'"/></g></svg>';
  document.querySelector('.brand').innerHTML=mark;
  const pen=new Path2D(outline), light=new Path2D(flare);
  function draw(c,x,y,width,color,star){
    c.save();c.translate(x-width/2,y-width*46/377);c.scale(width/377,width/377);
    c.transform(1,0,-.231,1,26,0);
    c.fillStyle=color;c.fill(pen,'evenodd');
    c.translate(219,1);c.fillStyle=star;c.fill(light);c.restore();
  }
  function dots(){
    const buffer=document.createElement('canvas');
    buffer.width=377;buffer.height=115;
    const c=buffer.getContext('2d'), result=[];
    draw(c,188.5,46,377,'#fff','#fff');
    const rgba=c.getImageData(0,0,377,115).data;
    for(let y=0;y<115;y+=3)for(let x=0;x<377;x+=3){
      if(rgba[4*(y*377+x)+3]>110)result.push([(x-188.5)/377,(y-46)/377]);
    }
    return result;
  }
  window.joya={draw,dots};
})();
