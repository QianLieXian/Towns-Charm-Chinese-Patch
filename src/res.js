const fs=require('fs'),z=require('zlib')
function unpack(v){if(v.toString('ascii',0,4)=='RSRC')return v;let n=1+Math.floor(v.readUInt32LE(12)/4096),p=16+4*n,arr=[Buffer.from('RSRC')];for(let j=0;j<n;j++){let l=v.readUInt32LE(16+4*j);arr.push(z.zstdDecompressSync(v.subarray(p,p+l)));p+=l}return Buffer.concat(arr)}
function parse(v){let b=unpack(v),u=i=>b.readUInt32LE(i),p=b.lastIndexOf('OptimizedTranslation')+25
let h=p+12;p=h+4*u(p+8);let start=p+12;p=start+4*u(p+8);let entries=[]
for(let j=start;j<p;){let n=u(j);j+=8;while(n--){entries.push({j,off:u(j+4),len:u(j+8),orig:u(j+12)});j+=16}}
return {b,entries,p}}
module.exports={parse,unpack}
