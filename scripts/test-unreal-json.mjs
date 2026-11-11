import test from 'node:test';
import assert from 'node:assert/strict';
import {parseUnrealDescriptor} from '../assets/unreal-project-template/tools/unreal/unreal-json.mjs';

test('Unreal descriptor reader accepts BOM and native trailing array commas',()=>{
 const parsed=parseUnrealDescriptor('\uFEFF{"FileVersion":3,"Modules":[{"Name":"Runtime","Platforms":["Win64",]},]}');
 assert.equal(parsed.FileVersion,3);assert.deepEqual(parsed.Modules[0].Platforms,['Win64']);
 assert.deepEqual(parseUnrealDescriptor('[1,true,null,["nested",],]'),[1,true,null,['nested']]);
});
test('descriptor strings preserve comma brackets URLs and escaped quotes/backslashes',()=>{
 const value={text:'literal ,] and ,} https://example.test/a//b',escaped:'quote " and slash \\',items:['value,]']};
 assert.deepEqual(parseUnrealDescriptor(JSON.stringify(value)),value);
});
test('descriptor compatibility never repairs empty entries malformed objects or comments',()=>{
 for(const value of ['[,]','[1,,]','[,1]','{"x":,}','{"x":1,}','{"x":[,]}','{"x":1 /* comment */}','{"x":[1,] // comment\n}'])assert.throws(()=>parseUnrealDescriptor(value),SyntaxError,value);
 assert.throws(()=>parseUnrealDescriptor(null),TypeError);
});
