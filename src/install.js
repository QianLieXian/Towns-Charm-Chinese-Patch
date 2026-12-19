'use strict'
const fs=require('fs'),path=require('path'),z=require('zlib'),crypto=require('crypto')
const game=path.resolve(process.argv[2]||'.'),exe="TC.exe",source=path.join(game,"TC.pck")
const hash=s=>crypto.createHash('sha256').update(s).digest('hex')
if(!fs.existsSync(source)||!fs.existsSync(path.join(game,exe)))throw Error('请把补丁放在原版 '+exe+' 旁运行。')
const d=fs.readFileSync(source)
if(hash(d)!=='3c054181a04ddc1ccd7193858b6d08eaa072e3d2af0c9a53199119f73f965fe8')throw Error('原版文件与适配版本不一致，已停止。')
const out=path.join(game,'CN-Patch')
if(fs.existsSync(out))throw Error('CN-Patch 已存在。请先备份并移走旧目录。')
const temp=fs.mkdtempSync(path.join(game,'CN-build-'))
console.log('原版校验通过，正在生成中文副本……')
const base=0,u=i=>d.readUInt32LE(i),q=i=>Number(d.readBigUInt64LE(i))
let pos=base+q(base+32),n=u(pos),files={};pos+=4
for(let i=0;i<n;i++){let l=u(pos),name=d.toString('utf8',pos+4,pos+4+l).replace(/\0/g,'');pos+=4+l;let off=base+112+q(pos),size=q(pos+8);files[name]=d.subarray(off,off+size);pos+=36}
const {pack,int,pad}=require('./write'),{parse}=require('./res'),index=require('./index.json'),translations=require('./zh-CN.json'),i=7
const dict={get:s=>translations[hash(s)],has:s=>Object.hasOwn(translations,hash(s))}
function add(s,v){translations[hash(s)]=v}
add("Ha-ha, I'm joking honey.","哈哈，逗你玩的，宝贝。")
add("...great.","……真好。")
if(i==7){
let names={'Claire':'克莱尔','Jess':'杰丝','Emily':'艾米莉','Jeannette':'珍妮特','Zoe':'佐伊'}
let extras={"'s affection +":"的好感度 +","'s affection -":"的好感度 -","'s max affection reached":"的好感度已达上限","'s affection reset":"的好感度已重置","[b] Jess[/b]":"[b] 杰丝[/b]","Claire wants to go somewhere: Meet her in the kitchen (morning)":"克莱尔想出门，早上去厨房见她","Claire is waiting for your message: Text her using the bed menu (night)":"克莱尔在等消息，夜里在床上给她发消息"}
for(let [k,v] of Object.entries(files)){
if(k.endsWith('.dtl')){
let s=v.toString().replace('text="Type your name"','text="输入你的名字"').replace('elif {relationship} == "landlady"\n','elif {relationship} == "landlady":\n')
s=s.split('\n').map(l=>{let a=l.indexOf(' #id:');if(a<0){if(!/^\s*\w+: /.test(l))return l;a=l.length}let pre=l.slice(0,a),t=pre.trim().replace(/^(?:[\w_]+(?: \(.*?\))?: |- )/,'');if(!dict.has(t))return l;return pre.slice(0,pre.lastIndexOf(t))+dict.get(t)+(a==l.length&&l.endsWith('\r')?'\r':'')+l.slice(a)}).join('\n')
files[k]=Buffer.from(s)}
if(k.endsWith('.dialogue')||k.includes('.dialogue-')&&k.endsWith('.tres'))files[k]=Buffer.from(v.toString().replace(/&"text": ("(?:[^"\\]|\\.)*")/g,(m,lit)=>{let t=JSON.parse(lit);return dict.has(t)?'&"text": '+JSON.stringify(dict.get(t)):m}))
if(k.endsWith('/info_popup.gdc')||k.endsWith('/guide.gdc')){
let {b,cs}=require('./script')(v),arr=[],pos=0
for(let {a,t,val,end} of cs)if(t==4&&(Object.hasOwn(extras,val)||dict.has(val))){let s=Buffer.from(extras[val]||dict.get(val));arr.push(b.subarray(pos,a),int(4),int(s.length),s,pad(s.length));pos=end}
if(pos)files[k]=Buffer.concat([v.subarray(0,8),int(0),...arr,b.subarray(pos)])}
}
}
for(let k of Object.keys(files).filter(x=>x.endsWith('.en.translation'))){
let key=i+'/'+k.split('/').pop(),{b,entries,p}=parse(files[k]),arr=[],size=0
index[key].forEach((id,n)=>{let t=translations[id];
let v=Buffer.from(t+'\0'),j=entries[n].j;b.writeUInt32LE(size,j+4);b.writeUInt32LE(v.length,j+8);b.writeUInt32LE(v.length,j+12);size+=v.length;arr.push(v);return t})
if(files[k].toString('ascii',0,4)=='RSCC'){let a=b.lastIndexOf('OptimizedTranslation')-4;console.log(a,b.readUInt32LE(a-8));b.writeUInt32LE(a,a-8)}let len=b.readUInt32LE(p+8);files[k]=Buffer.concat([b.subarray(0,p+8),int(size),...arr,pad(size),b.subarray(p+12+len+pad(len).length)])
}
let fonts=Object.keys(files).filter(k=>k.match(/\.(ttf|otf)\.import$/i)).map(k=>'res://'+k.slice(0,-7))
files['cn.gd']=Buffer.from(`extends Node
var keep = []
func _enter_tree():
	var cn = SystemFont.new()
	cn.font_names = PackedStringArray(["Microsoft YaHei","SimSun","SimHei","Noto Sans CJK SC"])
	keep.append(cn)
	for path in ${JSON.stringify(fonts)}:
		var face = load(path)
		if face is FontFile:
			face.fallbacks = [cn]
			keep.append(face)
	TranslationServer.set_locale("en")
func _ready():
	call_deferred("set_cn")
func set_cn():
	TranslationServer.set_locale("en")
`) 
let pr=files['project.binary'],key=Buffer.from('autoload/ChineseSupport'),s=Buffer.from('*res://cn.gd'),value=Buffer.concat([int(4),int(s.length),s,pad(s.length)])
files['project.binary']=Buffer.concat([pr.subarray(0,4),int(pr.readUInt32LE(4)+1),pr.subarray(8),int(key.length),key,int(value.length),value])
fs.copyFileSync(path.join(game,exe),path.join(temp,exe))
fs.copyFileSync(path.join(game,'libgozen.windows.template_release.x86_64.dll'),path.join(temp,'libgozen.windows.template_release.x86_64.dll'))
pack(files,d,path.join(temp,exe.replace('.exe','.pck')))
fs.writeFileSync(path.join(temp,'Play-CN.bat'),'@echo off\r\ncd /d "%~dp0" || exit /b 1\r\nstart "" "'+exe+'" --rendering-driver opengl3\r\n')
fs.renameSync(temp,out)
console.log('安装完成：',path.join(out,'Play-CN.bat'))
