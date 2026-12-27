// Cache the skyline so only moving road geometry is drawn during a run.
export function skyline(w,h,horizon,dpr) {
  const layer = document.createElement('canvas');
  layer.width = w*dpr; layer.height = Math.ceil(horizon*dpr);
  const c = layer.getContext('2d');
  c.scale(dpr,dpr);
  const sky = c.createLinearGradient(0,0,0,horizon);
  ['#060e20','#12263e','#394464','#ad6870','#ffbd89'].forEach((v,i)=>sky.addColorStop(i/4,v));
  c.fillStyle=sky; c.fillRect(0,0,w,horizon);
  let seed=123;
  const rand=()=> (seed=seed*16807%2147483647)/2147483647;
  for(let depth=0;depth<4;depth++){
    for(let x=-5;x<w;){
      const size=(10+rand()*22)*(1+depth*.55);
      const edge=Math.min(1,Math.abs(2*(x+size/2)/w-1));
      const rise=horizon*(.04+(.2+rand()*.83)*edge**.65);
      const y=horizon-rise;
      c.fillStyle=['#976374','#543e5a','#1b253e','#091426'][depth];
      c.fillRect(x,y,size,rise+1);
      c.fillRect(x+size*.2,y-5,size*.6,6);
      c.fillRect(x+size*.6,y-rise*.17,1,rise*.2);
      c.fillStyle='#ff686c'; c.fillRect(x+size*.6,y-rise*.17,2,2);
      c.fillStyle='#ffc99b16';
      c.fillRect(x+(x<w/2?.74:0)*size,y,size*.26,rise);
      const tint=rand()<.6?'#ffcc93':'#87dfff';
      const step=3+depth;
      for(let k=5;k<rise;k+=step*1.4){
        c.fillStyle='#03061138';c.fillRect(x,y+k,size,step*.7);
        for(let j=2;j<size-step;j+=step){
          if(rand()>.38)continue;
          c.fillStyle=tint+(rand()>.8?'cb':'54');
          c.fillRect(x+j,y+k,step*.6,step*.55);
        }
      }
      if(depth===3 && edge>.36){
        const sx=x+(x<w/2?size-5:1);
        c.shadowBlur=10*dpr;c.shadowColor=tint;c.fillStyle=tint;
        c.fillRect(sx,y+4,2,rise*.43);c.shadowBlur=0;
      }
      x+=size+rand()*3;
    }
  }
  const haze=c.createLinearGradient(0,horizon*.58,0,horizon);
  haze.addColorStop(0,'#ffab8000');haze.addColorStop(1,'#ffac8266');
  c.fillStyle=haze;c.fillRect(0,0,w,horizon);
  return layer;
}

// Sample the mirrored skyline in uneven bands to simulate rippled asphalt.
export function wetRoad(sky,w,h){
  const road=document.createElement('canvas');
  road.width=Math.ceil(w);road.height=Math.ceil(h);
  const c=road.getContext('2d');
  const base=c.createLinearGradient(0,0,0,h);
  ['#c58b87','#374458','#192639','#0c1626','#07101f'].forEach((v,i)=>base.addColorStop(i/4,v));
  c.fillStyle=base;c.fillRect(0,0,w,h);
  let seed=47;
  const random=()=> (seed=seed*16807%2147483647)/2147483647;
  for(let y=0;y<h;y++){
    const t=y/h;
    const sample=sky.height*(1-Math.sqrt(t)*.94);
    c.globalAlpha=(.53-.38*t)*(.5+random()*.5);
    c.drawImage(sky,0,Math.max(0,sample-random()*12),sky.width,4,(random()-.5)*t*22,y,w,1);
    c.globalAlpha=1;
    for(let i=0;i<w/11;i++){
      c.fillStyle=random()<.55?'#03071036':'#caddff13';
      c.fillRect(random()*w,y,random()*(2+14*t),1);
    }
  }
  return road;
}

// Reuse a single lamp sprite for the fog cone, bloom and wet light trail.
export function streetLight(){
  const layer=document.createElement('canvas');
  layer.width=256;layer.height=512;
  const c=layer.getContext('2d');
  c.translate(128,128);
  const beam=c.createLinearGradient(0,0,0,208);
  beam.addColorStop(0,'#ffdb9e65');beam.addColorStop(1,'#ffe3b000');
  c.save();c.filter='blur(14px)';
  c.fillStyle=beam;c.beginPath();c.moveTo(-8,0);c.lineTo(-102,208);
  c.lineTo(102,208);c.lineTo(8,0);c.fill();c.restore();
  function halo(y,rx,ry,alpha){
    c.save();c.translate(0,y);c.scale(rx,ry);
    const g=c.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,'#fffbe5');g.addColorStop(.14,'#ffcf89ab');g.addColorStop(1,'#ff995500');
    c.globalAlpha=alpha;c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
  }
  halo(0,124,115,.52);halo(0,62,25,1);
  halo(231,49,137,.43);halo(245,14,118,.65);
  c.fillStyle='#ffefd87a';
  for(let i=0;i<94;i++)c.fillRect(Math.sin(i*47)*13,175+i*1.8,2+i%9,1);
  return layer;
}

export function coupe(c,x,y,width,boost,steer){
  c.save(); c.translate(x,y); c.scale(width/200,width/200);
  c.transform(1,0,steer,1,0,0);
  const rect=(color,...args)=>{c.fillStyle=color;c.fillRect(...args)};
  function shape(color,points){
    c.fillStyle=color; c.beginPath();
    for(const [a,b] of points)c.lineTo(a,b);
    c.closePath(); c.fill();
  }
  const glow = c.createLinearGradient(0,-32,0,60);
  glow.addColorStop(0,boost?'#9cfeffcc':'#ff275888'); glow.addColorStop(1,'transparent');
  c.fillStyle='#02010d';c.beginPath();c.ellipse(0,0,102,10,0,0,7);c.fill();
  for(const side of [-1,1]){
    c.save();c.scale(side,1);
    shape(glow,[[40,-30],[88,-30],[102,60],[26,60]]);
    rect('#070614',65,-36,25,36);
    rect('#19152c',73,-54,24,6);
    const paint=c.createLinearGradient(0,-78,0,0);
    ['#ffeed3','#92a0c8','#504680','#1d213c','#080c19'].forEach((v,i)=>paint.addColorStop(i/4,v));
    shape(paint,[[-1,-78],[42,-77],[52,-74],[77,-49],[94,-45],[99,-34],[95,-12],[59,-6],[-1,-6]]);
    shape('#100f29',[[-1,-74],[44,-72],[66,-50],[-1,-50]]);
    shape('#394962',[[6,-72],[42,-71],[58,-54],[34,-54]]);
    shape('#101025',[[0,-40],[96,-40],[91,-23],[0,-23]]);
    rect('#13112b',54,-53,4,12);
    rect('#08091c',-1,-56,92,5);
    rect('#f6dafc',-1,-57,92,1);
    c.shadowColor='#ff003c';c.shadowBlur=12;
    rect('#ff123f',-1,-36,91,4);rect('#ff325a',53,-30,35,3);
    rect('#ffe3cf',44,-36,45,1.5);c.shadowBlur=0;
    rect('#070714',25,-17,61,8);
    rect(boost?'#71ffff':'#b4abcd',68,-15,12,4);
    shape('#ffd9a8aa',[[73,-48],[92,-44],[98,-36],[88,-43]]);
    shape('#98e5ff99',[[96,-34],[94,-14],[86,-13],[92,-22]]);
    for(let i=0;i<8;i++)rect('#41445a',28+i*4,-16,1,6);
    for(const a of [67,81]){
      rect('#aaaabb',a,-17,11,7);
      rect(boost?'#aaffff':'#060915',a+1,-16,9,5);
    }
    rect('#ffb381',5,-48,61,1);
    rect('#ffccccaa',13,-35,68,1);
    for(let i=0;i<23;i++)rect('#ffaca53a',42+19*Math.sin(i*5),5+i*2,5+i%12,1);
    c.restore();
  }
  rect('#dbdbfb',-16,-24,32,10);
  c.fillStyle='#141328';c.font='bold 8px Arial';c.textAlign='center';c.fillText('ZER0',0,-16);
  c.restore();
}
