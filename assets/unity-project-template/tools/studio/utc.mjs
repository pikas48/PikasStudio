// Syntax, real calendar components and UTC; chronology is checked by callers.
export function validUtc(value){
 if(typeof value!=='string')return false;
 const match=/^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d):(\d\d)(?:\.\d+)?Z$/.exec(value);
 if(!match)return false;const date=new Date(value);if(!Number.isFinite(date.getTime()))return false;
 return [date.getUTCFullYear(),date.getUTCMonth()+1,date.getUTCDate(),date.getUTCHours(),date.getUTCMinutes(),date.getUTCSeconds()].every((number,index)=>number===Number(match[index+1]));
}
