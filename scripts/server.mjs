import fs from "node:fs";
import { parseEnv as parse } from "node:util";
import { newServer, validate } from "./server-config.mjs";
const file = ".env.server",
  mode = process.argv[2];
if (mode === "init") {
  if (fs.existsSync(file)) {
    console.error("Mevcut sunucu ayarları korunuyor.");
    process.exit(1);
  }
  fs.writeFileSync(file, newServer(), { flag: "wx", mode: 0o600 });
  console.log("Yeni .env.server oluşturuldu. Bu dosyayı paylaşmayın.");
} else {
  if (!fs.existsSync(file)) {
    console.error(
      "Önce node scripts/server.mjs init ile ayrı sunucu ayarlarını oluşturun.",
    );
    process.exit(1);
  }
  const errors = validate(parse(fs.readFileSync(file, "utf8")));
  if (errors.length) {
    console.error("Eksik veya hatalı alanlar", errors.join(", "));
    process.exit(1);
  }
  console.log(
    "Sunucu yapılandırması biçim denetiminden geçti. Dış bağlantılar henüz kontrol edilmedi.",
  );
}
