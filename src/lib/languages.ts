import messages from "./messages.json";
export const languages = ["en", "tr", "de", "es", "pt"];
export const names = ["English", "Türkçe", "Deutsch", "Español", "Português"];
const dictionary = new Map(
  `Connect your Kick channel|Verbinde deinen Kick-Kanal|Conecta tu canal de Kick|Conecte seu canal da Kick
Profile|Profil|Perfil|Perfil
Sign in on Kick with this channel and approve read access. Live measurements start after connection.|Melde dich mit diesem Kanal bei Kick an und erlaube den Lesezugriff. Danach beginnt die Live-Messung.|Entra en Kick con este canal y autoriza el acceso de lectura. La medición empieza tras la conexión.|Entre na Kick com este canal e permita a leitura. A medição começa após a conexão.
No eligible campaigns yet. Browse open briefs or adjust your preferences.|Aktuell passt keine Kampagne. Sieh dir offene Kampagnen an oder passe deine Einstellungen an.|Todavía no hay campañas aptas. Revisa las abiertas o ajusta tus preferencias.|Ainda não há campanhas elegíveis. Veja as abertas ou ajuste suas preferências.
Review fees, deadlines and requirements before applying.|Prüfe Vergütung, Fristen und Anforderungen vor deiner Bewerbung.|Revisa los pagos, plazos y requisitos antes de postularte.|Confira valores, prazos e requisitos antes de se candidatar.
Continue with Kick|Weiter mit Kick|Continuar con Kick|Continuar com a Kick
Explore opportunities|Kampagnen entdecken|Explorar oportunidades|Explorar oportunidades
Show password|Passwort anzeigen|Mostrar contraseña|Mostrar senha
Hide password|Passwort ausblenden|Ocultar contraseña|Ocultar senha
Enter your Kick username or channel URL.|Gib deinen Kick-Namen oder deine Kanal-URL ein.|Introduce tu usuario de Kick o la URL del canal.|Insira seu usuário da Kick ou a URL do canal.
Save your profile, then confirm channel ownership on Kick.|Speichere dein Profil und bestätige deinen Kanal bei Kick.|Guarda el perfil y confirma la propiedad del canal en Kick.|Salve seu perfil e confirme a titularidade do canal na Kick.
Additional details|Weitere Angaben|Información adicional|Detalhes adicionais
Save and continue to Kick|Speichern und weiter zu Kick|Guardar y continuar a Kick|Salvar e continuar para a Kick
Period comparison|Zeiträume vergleichen|Comparar períodos|Comparar períodos
Stable spike followed by a drop|Hohes Plateau mit abruptem Rückgang|Pico estable seguido de caída|Pico estável seguido de queda
An unusual pattern is not proof of fake viewers.|Ein ungewöhnliches Muster beweist keine künstlichen Zuschauerzahlen.|Un patrón inusual no demuestra que haya espectadores falsos.|Um padrão incomum não comprova espectadores falsos.
Only Kick readings from live streams count toward the average. A dash means no measurement.|Nur Live-Messungen von Kick zählen zum Durchschnitt. Ein Strich bedeutet keine Messung.|Solo se promedian mediciones en directo de Kick. Un guion indica falta de datos.|A média usa apenas medições ao vivo da Kick. Um traço indica falta de dados.
Days|Tage|Días|Dias
30-day monitoring coverage|Erfassungsgrad der letzten 30 Tage|Cobertura de los últimos 30 días|Cobertura dos últimos 30 dias
Five-minute windows with a live viewer count or offline status. Time before connection and missed checks reduce coverage.|Fünf-Minuten-Intervalle mit Zuschauerzahl oder Offline-Status. Zeiten vor der Verbindung und fehlende Messungen senken die Abdeckung.|Intervalos de cinco minutos con espectadores medidos o estado sin conexión. El tiempo previo a la vinculación y las mediciones perdidas reducen la cobertura.|Intervalos de cinco minutos com contagem de espectadores ou estado offline. O tempo antes da vinculação e as medições perdidas reduzem a cobertura.
Kick collector|Kick-Datenerfassung|Recopilación de datos de Kick|Coleta de dados da Kick
Last heartbeat|Letztes Lebenszeichen|Última señal|Último sinal
Running|Aktiv|En ejecución|Em execução
Check required|Prüfung erforderlich|Requiere revisión|Revisão necessária
Financial actions are paused.|Finanzaktionen sind pausiert.|Operaciones financieras en pausa.|Operações financeiras suspensas.
Enable two-factor authentication and sign in again before confirming this action.|Aktiviere die Zwei-Faktor-Authentifizierung und melde dich erneut an.|Activa la autenticación de dos factores y vuelve a iniciar sesión.|Ative a autenticação de dois fatores e entre novamente.
Find a sponsor|Für deinen Stream|Para tu canal,|Para seu canal,
for your stream.|Sponsoren finden.|busca patrocinio.|ache patrocínio.
Find a creator|Für deine Marke|Para tu marca,|Para sua marca,
for your brand.|Creator finden.|busca un canal.|ache um canal.
Connect your Kick channel. See what each campaign pays and what the brand expects before you apply.|Verbinde deinen Kick-Kanal. Prüfe Vergütung und Anforderungen vor der Bewerbung.|Conecta tu canal de Kick. Consulta el pago y los requisitos antes de postularte.|Conecte seu canal da Kick. Veja o valor e os requisitos antes de se candidatar.
Compare Kick channels by language, content and audience. Send an offer to your shortlist.|Vergleiche Kick-Kanäle nach Sprache, Inhalt und Publikum und sende ein Angebot.|Compara canales de Kick por idioma, contenido y audiencia. Envía tu oferta.|Compare canais da Kick por idioma, conteúdo e público. Envie sua proposta.
A place for Kick streamers and brands to plan their next collaboration.|Kick-Streamer und Marken planen hier ihre nächste Zusammenarbeit.|Aquí, creadores de Kick y marcas planifican su próxima colaboración.|Aqui, criadores da Kick e marcas planejam a próxima parceria.
Kick channels|Kick-Kanäle|Canales de Kick|Canais da Kick
Contact support|Support kontaktieren|Contactar con soporte|Falar com o suporte
Sign in to open a private request in your workspace. Include the page and what went wrong. Keep passwords and verification codes private.|Melde dich an, um eine private Anfrage zu erstellen. Nenne die Seite und beschreibe das Problem. Teile keine Passwörter oder Bestätigungscodes.|Inicia sesión para abrir una consulta privada. Indica la página y describe el problema. No compartas contraseñas ni códigos de verificación.|Entre para abrir um chamado privado. Informe a página e descreva o problema. Não compartilhe senhas ou códigos de verificação.
No open campaigns yet.|Derzeit sind keine Kampagnen offen.|No hay campañas abiertas.|Nenhuma campanha aberta no momento.
Viewer threshold not met|Zuschauergrenze nicht erreicht|No se alcanza el mínimo de espectadores|Mínimo de espectadores não atingido
Sponsorship packages|Sponsoringpakete|Paquetes de patrocinio|Pacotes de patrocínio
View offers|Angebote ansehen|Ver ofertas|Ver propostas
Maximum viewers must be at least the minimum.|Die Obergrenze darf nicht unter der Untergrenze liegen.|El máximo debe ser igual o superior al mínimo.|O máximo deve ser igual ou superior ao mínimo.
On this page|Auf dieser Seite|En esta página|Nesta página
For Creators|Für Creator|Creadores|Criadores
For Brands|Für Marken|Marcas|Marcas
Creators|Creator|Creadores|Criadores
Brands|Marken|Marcas|Marcas
Marketplace|Marktplatz|Explorar|Explorar
How It Works|So geht’s|Cómo funciona|Como funciona
Try demo|Demo|Demo|Demo
Sign In|Anmelden|Entrar|Entrar
Get Started|Starten|Empezar|Começar
Workspace|Mein Bereich|Mi panel|Meu painel
Go live.|Geh live.|En directo.|Ao vivo.
Go global.|Weltweit.|Sin fronteras.|Sem fronteiras.
Your brand.|Deine Marke.|Tu marca.|Sua marca.
Live on air.|Live im Stream.|En directo.|Ao vivo.
Find the right sponsor for your Kick stream. Compare offers and track delivery in one place.|Finde Sponsoren für deinen Kick-Stream. Vergleiche Angebote und verfolge die Umsetzung.|Encuentra patrocinadores para tu canal de Kick. Compara ofertas y revisa las entregas.|Encontre patrocinadores para seu canal da Kick. Compare ofertas e acompanhe as entregas.
Compare Kick creators by audience, campaign fit and availability. Track offers and delivery.|Vergleiche Kick-Kanäle nach Publikum, Eignung und Verfügbarkeit. Verfolge Angebote und Ergebnisse.|Compara canales de Kick por audiencia, afinidad y disponibilidad. Revisa ofertas y entregas.|Compare canais da Kick por público, afinidade e disponibilidade. Acompanhe ofertas e entregas.
Join as a brand|Als Marke starten|Unirme como marca|Entrar como marca
Join as a creator|Als Creator starten|Unirme como creador|Entrar como criador
Try a campaign|Kampagne testen|Probar campaña|Testar campanha
Scroll to watch|Zum Ansehen scrollen|Desliza para ver|Role para assistir
Skip intro|Intro überspringen|Saltar intro|Pular intro
Replay|Wiederholen|Repetir|Repetir
Network|Netzwerk|Red|Rede
Focus|Fokus|Enfoque|Foco
Studio|Studio|Estudio|Estúdio
Explore the network|Netzwerk entdecken|Explorar la red|Explorar a rede
Find your|Finde deinen|Encuentra a tu|Encontre seu
next creator.|nächsten Creator.|próximo creador.|próximo criador.
Find Creators|Creator finden|Buscar creadores|Buscar criadores
Find Kick streamers by language and content. Compare the audience data creators choose to share.|Suche Kick-Streams nach Sprache und Inhalten. Vergleiche freigegebene Zuschauerdaten.|Busca canales de Kick por idioma y contenido. Compara los datos de audiencia compartidos.|Busque canais da Kick por idioma e conteúdo. Compare os dados de público compartilhados.
About|Über uns|Nosotros|Sobre
Help Center|Hilfe|Ayuda|Ajuda
Help center|Hilfe|Ayuda|Ajuda
Contact|Kontakt|Contacto|Contato
Privacy & cookies|Datenschutz|Privacidad|Privacidade
Terms & guidelines|Bedingungen|Condiciones|Termos
Create account|Registrieren|Crear cuenta|Criar conta
Create an account|Konto erstellen|Crear una cuenta|Criar uma conta
Name|Name|Nombre|Nome
Account type|Kontotyp|Tipo de cuenta|Tipo de conta
Password|Passwort|Contraseña|Senha
Email|E-Mail|Correo|E-mail
Forgot password?|Passwort vergessen?|¿Olvidaste tu contraseña?|Esqueceu a senha?
Resend verification|Erneut senden|Reenviar verificación|Reenviar verificação
Send link|Link senden|Enviar enlace|Enviar link
Back to sign in|Zur Anmeldung|Volver al inicio de sesión|Voltar ao login
Try it without an account|Ohne Konto testen|Probar sin cuenta|Testar sem conta
Please wait…|Bitte warten…|Espera…|Aguarde…
Verify|Bestätigen|Verificar|Verificar
Choose a creator with confidence.|Finde den passenden Creator.|Elige con confianza.|Escolha com confiança.
Show brands what you stream.|Zeig Marken deinen Stream.|Muestra tu canal a las marcas.|Mostre seu canal às marcas.
Check a Kick channel|Kick-Kanal prüfen|Consultar canal de Kick|Consultar canal da Kick
Kick channel|Kick-Kanal|Canal de Kick|Canal da Kick
Check|Prüfen|Consultar|Consultar
Checking…|Prüfung…|Consultando…|Consultando…
No channel found.|Kein Kanal gefunden.|Canal no encontrado.|Canal não encontrado.
Live|Live|En directo|Ao vivo
Offline|Offline|Desconectado|Offline
Open Analytics|Analyse öffnen|Ver análisis|Ver análise
Set up my profile|Profil erstellen|Crear mi perfil|Criar meu perfil
Search|Suchen|Buscar|Buscar
Compare|Vergleichen|Comparar|Comparar
Available|Verfügbar|Disponible|Disponível
Verified channel|Bestätigter Kanal|Canal verificado|Canal verificado
Live now|Jetzt live|En directo|Ao vivo
Rising creators|Aufsteiger|En ascenso|Em alta
My favorites|Meine Favoriten|Mis favoritos|Meus favoritos
More filters|Weitere Filter|Más filtros|Mais filtros
Clear filters|Filter löschen|Quitar filtros|Limpar filtros
Language|Sprache|Idioma|Idioma
Country|Land|País|País
Category|Kategorie|Categoría|Categoria
No matches|Keine Treffer|Sin resultados|Sem resultados
No public profiles yet|Noch keine Profile|Aún no hay perfiles|Ainda não há perfis
Overview|Übersicht|Resumen|Visão geral
Campaigns|Kampagnen|Campañas|Campanhas
Campaign market|Kampagnenmarkt|Mercado de campañas|Mercado de campanhas
Calendar|Kalender|Calendario|Calendário
Create campaign|Kampagne erstellen|Crear campaña|Criar campanha
Offers & messages|Angebote & Chat|Ofertas y mensajes|Ofertas e mensagens
Agreements|Verträge|Acuerdos|Acordos
Resolution center|Konfliktlösung|Resoluciones|Resoluções
Budget|Budget|Presupuesto|Orçamento
Earnings|Einnahmen|Ingresos|Ganhos
Analytics|Analyse|Análisis|Análise
Favorites|Favoriten|Favoritos|Favoritos
Agencies|Agenturen|Agencias|Agências
Reviews|Prüfungen|Revisiones|Revisões
Notifications|Mitteilungen|Notificaciones|Notificações
Settings|Einstellungen|Ajustes|Configurações
My profile|Mein Profil|Mi perfil|Meu perfil
Edit profile|Profil bearbeiten|Editar perfil|Editar perfil
Account security|Kontosicherheit|Seguridad de la cuenta|Segurança da conta
Support|Support|Soporte|Suporte
Brand verification|Markenprüfung|Verificación de marca|Verificação da marca
Admin center|Verwaltung|Administración|Administração
Members|Mitglieder|Miembros|Membros
System status|Systemstatus|Estado del sistema|Estado do sistema
Investor overview|Investoren|Inversores|Investidores
Team access|Teamzugriff|Acceso del equipo|Acesso da equipe
Audit log|Aktivitätslog|Registro de actividad|Registro de atividades
Platform revenue|Umsatz|Ingresos de la plataforma|Receita da plataforma
Pilot tasks|Pilotaufgaben|Tareas piloto|Tarefas do piloto
Home|Start|Inicio|Início
Inbox|Posteingang|Mensajes|Mensagens
Save preferences|Speichern|Guardar cambios|Salvar preferências
Save|Speichern|Guardar|Salvar
Send|Senden|Enviar|Enviar
Next|Weiter|Siguiente|Avançar
Previous|Zurück|Anterior|Anterior
Close|Schließen|Cerrar|Fechar
Any|Alle|Todos|Todos
Show|Anzeigen|Mostrar|Mostrar
Recent activity|Letzte Aktivitäten|Actividad reciente|Atividade recente
New campaign|Neue Kampagne|Nueva campaña|Nova campanha
No records yet.|Noch keine Einträge.|Aún no hay datos.|Ainda não há dados.
Weekly summary|Wochenübersicht|Resumen semanal|Resumo semanal
Average|Durchschnitt|Promedio|Média
Peak|Spitze|Máximo|Pico
Streams|Streams|Transmisiones|Transmissões
Days|Tage|Días|Dias
Check your connection.|Verbindung prüfen.|Comprueba tu conexión.|Verifique sua conexão.
Only opted-in profiles appear. The Kick badge confirms channel ownership.|Nur freigegebene Profile. Das Kick-Symbol bestätigt die Kanalinhaberschaft.|Solo se muestran perfiles públicos. La insignia de Kick confirma la titularidad del canal.|Apenas perfis públicos. O selo da Kick confirma a titularidade do canal.
About StreamersPoint|Über StreamersPoint|Sobre StreamersPoint|Sobre a StreamersPoint`
    .split("\n")
    .map((row) => {
      const [k, ...v] = row.split("|");
      return [k, v];
    }),
);

const more: Record<string, string[]> = messages;
export const hasMessage = (key: string) =>
  dictionary.has(key) || Object.hasOwn(more, key);
export function translator(lang: string) {
  const i = languages.indexOf(lang) - 2;
  return Object.assign(
    (en: string, tr: string) =>
      lang === "tr"
        ? tr
        : i < 0
          ? en
          : dictionary.get(en)?.[i] ||
            (Object.hasOwn(more, en) ? more[en][i] : en),
    { lang },
  );
}
