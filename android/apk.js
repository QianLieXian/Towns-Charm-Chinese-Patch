const fs=require('fs'),z=require('zlib'),crypto=require('crypto'),path=require('path')
const hash=b=>crypto.createHash('sha256').update(b).digest('hex')
const input=process.argv[2],output=process.argv[3],d=fs.readFileSync(input)
if(hash(d)!==require('./android.json').sha256)throw Error('Wrong or modified APK. See README for the exact original version.')
let end=d.lastIndexOf(Buffer.from('504b0506','hex')),n=d.readUInt16LE(end+10),p=d.readUInt32LE(end+16)
const list=new Map(),files={},original={}
for(let j=0;j<n;j++){
 if(d.readUInt32LE(p)!==0x02014b50)throw Error('ZIP directory')
 let l=d.readUInt16LE(p+28),next=p+46+l+d.readUInt16LE(p+30)+d.readUInt16LE(p+32)
 let name=d.toString('utf8',p+46,p+46+l),off=d.readUInt32LE(p+42),len=d.readUInt32LE(p+20),method=d.readUInt16LE(p+10)
 let b=off+30+d.readUInt16LE(off+26)+d.readUInt16LE(off+28)
 if(!/^META-INF\/(?:MANIFEST\.MF|[^/]+\.(SF|RSA|DSA|EC))$/i.test(name)){
 list.set(name,{c:Buffer.from(d.subarray(p,next)),raw:d.subarray(b,b+len)})
 if(name.startsWith('assets/')&&/project\.binary$|\.en\.translation$|\.import$|\.dtl$|\.dialogue$|\.dialogue-.*\.tres$|\/(info_popup|guide|gallery_choice_popup)\.gdc$|\.rpyc$/.test(name)){
 const k=name.slice(7),buf=d.subarray(b,b+len)
 original[k]=files[k]=method===8?z.inflateRawSync(buf):Buffer.from(buf)
 }}
 p=next
}
require('./modify')(files,hash)
let changes=0
for(let [k,v] of Object.entries(files)){
 if(original[k]?.equals(v))continue
 let name='assets/'+k,raw=v,c=Buffer.alloc(46+Buffer.byteLength(name))
 c.writeUInt32LE(0x02014b50);c.writeUInt16LE(20,4);c.writeUInt16LE(20,6);c.writeUInt16LE(0x21,14)
 c.writeUInt32LE(z.crc32(v),16);c.writeUInt32LE(v.length,20);c.writeUInt32LE(v.length,24)
 c.writeUInt16LE(c.length-46,28);c.write(name,46)
 list.set(name,{c,raw});changes++
}
console.log('Updated resources:',changes)
if(!changes)throw Error('Empty patch')
let fd=fs.openSync(output,'wx'),pos=0
function put(b){for(let j=0;j<b.length;){let m=fs.writeSync(fd,b,j,b.length-j);j+=m;pos+=m}}
for(let {c,raw} of list.values()){
 c.writeUInt32LE(pos,42);c.writeUInt16LE(c.readUInt16LE(8)&~8,8)
 let h=Buffer.alloc(30);h.writeUInt32LE(0x04034b50);c.copy(h,4,6,30)
 put(h);put(c.subarray(46,46+c.readUInt16LE(28)));put(raw)
}
let start=pos
for(let {c} of list.values())put(c)
let e=Buffer.alloc(22);e.writeUInt32LE(0x06054b50);e.writeUInt16LE(list.size,8);e.writeUInt16LE(list.size,10);e.writeUInt32LE(pos-start,12);e.writeUInt32LE(start,16);put(e);fs.closeSync(fd)

