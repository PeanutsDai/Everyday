import fs from 'node:fs'
const path='dist/sw.js'
fs.writeFileSync(path,fs.readFileSync(path,'utf8').replace('everyday-1','everyday-'+Date.now()))
