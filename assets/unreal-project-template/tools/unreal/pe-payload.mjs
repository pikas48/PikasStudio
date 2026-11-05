import fs from 'node:fs';

export function assertWin64(file,{executable=false}={}){
  const header=Buffer.alloc(64),fd=fs.openSync(file,'r');
  try{
    if(fs.readSync(fd,header,0,64,0)!==64||header.subarray(0,2).toString()!=='MZ')throw Error('Runtime product is not a Windows PE image');
    const offset=header.readUInt32LE(0x3c),pe=Buffer.alloc(24),size=fs.fstatSync(fd).size;
    if(offset<64||offset+24>size||fs.readSync(fd,pe,0,24,offset)!==24||pe.subarray(0,4).toString('hex')!=='50450000'||pe.readUInt16LE(4)!==0x8664)throw Error('Actual runtime product is not a supported Windows x64 PE target');
    if(executable&&(pe.readUInt16LE(22)&0x2000))throw Error('Windows entry point requires an executable image; a DLL image cannot launch directly');
    const sections=pe.readUInt16LE(6),optionalSize=pe.readUInt16LE(20),table=offset+24+optionalSize,optional=Buffer.alloc(optionalSize);
    if(!sections||sections>96||optionalSize<112||optionalSize>4096||table+sections*40>size||fs.readSync(fd,optional,0,optionalSize,offset+24)!==optionalSize||optional.readUInt16LE(0)!==0x20b||!(pe.readUInt16LE(22)&2))throw Error('Invalid Windows x64 executable headers');
    const section=Buffer.alloc(40);
    for(let index=0;index<sections;index++){
      fs.readSync(fd,section,0,40,table+index*40);const bytes=section.readUInt32LE(16),start=section.readUInt32LE(20);
      if(bytes&&(start<table+sections*40||start+bytes>size))throw Error('Invalid Windows executable section bounds');
    }
  }finally{fs.closeSync(fd);}
  return true;
}
// Same conservative Authenticode image-preservation rule used for Unity, kept
// local so an Unreal installation has no dependency on Unity's files/state.
function payload(file){
  const bytes=fs.readFileSync(file);
  if(bytes.length<64||bytes.subarray(0,2).toString()!=='MZ')throw Error('Signing needs an actual Windows PE image');
  const pe=bytes.readUInt32LE(0x3c);
  if(pe<64||pe+24>bytes.length||bytes.subarray(pe,pe+4).toString('hex')!=='50450000')throw Error('Invalid PE header');
  const optional=pe+24,size=bytes.readUInt16LE(pe+20),sections=bytes.readUInt16LE(pe+6);
  if(size<152||optional+size+sections*40>bytes.length||!sections||sections>96)throw Error('Invalid PE optional/section headers');
  const magic=bytes.readUInt16LE(optional),directories=magic===0x20b?112:magic===0x10b?96:0;
  if(!directories||size<directories+40||bytes.readUInt32LE(optional+directories-4)<5)throw Error('Unsupported PE directory layout');
  const security=optional+directories+32,certificate=bytes.readUInt32LE(security),length=bytes.readUInt32LE(security+4),headersEnd=optional+size+sections*40;
  if(!!certificate!==!!length||certificate&&(certificate%8||certificate<headersEnd||certificate+length!==bytes.length))throw Error('Unsupported certificate layout; require an EOF Authenticode certificate table');
  for(let index=0;index<sections;index++){
    const section=optional+size+index*40,rawSize=bytes.readUInt32LE(section+16),rawOffset=bytes.readUInt32LE(section+20);
    if(rawSize&&(rawOffset<headersEnd||rawOffset+rawSize>(certificate||bytes.length)))throw Error('Certificate overlaps or truncates PE image data');
  }
  if(certificate){let offset=certificate;while(offset<bytes.length){if(offset+8>bytes.length)throw Error('Truncated certificate table');const count=bytes.readUInt32LE(offset);if(count<8||offset+count>bytes.length)throw Error('Invalid certificate entry');offset+=Math.ceil(count/8)*8;}if(offset!==bytes.length)throw Error('Invalid certificate table size');}
  const result=Buffer.from(bytes.subarray(0,certificate||bytes.length));result.fill(0,optional+64,optional+68);result.fill(0,security,security+8);return result;
}
export function sameSigningPayload(original,signed){
  const before=payload(original),after=payload(signed);
  if(after.length<before.length||after.length-before.length>7||!before.equals(after.subarray(0,before.length))||after.subarray(before.length).some(byte=>byte!==0))throw Error('Signed file changed game/image bytes');
  return true;
}
