// MARC 21 UTF-8. Directory positions count bytes, including the field terminator.
const encoder=new TextEncoder(), decoder=new TextDecoder('utf-8',{fatal:true})
const joinParts=(a,s)=>a.filter(Boolean).join(s)
function isbd(b){
 return joinParts([joinParts([b.title,b.sub],' : ')+(b.author?' / '+b.author:''),
 b.edition,joinParts([joinParts([b.place,b.publisher],' : '),b.year],', '),b.pages,b.note,b.isbn],'. — ')
}
const SF='\x1f'
function fields(b){
 if(b.original)return b.original
 const result=[['001',b.id]]
 const date=new Date().toISOString().slice(2,10).split('-').join('')
 const year=/^\d{4}$/.test(b.year)?b.year:'uuuu'
 result.push(['008',date+'s'+year+'    xx '+ '|'.repeat(17)+(b.lang||'und')+' d'])
 function add(tag,ind,parts){
  const sub=Object.entries(parts).filter(([,v])=>v).map(([k,v])=>SF+k+v).join('')
  if(sub)result.push([tag,ind+sub])
 }
 const authors=(b.author||'').split(';').map(x=>x.trim()).filter(Boolean)
 add(b.type==='Báo' || b.type==='Tạp chí'?'022':'020','  ',{a:b.isbn})
 add('041','0 ',{a:b.lang})
 add('082','04',{a:b.ddc})
 add('100','1 ',{a:authors.shift()})
 add('245',b.author?'10':'00',{a:b.title+(b.sub?' :':b.author?' /':''),b:b.sub?b.sub+(b.author?' /':''):'',c:b.author})
 add('250','  ',{a:b.edition})
 add('260','  ',{a:b.place?b.place+(b.publisher?' :':''):'',b:b.publisher?b.publisher+(b.year?',':''):'',c:b.year})
 add('300','  ',{a:b.pages})
 add('500','  ',{a:b.note})
 add('520','  ',{a:b.summary})
 add('650',' 4',{a:b.topic})
 authors.forEach(a=>add('700','1 ',{a}))
 add('852','  ',{c:b.shelf,p:b.id})
 add('980','  ',{a:b.type,b:b.group})
 return result.concat(b.extra||[]).sort(([a],[b])=>a.localeCompare(b))
}
function leader(b){return b.leader||('00000na'+(['Báo','Tạp chí'].includes(b.type)?'s':'m')+' a22000007a 4500')}
function pack(b){
 let directory='',body='',length=0
 const pad=(v,n)=>String(v).padStart(n,'0')
 for(const [tag,v] of fields(b)){
  const n=encoder.encode(v).length+1
  if(n>9999||/[\x1d\x1e]/.test(v))throw Error('Trường MARC quá dài hoặc có dấu phân cách không hợp lệ')
  directory+=tag+pad(n,4)+pad(length,5)
  body+=v+'\x1e';length+=n
 }
 const base=25+directory.length,total=base+length+1,l=leader(b)
 if(total>99999)throw Error('Biểu ghi quá 99.999 byte')
 return encoder.encode(pad(total,5)+l.slice(5,12)+pad(base,5)+l.slice(17)+directory+'\x1e'+body+'\x1d')
}
function unpack(bytes){
 const out=[],fail=()=>{throw Error('ISO 2709 không hợp lệ hoặc thiếu 245$a ở biểu ghi '+(out.length+1))}
 for(let i=0;i<bytes.length;){
  const read=(a,z)=>decoder.decode(bytes.slice(i+a,i+z))
  const l=read(0,24),n=Number(l.slice(0,5)),base=Number(l.slice(12,17))
  if(l[9]!=='a')throw Error('Chỉ nhận MARC 21 UTF-8 (Leader/09 = a)')
  if(!Number.isInteger(n)||n<26||base<25||(base-25)%12!==0||l.slice(20)!=='4500'||bytes[i+n-1]!==29||bytes[i+base-1]!==30)fail()
  const original=[]
  for(let k=24;k<base-1;k+=12){
   const d=read(k,k+12),start=base+Number(d.slice(7)),end=start+Number(d.slice(3,7))
   if(!/^\d{12}$/.test(d)||end>=n||end<=start||bytes[i+end-1]!==30)fail()
   original.push([d.slice(0,3),read(start,end-1)])
  }
  const sub=(tag,c='a')=>original.filter(([t])=>t===tag).flatMap(([,v])=>v.split(SF).slice(1)).filter(s=>s[0]===c).map(s=>s.slice(1).replace(/\s+[:/]$|,$/,'')).join('; ')
  const pub=c=>sub('260',c)||sub('264',c)
  const title=sub('245');if(!title)fail()
  out.push({title,original,leader:l,author:sub('245','c')||joinParts([sub('100'),sub('700')],'; '),sub:sub('245','b'),isbn:sub('020')||sub('022'),ddc:sub('082'),lang:sub('041').slice(0,3)||'und',place:pub('a'),publisher:pub('b'),year:pub('c'),edition:sub('250'),pages:sub('300'),summary:sub('520'),note:sub('500'),topic:sub('650'),shelf:sub('852','c'),group:sub('980','b'),type:sub('980')||(l[7]==='s'?'Tạp chí':'Sách')})
  i+=n
 }
 if(!out.length)fail()
 return out
}
