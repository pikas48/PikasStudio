import path from 'node:path';
import {read,validateState} from '../assets/unity-project-template/tools/studio/lib.mjs';
try {
 const file=path.resolve(process.argv[2]||'assets/unity-project-template/production/studio-state.json');
 const root=process.argv[3]?path.resolve(process.argv[3]):path.dirname(path.dirname(file));
 const errors=validateState(root,read(file));
 console.log(JSON.stringify({ok:!errors.length,errors},null,2));if(errors.length)process.exitCode=1;
} catch(e){console.log(JSON.stringify({ok:false,errors:[e.message]}));process.exitCode=1;}

