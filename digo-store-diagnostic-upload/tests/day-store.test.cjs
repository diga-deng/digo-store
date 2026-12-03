const {test} = require('node:test');
const assert = require('node:assert/strict');
const M = require('../public/scene-experience/day-model.js');

test('a timed outing includes each leg and the planned visit, including exact fits', () => {
  const scene={id:'outing-abc',visit:60,outing:{out:23,back:37}};
  assert.deepEqual(M.sceneReasons(scene,{Time:'2h',Place:'old destination'}),[]);
  assert.match(M.sceneReasons({...scene,outing:{out:23,back:38}},{Time:'2h'})[0],/61 min travel/);
  assert.deepEqual(M.sceneReasons({...scene,outing:{out:null,back:2}},{Time:'2h'}),['Route unavailable']);
  assert.deepEqual(M.sceneReasons({...scene,outing:{out:2,back:undefined}},{Time:'2h'}),['Route unavailable']);
  assert.deepEqual(M.sceneReasons({id:'gallery'},{Time:'1h',Place:'legacy choice'}),[]);
});
test('varies eligible destinations by experience and keeps town walks in the swipe feed',()=>{
  const place=(kind,i)=>M.outingScene({id:'outing-'+i,name:'A'+i,kind,lat:10,lon:20,out:i,back:i},()=>({image:'cover',items:[]}));
  const feed=M.variedOutings([place('town',1),place('park',2),place('park',3),place('museum',4)]);
  assert.deepEqual(feed.map(s=>s.outing.kind),['park','museum','town','park']);
  assert.equal(feed[1].visit,60);
  assert.equal(feed[0].address,'10,20');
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
