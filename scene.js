// Cache the skyline so only moving road geometry is drawn during a run.
export function skyline(w,h,horizon,dpr) {
  const layer = document.createElement('canvas');
  layer.width = w*dpr; layer.height = Math.ceil(horizon*dpr);
  const c = layer.getContext('2d');
  c.scale(dpr,dpr);
  const sky = c.createLinearGradient(0,0,0,horizon);
  ['#05081b','#191545','#6339ab','#ef5899','#ff9956'].forEach((color,i)=>sky.addColorStop(i/4,color));
  c.fillStyle = sky; c.fillRect(0,0,w,h);
  let seed = 123;
  const rand = () => (seed = seed*16807 % 2147483647)/2147483647;
  for(let i=0;i<w/3;i++){
    c.fillStyle = '#ffffff70'; c.fillRect(rand()*w,rand()*horizon,rand()*2,1);
  }
  const r = Math.min(w*.2,horizon*.24);
  c.save();
  c.translate(w/2,horizon-r*.58);
  c.shadowColor='#ff7445'; c.shadowBlur=50;
  c.fillStyle='#ffdb83'; c.beginPath(); c.arc(0,0,r,0,7); c.fill();
  c.clip(); c.shadowBlur=0;
  for(let i=0;i<10;i++){
    c.fillStyle='#ff777d'; c.fillRect(-r,r*(-.48+i*.13),2*r,r*(.008+i*.01));
  }
  c.restore();
  for(let depth=0;depth<3;depth++){
    for(let x=-10;x<w;){
      const size = (10+rand()*24)*(1+depth*.55);
      const rise = (.06+rand()*.78)*horizon*Math.pow(Math.abs(2*x/w-1),.74);
      const y = horizon-rise;
      c.fillStyle=['#954284','#412462','#100e2b'][depth];
      c.fillRect(x,y,size,rise+2);
      c.fillRect(x+size*.3,y-rise*.08,size*.5,rise*.1);
      c.fillRect(x+size*.5,y-rise*.25,1,rise*.25);
      c.fillStyle='#ff628b'; c.fillRect(x+size*.5,y-rise*.25,2,2);
      c.fillStyle=rand()>.5?'#9f78ff88':'#ff98ab99';
      for(let j=4;j<size-3;j+=5) for(let k=6;k<rise;k+=7)
        if(rand()<.24)c.fillRect(x+j,y+k,2,3);
      x+=size+rand()*4;
    }
  }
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
    ['#ffffff','#ab97ff','#564ca0','#241446','#0c0a22'].forEach((v,i)=>paint.addColorStop(i/4,v));
    shape(paint,[[-1,-78],[42,-77],[52,-74],[77,-49],[94,-45],[99,-34],[95,-12],[59,-6],[-1,-6]]);
    shape('#100f29',[[-1,-74],[44,-72],[66,-50],[-1,-50]]);
    shape('#40356c',[[6,-72],[42,-71],[58,-54],[34,-54]]);
    shape('#101025',[[0,-40],[96,-40],[91,-23],[0,-23]]);
    rect('#13112b',54,-53,4,12);
    rect('#08091c',-1,-56,92,5);
    rect('#f6dafc',-1,-57,92,1);
    c.shadowColor='#ff003c';c.shadowBlur=12;
    rect('#ff123f',-1,-36,91,4);rect('#ff325a',53,-30,35,3);
    rect('#ffe3cf',44,-36,45,1.5);c.shadowBlur=0;
    rect('#070714',25,-17,61,8);
    rect(boost?'#71ffff':'#b4abcd',68,-15,12,4);
    c.restore();
  }
  rect('#dbdbfb',-16,-24,32,10);
  c.fillStyle='#141328';c.font='bold 8px Arial';c.textAlign='center';c.fillText('ZER0',0,-16);
  c.restore();
}
