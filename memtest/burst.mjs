// 150 requisições simultâneas x 8 rodadas + 60 WebSockets abertos
const b='http://localhost:8080', c={username:'burst_'+Date.now().toString(36),password:'senha-de-teste-123'}
const post=p=>fetch(b+p,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(c)})
await post('/api/auth/register'); const {token}=await(await post('/api/auth/login')).json()
let open=0; const W=await Promise.all(Array.from({length:60},()=>new Promise(r=>{const s=new WebSocket('ws://localhost:8080/ws/websocket');s.onmessage=()=>{open++;r(s)};s.onerror=()=>r();s.onopen=()=>s.send(`CONNECT\naccept-version:1.2\nAuthorization:Bearer ${token}\n\n\0`)})))
let ok=0,bad=0
for(let i=0;i<8;i++) await Promise.all(Array.from({length:150},async()=>{try{(await fetch(b+'/api/game/active',{headers:{Authorization:'Bearer '+token},signal:AbortSignal.timeout(120000)})).ok?ok++:bad++}catch{bad++}}))
console.log(`BURST ws=${open} ok=${ok} falha=${bad}`); process.exit(0)
