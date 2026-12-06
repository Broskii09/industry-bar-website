import test from 'node:test';
import assert from 'node:assert/strict';
import {preparePrivateMenu} from '../scripts/private-menu-review.mjs';
test('private review overrides draft flags only in local prepared copy',()=>{
 const csv='id,name,category,published,featured,image,available_until\none,Draft,Holiday,FALSE,FALSE,,\ntwo,Published,Classic,TRUE,FALSE,,2099-12-31\n';
 const normal=preparePrivateMenu(csv);
 assert.deepEqual(normal[0][1].items.map(x=>x.id),['two']);
 const review=preparePrivateMenu(csv,{includeDrafts:true});
 assert.deepEqual(review[0][1].items.map(x=>x.id),['one','two']);
 assert.equal(review[0][1].items[0].image,null);
 assert.equal(review[0][1].items[0].featured,false);
 assert.equal(review[0][1].source,'private-review');
 assert.equal(review[0][1].items[1].available_until,'2099-12-31');
 assert.deepEqual(review.slice(1).map(x=>x[1].items),[[],[]]);
 assert.equal(preparePrivateMenu(csv)[0][1].items.length,1);
 assert.throws(()=>preparePrivateMenu(csv.replace('FALSE,FALSE','MAYBE,FALSE'),{includeDrafts:true}),/published/);
});
test('draft preview rejects incomplete rows',()=>{
 assert.throws(()=>preparePrivateMenu('id,name,category,published\none,Draft,,FALSE',{includeDrafts:true}),/category/);
});
