/* Multi-scale PatchMatch inpainting (Wexler-style EM). Runs inside a Web Worker. */
const R=3;
function rnd(n){return (Math.random()*n)|0;}
function downsample(W,H,img,m){
  const w=Math.ceil(W/2),h=Math.ceil(H/2),o=new Float32Array(w*h*3),om=new Uint8Array(w*h);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    let a=0,b=0,c=0,n=0,hole=0;
    for(let dy=0;dy<2;dy++)for(let dx=0;dx<2;dx++){const X=2*x+dx,Y=2*y+dy;if(X>=W||Y>=H)continue;const i=Y*W+X;if(m[i]){hole++;continue;}a+=img[3*i];b+=img[3*i+1];c+=img[3*i+2];n++;}
    const j=y*w+x;if(n){o[3*j]=a/n;o[3*j+1]=b/n;o[3*j+2]=c/n;}om[j]=hole?1:0;
  }
  return{W:w,H:h,img:o,m:om};
}
function diffuse(L){
  const{W,H,img,m}=L,known=new Uint8Array(W*H);for(let i=0;i<W*H;i++)known[i]=m[i]?0:1;
  let left=0;for(let i=0;i<W*H;i++)if(!known[i])left++;
  let guard=0;
  while(left>0&&guard++<W+H){
    const add=[];
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x;if(known[i])continue;let a=0,b=0,c=0,n=0;
      for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const X=x+dx,Y=y+dy;if(X<0||Y<0||X>=W||Y>=H)continue;const k=Y*W+X;if(known[k]){a+=img[3*k];b+=img[3*k+1];c+=img[3*k+2];n++;}}
      if(n){img[3*i]=a/n;img[3*i+1]=b/n;img[3*i+2]=c/n;add.push(i);}}
    if(!add.length)break;for(const i of add)known[i]=1;left-=add.length;
  }
}
function prep(L){
  const{W,H,m}=L,ii=new Int32Array((W+1)*(H+1));
  for(let y=0;y<H;y++){let s=0;for(let x=0;x<W;x++){s+=m[y*W+x];ii[(y+1)*(W+1)+x+1]=ii[y*(W+1)+x+1]+s;}}
  const holeIn=(x0,y0,x1,y1)=>ii[y1*(W+1)+x1]-ii[y0*(W+1)+x1]-ii[y1*(W+1)+x0]+ii[y0*(W+1)+x0];
  const valid=new Uint8Array(W*H),srcList=[];
  for(let y=R;y<H-R;y++)for(let x=R;x<W-R;x++)if(holeIn(x-R,y-R,x+R+1,y+R+1)===0){valid[y*W+x]=1;srcList.push(y*W+x);}
  const tgt=[];
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const x0=Math.max(0,x-R),y0=Math.max(0,y-R),x1=Math.min(W,x+R+1),y1=Math.min(H,y+R+1);if(holeIn(x0,y0,x1,y1)>0)tgt.push(y*W+x);}
  L.valid=valid;L.src=srcList;L.tgt=tgt;L.isT=new Uint8Array(W*H);for(const t of tgt)L.isT[t]=1;
  L.nn=new Int32Array(W*H).fill(-1);L.nd=new Float32Array(W*H);
}
function dist(L,t,s,best){
  const{W,H,img}=L,tx=t%W,ty=(t/W)|0,sx=s%W,sy=(s/W)|0;let d=0;
  for(let dy=-R;dy<=R;dy++){const Y=ty+dy;if(Y<0||Y>=H)continue;const rowT=Y*W,rowS=(sy+dy)*W;
    for(let dx=-R;dx<=R;dx++){const X=tx+dx;if(X<0||X>=W)continue;const a=3*(rowT+X),b=3*(rowS+sx+dx);
      const e0=img[a]-img[b],e1=img[a+1]-img[b+1],e2=img[a+2]-img[b+2];d+=e0*e0+e1*e1+e2*e2;}
    if(d>=best)return d;}
  return d;
}
function tryC(L,t,s){if(s<0||!L.valid[s])return;const d=dist(L,t,s,L.nd[t]);if(d<L.nd[t]){L.nd[t]=d;L.nn[t]=s;}}
function patchmatch(L,iters){
  const{W,H,tgt,nn}=L,maxR=Math.max(W,H);
  for(let it=0;it<iters;it++){
    const fw=it%2===0,n=tgt.length;
    for(let k=0;k<n;k++){
      const t=tgt[fw?k:n-1-k],x=t%W,y=(t/W)|0,st=fw?-1:1;
      const nx=x+st,ny=y+st;
      if(nx>=0&&nx<W){const q=y*W+nx;const s=L.isT[q]?nn[q]:q;if(s>=0){const cx=(s%W)-st;tryC(L,t,(cx>=0&&cx<W)?s-st:-1);}}
      if(ny>=0&&ny<H){const q=ny*W+x;const s=L.isT[q]?nn[q]:q;if(s>=0){const cy=((s/W)|0)-st;tryC(L,t,(cy>=0&&cy<H)?s-st*W:-1);}}
      const b=nn[t],bx=b%W,by=(b/W)|0;
      for(let r=maxR;r>=1;r>>=1){const X=bx+rnd(2*r+1)-r,Y=by+rnd(2*r+1)-r;if(X<R||Y<R||X>=W-R||Y>=H-R)continue;tryC(L,t,Y*W+X);}
    }
  }
}
function vote(L,copy){
  if(copy){const{W,img,m,nn}=L,o=img.slice();for(let p=0;p<L.W*L.H;p++)if(m[p]&&nn[p]>=0){const q=nn[p];o[3*p]=img[3*q];o[3*p+1]=img[3*q+1];o[3*p+2]=img[3*q+2];}img.set(o);return;}
  const{W,H,img,m,tgt,nn,nd}=L,acc=new Float32Array(W*H*4);
  const ds=[];for(let i=0;i<tgt.length;i+=Math.max(1,(tgt.length/2000)|0))ds.push(nd[tgt[i]]);ds.sort((a,b)=>a-b);
  const sig2=Math.max(1,ds[(ds.length*.5)|0]||1);
  for(const t of tgt){const s=nn[t];if(s<0)continue;const w=Math.exp(-nd[t]/(2*sig2))+1e-6,tx=t%W,ty=(t/W)|0,sx=s%W,sy=(s/W)|0;
    for(let dy=-R;dy<=R;dy++){const Y=ty+dy;if(Y<0||Y>=H)continue;for(let dx=-R;dx<=R;dx++){const X=tx+dx;if(X<0||X>=W)continue;const p=Y*W+X;if(!m[p])continue;const q=3*((sy+dy)*W+sx+dx);
      acc[4*p]+=w*img[q];acc[4*p+1]+=w*img[q+1];acc[4*p+2]+=w*img[q+2];acc[4*p+3]+=w;}}}
  for(let p=0;p<W*H;p++)if(m[p]&&acc[4*p+3]>0){img[3*p]=acc[4*p]/acc[4*p+3];img[3*p+1]=acc[4*p+1]/acc[4*p+3];img[3*p+2]=acc[4*p+2]/acc[4*p+3];}
}
function refresh(L){for(const t of L.tgt){const s=L.nn[t];L.nd[t]=s>=0?dist(L,t,s,Infinity):Infinity;}}
function randomInit(L){for(const t of L.tgt){L.nn[t]=L.src[rnd(L.src.length)];}refresh(L);}
function inpaint(W,H,img,m,report){
  const levels=[{W,H,img,m}];
  while(levels.length<9){const L=levels[levels.length-1];if(Math.max(L.W,L.H)<=40)break;levels.push(downsample(L.W,L.H,L.img,L.m));}
  const top=levels.length-1;diffuse(levels[top]);
  let total=0,done=0;for(let l=top;l>=0;l--)total+=1;
  for(let l=top;l>=0;l--){
    const L=levels[l];prep(L);
    if(l<top){const C=levels[l+1];
      for(let p=0;p<L.W*L.H;p++)if(L.m[p]){const x=p%L.W,y=(p/L.W)|0,q=3*(Math.min(C.H-1,y>>1)*C.W+Math.min(C.W-1,x>>1));L.img[3*p]=C.img[q];L.img[3*p+1]=C.img[q+1];L.img[3*p+2]=C.img[q+2];}}
    if(!L.src.length){done++;report(done/total);continue;}
    if(l<top&&levels[l+1].src&&levels[l+1].src.length){const C=levels[l+1];
      for(const t of L.tgt){const x=t%L.W,y=(t/L.W)|0,cq=Math.min(C.H-1,y>>1)*C.W+Math.min(C.W-1,x>>1);let s=-1;
        const cs=C.isT&&C.isT[cq]?C.nn[cq]:-1;if(cs>=0){const sx=2*(cs%C.W)+(x&1),sy=2*((cs/C.W)|0)+(y&1);if(sx>=R&&sy>=R&&sx<L.W-R&&sy<L.H-R&&L.valid[sy*L.W+sx])s=sy*L.W+sx;}
        L.nn[t]=s>=0?s:L.src[rnd(L.src.length)];}
      refresh(L);}
    else randomInit(L);
    const em=l===top?8:l===0?4:5,pm=3;
    for(let e=0;e<em;e++){patchmatch(L,pm);vote(L,(l===0&&e>=1)||(l===1&&e===em-1));refresh(L);report((done+(e+1)/em)/total);}
    done++;
  }
  return levels[0].img;
}
self.onmessage=e=>{const{W,H,img,m}=e.data;const out=inpaint(W,H,img,m,p=>self.postMessage({p}));self.postMessage({done:true,img:out},[out.buffer]);};
