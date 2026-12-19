'use strict';
// QR Code Model 2, version 6, error correction H, byte mode, mask 0.
// Four blocks of 15 data codewords and 28 Reed–Solomon codewords each.
function multiply(x,y){
  let z=0;
  for(let i=7;i>=0;i--){z=(z<<1)^((z>>>7)*0x11d);z^=((y>>>i)&1)*x;}
  return z;
}
function parity(data,n){
  const divisor=Array(n).fill(0);divisor[n-1]=1;let root=1;
  for(let i=0;i<n;i++){
    for(let j=0;j<n;j++){divisor[j]=multiply(divisor[j],root);if(j+1<n)divisor[j]^=divisor[j+1];}
    root=multiply(root,2);
  }
  const rem=Array(n).fill(0);
  for(const b of data){
    const f=b^rem.shift();rem.push(0);
    for(let j=0;j<n;j++)rem[j]^=multiply(divisor[j],f);
  }
  return rem;
}
function qr(payload){
  const bytes=[...Buffer.from(payload,'utf8')];
  if(bytes.length>58)throw Error('URL exceeds the 58-byte capacity. Use a shorter HTTPS domain/path.');
  const bits=[];
  function put(x,n){for(let i=n-1;i>=0;i--)bits.push((x>>>i)&1);}
  put(4,4);put(bytes.length,8);bytes.forEach(b=>put(b,8));
  put(0,Math.min(4,480-bits.length));while(bits.length%8)bits.push(0);
  const data=[];for(let i=0;i<bits.length;i+=8)data.push(bits.slice(i,i+8).reduce((a,b)=>(a<<1)|b,0));
  for(let pad=0;data.length<60;pad++)data.push(pad%2?0x11:0xec);
  const blocks=Array.from({length:4},(_,i)=>data.slice(i*15,i*15+15));
  const ecc=blocks.map(b=>parity(b,28));const words=[];
  for(let i=0;i<15;i++)for(const b of blocks)words.push(b[i]);
  for(let i=0;i<28;i++)for(const b of ecc)words.push(b[i]);
  const n=41,grid=Array.from({length:n},()=>Array(n).fill(false)),fixed=Array.from({length:n},()=>Array(n).fill(false));
  function set(x,y,v){if(x>=0&&y>=0&&x<n&&y<n){grid[y][x]=!!v;fixed[y][x]=true;}}
  for(let i=0;i<n;i++){set(6,i,i%2===0);set(i,6,i%2===0);}
  for(const [cx,cy] of [[3,3],[n-4,3],[3,n-4]]){
    for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++){
      const d=Math.max(Math.abs(dx),Math.abs(dy));set(cx+dx,cy+dy,d!==2&&d!==4);
    }
  }
  for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)set(34+dx,34+dy,Math.max(Math.abs(dx),Math.abs(dy))!==1);
  let rem=16;for(let i=0;i<10;i++)rem=(rem<<1)^((rem>>>9)*0x537);
  const fmt=((16<<10)|rem)^0x5412;
  const bit=i=>(fmt>>>i)&1;
  for(let i=0;i<=5;i++)set(8,i,bit(i));
  set(8,7,bit(6));set(8,8,bit(7));set(7,8,bit(8));
  for(let i=9;i<15;i++)set(14-i,8,bit(i));
  for(let i=0;i<8;i++)set(n-1-i,8,bit(i));
  for(let i=8;i<15;i++)set(8,n-15+i,bit(i));
  set(8,n-8,true);
  let k=0;
  for(let right=n-1;right>=1;right-=2){
    if(right===6)right=5;
    for(let vert=0;vert<n;vert++){
      const y=((right+1)&2)===0?n-1-vert:vert;
      for(let j=0;j<2;j++){
        const x=right-j;if(fixed[y][x])continue;
        const v=k<words.length*8?((words[k>>>3]>>>(7-(k&7)))&1):0;k++;
        grid[y][x]=!!(v^((x+y)%2===0?1:0));
      }
    }
  }
  return grid;
}
module.exports={qr};
