import { prefs } from "@/lib/locale";
import { Globe2, Radio, ChartNoAxesCombined, ShieldCheck } from "lucide-react";
const languages = {
  en: [
    "English",
    "A place for Kick creators and brands to work together.",
    "Creators choose what to share",
    "Connect your channel, publish a media kit and review campaign terms. Audience measurements start after connection.",
    "Brands plan with evidence",
    "Compare creators, discuss a brief and review delivery in one workspace.",
    "What the beta covers",
    "The workspace is available in five languages. Payment flows are simulations. No money moves.",
    "Try the demo",
    "Help and privacy",
  ],
  tr: [
    "Türkçe",
    "Kick yayıncıları ve markalar için iş birliği alanı.",
    "Paylaşım yayıncının kontrolünde",
    "Kanalını bağla, medya kitini yayımla ve kampanya koşullarını incele. İzleyici ölçümleri bağlantıdan sonra başlar.",
    "Markalar verilerle plan yapar",
    "Yayıncıları karşılaştır, işin kapsamını görüş ve teslimatları aynı panelden incele.",
    "Beta kapsamı",
    "Panel beş dilde kullanılabilir. Ödemeler simülasyondur. Para transferi yapılmaz.",
    "Demoyu dene",
    "Yardım ve gizlilik",
  ],
  de: [
    "Deutsch",
    "Kick-Streamer und Marken arbeiten hier zusammen.",
    "Du entscheidest, was du teilst",
    "Verbinde deinen Kanal, erstelle ein Medienkit und prüfe Kampagnen. Zuschauerdaten werden erst ab der Verbindung erfasst.",
    "Marken planen mit Daten",
    "Vergleiche Kanäle, bespreche das Briefing und prüfe die Ergebnisse.",
    "Beta-Version",
    "Die Plattform ist in fünf Sprachen verfügbar. Zahlungen sind simuliert. Es wird kein Geld überwiesen.",
    "Demo ansehen",
    "Hilfe und Datenschutz",
  ],
  es: [
    "Español",
    "Un espacio para creadores de Kick y marcas.",
    "Tú eliges qué compartir",
    "Conecta tu canal, publica tu kit de prensa y revisa las campañas. La medición empieza al conectar la cuenta.",
    "Las marcas planifican con datos",
    "Compara canales, acuerda las condiciones y revisa las entregas en el mismo panel.",
    "Versión beta",
    "El panel está disponible en cinco idiomas. Los pagos son simulados. No se transfiere dinero.",
    "Ver la demo",
    "Ayuda y privacidad",
  ],
  pt: [
    "Português",
    "Um espaço para criadores da Kick e marcas.",
    "Você escolhe o que compartilhar",
    "Conecte seu canal, publique seu mídia kit e confira as campanhas. As medições começam após a conexão.",
    "Marcas planejam com dados",
    "Compare canais, negocie as condições e confira as entregas no mesmo painel.",
    "Versão beta",
    "O painel está disponível em cinco idiomas. Os pagamentos são simulados. Não há transferência de dinheiro.",
    "Ver demonstração",
    "Ajuda e privacidade",
  ],
};
type Props = { searchParams: Promise<{ lang?: string }> };
async function locale(p: Props) {
  const lang = (await p.searchParams).lang;
  return lang && Object.hasOwn(languages, lang)
    ? (lang as keyof typeof languages)
    : ((await prefs()).lang as keyof typeof languages);
}
export async function generateMetadata(p: Props) {
  const l = await locale(p);
  return {
    title: "StreamersPoint · " + languages[l][0],
    description: languages[l][1],
    alternates: {
      canonical: "/company?lang=" + l,
      languages: Object.fromEntries(
        Object.keys(languages).map((k) => [k, "/company?lang=" + k]),
      ),
    },
  };
}
export default async function Company(p: Props) {
  const l = await locale(p),
    copy = languages[l];
  return (
    <article lang={l} className="wrap block spCompany stack">
      <nav className="row">
        <Globe2 size={16} />
        {Object.entries(languages).map(([k, c]) => (
          <a
            key={k}
            lang={k}
            href={"/company?lang=" + k}
            aria-current={l === k ? "page" : undefined}
            className={k === l ? "link" : ""}
          >
            {c[0]}
          </a>
        ))}
      </nav>
      <h1>{copy[1]}</h1>
      <div className="spPlan">
        {[Radio, ChartNoAxesCombined, ShieldCheck].map((Icon, i) => (
          <section key={i} className="sheet">
            <Icon />
            <h3>{copy[2 + i * 2]}</h3>
            <p>{copy[3 + i * 2]}</p>
          </section>
        ))}
      </div>
      <div className="row">
        <a className="btn primary" href="/demo">
          {copy[8]} ↗
        </a>
        <a href="/help#privacy">{copy[9]}</a>
        {process.env.CONTACT_EMAIL && (
          <a className="link" href={"mailto:" + process.env.CONTACT_EMAIL}>
            {process.env.CONTACT_EMAIL}
          </a>
        )}
      </div>
    </article>
  );
}
