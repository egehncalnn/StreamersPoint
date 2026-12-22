using System;
using System.Drawing;
using System.IO;
using System.Text;
using System.Text.RegularExpressions;
using System.Windows.Forms;
class TwitchSetup {
 static readonly string path=Path.Combine(AppDomain.CurrentDomain.BaseDirectory,".env.local");
 static void Save(string id,string secret){
 if(!Regex.IsMatch(id,@"^[a-zA-Z0-9._~-]{6,256}$")||!Regex.IsMatch(secret,@"^[a-zA-Z0-9._~+/=-]{8,512}$"))throw new FormatException();
 string s=Regex.Replace(File.ReadAllText(path),@"(?m)^[ \t]*TWITCH_CLIENT_(ID|SECRET)[ \t]*=.*\n?","").TrimEnd()+"\r\nTWITCH_CLIENT_ID="+id+"\r\nTWITCH_CLIENT_SECRET="+secret+"\r\n";
 string temp=path+"."+Guid.NewGuid().ToString("N")+".tmp";
 try {File.WriteAllText(temp,s,new UTF8Encoding(false)); File.Replace(temp,path,null);if(File.ReadAllText(path)!=s)throw new IOException();}
 finally{if(File.Exists(temp))File.Delete(temp);}
 }
 [STAThread] static int Main(){
#if TEST
 Save("testclient","testsecret");Save("testclient","testsecret");
 try{Save("testclient","https://example.org");return 2;}catch(FormatException){}
 return File.ReadAllLines(path).Length==3&&File.ReadAllText(path).Contains("PRESERVE=yes")?0:1;
#else
 Application.EnableVisualStyles();
 var f=new Form{Text="StreamersPoint   /   Twitch",ClientSize=new Size(505,330),StartPosition=FormStartPosition.CenterScreen,Font=new Font("Segoe UI",10),FormBorderStyle=FormBorderStyle.FixedDialog,MaximizeBox=false};
 var id=new TextBox{Left=24,Top=74,Width=450};
 var key=new TextBox{Left=24,Top=143,Width=450,UseSystemPasswordChar=true};
 var save=new Button{Text="Kaydet",Left=24,Top=194,Width=450,Height=40};
 var status=new Label{Left=24,Top=254,Width=450,Height=68,Text="Yeni gizli anahtarını yalnızca bu pencereye yapıştır."};
 f.Controls.AddRange(new Control[]{new Label{Left=24,Top=17,Width=450,Text="Twitch uygulama bağlantısı"},new Label{Left=24,Top=48,Width=450,Text="Client ID"},id,new Label{Left=24,Top=117,Width=450,Text="Yeni Client Secret"},key,save,status});
 try{id.Text=Regex.Match(File.ReadAllText(path),@"(?m)^TWITCH_CLIENT_ID=([^\r\n]+)").Groups[1].Value.Trim();}
 catch{status.Text="Proje ayarları bulunamadı. Önce Baslat.cmd dosyasını çalıştır.";save.Enabled=false;}
 f.AcceptButton=save;f.Shown+=delegate{if(id.Text.Length>0)key.Focus();};
 save.Click+=delegate{
 try{Save(id.Text.Trim(),key.Text.Trim()); key.Clear();MessageBox.Show(f,"Kaydedildi. StreamersPoint sunucusunu yeniden başlat.","StreamersPoint");f.Close();}
 catch(FormatException){status.ForeColor=Color.DarkRed;status.Text="Client ID ve Client Secret alanlarını kontrol et. URL girme.";}
 catch{status.ForeColor=Color.DarkRed;status.Text="Kaydedilemedi. Proje klasörüne yazma iznini kontrol et.";}
 };
 Application.Run(f);return 0;
#endif
 }
}
