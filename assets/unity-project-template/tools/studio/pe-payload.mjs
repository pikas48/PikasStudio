// Structural screen only; not proof that a player runs.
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
