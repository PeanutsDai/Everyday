import {readFileSync,writeFileSync} from 'node:fs'
const chunk=(name,body)=>{
 const head=Buffer.alloc(8)
 head.write(name)
 head.writeUInt32BE(body.length+8,4)
 return Buffer.concat([head,body])
}
const ids=['icp4','ic11','icp5','ic12','ic07','ic13','ic08','ic14','ic09','ic10']
const parts=[16,32,128,256,512].flatMap(n=>['','@2x'].map(scale=>
 chunk(ids.shift(),readFileSync(process.argv[2]+'/icon_'+n+'x'+n+scale+'.png'))))
writeFileSync(process.argv[3],chunk('icns',Buffer.concat(parts)))
