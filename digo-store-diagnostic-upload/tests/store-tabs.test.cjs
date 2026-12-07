const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const L = require('../public/scene-experience/store-language.js');
const shell = fs.readFileSync(require.resolve('../public/scene-experience/day-store.js'),'utf8');

test('the three tabs are Discover, Try on and Me in both languages', () => {
  assert.match(shell,/\['discover','\/','Discover'\],\['wardrobe','\/wardrobe','Try on'\],\['me','\/me','Me'\]/);
  assert.deepEqual(['Discover','Try on','Me'].map(k=>L.t(k,'zh-CN')),['发现','试穿','我的']);
  assert.equal(L.t('Try on','en'),'Try on');
});
test('every new label shown by the shell has a Chinese translation', () => {
  for (const key of ['Brand name','See all from this brand','Also in these scenes','Add to fitting room','In the fitting room','Try this look','Save scene','My wardrobe','Care & accessories','Body and face','Saved scenes','Settings','Language','Try it on','Add a top','Add a bottom']) {
    assert.notEqual(L.t(key,'zh-CN'),key,key);
  }
});
test('old links to the Days tab still open the third tab, and adding a piece never navigates away', () => {
  assert.match(shell,/\['me','days','account','plans'\]\.includes\(path\(\)\[0\]\)\?'me'/);
  const add=shell.slice(shell.indexOf('function tryPiece'),shell.indexOf('function tryLook'));
  assert.doesNotMatch(add,/navigate\(/);
});
