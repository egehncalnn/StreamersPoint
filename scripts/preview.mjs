import {build} from 'esbuild'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
const result=await build({
 entryPoints:['scripts/preview.jsx'],bundle:true,jsx:'automatic',minify:true,
 define:{'process.env.NODE_ENV':'"production"'},loader:{'.woff2':'dataurl','.woff':'dataurl'},
 outdir:'docs',write:false,plugins:[{name:'preview',setup(b){
 b.onLoad({filter:/[\\/](film|demo)\.tsx$/},({path})=>{
 let contents=readFileSync(path,'utf8').replace('"/sp.jpg"','"data:image/jpeg;base64,'+readFileSync('public/sp.jpg').toString('base64')+'"')
 if(path.endsWith('film.tsx'))contents=contents.replace(/<a className="btn primary" href=\{join\}>[\s\S]*?<\/a>/,'').replace('<a href={brand ? "/demo" : "/demo?role=creator"}>','<a className="btn primary" href={brand ? "#brand" : "#creator"}>')
 else contents=contents.replace(/href=\{signed \? "\/hub" : "\/access[^}]+\}/g,'href="#story"').replace(/\{signed\s*\? t\("Workspace"[^}]+\}/g,'StreamersPoint')
 return {contents,loader:'tsx'}
 })
 }}]
})
const read=ext=>result.outputFiles.find(f=>f.path.endsWith(ext)).text
mkdirSync('docs',{recursive:true})
writeFileSync('docs/index.html','<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>StreamersPoint · Interactive demo</title><style>'+read('.css')+'</style><body style="margin:0"><div id="root"></div><script>'+read('.js').replaceAll('</script','<\\/script')+'</script></body></html>')
