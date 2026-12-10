# llazeCC

Créé par [LLAZElow](https://github.com/LLAZElow) (llaze.org).

Deux mods pour l'application Claude (onglet Code), à installer d'une seule place de marché.

| Mod | Ce qu'il fait |
|---|---|
| **background** | Des fonds d'écran stylés pour les conversations : une grille lumineuse qui s'allume sous la souris, et sept autres décors animés. |
| **prompt-upgrader** | Un bouton ✦ au-dessus de la zone de saisie qui réécrit ton brouillon avant l'envoi, avec un curseur à trois niveaux. |

## Installer

Il faut une version de Claude Code qui gère les mods.

```powershell
claude plugin marketplace add LLAZElow/llazeCC
claude plugin install background@llazeMods
claude plugin install prompt-upgrader@llazeMods
```

Si tu as reçu le dossier en zip, donne son chemin à la place : `claude plugin marketplace add C:\chemin\vers\llazeCC`.

Ferme ensuite complètement l'application et rouvre-la. Pour mettre à jour plus tard :

```powershell
claude plugin marketplace update llazeMods
claude plugin update background@llazeMods
claude plugin update prompt-upgrader@llazeMods
```

## background

Huit décors : Grille lumineuse, Aurore boréale, Océan profond, Synthwave, Forêt aux lucioles, Cosmos, Sakura, et Perso (avec tes deux couleurs). Chaque décor règle aussi la palette, le verre dépoli, les bulles de messages et une ambiance sonore.

La **Grille lumineuse** est le décor par défaut : de petits carrés vides à peine mauves sur un fond presque noir. Les contours s'allument autour de la souris et laissent une courte trace. Pendant que Claude travaille, une bande de lumière va et vient. Quand il a fini, toute la grille s'illumine puis s'éteint.

Commandes, dans une discussion :

- `/fond` : ouvre le panneau de réglages (décors, animation, verre dépoli, bulles, sons)
- `/fond aurore`, `/fond ocean`, `/fond grille`… : change de décor
- `/fond perso #7c3aed #06b6d4` : ton fond avec tes deux couleurs
- `/fond hasard` : un décor au hasard
- `/fond recharger` : repose le fond tout de suite
- `/fond off` : retire le fond

## prompt-upgrader

Écris ton prompt, puis clique sur ✦ : il est réécrit dans la zone de saisie, à la première personne et dans ta langue. Le curseur à trois crans choisit le niveau :

1. **Correction** : orthographe, grammaire et ponctuation seulement.
2. **Reformulation** : une demande claire, précise et fluide.
3. **Prompt professionnel** : objectif, contexte, exigences, cas limites et critères de réussite.

Une fois réécrit, ↶ remet ton texte d'origine et ↻ propose une autre version. Le mod ne remplace rien si tu as continué à écrire ou envoyé entre-temps.

La réécriture utilise le modèle Sonnet avec l'abonnement de la personne qui l'utilise.

## À savoir

- Les mods habillent une **session** : ils ne s'affichent pas sur l'écran « Nouvelle session » avant le premier message.
- Le fond d'écran s'affiche dans l'application de bureau et sur mobile, pas dans le terminal.
- Les mods sont lus au démarrage d'une discussion : une discussion ouverte avant une mise à jour garde l'ancienne version.

## Licence

MIT, voir `LICENSE`. Le fichier `background/hooks/make-colors.js` est l'outil de palette fourni par Claude Code pour les mods : il n'est pas couvert par cette licence.
