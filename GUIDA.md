# Overlap: come è fatto e come si aggiorna

Aggiornata l'8 dicembre 2026.

## Le parti

| Parte | Dove vive | A cosa serve |
|---|---|---|
| `app/` | GitHub Pages, biancavalma.github.io | L'app vera e propria: calendario, viaggi, amici, inviti, impostazioni |
| `index.html`, `assets/`, `*.html` in cima | GitHub Pages | La versione costruita di `app/`, creata da `build.sh` |
| `ios-app/` | App Store, "Overlap Friends" | L'app per iPhone: apre il sito e aggiunge notifiche, contatti, calendario e voce |
| `supabase/` | Supabase, progetto ngsvrqecszehmskkunku | Database, accesso con codice email, foto, regole di privacy, notifiche |
| `.github/workflows/` | GitHub Actions | I pulsanti per aggiornare database, app iPhone e pagina App Store |

## Aggiornare il sito

1. Modifica i file in `app/src` o `app/public`
2. `sh build.sh`: costruisce il sito e lo mette in cima alla cartella
3. Carica su GitHub (branch `main`). GitHub Pages lo pubblica in un paio di minuti e l'app iPhone lo prende da sola

Prova prima senza database: in `app/` scrivi `npx vite --mode mock`.

## Aggiornare il database

1. Crea un file nuovo in `supabase/migrations`, con il numero dopo l'ultimo (es. `0038-cosa-fa.sql`)
2. Caricalo su GitHub: l'azione "Update database" lo esegue una volta sola
3. Mai modificare un file già eseguito: se serve, aggiungine uno nuovo

Per controllare che non manchi niente: incolla `supabase/health-check.sql` in Supabase > SQL Editor.

## Aggiornare l'app iPhone

Serve solo se cambia `ios-app/` (il sito si aggiorna da solo).
1. In `ios-app/app.config.ts` alza `version`
2. GitHub > Actions > Build iPhone app > Run workflow
3. GitHub > Actions > App Store page > Run workflow con "Send to Apple for review"

## Segreti

Nel codice c'è solo la chiave pubblica di Supabase, che è fatta per stare nell'app. Le chiavi vere stanno solo in GitHub > Settings > Secrets: `EXPO_TOKEN`, `ASC_KEY_P8`, `SUPABASE_DB_PASSWORD`, `OWNER_PHONE`. Il repository è pubblico: non caricare mai file `.p8`, `.env.local` o password.

## Da controllare ogni tanto in Supabase

- Authentication > Providers > Email: "Confirm email" acceso
- Authentication > SMTP: email inviate da hello.overlap.app@gmail.com
- Tabella `reports`: le segnalazioni vanno guardate entro 24 ore (lo promettono i Termini)
