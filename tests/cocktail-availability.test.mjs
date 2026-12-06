import test from 'node:test';
import assert from 'node:assert/strict';
import {centralDate,isAvailable} from '../src/lib/cocktail-availability.js';
test('inclusive Central calendar dates, winter and summer midnight, open bounds',()=>{
 const row={available_from:'2028-12-01',available_until:'2028-12-31'};
 assert.equal(isAvailable(row,centralDate(new Date('2028-12-01T05:59:59Z'))),false);
 assert.equal(isAvailable(row,centralDate(new Date('2028-12-01T06:00:00Z'))),true);
 assert.equal(isAvailable(row,centralDate(new Date('2029-01-01T05:59:59Z'))),true);
 assert.equal(isAvailable(row,centralDate(new Date('2029-01-01T06:00:00Z'))),false);
 assert.equal(centralDate(new Date('2028-07-01T04:59:59Z')),'2028-06-30');
 assert.equal(centralDate(new Date('2028-07-01T05:00:00Z')),'2028-07-01');
 assert.equal(isAvailable({},'2028-01-01'),true);
 assert.equal(isAvailable({available_from:'2028-01-01'},'2030-01-01'),true);
 assert.equal(isAvailable({available_until:'2028-01-01'},'2027-01-01'),true);
});
