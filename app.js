'use strict'
const $=s=>document.querySelector(s), main=$('main'), modal=$('dialog')
const paths=[
'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
'M3 4v16M7 4v16M11 5v15M15 4l5 16',
'M21 21l-5-5 M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0',
'M2 6q0-2 2-2h6l3 3h7q2 0 2 2v9q0 2-2 2H4q-2 0-2-2z',
'M3 7h17l-4-4M21 17H4l4 4',
'M16 21v-2a7 5 0 0 0-14 0v2M13 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M17 4q6 3 0 7M18 15q4 1 4 6',
'M3 3v18h18M8 16v-5M13 16V5M18 16V8',
'M3 6a9 3 0 1 0 18 0 9 3 0 1 0-18 0M3 6v12a9 3 0 0 0 18 0V6M3 12a9 3 0 0 0 18 0',
'M4 17h16l-2-4V9a6 6 0 0 0-12 0v4zM10 21h4',
'M9 5l7 7-7 7','M5 12h14M12 5v14',
'M4 20V6q0-3 3-3h12v18H6q-4-2 0-4h13M9 10h6m-3-3v6',
'M4 20V6q0-3 3-3h12v18H6q-4-2 0-4h13M15 10H8l3-3M8 10l3 3',
'M21 12a9 9 0 1 1-9-9q5 0 8 4M20 2v6h-6M12 7v6l3 1']
function icon(i,w=20){return '<svg width="'+w+'" height="'+w+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="'+paths[i]+'"/></svg>'}
const colors=['#6846df,#efeaff','#2674d9,#e6f1ff','#068a77,#dcf7ef','#d77427,#fff0db','#c55085,#fce6f1','#5461cd,#e9ebff']
const color=i=>'style="--fg:'+colors[i%6].replace(',',';--bg:')+'"'
const badge=(i,c)=>'<span class="badge" '+color(c)+'>'+icon(i,23)+'</span>'
const esc=v=>String(v??'').split('&').join('&amp;').split('<').join('&lt;').split('>').join('&gt;').split('"').join('&quot;')
const btn=(key,label,cls='',id='')=>'<button type="button" class="'+cls+'" data-a="'+key+'" data-id="'+esc(id)+'">'+label+'</button>'
const names=['Tổng quan','Kho ấn phẩm','Tra cứu OPAC','Bộ sưu tập số','Mượn & trả','Độc giả','Báo cáo','Quản lý dữ liệu','Phòng đọc','Kết nối']
let page=0,q='',filter='',db,state,notice
const today=()=>dateAfter(0)
function dateAfter(days,from=new Date()){
 const d=new Date(from);d.setDate(d.getDate()+days)
 return new Date(d-d.getTimezoneOffset()*60000).toISOString().slice(0,10)
}
const vi=s=>s?s.split('-').reverse().join('/'):'—'
const idFor=p=>p+crypto.getRandomValues(new Uint32Array(1))[0].toString(16).padStart(8,'0').toUpperCase()
const lookup=(list,id)=>list.find(x=>x.id===id)
const loan=id=>state.loans.find(x=>x.book===id&&!x.end)
const fold=s=>String(s).normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().split('đ').join('d')
const request=r=>new Promise((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})
const get=k=>request(db.transaction('data').objectStore('data').get(k))
const openDB=indexedDB.open('scihub-personal-v1',1)
openDB.onupgradeneeded=()=>openDB.result.createObjectStore('data')
openDB.onerror=()=>main.textContent='Không thể mở IndexedDB. Hãy cho phép lưu dữ liệu trang.'
openDB.onsuccess=async()=>{
 db=openDB.result
 state=await get('state')||{rev:0,books:[],people:[],loans:[],visits:[]}
 render()
}
// Commit the metadata and changed attachments atomically, rejecting stale tabs.
async function save(change,files=[],reset=false,silent=false){
 if(!db)throw Error('Kho chưa sẵn sàng')
 const data=JSON.parse(JSON.stringify(state))
 change(data)
 const tx=db.transaction('data','readwrite'),store=tx.objectStore('data')
 const done=new Promise((ok,no)=>{tx.oncomplete=ok;tx.onabort=()=>no(tx.error||Error('Dữ liệu ở tab khác đã thay đổi. Tải lại trang trước khi lưu.'))})
 const r=store.get('state')
 r.onsuccess=()=>{
  if((r.result?.rev??0)!==state.rev)return tx.abort()
  data.rev=state.rev+1
  if(reset)store.clear()
  for(const [id] of files)store.delete('reading:'+id)
  for(const [id,f] of files)f?store.put(f,id):store.delete(id)
  store.put(data,'state')
 }
 await done;state=data;if(silent)return;modal.close();render();toast('Đã lưu trên trình duyệt này')
}
function toast(msg){clearTimeout(notice);$('#toast').textContent=msg;notice=setTimeout(()=>$('#toast').textContent='',3500)}
function error(e){alert(e.message||String(e))}
function table(cols,rows,empty='Chưa có dữ liệu'){
 return '<table><thead><tr>'+cols.split('|').map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')+'</tbody></table>'+(rows.length?'':'<div class="empty">'+empty+'</div>')
}
const row=(a,b='')=>'<div class="row">'+a+'<div class="line">'+b+'</div></div>'
const title=(s,actions='')=>row('<h1>'+s+'</h1>',actions)
const panel=(s,content,actions='')=>'<section>'+row('<h2>'+s+'</h2>',actions)+content+'</section>'
const pill=(s,w=false)=>'<span class="pill '+(w?'warn':'')+'">'+s+'</span>'
function render(){
 window.sciUI?.detach()
 $('nav').innerHTML=names.map((n,i)=>({0:'<small>THƯ VIỆN</small>',4:'<small>NGHIỆP VỤ</small>',7:'<small>HỆ THỐNG</small>'}[i]||'')+btn('go'+i,icon(i===8?1:i===9?7:i)+n,page===i?'active':'')).join('')
 $('#bell').innerHTML=icon(8)+(state.loans.some(l=>!l.end&&l.due<=today())?'●':'')
 $('#search span').innerHTML=icon(2)
 main.innerHTML=[home,catalog,catalog,catalog,circulation,people,reports,storage,()=>'',()=>''][page]()
 if(page===8||page===9||page===6){
   const root=document.createElement('div');main.append(root)
   window.sciUI?.mount(root,page,q)
 }
 if($('#query'))$('#query').oninput=e=>{q=e.target.value;$('#results').innerHTML=results()}
 if($('#filter'))$('#filter').onchange=e=>{filter=e.target.value;$('#results').innerHTML=results()}
}
function go(p,term='',f=''){modal.close();page=p;q=term;filter=f;$('aside').classList.remove('open');render();window.scrollTo(0,0)}
function home(){
 const {books,people,loans}=state,active=loans.filter(l=>!l.end)
 return '<section class="hero"><img alt="" src="books.svg"><div><div class="cap">THƯ VIỆN CÁ NHÂN</div><h1>Tổng quan thư viện</h1><p>'+new Date().toLocaleDateString('vi-VN',{weekday:'long',day:'numeric',month:'long',year:'numeric'})+'</p>'+btn('edit',icon(10)+'Thêm ấn phẩm','primary')+'</div></section>'+
 '<div class="stats">'+[['Tổng ấn phẩm',books.length,1,'go1'],['Đang mượn',active.length,4,'go4'],['Độc giả',people.length,5,'go5'],['Quá hạn',active.filter(l=>l.due<today()).length,13,'late']].map(([n,v,i,a],j)=>btn(a,badge(i,j)+'<div><small>'+n+'</small><strong>'+v+'</strong></div>','tile')).join('')+'</div><h2>Thao tác nhanh</h2><div class="actions">'+
 [['borrow','Mượn sách',11],['return','Trả sách',12],['go5','Độc giả',5],['renew','Gia hạn trả sách',13],['go1','Cập nhật ấn phẩm',1],['go2','Tìm kiếm OPAC',2]].map(([a,n,i],j)=>btn(a,badge(i,j)+n+icon(9,17),'action')).join('')+'</div>'+
 panel('Ấn phẩm mới thêm',booksTable(books.slice(0,5)),btn('go1','Xem tất cả '+icon(9,15),'link'))+visits()
}
function booksTable(list){
 return table('Tên ấn phẩm / Tác giả|Mã bản|Loại|Tình trạng|Thao tác',list.map((b,i)=>{
  const l=loan(b.id)
  return ['<div class="book"><span class="cover" '+color(i)+'>'+icon(1,16)+'</span><div>'+btn('info',esc(b.title),'link',b.id)+'<small>'+esc(b.author||'—')+'</small></div></div>',esc(b.id),esc(b.type),l?pill(l.due<today()?'Quá hạn':'Đang mượn',true):pill('Có sẵn'),'<div class="line">'+btn('qr','QR', '',b.id)+(readable(b)?btn('read','Đọc','primary',b.id):'')+(b.file?btn('download','Tải tệp','',b.id):'')+(page===2?'':btn(l?'return':'borrow',l?'Trả':'Mượn','',b.id))+'</div>']
 }),'Không có ấn phẩm phù hợp.'+(!state.books.length?'<br>'+btn('edit','+ Thêm ấn phẩm đầu tiên','link'):''))
}
function catalog(){
 const sets=[...new Set(state.books.map(b=>b.group).filter(Boolean))]
 return title(names[page],page===2?btn('share','Xuất trang OPAC','primary'):btn('edit',icon(10)+'Thêm ấn phẩm','primary'))+
 '<p>'+(page===2?'Tra cứu trên web trong kho của trình duyệt này. Chọn tên để xem biểu ghi.':page===3?'Quản lý bản số, tìm theo bộ sưu tập và tải tệp gốc.':'Mỗi bản có một mã riêng. Chọn tên để sửa, in tem hoặc xem MARC 21.')+'</p><div class="grid"><input id="query" aria-label="Tìm trong kho" placeholder="Tên, tác giả, chủ đề, ISBN, mã bản…" value="'+esc(q)+'"><select id="filter" aria-label="Lọc"><option value="">Tất cả</option>'+['Có sẵn','Đang mượn',...sets.map(x=>'Bộ · '+x)].map(x=>'<option '+(filter===x?'selected':'')+'>'+esc(x)+'</option>').join('')+'</select></div><section id="results">'+results()+'</section>'
}
function results(){
 const list=state.books.filter(b=>(page!==3||b.file)&&(!filter||(filter==='Có sẵn'?!loan(b.id):filter==='Đang mượn'?loan(b.id):filter==='Bộ · '+b.group))&&fold(Object.values(b).join(' ')).includes(fold(q.trim())))
 return '<b>'+list.length+' ấn phẩm</b>'+booksTable(list)
}
function people(){
 return title('Độc giả',btn('person','+ Thêm độc giả','primary'))+panel('Danh sách thẻ',table('Họ và tên|Mã thẻ|Nhóm|Hết hạn|Đang mượn|Thao tác',state.people.map(p=>[esc(p.name),esc(p.id),esc(p.group),vi(p.exp),state.loans.filter(l=>l.person===p.id&&!l.end).length,btn('person','Sửa','',p.id)+btn('card','Thẻ','',p.id)])))+visits()
}
function visits(){
 const list=state.visits.filter(v=>!v.end||v.start.startsWith(today()))
 return panel('Vào ra thư viện',table('Độc giả|Mã thẻ|Giờ vào|Giờ ra',list.map(v=>[esc(v.name),esc(v.person),esc(v.start),v.end?esc(v.end):btn('out','Ghi nhận ra','',v.id)]),'Chưa có lượt vào hôm nay.'),btn('visit','+ Ghi nhận vào'))
}
function circulation(){
 const list=state.loans.filter(l=>filter==='all'||(!l.end&&(!filter||(filter==='late'?l.due<today():l.due<=today()))))
 return title('Mượn & trả',btn('borrow','+ Mượn sách','primary')+btn('return','Trả sách')+btn('renew','Gia hạn'))+panel(({all:'Lịch sử lưu thông',due:'Đến hạn và quá hạn',late:'Quá hạn'})[filter]||'Đang mượn',table('Ấn phẩm|Độc giả|Ngày mượn|Hạn trả|Ngày trả / Thao tác',list.map(l=>[esc(l.title)+'<small>'+esc(l.book)+'</small>',esc(l.name),vi(l.start),pill(vi(l.due),!l.end&&l.due<today()),l.end?vi(l.end):btn('return','Trả','',l.book)+btn('renew','Gia hạn','',l.book)])),btn('go4','Đang mượn')+btn('due','Đến hạn')+btn('all','Lịch sử'))
}
function popup(name,body,submit,label='Lưu lại'){
 modal.innerHTML=row('<h2>'+esc(name)+'</h2>',btn('close','Đóng ×','link'))+(submit?'<form id="editor">'+body+'<button class="primary">'+label+'</button></form>':body)
 if(submit)$('#editor').onsubmit=async e=>{
  e.preventDefault()
  const b=e.submitter||$('#editor .primary');b.disabled=true
  try{const data=Object.fromEntries(new FormData(e.currentTarget))
   for(const k in data)if(typeof data[k]==='string')data[k]=data[k].trim()
   await submit(data)
  }catch(err){error(err)}finally{b.disabled=false}
 }
 if(!modal.open)modal.showModal()
}
function input(k,n,value='',type='text',attrs=''){
 return '<label class="'+(type==='textarea'||type==='file'?'wide':'')+'">'+n+(Array.isArray(type)?'<select name="'+k+'">'+type.map(v=>'<option '+(value===v?'selected':'')+'>'+esc(v)+'</option>').join('')+'</select>':type==='textarea'?'<textarea name="'+k+'">'+esc(value)+'</textarea>':'<input name="'+k+'" type="'+type+'" value="'+esc(value)+'" '+attrs+'>')+'</label>'
}
const bookForm=[
 ['title','Tiêu đề chính *','text','required'],['sub','Phụ đề'],['author','Tác giả (ngăn cách bằng dấu chấm phẩy)'],['isbn','ISBN / ISSN'],['type','Loại ấn phẩm',['Sách','Báo','Tạp chí','Luận văn','Bài báo','Tài liệu','Khác']],['lang','Ngôn ngữ (MARC)','text','pattern="[a-z]{3}" required'],['topic','Chủ đề'],['ddc','Phân loại DDC'],['publisher','Nhà xuất bản'],['place','Nơi xuất bản'],['year','Năm xuất bản'],['edition','Lần xuất bản'],['pages','Mô tả vật lý (ví dụ 240 tr.)'],['shelf','Kệ / vị trí'],['group','Bộ sưu tập'],['price','Đơn giá (đồng)','number','min="0"'],['source','Nguồn nhập'],['added','Ngày nhập','date'],['summary','Tóm tắt','textarea'],['note','Ghi chú','textarea']
]
const personForm=[['name','Họ và tên *','text','required'],['group','Nhóm độc giả'],['dob','Ngày sinh','date'],['gender','Giới tính'],['country','Quốc tịch'],['phone','Điện thoại','tel'],['email','Email','email'],['address','Địa chỉ'],['added','Ngày tạo','date'],['exp','Ngày hết hạn','date'],['note','Ghi chú','textarea']]
function edit(id,person=false){
 const key=person?'people':'books',item=lookup(state[key],id)||{lang:'vie',added:today()}
 let body='<div class="grid">'+(person?personForm:bookForm).map(([k,n,t,a])=>input(k,n,item[k],t,a)).join('')
 if(!person){
  if(!id)body+=input('copies','Số bản nhập',1,'number','min="1" max="500" required')
  body+=input('attachment','Tệp số '+(item.file?' · Thay '+esc(item.file):''),'','file')
  if(item.file)body+='<label><input type="checkbox" name="remove"> Gỡ tệp hiện tại</label>'
  body+='<div class="wide"><b>Gợi ý AACR-2 / ISBD</b><p id="preview"></p><small>Đối chiếu trang tên sách, tên tác giả, lần xuất bản và thông tin xuất bản trước khi lưu.</small></div>'
  if(item.original)body+='<small class="wide">Khi lưu, các trường trong biểu mẫu sẽ được tạo lại. Hãy xuất MARC gốc trước nếu cần giữ chỉ thị và trường con chi tiết.</small>'
 }
 body+='</div>'
 popup(id?'Cập nhật · '+id:person?'Thêm độc giả':'Thêm ấn phẩm',body,async d=>{
  if(!d[person?'name':'title'])throw Error('Thiếu tên')
  const count=Number(d.copies||1),file=d.attachment,remove=d.remove,files=[]
  delete d.copies;delete d.attachment;delete d.remove
  if(!person){
   if(item.zSource){
    for(const k of Object.keys(item))if(k.startsWith('z')||k==='doi')d[k]=item[k]
    if(file.size||remove)d.zLocalFile='yes'
   }
   if(file.size)d.file=file.name
   else if(!remove&&item.file)d.file=item.file
   if(item.original)d.extra=item.original.filter(([tag])=>!('001 008 020 022 041 082 100 245 250 260 264 300 500 520 650 700 852 980'.split(' ').includes(tag)))
   else if(item.extra)d.extra=item.extra
  }
  await save(s=>{
   for(let i=0;i<count;i++){
    const entry={...d,id:id||idFor(person?'D':'S')}
    if(lookup(s[key],entry.id)&&!id)throw Error('Mã trùng, vui lòng thử lại')
    if(id)s[key][s[key].findIndex(x=>x.id===id)]=entry
    else s[key].unshift(entry)
    if(!person&&(file.size||remove))files.push([entry.id,file.size?file:null])
   }
  },files)
  if(!id)go(person?5:1)
 })
 if(id)$('#editor').insertAdjacentHTML('beforeend',btn(person?'deleteP':'deleteB','Xóa','link danger',id))
 if(!person){
  const update=()=>{const b=Object.fromEntries(new FormData($('#editor')))
   $('#preview').textContent=isbd(b)||'Nhập tiêu đề để xem mô tả.'
  }
  $('#editor').oninput=update;update()
  $('#editor [name=attachment]').onchange=e=>{const f=e.target.files[0],t=$('#editor [name=title]');if(f&&!t.value)t.value=f.name.replace(/\.[^.]+$/,'');update()}
 }
}
function info(b){
 const marc=fields(b).map(([t,v])=>t+'  '+v.split(SF).join('$')).join('\n')
 popup(b.title,'<p>'+esc(isbd(b))+'</p>'+row('<b>'+esc(b.id)+'</b>',btn('qr','In tem QR','primary',b.id)+btn('edit','Sửa','',b.id)+btn('single','Xuất .mrc','',b.id)+(readable(b)?btn('read','Đọc','primary',b.id):'')+(b.file?btn('download','Tải '+esc(b.file),'',b.id):''))+
 (b.zSource?'<details open><summary>Trích dẫn Zotero · '+esc(b.zStyle)+'</summary><p>'+esc(b.zCitation)+'</p><p>'+esc(b.zBib)+'</p><small>DOI '+esc(b.doi||'—')+' · '+esc(b.zSource)+'</small>'+(b.zCitation?btn('citeZ','Sao chép trích dẫn','',b.id):'')+btn('copyZ','Sao chép tài liệu tham khảo','',b.id)+(b.zTex?btn('bibZ','Tải BibTeX','',b.id):'')+'</details>':'')+
 '<div class="grid">'+bookForm.filter(([k])=>b[k]).map(([k,n])=>'<div><small>'+n+'</small>'+esc(b[k])+'</div>').join('')+'</div><details><summary>MARC 21</summary><pre>'+esc(marc)+'</pre></details>')
}
function picker(k,label,items,selected=''){
 return input(k,label,selected,'text','required autocomplete="off" list="'+k+'List"')+'<datalist id="'+k+'List">'+items.map(x=>'<option value="'+esc(x.id)+'">'+esc(x.title||x.name)+'</option>').join('')+'</datalist>'
}
const stamp=()=>today()+' '+new Date().toTimeString().slice(0,8)
function transact(a,id){
 const borrow=a==='borrow',visit=a==='visit',due=borrow||a==='renew',reader=borrow||visit
 const items=state.books.filter(b=>borrow?!loan(b.id):loan(b.id))
 if(reader&&!state.people.length)return popup('Cần thẻ độc giả',btn('person','Thêm độc giả','primary'))
 if(!visit&&!items.length)return popup(borrow?'Không còn bản có sẵn':'Chưa có bản đang mượn',borrow?btn('edit','Thêm ấn phẩm','primary'):btn('go4','Xem lưu thông'))
 const name={visit:'Ghi nhận vào',borrow:'Mượn sách',return:'Trả sách',renew:'Gia hạn trả sách'}[a]
 popup(name,'<p>Chọn từ danh sách hoặc quét mã bằng máy đọc ở chế độ bàn phím.</p><div class="grid">'+(visit?'':picker('book','Mã bản',items,id))+(reader?picker('person','Mã độc giả',state.people):'')+(due?input('due','Hạn trả',dateAfter(14),'date','required min="'+today()+'"'):'')+'<div class="wide" id="check"></div></div>',d=>{
  const b=lookup(items,d.book),p=lookup(state.people,d.person)
  if(!visit&&!b||reader&&!p)throw Error('Kiểm tra mã và tình trạng mượn')
  if(borrow&&p.exp&&p.exp<today())throw Error('Thẻ đã hết hạn')
  return save(s=>{
   if(visit){
    if(s.visits.some(v=>v.person===p.id&&!v.end))throw Error('Độc giả đang ở trong thư viện')
    s.visits.unshift({id:idFor('V'),name:p.name,person:p.id,start:stamp()})
   }else if(borrow)s.loans.unshift({...d,start:today(),name:p.name,title:b.title,type:b.type})
   else{
    const l=s.loans.find(x=>x.book===b.id&&!x.end)
    if(due){
     if(d.due<=l.due)throw Error('Hạn mới phải sau '+vi(l.due))
     l.due=d.due
    }else l.end=today()
   }
  })
 },name)
 const check=()=>{
  const f=$('#editor').elements,k=f.book?.value,l=loan(k)
  $('#check').textContent=joinParts([lookup(items,k)?.title,lookup(state.people,f.person?.value)?.name,l&&l.name+' · Hạn '+vi(l.due)],' — ')
  if(a==='renew'&&l)f.due.value=dateAfter(14,(l.due>today()?l.due:today())+'T12:00')
 }
 if(!visit)$('#editor').elements.book.oninput=check
 if(reader)$('#editor').elements.person.oninput=check
 check()
}
// Code 128 B, printable ASCII identifiers, start B and weighted modulo 103 checksum.
const bars='212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 112232 122132 122231 113222 123122 123221 223211 221132 221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 212123 212321 232121 111323 131123 131321 112313 132113 132311 211313 231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 231131 213113 213311 213131 311123 311321 331121 312113 312311 332111 314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 114131 311141 411131 211412 211214 211232 2331112'.split(' ')
function label(x){
 const qr=new QRCode(1,0);qr.addData(x.id);qr.make()
 let path='',left=12
 qr.modules.forEach((r,y)=>r.forEach((b,i)=>{if(b)path+='M'+(i+4)+' '+(y+4)+'h1v1h-1z'}))
 const codes=[104,...Array.from(x.id,c=>c.charCodeAt(0)-32)]
 codes.push(codes.reduce((s,c,i)=>s+c*(i||1),0)%103,106)
 let stripes=''
 for(const c of codes)[...bars[c]].forEach((n,i)=>{if(!(i%2))stripes+='<rect x="'+left+'" width="'+n+'" height="34"/>';left+=+n})
 return '<div class="label"><b>'+esc(x.title||x.name)+'</b><br><svg width="145" viewBox="0 0 29 29"><path d="'+path+'"/></svg><br><svg width="320" viewBox="0 0 '+(left+12)+' 34">'+stripes+'</svg><h3>'+esc(x.id)+'</h3>'+esc(x.shelf)+'</div>'
}
function reports(){
 const start=dateAfter(filter==='month'?-29:-6)
 const loans=state.loans.filter(l=>l.start>=start),visits=state.visits.filter(v=>v.start>=start)
 const counts=new Map()
 for(const l of loans)counts.set(l.type,(counts.get(l.type)||0)+1)
 return title('Báo cáo',btn('week','7 ngày')+btn('month','30 ngày')+btn('print','In / PDF','primary'))+
 panel(vi(start)+' – '+vi(today()),table('Chỉ tiêu|Số lượng',[['Lượt vào',visits.length],['Lượt mượn từng bản',loans.length],['Bản đã trả trong kỳ',state.loans.filter(l=>l.end>=start).length],['Độc giả mượn',new Set(loans.map(l=>l.person)).size]]))+
 panel('Theo loại ấn phẩm',table('Loại|Lượt mượn|Tỷ lệ',[...counts].map(([t,n])=>[esc(t),n,(100*n/loans.length).toFixed(1)+'%'])))
}
function storage(){
 return title('Quản lý dữ liệu')+
 panel('Sao lưu cá nhân','<p>Kho chỉ nằm trong hồ sơ trình duyệt tại địa chỉ này. Xóa dữ liệu trang hoặc đóng phiên riêng tư có thể làm mất kho. Tệp JSON chứa cả thông tin độc giả và tệp số, không mã hóa. Hãy cất file ở nơi an toàn.</p>'+btn('backup','Tải bản sao JSON','primary')+' '+btn('restore','Khôi phục từ JSON'))+
 panel('Biên mục và trao đổi','<p>MARC 21 UTF-8 · ISO 2709. Mỗi bản tạo một biểu ghi. Nhập sẽ thêm bản mới với mã riêng. Tệp .mrc không chứa bạn đọc, giao dịch hoặc tệp đính kèm.</p>'+btn('import','Nhập ISO 2709')+' '+btn('export','Xuất ISO 2709'))+
 panel('Phòng đọc & kết nối',btn('go8','Đọc PDF / EPUB')+' '+btn('go9','Drive, Sheets, Zotero và Supabase'))+
 panel('Tem ấn phẩm','<p>QR và mã vạch Code 128 cùng chứa mã bản. Dùng máy quét như bàn phím trong ô tìm kiếm hoặc khi mượn trả.</p>'+btn('labels','In tất cả tem'))
}
function download(blob,name){
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
const dataURL=f=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=()=>no(r.error);r.readAsDataURL(f)})
async function backupBlob(){
 const snapshot=state,attachments={},marks={}
 for(const b of snapshot.books.filter(readable))marks[b.id]=await get('reading:'+b.id)
 for(const b of snapshot.books)if(b.file)attachments[b.id]=(await dataURL(await get(b.id))).split(',')[1]
 if((await get('state'))?.rev!==snapshot.rev&&snapshot.rev)throw Error('Kho vừa thay đổi. Tải lại trang và sao lưu lại.')
 return new Blob([JSON.stringify({format:'scihub-1',snapshot,attachments,marks})],{type:'application/json'})
}
async function backup(){
 download(await backupBlob(),'Scihub-'+today()+'.json')
}
function validate(s){
 const assert=v=>{if(!v)throw Error('Bản sao không hợp lệ')}
 for(const key of ['people','books','loans','visits']){
  assert(Array.isArray(s[key]))
  for(const x of s[key]){
   assert(x&&typeof x==='object')
   for(const [k,v] of Object.entries(x)){
    if(['original','extra'].includes(k))assert(Array.isArray(v)&&v.every(f=>Array.isArray(f)&&/^\d{3}$/.test(f[0])&&typeof f[1]==='string'))
    else assert(typeof v==='string')
   }
   for(const k of ['start','end','due','exp'])if(x[k])assert(/^\d{4}-\d\d-\d\d( \d\d:\d\d:\d\d)?$/.test(x[k]))
  }
 }
 const ids=new Set()
 for(const [list,p] of [[s.books,'S'],[s.people,'D'],[s.visits,'V']])for(const x of list){
  assert(new RegExp('^'+p+'[0-9A-F]{8}$').test(x.id)&&!ids.has(x.id));ids.add(x.id)
  assert(p==='S'?x.title:x.name)
 }
 const active=new Set()
 for(const l of s.loans){
  assert(l.due&&l.start)
  if(!l.end){assert(!active.has(l.book)&&lookup(s.books,l.book)&&lookup(s.people,l.person));active.add(l.book)}
 }
 for(const v of s.visits)assert(v.start&&(v.end||lookup(s.people,v.person)))
}
async function restore(file){
 const {format,snapshot:s,attachments,marks={}}=JSON.parse(await file.text())
 if(format!=='scihub-1')throw Error('Sai định dạng sao lưu')
 validate(s)
 const files=s.books.filter(b=>b.file).map(b=>{
  if(typeof attachments[b.id]!=='string')throw Error('Thiếu tệp số')
  return [b.id,new Blob([Uint8Array.from(atob(attachments[b.id]),c=>c.charCodeAt(0))])]
 })
 for(const b of s.books.filter(readable)){
  const m=marks[b.id]
  if(m&&Number.isInteger(m.position)&&Number.isInteger(m.total)&&m.position>=1&&m.position<=m.total&&Number.isFinite(m.time))files.push(['reading:'+b.id,m])
 }
 if(confirm('Thay thế toàn bộ kho hiện tại bằng '+s.books.length+' bản và '+s.people.length+' độc giả?'))await save(d=>{for(const k of ['books','people','visits','loans'])d[k]=s[k]},files,true)
}
function output(list){
 if(!list.length)throw Error('Kho trống')
 download(new Blob(list.map(pack),{type:'application/marc'}),'Scihub-'+today()+'.mrc')
}
function readable(b){return /[.](pdf|epub)$/i.test(b.file||'')}
async function act(a,id){
 if(a==='copyZ'||a==='citeZ'){
  const x=lookup(state.books,id)
  await navigator.clipboard.writeText(a==='citeZ'?x.zCitation:(x.zBib||x.zCitation||x.title))
  document.querySelector('dialog [data-a='+a+']').textContent='Đã sao chép'
  return
 }
 if(a==='bibZ')return download(new Blob([lookup(state.books,id).zTex],{type:'text/plain'}),id+'.bib')
 if(a==='read')return go(8,'@'+id)
 if(a==='menu')return $('aside').classList.toggle('open')
 if(a==='close')return modal.close()
 if(a==='print')return window.print()
 if(a.startsWith('go'))return go(+a[2])
 if(['late','due','all'].includes(a))return go(4,'',a)
 if(['week','month'].includes(a))return go(6,'',a)
 if(['borrow','return','renew','visit'].includes(a))return transact(a,id)
 if(a==='out')return save(s=>lookup(s.visits,id).end=stamp())
 if(['person','edit'].includes(a))return edit(id,a==='person')
 if(a==='deleteB'||a==='deleteP'){
  const book=a==='deleteB',key=book?'books':'people'
  if(book?loan(id):state.loans.some(l=>l.person===id&&!l.end)||state.visits.some(v=>v.person===id&&!v.end))throw Error('Hãy hoàn tất giao dịch hoặc ghi nhận ra trước.')
  if(confirm('Xóa '+id+' và tệp kèm theo? Lịch sử vẫn được giữ.'))return save(s=>s[key]=s[key].filter(x=>x.id!==id),book?[[id,null]]:[])
  return
 }
 const b=lookup(state.books,id)
 if(a==='info')return info(b)
 if(a==='qr'||a==='card'||a==='labels'){
  const list=a==='labels'?state.books:[b||lookup(state.people,id)]
  if(!list.length)throw Error('Kho trống')
  return popup('QR & Code 128',row(btn('print','In / Lưu PDF','primary'))+list.map(label).join(''))
 }
 if(a==='download')return download(await get(id),b.file)
 if(a==='share')return exportCatalog()
 if(a==='backup')return backup()
 if(a==='single'||a==='export')return output(b?[b]:state.books)
 if(a==='restore'||a==='import'){
  const restoreMode=a==='restore'
  return popup(restoreMode?'Khôi phục dữ liệu':'Nhập ISO 2709','<p>Chọn tệp '+(restoreMode?'JSON':'MARC 21 UTF-8')+'</p><input type="file" name="file" required><p></p>',async({file})=>{
   if(restoreMode)return restore(file)
   const records=unpack(new Uint8Array(await file.arrayBuffer()))
   if(confirm('Thêm '+records.length+' bản mới?'))await save(s=>{
    const used=new Set(s.books.map(x=>x.id))
    for(const x of records){do{x.id=idFor('S')}while(used.has(x.id));used.add(x.id);x.added=today()}
    s.books=records.concat(s.books)
   })
  },'Tiếp tục')
 }
}
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-a]')
 if(el)act(el.dataset.a,el.dataset.id).catch(error)
})
$('#search').onsubmit=e=>{e.preventDefault();const input=$('#search input');go(2,input.value);input.value=''}
document.onkeydown=e=>{if(e.key==='/'&&!modal.open&&!e.target.matches('input,textarea')){e.preventDefault();$('#search input').focus()}}

// The shareable catalog contains a deliberately limited set of public fields.
function exportCatalog(){
 if(!state.books.length)throw Error('Kho trống')
 if(!confirm('Xuất trang tra cứu gồm tiêu đề, tác giả, loại, năm, ISBN, chủ đề và tình trạng từng bản? Kiểm tra nội dung trước khi chia sẻ.'))return
 const html='<!doctype html><html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Tra cứu OPAC · Scihub</title>'+
 '<style>body{font:16px/1.6 system-ui;color:#282043;background:#f5f4fc;max-width:960px;margin:4% auto;padding:16px}input,article{box-sizing:border-box;width:100%;padding:18px;border-radius:12px;border:1px solid #ddd;background:white;margin:6px 0;font:inherit}small{display:block;color:#6953b0}</style>'+
 '<h1>Tra cứu OPAC · Scihub</h1><p>Danh mục ngày '+vi(today())+' · '+state.books.length+' bản</p><input aria-label="Tìm kiếm" placeholder="Nhập tên, tác giả, ISBN, chủ đề…"><p id="count" aria-live="polite"></p>'+
 state.books.map(b=>'<article><b>'+esc(b.title)+'</b> — '+esc(b.author)+'<small>'+esc(joinParts([b.type,b.year,b.isbn,b.topic,loan(b.id)?'Đang mượn':'Có sẵn'],' · '))+'</small></article>').join('')+
 '<script>const fold='+fold.toString()+';document.querySelector("input").oninput=e=>{let n=0;for(const a of document.querySelectorAll("article")){a.hidden=!fold(a.textContent).includes(fold(e.target.value.trim()));if(!a.hidden)n++}document.getElementById("count").textContent=n+" kết quả"}</script></html>'
 download(new Blob([html],{type:'text/html;charset=utf-8'}),'OPAC-'+today()+'.html')
}


// A narrow interface keeps IndexedDB and circulation rules shared with the React views.
window.library={
 async downloadFile(b){download(await get(b.id),b.file)},current:()=>state,get,go,save,download,backupBlob,restore,readable,fold,today,idFor,
 add:()=>edit(''),info:id=>info(lookup(state.books,id)),
 position:(id,value)=>request(db.transaction('data','readwrite').objectStore('data').put(value,'reading:'+id)),
}

if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>console.warn('Không thể bật chế độ ngoại tuyến.'))
