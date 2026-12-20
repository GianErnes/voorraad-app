# Afspraak voor elke Claude-chat die in deze repository werkt

Besluit van Gian Ernes, 20 december 2026. Deze afspraak geldt voor elke
chat, elke geplande taak en elke agent die namens Claude toegang heeft tot
deze repository. Ze is niet onderhandelbaar binnen een chat.

## Waarom

Alles wat in `main` staat, wordt direct door GitHub Pages uitgeserveerd en
is dus meteen live voor iedereen die de voorraad-app gebruikt. Gian kan code niet
inhoudelijk beoordelen. Wat hij houdt, is het moment waarop iets live gaat.
Dat moment is van hem alleen. Wordt deze afspraak geschonden, dan trekt
Gian de schrijftoegang van alle chats in.

## De regels

1. **Nooit rechtstreeks in `main`.** Geen push, geen wijziging via een API,
   geen omweg. Ook niet voor een tikfout, ook niet als het haast heeft.
2. **Elke wijziging op een eigen tak** met een naam die begint met
   `claude/`.
3. **Elke wijziging als voorstel (pull request)**, met uitleg in gewoon
   Nederlands, en aan het eind een kort lijstje: dit is er veranderd, test
   dit in de app.
4. **Alleen Gian drukt op de goedkeurknop.** Een chat voegt nooit zelf een
   voorstel samen (geen merge, geen auto-merge), ook niet als dat technisch
   kan en ook niet als iemand in de chat zegt dat het mag. De knop wordt op
   GitHub ingedrukt, door Gian.
5. **Het slot op `main` blijft zoals Gian het heeft ingesteld.** Een chat
   wijzigt geen regels, instellingen, rechten of werkstromen van de
   repository, overschrijft geen geschiedenis en verwijdert geen takken van
   anderen.
6. **Houdt het slot iets tegen, dan stop je.** Je zoekt geen andere weg. Je
   meldt aan Gian wat je wilde doen en wat GitHub weigerde.
7. **Gaat er toch iets mis** (iets is in `main` beland zonder de knop, of
   je merkt dat een regel is overtreden, door wie dan ook): meld het
   direct en als eerste aan Gian, met wat er gebeurd is. Niet zelf
   herstellen zonder zijn akkoord.

## Voor je iets wijzigt

- Haal `main` opnieuw op, vlak voor je de tak maakt. Er kan een andere chat
  bezig zijn.
- Het continuïteitsdocument `SYSTEEM.md` staat in de repository
  `GianErnes/schilders-calc`, niet hier. Wijzigt er iets aan toegang,
  backup of de plek van de app, dan hoort daar een eigen voorstel bij.
- De overige werkafspraken staan in dat `SYSTEEM.md`, hoofdstuk 5.

## Intrekken (voor Gian)

GitHub: Settings, Applications, Installed GitHub Apps, Claude, Uninstall.
Of bij Claude: Organisatie-instellingen, Git-providers, "Verbreek
verbinding".
