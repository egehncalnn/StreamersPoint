import {createInterface} from "node:readline/promises";
import {spawnSync} from "node:child_process";
import {createServer} from "node:net";
import {existsSync} from "node:fs";
import {config} from "dotenv";
config({path:[".env.local",".env"],quiet:true});
async function setup(){
console.log("StreamersPoint · Yerel yönetici kurulumu");
console.log("Ayrı bir hesap oluştur. E-postanı doğrula. Profil oluşturmadan /security sayfasında iki aşamalı doğrulamayı aç.");
if(process.env.DATABASE_URL || !existsSync(".local/postgres")||!existsSync(".next/BUILD_ID"))throw Error("Bu araç kurulu yerel sürüm içindir. İlk kullanımda Baslat.cmd ile kurulumu tamamla.");
const u=new URL(process.env.BETTER_AUTH_URL);
if(!["localhost","127.0.0.1"].includes(u.hostname)||u.port!=="3000")throw Error("Yerel adres ayarını kontrol et.");
const prompt=createInterface({input:process.stdin,output:process.stdout});
let email;
try{
email=(await prompt.question("Tam yönetici erişimi verilecek e-posta adresi > ")).trim().toLowerCase();
if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))throw Error("E-posta adresini kontrol et.");
if((await prompt.question(email+" için tam yetki vermek istiyorsan ONAYLA yaz > ")).trim()!=="ONAYLA")throw Error("İşlem iptal edildi.");
}finally{prompt.close()}
const guard=createServer();
await new Promise((resolve,reject)=>{guard.once("error",()=>reject(Error("Önce yerel siteyi durdur. Yönetici kurulumu sırasında veritabanını başka bir sunucu kullanmamalı.")));guard.listen(3000,"127.0.0.1",resolve)});
try{
const result=spawnSync(process.execPath,["--import","tsx","scripts/admin.ts",email,"--confirm","super"],{stdio:"pipe",encoding:"utf8",windowsHide:true});
if(result.status!==0)throw Error("Yetki verilemedi. Hesabın e-postası doğrulanmış, iki aşamalı doğrulaması açık ve hesabın profili boş olmalı.");
console.log("Yönetici erişimi tanımlandı. Yeniden giriş yapıp Panelim bölümünü aç.");
}finally{guard.close()}
}
setup().catch(e=>{console.error(e.message);process.exitCode=1})
