// HTTPS front for the local SAPA web server so phones on the LAN get a secure context (camera needs it).
import fs from "node:fs";
import path from "node:path";
import https from "node:https";
import http from "node:http";
import os from "node:os";
import forge from "node-forge";
import { fileURLToPath } from "node:url";
const dir=path.join(path.dirname(fileURLToPath(import.meta.url)),"..",".https"),kp=path.join(dir,"key.pem"),cp=path.join(dir,"cert.pem");
const ips=Object.values(os.networkInterfaces()).flat().filter(i=>i&&i.family==="IPv4"&&!i.internal).map(i=>i.address);
fs.mkdirSync(dir,{recursive:true});
if(!fs.existsSync(kp)){
  const keys=forge.pki.rsa.generateKeyPair(2048),c=forge.pki.createCertificate();
  c.publicKey=keys.publicKey;c.serialNumber="01"+Date.now().toString(16);
  c.validity.notBefore=new Date();c.validity.notAfter=new Date(Date.now()+30*864e5);
  const a=[{name:"commonName",value:"SAPA local"}];c.setSubject(a);c.setIssuer(a);
  c.setExtensions([{name:"subjectAltName",altNames:[{type:2,value:"localhost"},...ips.map(ip=>({type:7,ip}))]}]);
  c.sign(keys.privateKey,forge.md.sha256.create());
  fs.writeFileSync(kp,forge.pki.privateKeyToPem(keys.privateKey));fs.writeFileSync(cp,forge.pki.certificateToPem(c));
}
const PORT=3443,TARGET=3100;
https.createServer({key:fs.readFileSync(kp),cert:fs.readFileSync(cp)},(req,res)=>{
  const up=http.request({host:"127.0.0.1",port:TARGET,method:req.method,path:req.url,headers:{...req.headers,"x-forwarded-proto":"https"}},r=>{res.writeHead(r.statusCode,r.headers);r.pipe(res);});
  up.on("error",()=>{res.writeHead(502);res.end("SAPA web server tidak jalan di port "+TARGET);});
  req.pipe(up);
}).listen(PORT,"0.0.0.0",()=>{console.log("HTTPS ready:");ips.forEach(ip=>console.log("  https://"+ip+":"+PORT));});
