import {createServer} from 'node:http';
import {readFile, access} from 'node:fs/promises';
import path from 'node:path';
import analyze from './api/analyze.ts';
import sequence from './api/analyze-sequence.ts';

const root=process.cwd();
try{await access(path.join(root,'.env'));const env=await readFile(path.join(root,'.env'),'utf8');for(const line of env.split(/\r?\n/)){const m=line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);if(m&&!process.env[m[1]])process.env[m[1]]=m[2].replace(/^(["'])(.*)\1$/,'$2');}}catch{}
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8'};
const server=createServer(async(req,res)=>{
  const url=new URL(req.url||'/',`http://${req.headers.host||'localhost'}`);
  if(url.pathname==='/api/analyze'||url.pathname==='/api/analyze-sequence'){
    let raw='';for await(const chunk of req){raw+=chunk;if(raw.length>20000){res.writeHead(413).end('Too large');return;}}
    let body={};try{body=raw?JSON.parse(raw):{};}catch{res.writeHead(400,{'Content-Type':'application/json'}).end(JSON.stringify({error:'Request body must be valid JSON.'}));return;}
    const headers=Object.fromEntries(Object.entries(req.headers).map(([k,v])=>[k,Array.isArray(v)?v.join(','):v]));
    const out={code:200,headers:{},setHeader(k,v){this.headers[k]=v;},status(c){this.code=c;return this;},json(v){res.writeHead(this.code,{'Content-Type':'application/json',...this.headers});res.end(JSON.stringify(v));}};
    try{await (url.pathname.endsWith('analyze-sequence')?sequence:analyze)({method:req.method,body,headers},out);if(!res.writableEnded)out.json({error:'No response'});}catch{if(!res.writableEnded){res.writeHead(500,{'Content-Type':'application/json'}).end(JSON.stringify({error:'Unable to complete this security analysis. This notification has not been verified.'}));}}
    return;
  }
  const name=url.pathname==='/'?'index.html':decodeURIComponent(url.pathname.slice(1));const target=path.resolve(root,name);if(!target.startsWith(root+path.sep)){res.writeHead(404).end('Not found');return;}try{const data=await readFile(target);res.writeHead(200,{'Content-Type':types[path.extname(target)]||'application/octet-stream'});res.end(data);}catch{res.writeHead(404).end('Not found');}
});
const port=Number(process.env.PORT)||3000;server.listen(port,'0.0.0.0',()=>console.log(`TrustLatch local demo: http://localhost:${port}`));
