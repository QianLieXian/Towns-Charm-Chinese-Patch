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
 if(name.startsWith('assets/')&&/assets\.sparsepck$|project\.binary$|\.en\.translation$|\.import$|\.dtl$|\.dialogue$|\.dialogue-.*\.tres$|\/(info_popup|guide|gallery_choice_popup)\.gdc$|\.rpyc$/.test(name)){
 const k=name.slice(7),buf=d.subarray(b,b+len)
 original[k]=files[k]=method===8?z.inflateRawSync(buf):Buffer.from(buf)
 }}
 p=next
}
require('./modify')(files,hash)
function rebuildIndex(){
 const key='assets.sparsepck',b=Buffer.from(files[key]),p=Number(b.readBigUInt64LE(32))
 if(b.toString('ascii',0,4)!=='GDPC'||b.readUInt32LE(4)!==3||b.readUInt32LE(20)!==6)throw Error('Unsupported Godot asset index')
 const n=b.readUInt32LE(p),seen=new Set()
 let off=p+4,updated=0
 for(let i=0;i<n;i++){
  const l=b.readUInt32LE(off),name=b.toString('utf8',off+4,off+4+l).replace(/\0+$/,'')
  off+=4+l
  if(seen.has(name)||!list.has('assets/'+name))throw Error('Unexpected index entry '+name)
  seen.add(name)
  const v=files[name]
  if(v&&!original[name].equals(v)){
    b.writeBigUInt64LE(BigInt(v.length),off+8)
    crypto.createHash('md5').update(v).digest().copy(b,off+16)
    updated++
  }
  off+=36
 }
 if(off!==b.length||seen.has('cn.gd')||!files['cn.gd'])throw Error('Unexpected Godot directory layout')
 for(const k of Object.keys(files))if(k!==key&&k!=='cn.gd'&&!seen.has(k))throw Error('Missing entry '+k)
 const v=files['cn.gd'],record=Buffer.alloc(48)
 record.writeUInt32LE(8);record.write('cn.gd',4);record.writeBigUInt64LE(BigInt(v.length),20)
 crypto.createHash('md5').update(v).digest().copy(record,28)
 b.writeUInt32LE(n+1,p)
 files[key]=Buffer.concat([b,record])
 console.log('Godot sparse index entries updated:',updated,'added: 1')
}
rebuildIndex()

const cl=list.get('assets/_cl_')
if(!cl||cl.c.readUInt16LE(10)!==0||cl.raw.readUInt32LE(0)!==6)throw Error('Unexpected Android arguments')
const word=x=>{const b=Buffer.alloc(4);b.writeUInt32LE(x);return b}
const extra=['--rendering-method','gl_compatibility','--rendering-driver','opengl3']
files['_cl_']=Buffer.concat([word(6+extra.length),cl.raw.subarray(4),...extra.flatMap(t=>[word(Buffer.byteLength(t)),Buffer.from(t)])])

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

