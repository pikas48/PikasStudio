// Unreal's native JsonReader accepts a trailing comma in arrays. Keep ordinary
// JSON strict elsewhere, and never alter string contents or repair empty items.
export function parseUnrealDescriptor(text){
 if(typeof text!=='string')throw new TypeError('Unreal descriptor text is required');
 const input=text.replace(/^\uFEFF/,''),output=[];let quoted=false,escaped=false,previous='';
 for(let i=0;i<input.length;i++){
  const ch=input[i];
  if(quoted){output.push(ch);if(escaped)escaped=false;else if(ch==='\\')escaped=true;else if(ch==='"'){quoted=false;previous='"';}continue;}
  if(ch==='"'){quoted=true;escaped=false;output.push(ch);continue;}
  if(ch===','){
   let next=i+1;while(next<input.length&&/\s/.test(input[next]))next++;
   if(input[next]===']'&&previous&&!['[','{',',',':'].includes(previous))continue;
  }
  output.push(ch);if(!/\s/.test(ch))previous=ch;
 }
 return JSON.parse(output.join(''));
}
