import { createServer } from 'node:http';
import { randomBytes } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync, readFileSync, createReadStream, statSync } from 'node:fs';
import { dirname, resolve, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root=dirname(fileURLToPath(import.meta.url));
const dbPath=resolve(process.env.TALO_DB_PATH || resolve(root,'data','likes.sqlite'));
mkdirSync(dirname(dbPath),{recursive:true});
const db=new DatabaseSync(dbPath);
db.exec('PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000; PRAGMA foreign_keys=ON');
db.exec(readFileSync(resolve(root,'migrations/001-likes.sql'),'utf8'));
const get=db.prepare('SELECT p.base_count AS base, p.revision, (SELECT COUNT(*) FROM votes WHERE project_id=p.id) AS votes, EXISTS(SELECT 1 FROM votes WHERE project_id=p.id AND visitor_id=?) AS liked FROM projects p WHERE p.id=?');
const add=db.prepare('INSERT OR IGNORE INTO votes(project_id,visitor_id) VALUES(?,?)');
const remove=db.prepare('DELETE FROM votes WHERE project_id=? AND visitor_id=?');
const revise=db.prepare('UPDATE projects SET revision=revision+1 WHERE id=?');
const projects=new Set(['in-mates','em-depilacion','lm-tienda-deco']);
const streams=new Map();
const secure=process.env.TALO_SECURE_COOKIE==='1';
const publicOrigin=process.env.TALO_PUBLIC_ORIGIN;
const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2','.ttf':'font/ttf'};
const publicPath=/^(?:index\.html|[a-z][a-z-]*\.js|styles\.css|proyectos\/[a-z-]+\.html|assets\/[a-zA-Z0-9._-]+)$/;

function json(res,code,data){
  res.writeHead(code,{'Content-Type':'application/json','Cache-Control':'no-store'});
  res.end(JSON.stringify(data));
}
function actor(req,res){
  const existing=/(?:^|;\s*)talo_session=([a-f0-9]{48})(?:;|$)/.exec(req.headers.cookie||'');
  if(existing)return existing[1];
  const id=randomBytes(24).toString('hex');
  res.setHeader('Set-Cookie','talo_session='+id+'; Path=/; Max-Age=31536000; HttpOnly; SameSite=Lax'+(secure?'; Secure':''));
  return id;
}
function result(project,id){
  const row=get.get(id,project);
  return {...row,liked:!!row.liked,total:row.base+row.votes};
}
function sendEvent(res,project,id){
  res.write('data: '+JSON.stringify(result(project,id))+'\n\n');
}
function readJson(req){
  return new Promise((ok,bad)=>{
    let body='';
    req.on('data',chunk=>{if(body.length>1024)return;body+=chunk.toString()});
    req.on('end',()=>{try{if(body.length>1024)throw Error();ok(JSON.parse(body))}catch{bad(Error('Invalid request'))}});
    req.on('error',bad);
  });
}
async function api(req,res,project,eventStream){
  if(!projects.has(project))return json(res,404,{error:'Proyecto desconocido'});
  if(req.method==='PUT'&&!eventStream){
    const origin=publicOrigin||'http://'+req.headers.host;
    if(req.headers.origin!==origin||!(req.headers['content-type']||'').startsWith('application/json'))return json(res,403,{error:'Origen no autorizado'});
    let body;
    try{body=await readJson(req)}catch{return json(res,400,{error:'Datos inválidos'})}
    if(typeof body?.liked!=='boolean')return json(res,400,{error:'Estado inválido'});
    const id=actor(req,res);
    db.exec('BEGIN IMMEDIATE');
    let snapshot,changed;
    try{
      changed=(body.liked?add:remove).run(project,id).changes;
      if(changed)revise.run(project);
      snapshot=result(project,id);
      db.exec('COMMIT');
    }catch(error){db.exec('ROLLBACK');throw error}
    json(res,200,snapshot);
    if(changed)for(const [client,visitor] of streams.get(project)||[])sendEvent(client,project,visitor);
    return;
  }
  if(req.method!=='GET')return json(res,405,{error:'Método no permitido'});
  const id=actor(req,res);
  if(!eventStream)return json(res,200,result(project,id));
  let clients=streams.get(project);
  if(!clients){clients=new Map();streams.set(project,clients)}
  res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-cache, no-transform','X-Accel-Buffering':'no'});
  clients.set(res,id);
  sendEvent(res,project,id);
  const heartbeat=setInterval(()=>res.write(': heartbeat\n\n'),20000);
  res.on('close',()=>{clearInterval(heartbeat);clients.delete(res)});
}
const server=createServer(async(req,res)=>{
  try{
    const pathname=new URL(req.url,'http://localhost').pathname;
    const match=/^\/api\/likes\/([a-z-]+)(\/events)?$/.exec(pathname);
    if(match)return await api(req,res,match[1],Boolean(match[2]));
    if(req.method!=='GET'&&req.method!=='HEAD')return json(res,405,{error:'Método no permitido'});
    const relative=pathname==='/'?'index.html':pathname.slice(1);
    if(!publicPath.test(relative)||relative.includes('..'))return json(res,404,{error:'Página desconocida'});
    const file=resolve(root,relative);
    let info;try{info=statSync(file)}catch{return json(res,404,{error:'Archivo desconocido'})}
    if(!info.isFile()||!mime[extname(file)])return json(res,404,{error:'Archivo desconocido'});
    res.writeHead(200,{'Content-Type':mime[extname(file)],'Content-Length':info.size,'X-Content-Type-Options':'nosniff'});
    if(req.method==='HEAD')res.end();
    else createReadStream(file).pipe(res);
  }catch(error){console.error(error);if(res.headersSent)res.destroy();else json(res,500,{error:'Servicio temporalmente no disponible'})}
});
server.listen(Number(process.env.PORT||8080),process.env.HOST||'127.0.0.1',()=>console.log('Talo Studio · puerto '+server.address().port));

