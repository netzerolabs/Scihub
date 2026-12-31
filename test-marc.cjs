// node test-marc.cjs
const {strict: assert} = require('node:assert')
const {pack, unpack} = require('node:vm').runInNewContext(
  require('node:fs').readFileSync('marc.js', 'utf8')+';({pack,unpack})',
  {TextEncoder,TextDecoder}
)
const book = {
  title:'Địa lý Vĩnh Long', sub:'Tài liệu tham khảo', author:'Nguyễn Văn A; Trần Thị B',
  type:'Sách', lang:'vie', year:'2026', publisher:'NXB thử nghiệm', place:'Hà Nội',
  id:'S12345678', extra:[['999','  \x1faTrường mở rộng']]
}
const raw=Buffer.from(pack(book))
assert.equal(Number(raw.subarray(0,5)),raw.length)
assert.equal(raw[Number(raw.subarray(12,17))-1],30)
assert.equal(raw.at(-1),29)
const [first,second]=unpack(Buffer.concat([raw,raw]))
for(const key of ['title','sub','author','type','publisher','place','lang','year']){
  assert.equal(first[key],book[key])
}
assert.deepEqual(Buffer.from(pack(second)),raw)
assert.throws(()=>unpack(raw.subarray(0,-1)))
assert.throws(()=>pack({...book,title:'a'.repeat(10000)}))
console.log('MARC 21 / ISO 2709 OK')
