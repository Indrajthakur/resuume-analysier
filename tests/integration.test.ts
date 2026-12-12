import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {handleExtract} from '../server/handler.mjs';
import {analyze,revisedText} from '../src/engine.ts';
const contentTypes={pdf:'application/pdf',docx:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'};
async function upload(filename:string,extension:'pdf'|'docx'){
 const bytes=await readFile(new URL('./fixtures/'+filename,import.meta.url));
 return handleExtract(new Request('http://localhost/api/extract',{method:'POST',headers:{'Content-Type':contentTypes[extension],'X-File-Extension':extension},body:bytes}));
}
test('PDF and DOCX endpoint through evidence review and plain text export',async()=>{for(const [file,ext] of [['resume.pdf','pdf'],['resume.docx','docx']] as const){const res=await upload(file,ext);assert.equal(res.status,200);assert.equal(res.headers.get('cache-control'),'no-store');const {text}=await res.json();const review=analyze(text,'Required:\nSQL');assert.equal(review.matches[0].status,'Supported');const index=text.split(/\r?\n/).findIndex((line:string)=>line.includes('Built a SQL'));const edited=revisedText(text,{[index]:'Built a SQL database for a class project.'});const exported=await new Blob([edited],{type:'text/plain'}).text();assert.match(exported,/Built a SQL database for a class project\./);assert.equal(revisedText(text,{}),text);}});
test('scanned file returns blank text rather than fabricated extraction',async()=>{const response=await upload('scan.pdf','pdf');assert.equal(response.status,200);assert.equal((await response.json()).text,'');});
test('route rejects bad extension and mismatched signature',async()=>{const bad=await handleExtract(new Request('http://localhost/api/extract',{method:'POST',headers:{'X-File-Extension':'exe'},body:'bad'}));assert.equal(bad.status,400);const fake=await handleExtract(new Request('http://localhost/api/extract',{method:'POST',headers:{'X-File-Extension':'pdf','Content-Type':'application/pdf'},body:'fake PDF'}));assert.equal(fake.status,400);});
