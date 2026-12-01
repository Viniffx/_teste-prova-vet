const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PUBLIC = path.join(__dirname, 'public');
const DB_FILE = path.join(__dirname, 'dados.json');
const KEY = crypto.createHash('sha256').update(process.env.CPF_KEY || 'SAEP-clinica-veterinaria-chave-local').digest();

function encryptCpf(value) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', KEY, iv);
  const ciphertext = Buffer.concat([cipher.update(String(value).replace(/\D/g,''), 'utf8'), cipher.final()]);
  return `enc:gcm:${iv.toString('hex')}:${cipher.getAuthTag().toString('hex')}:${ciphertext.toString('hex')}`;
}
function decryptCpf(value) {
  if (!value || !value.startsWith('enc:gcm:')) return value || '';
  const [, , ivHex, tagHex, dataHex] = value.split(':');
  const decipher = crypto.createDecipheriv('aes-256-gcm', KEY, Buffer.from(ivHex, 'hex'));
  decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
  return Buffer.concat([decipher.update(Buffer.from(dataHex, 'hex')), decipher.final()]).toString('utf8');
}
function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}
function checkPassword(password, stored) {
  const [salt, hash] = stored.split(':');
  return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), crypto.scryptSync(password, salt, 64));
}

let db;
if (fs.existsSync(DB_FILE)) db = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
else db = {
  usuarios: [
    { id: 1, nome: 'Ana Silva', email: 'ana@clinica.com', senha: hashPassword('123456') },
    { id: 2, nome: 'Carlos Souza', email: 'carlos@clinica.com', senha: hashPassword('123456') },
    { id: 3, nome: 'Marina Lima', email: 'marina@clinica.com', senha: hashPassword('123456') }
  ],
  tutores: [
    { id: 1, nome: 'João Pereira', cpf: encryptCpf('12345678901'), telefone: '(11) 98888-1001', email: 'joao@email.com' },
    { id: 2, nome: 'Maria Oliveira', cpf: encryptCpf('98765432100'), telefone: '(11) 98888-1002', email: 'maria@email.com' },
    { id: 3, nome: 'Pedro Santos', cpf: encryptCpf('45678912322'), telefone: '(11) 98888-1003', email: 'pedro@email.com' }
  ],
  pets: [
    { id: 1, nome: 'Thor', especie: 'Cão', raca: 'Golden Retriever', idade: 5, tutor_id: 1 },
    { id: 2, nome: 'Luna', especie: 'Gato', raca: 'Siamês', idade: 3, tutor_id: 2 },
    { id: 3, nome: 'Mel', especie: 'Cão', raca: 'Poodle', idade: 7, tutor_id: 3 }
  ],
  agendamentos: [
    { id: 1, pet_id: 1, tutor_id: 1, data: '2026-12-03', hora: '09:00', tipo: 'Consulta', status: 'Agendado' },
    { id: 2, pet_id: 2, tutor_id: 2, data: '2026-12-03', hora: '10:30', tipo: 'Vacinação', status: 'Agendado' },
    { id: 3, pet_id: 3, tutor_id: 3, data: '2026-12-05', hora: '14:00', tipo: 'Retorno', status: 'Confirmado' }
  ],
  sessions: {}
};
function save() { fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2)); }
function send(res, status, data) { res.writeHead(status, {'Content-Type':'application/json; charset=utf-8'}); res.end(JSON.stringify(data)); }
function body(req) { return new Promise((resolve,reject)=>{let s='';req.on('data',c=>s+=c);req.on('end',()=>{try{resolve(s?JSON.parse(s):{})}catch(e){reject(e)}})}); }
function auth(req) { const token=(req.headers.authorization||'').replace('Bearer ',''); const s=db.sessions[token]; if(!s || s.expiresAt<Date.now()) return null; s.expiresAt=Date.now()+30*60*1000; return s.userId; }

save();
const server = http.createServer(async (req,res)=>{
  const url=new URL(req.url,'http://localhost');
  if(url.pathname==='/' || url.pathname.startsWith('/login')) { const file=path.join(PUBLIC,'index.html'); return fs.createReadStream(file).on('error',()=>send(res,404,{error:'Página não encontrada'})).pipe(res); }
  if(url.pathname==='/' || url.pathname.startsWith('/api/') ) {}
  if(url.pathname.startsWith('/api/')) {
    try {
      if(req.method==='POST' && url.pathname==='/api/login') {
        const b=await body(req); const u=db.usuarios.find(x=>x.email===b.email); if(!u || !checkPassword(b.senha,u.senha)) return send(res,401,{error:'E-mail ou senha inválidos'});
        const token=crypto.randomBytes(24).toString('hex'); db.sessions[token]={userId:u.id,expiresAt:Date.now()+30*60*1000}; save(); return send(res,200,{token,user:{id:u.id,nome:u.nome,email:u.email}});
      }
      if(req.method==='POST' && url.pathname==='/api/logout') { const token=(req.headers.authorization||'').replace('Bearer ',''); delete db.sessions[token]; save(); return send(res,200,{ok:true}); }
      const uid=auth(req); if(!uid) return send(res,401,{error:'Sessão expirada. Faça login novamente.'});
      if(req.method==='GET' && url.pathname==='/api/me') { const u=db.usuarios.find(x=>x.id===uid); return send(res,200,{id:u.id,nome:u.nome,email:u.email}); }
      if(url.pathname.startsWith('/api/tutores')) {
        if(req.method==='GET') { const q=(url.searchParams.get('q')||'').toLowerCase(); const rows=db.tutores.filter(t=>Object.entries(t).some(([k,v])=>k==='cpf'?decryptCpf(v).includes(q):String(v).toLowerCase().includes(q))).map(t=>({...t,cpf:decryptCpf(t.cpf)})); return send(res,200,rows); }
        if(req.method==='POST') { const b=await body(req); const row={id:Math.max(0,...db.tutores.map(x=>x.id))+1,nome:b.nome,cpf:encryptCpf(b.cpf),telefone:b.telefone,email:b.email}; db.tutores.push(row); save(); return send(res,201,{...row,cpf:decryptCpf(row.cpf)}); }
        if(req.method==='PUT') { const id=Number(url.pathname.split('/').pop()); const b=await body(req); const i=db.tutores.findIndex(t=>t.id===id); if(i<0)return send(res,404,{error:'Tutor não encontrado'}); db.tutores[i]={...db.tutores[i],nome:b.nome,telefone:b.telefone,email:b.email,cpf:b.cpf?encryptCpf(b.cpf):db.tutores[i].cpf}; save(); return send(res,200,{...db.tutores[i],cpf:decryptCpf(db.tutores[i].cpf)}); }
      }
      if(url.pathname.startsWith('/api/pets')) {
        if(req.method==='GET') { const rows=db.pets.map(p=>({...p,tutor_nome:(db.tutores.find(t=>t.id===p.tutor_id)||{}).nome||''})); return send(res,200,rows); }
        if(req.method==='POST') { const b=await body(req); const row={id:Math.max(0,...db.pets.map(x=>x.id))+1,nome:b.nome,especie:b.especie,raca:b.raca,idade:Number(b.idade),tutor_id:Number(b.tutor_id)}; db.pets.push(row); save(); return send(res,201,row); }
        if(req.method==='PUT') { const id=Number(url.pathname.split('/').pop()); const b=await body(req); const i=db.pets.findIndex(p=>p.id===id); if(i<0)return send(res,404,{error:'Pet não encontrado'}); db.pets[i]={...db.pets[i],nome:b.nome,especie:b.especie,raca:b.raca,idade:Number(b.idade),tutor_id:Number(b.tutor_id)}; save(); return send(res,200,db.pets[i]); }
      }
      if(url.pathname.startsWith('/api/agendamentos')) {
        if(req.method==='GET') { const rows=db.agendamentos.map(a=>{const pet=db.pets.find(p=>p.id===a.pet_id)||{};const tutor=db.tutores.find(t=>t.id===a.tutor_id)||{};return {...a,pet_nome:pet.nome,tutor_nome:tutor.nome,tutor_telefone:tutor.telefone};}).sort((a,b)=>`${a.data}${a.hora}`.localeCompare(`${b.data}${b.hora}`)); return send(res,200,rows); }
        if(req.method==='POST') { const b=await body(req); const tutor=db.pets.find(p=>p.id===Number(b.pet_id)); const row={id:Math.max(0,...db.agendamentos.map(x=>x.id))+1,pet_id:Number(b.pet_id),tutor_id:tutor?tutor.tutor_id:Number(b.tutor_id),data:b.data,hora:b.hora,tipo:b.tipo,status:b.status||'Agendado'}; db.agendamentos.push(row); save(); return send(res,201,row); }
        if(req.method==='PUT') { const id=Number(url.pathname.split('/').pop()); const b=await body(req); const i=db.agendamentos.findIndex(a=>a.id===id); if(i<0)return send(res,404,{error:'Agendamento não encontrado'}); db.agendamentos[i]={...db.agendamentos[i],data:b.data,hora:b.hora||db.agendamentos[i].hora,status:b.status||db.agendamentos[i].status}; save(); return send(res,200,db.agendamentos[i]); }
        if(req.method==='DELETE') { const id=Number(url.pathname.split('/').pop()); db.agendamentos=db.agendamentos.filter(a=>a.id!==id); save(); return send(res,200,{ok:true}); }
      }
      return send(res,404,{error:'Endpoint não encontrado'});
    } catch(e) { return send(res,500,{error:e.message}); }
  }
  const rel=url.pathname==='/'?'index.html':url.pathname.slice(1); const file=path.join(PUBLIC,path.normalize(rel)); if(!file.startsWith(PUBLIC)||!fs.existsSync(file)||fs.statSync(file).isDirectory()) return send(res,404,{error:'Arquivo não encontrado'}); const ext=path.extname(file);const types={'.html':'text/html','.css':'text/css','.js':'text/javascript','.png':'image/png'};res.writeHead(200,{'Content-Type':(types[ext]||'application/octet-stream')+'; charset=utf-8'});fs.createReadStream(file).pipe(res);
});
server.listen(3000,'0.0.0.0',()=>console.log('ClínicaVet rodando em http://localhost:3000'));
