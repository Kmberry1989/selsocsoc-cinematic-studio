const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {validate} = require('../sequence-validation.js');
const fixture = JSON.parse(fs.readFileSync(path.join(__dirname, '../examples/gideon-town-welcome.sequence.json')));
function edit(fn) {const data = structuredClone(fixture);fn(data);return validate(data,['player','gideon']);}
test('fixture matches shared contract',()=>assert.deepEqual(validate(fixture,['player','gideon']),{errors:[],warnings:[]}));
test('reject unsupported pose sit',()=>assert.match(edit(s=>s.actors[0].beats[1].action='sit').errors.join(),/unsupported/));
test('reject unknown cast',()=>assert.match(edit(s=>s.actors[0].id='ghost').errors.join(),/unknown character/));
test('reject overlapping beats',()=>assert.match(edit(s=>s.actors[0].beats[1].time=0.2).errors.join(),/overlaps/));
test('reject negative / late timing',()=>assert.match(edit(s=>s.camera.keys[0].time=-1).errors.join(),/outside/));
test('reject invalid vector',()=>assert.match(edit(s=>s.camera.keys[0].position=[0,1,null]).errors.join(),/invalid position/));
test('warn about overlapping subtitles',()=>assert.match(edit(s=>s.dialogue[1].time=2).warnings.join(),/Overlapping/));
test('reject unsafe path ID',()=>assert.match(edit(s=>s.id='../bad').errors.join(),/filename/));
