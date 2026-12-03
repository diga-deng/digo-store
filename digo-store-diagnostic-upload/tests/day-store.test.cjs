const {test} = require('node:test');
const assert = require('node:assert/strict');
const M = require('../public/scene-experience/day-model.js');

test('uses each visit length plus known travel time and keeps an exact boundary', () => {
  const scene={id:'gallery'}, nearby=[{name:'A',minutes:60}];
  assert.deepEqual(M.sceneReasons(scene,{Place:'A',Time:'2h'},nearby),[]);
  assert.match(M.sceneReasons(scene,{Place:'A',Time:'1h'},nearby)[0],/60 min travel/);
  assert.deepEqual(M.sceneReasons(scene,{},[]),[]);
});
test('an activity saved by an older storefront never limits browsing or fitting', () => {
  const choices={Activity:'Work'};
  for (const id of Object.keys(M.visits)) assert.deepEqual(M.sceneReasons({id},choices,[]),[]);
  assert.deepEqual(M.pieceReasons({testedActivities:['Fun']},{choices}),[]);
});

test('uses documented measurements and arrival dates for the fitting room', () => {
  const p={name:'Trousers',arrivalDate:'2026-12-08',inseamCm:85,sizeChart:[{size:'M',Waist:[70,78]}]};
  const current={measures:{Waist:80,Leg:78},weather:{wet:true},date:'2026-12-05'};
  assert.equal(M.pieceReasons(p,current).length,3);
  assert.equal(M.pieceReasons(p,{...current,owned:true}).length,2);
  assert.deepEqual(M.pieceReasons({},current),[]);
  assert.deepEqual(M.matchingSizes(p.sizeChart,{Waist:78}),['M']);
  assert.equal(M.matchingSizes(p.sizeChart,{Hip:100}),null);
});
test('budget compares only known prices in the relevant currency', () => {
  const facts={budget:true,choices:{Budget:'50'}};
  assert.equal(M.pieceReasons({price_cents:5001,currency:'USD'},facts).length,1);
  assert.deepEqual(M.pieceReasons({price_cents:5001,currency:'JPY'},facts),[]);
  assert.deepEqual(M.pieceReasons({name:'Unpriced'},facts),[]);
});
test('clothing layers and display names retain product identities', () => {
  const dress={id:'d',name:'Loro Piana Royal Dress',brand:'Loro Piana',category:'Wear'};
  assert.equal(M.publicName(dress),'Royal Dress');
  assert.equal(M.garment(dress),'dress');
  assert.equal(M.garment({name:'Jeans',category:'Wear'}),'bottom');
  assert.equal(M.garment({name:'Table lamp',category:'Home'}),'other');
  assert.equal(dress.name,'Loro Piana Royal Dress');
});
