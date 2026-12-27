// AI connections. Keys belong to the user, are encrypted by Windows, and never reach the page.
const _sdk=(global.PHQ?.req||require)('@anthropic-ai/sdk'),Anthropic=_sdk.default||_sdk;
const MODELS={'claude-opus-5-6':[4,20,1],'claude-sonnet-5-6':[2,10,1],'claude-haiku-5-5':[.1,.5,0]};
const PROV={claude:{name:'Claude',page:'https://platform.claude.com/settings/keys'},openai:{name:'OpenAI',base:'https://api.openai.com/v1',page:'https://platform.openai.com/api-keys'},gemini:{name:'Gemini',base:'https://generativelanguage.googleapis.com/v1beta/openai',page:'https://aistudio.google.com/apikey'},openrouter:{name:'OpenRouter',base:'https://openrouter.ai/api/v1',page:'https://openrouter.ai/keys'},custom:{name:'Your own server'}};
if(process.env.PHQ_ROOT&&process.env.PHQ_AI)for(const p of['openai','gemini','openrouter'])PROV[p].base=process.env.PHQ_AI+'/'+p;
const fail=(code,msg)=>({ok:false,code,msg});
function fits(s,d){if(s.type==='object')return!!d&&typeof d==='object'&&!Array.isArray(d)&&(s.required||[]).every(k=>k in d&&fits(s.properties[k],d[k]));if(s.type==='array')return Array.isArray(d)&&d.every(x=>fits(s.items,x));if(s.type==='string')return typeof d==='string';if(s.type==='integer')return typeof d==='number'&&isFinite(d);return true}
function parse(text,schema){const t=String(text||''),a=t.indexOf('{'),b=t.lastIndexOf('}');try{const d=JSON.parse(t.slice(a,b+1));if(fits(schema,d))return d}catch{}return null}
async function claude(key,model,{system,messages,schema}){
  const m=MODELS[model]?model:'claude-opus-5-6',[pi,po,fb]=MODELS[m];
  const client=new Anthropic({apiKey:key,authToken:null,timeout:90000,maxRetries:1});
  const body={model:m,max_tokens:16000,system,messages,output_config:{effort:'low',format:{type:'json_schema',schema}}};
  try{
    const r=fb?await client.beta.messages.create({...body,betas:['server-side-fallback-2026-07-01'],fallbacks:'default'}):await client.messages.create(body);
    const u=r.usage||{},cost=((u.input_tokens||0)*pi+(u.output_tokens||0)*po)/1e6;
    if(r.stop_reason!=='end_turn')return{...fail('stop',r.stop_reason==='refusal'?'Claude declined that one. Try wording it differently.':'Claude’s answer came back incomplete. Try again.'),cost};
    const d=parse(r.content.filter(b=>b.type==='text').map(b=>b.text).join(''),schema);
    return d?{ok:true,data:d,cost}:{...fail('json','Claude’s answer came back garbled. Try again.'),cost};
  }catch(e){
    if(e instanceof Anthropic.AuthenticationError)return fail('auth','That API key was not accepted. Check it in Settings.');
    if(e instanceof Anthropic.PermissionDeniedError)return fail('perm','This key does not have access to that model.');
    if(e instanceof Anthropic.RateLimitError)return fail('rate','Too many requests right now. Wait a minute and try again.');
    if(e instanceof Anthropic.APIConnectionError)return fail('net','Could not reach Claude. Check your internet connection.');
    if(e instanceof Anthropic.BadRequestError)return fail('bad',/credit balance/i.test(e.message)?'Your Claude account is out of credit. Add some at platform.claude.com.':'Claude rejected the request: '+e.message);
    if(e instanceof Anthropic.APIError)return fail('api','Claude is having trouble ('+(e.status||'no status')+'). Try again shortly.');
    return fail('err',String(e.message||e))}
}
/* everyone else speaks the same chat format */
async function call(base,key,path,body){let r;
  try{r=await fetch(base.replace(/\/+$/,'')+path,{method:body?'POST':'GET',redirect:'error',headers:{...(key?{authorization:'Bearer '+key}:{}),...(body?{'content-type':'application/json'}:{})},body:body&&JSON.stringify(body),signal:AbortSignal.timeout(90000)})}
  catch(e){return{err:'net',msg:e.name==='TimeoutError'?'took too long to answer. Try again.':'could not be reached. Check the connection.'}}
  let j=null;try{j=await r.json()}catch{}if(Array.isArray(j)&&j[0]?.error)j=j[0];
  const er=j?.error,msg=String(er?.message||(typeof er==='string'?er:'')||'').slice(0,240);if(r.ok&&!er)return{j};
  const s=r.ok?+er?.code||500:r.status;
  if(s===401||(s===400&&/api key/i.test(msg)))return{err:'auth',msg:'did not accept that key. Check it in Settings.'};
  if(s===402||/insufficient_quota|billing|exceeded your current quota/i.test(msg+(er?.code||'')))return{err:'credit',msg:'says this account is out of credit or quota.'};
  if(s===403)return{err:'perm',msg:'will not let this key use that model.'};if(s===404)return{err:'model',msg:'does not have that model. Pick another in Settings.'};
  if(s===429)return{err:'rate',msg:'is getting too many requests. Wait a minute and try again.'};if(s===400||s===422)return{err:'bad',msg:'rejected the request: '+msg};
  return{err:'api',msg:'is having trouble ('+s+'). Try again shortly.'}}
async function other(id,base,key,model,{system,messages,schema}){const N=PROV[id].name;if(!model)return fail('model','Pick a model in Settings first.');
  const req=(sys,rf)=>call(base,key,'/chat/completions',{model,messages:[{role:'system',content:sys},...messages],...(rf?{response_format:rf}:{})});
  let r=await req(system,{type:'json_schema',json_schema:{name:'reply',strict:true,schema}});
  const plain=system+'\n\nAnswer with only a JSON object that matches this JSON Schema, and nothing else:\n'+JSON.stringify(schema);
  let cost=+r.j?.usage?.cost||0,c=r.j?.choices?.[0],d=c&&parse(c.message?.content,schema);
  if(r.err==='bad'||(c&&!d&&!c.message?.refusal&&!['content_filter','length'].includes(c.finish_reason))){r=await req(plain);cost+=+r.j?.usage?.cost||0;c=r.j?.choices?.[0];d=c&&parse(c.message?.content,schema)} // models without structured answers
  if(r.err)return{...fail(r.err,N+' '+r.msg),cost};
  if(d)return{ok:true,data:d,cost};
  if(c?.message?.refusal||c?.finish_reason==='content_filter')return{...fail('stop',N+' declined that one. Try wording it differently.'),cost};
  return{...fail('json',N+' sent back something unusable. Try again, or pick a stronger model.'),cost}}
async function ask(c,q){if(!c.ready)return fail('nokey','Connect an AI in Settings first.');return c.id==='claude'?claude(c.key,c.model,q):other(c.id,c.base,c.key,c.model,q)}
async function models(c){if(c.id==='claude')return{ok:true,list:Object.keys(MODELS)};const r=await call(c.base,c.key,'/models');if(r.err)return fail(r.err,PROV[c.id].name+' '+r.msg);
  const skip=/embed|tts|whisper|audio|realtime|image|dall-e|moderation|transcribe|sora|veo|imagen|aqa|babbage|davinci|live|lyria|rerank/i;
  return{ok:true,list:[...new Set((r.j?.data||[]).map(m=>String(m.id||'').replace(/^models\//,'')).filter(m=>m&&!skip.test(m)))].sort()}}
function okBase(u){try{const x=new URL(u),h=x.hostname;return x.protocol==='https:'||(x.protocol==='http:'&&/^(localhost|127\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+|\[::1\])$/.test(h))}catch{return false}}
module.exports={ask,models,MODELS,PROV,okBase};
