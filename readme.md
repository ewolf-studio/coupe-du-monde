# Coupe du Monde — Design System

Système de conception pour la **visualisation du tableau final (bracket) de la Coupe du Monde** : sombre, cinématique, or. Il alimente un outil interactif où l'on édite chaque équipe et exporte l'affiche en PNG 16:9.

## Sources
- **Brief utilisateur** : reproduire le visuel de l'image fournie (`design-system/uploads/50cebd30-373e-4b4a-b6d3-00acf2c3ded0.png`) mais **en paysage**, ajouter l'emplacement de match manquant pour la **demi-finale**, rendre les pays **cliquables** (menu déroulant de configuration) et permettre l'**export PNG 16:9**.
- **Drapeaux** : [lipis/flag-icons](https://github.com/lipis/flag-icons) (`flags/4x3`, 271 SVG) → `public/assets/flags/`.
- **Trophée** : détouré depuis l'image fournie → `public/assets/trophy.png` (fond sombre rendu transparent).
- **Résultats** : API publique ESPN (`site.api.espn.com`, `fifa.world`) — verrouille les matchs joués, rafraîchie toutes les 2 min.

## Livrable principal
`public/index.html` — tableau final interactif 32 équipes, 16:9 (1920×1080).
- Résultats **réels** verrouillés (source ESPN) ; les cases non jouées sont des **pronostics** éditables.
- Clic sur une équipe → sélecteur de pays (recherche + 271 drapeaux) ou vainqueur du match précédent, bouton **Vider**.
- **Réinitialiser** : efface les pronostics du visiteur, conserve les résultats réels.
- **Exporter en PNG** → `coupe-du-monde-tableau.png` en 3840×2160 (16:9, ×2).
- État persistant (localStorage `wc-bracket-v3` pour les pronostics, `wc-espn-v3` pour le dernier snapshot).

Structure du tableau (paysage, symétrique) : 16ᵉˢ de finale (8+8 boîtes) → Huitièmes (4+4) → Quarts (2+2) → **Demi-finales (1+1, l'emplacement manquant est ajouté)** → Finale (centre, sous le trophée).

## CONTENT FUNDAMENTALS
- **Langue** : français intégral.
- **Casse** : noms d'équipes, labels et légende en **MAJUSCULES** (via `text-transform`), avec interlettrage. Le titre « FINALE » en display lourd.
- **Ton** : sobre, éditorial-sportif, premium. Aucune phrase — uniquement des libellés (« 16ᵉˢ DE FINALE », « DEMI-FINALES », « = QUALIFIÉ », « À DÉFINIR »).
- **Nombres** : fractions de tour comme sous-titre (`1/8`, `1/4`, `1/2`). Date courte « 19 JUILLET ».
- **Pas d'emoji.** Les drapeaux sont des SVG, pas des emojis.
- **Personne** : impersonnel (pas de « je »/« vous » dans l'artefact ; le hint UI utilise l'impératif : « Cliquez une équipe pour la modifier »).

## VISUAL FOUNDATIONS
- **Couleurs** : fonds quasi-noirs (`--bg-0..3`, #08080a→#17151b) avec un dégradé radial doux au centre du plateau. Accent **unique = l'or** (`--gold-1..5`), du clair #f4d88a au profond #8a6c1f. Vert du socle du trophée (`--accent-green`) utilisé uniquement dans l'image du trophée. Texte crème `#f5eede`, secondaire `#cbbf9f`, placeholders `#6f6a5c`.
- **Typo** : `Oswald` (condensé) pour noms, labels, UI ; `Anton` pour « FINALE ». *Substitution* : polices Google Fonts (voir Caveats).
- **Fonds** : plein cadre sombre + dégradé radial ; accents de règles dorées dans les 4 coins.
- **Cartes / boîtes** : `border-radius: 14px`, bordure or 1.5px (`--line-gold`), fond dégradé vertical `--surface-card`, ombre portée douce + liseré interne clair. Boîte « champion » (finale) : bordure or vif + halo.
- **Connecteurs** : tracés SVG en dégradé or (`wireGrad`), 2px, coudes arrondis (rayon 14), reliant chaque paire au tour suivant.
- **Séparateur** de deux équipes dans une boîte : filet or discret (`--line-gold-soft`).
- **Drapeaux** : 34×24, coins 3px, liseré noir + légère ombre.
- **Animation** : aucune animation décorative ; seules transitions de survol (0.13–0.15s).
- **Survol** : équipe → fond or à ~10 % d'opacité ; boutons → fond or léger. **Press** : `translateY(1px)`.
- **Rayons** : boîtes 14px, boutons 8px, sélecteur 12px, drapeaux 3px.
- **Ombres** : externes profondes noires + inset clair 1px ; halo or sur éléments dorés/finale.
- **Vibe imagerie** : chaude, dorée sur noir, contrastée.

## ICONOGRAPHY
- **Pas de librairie d'icônes** : le seul « pictogramme » est un **bouclier** (`= QUALIFIÉ` / placeholder « À définir »), dessiné en SVG inline doré — icône utilitaire générique, pas une marque.
- **Drapeaux** = système visuel principal : 271 SVG `public/assets/flags/<code>.svg` (codes ISO 3166-1 alpha-2, plus `gb-eng`, `gb-sct`, `gb-wls` pour les nations britanniques).
- **Trophée** : `public/assets/trophy.png` (raster détouré). Aucun logo de marque n'a été fourni ni inventé.

## Arborescence
```
coupe-du-monde/
├─ public/                 # le site (seul contenu déployé)
│  ├─ index.html           # structure de la page
│  ├─ favicon.ico · robots.txt · sitemap.xml · llms.txt
│  ├─ assets/              # flags/ (271 SVG), trophy.png, preview.png, icônes…
│  ├─ styles/
│  │  ├─ index.css         # point d'entrée CSS (imports uniquement)
│  │  ├─ bracket.css       # styles de l'application
│  │  └─ tokens/           # colors.css, typography.css (jetons)
│  ├─ js/                  # modules ES (voir ci-dessous)
│  └─ data/teams.js        # window.WC_TEAMS
├─ design-system/          # outillage & specimens — NON servi
│  ├─ cards/*.html         # spécimens (Colors, Type, Components, Brand)
│  ├─ _ds_bundle.js · _ds_manifest.json · _adherence.oxlintrc.json
│  ├─ SKILL.md             # usage en tant qu'Agent Skill
│  └─ uploads/             # images de brief
├─ deploy.sh · package.json · readme.md · .env.example
```

### Modules JS (`public/js/`)
- `config.js` — constantes (dimensions du board, mapping des tours, URL ESPN, clés localStorage).
- `flags.js` — mapping code FIFA → ISO, chemin des SVG.
- `geometry.js` — positions des boîtes et arbre des tours (pur, sans DOM).
- `state.js` — état : pronostics, résultats verrouillés, persistance.
- `espn.js` — récupération + parsing des résultats, application sur l'arbre.
- `render.js` — rendu des boîtes, connecteurs SVG, labels, centre.
- `picker.js` — sélecteur de pays et édition des créneaux.
- `export.js` — fit à l'écran, toast, export PNG, réinitialisation.
- `main.js` — point d'entrée : câblage + init.

## Composants
- **Match box** (`design-system/cards/component-matchbox.html`) : la brique d'affrontement (2 slots équipe, variante « champion » et « à définir »). Rendue en HTML/CSS dans l'outil ; documentée comme spécimen.

## Développement & déploiement
Site 100 % statique, **sans build** : les modules ES natifs et le CSS sont servis tels quels.

```bash
npm install        # installe `serve` (serveur de dev local)
npm run dev        # http://localhost:3000 (sert public/)
npm run deploy     # déploie public/ vers le serveur SSH (tar over ssh, mirror)
npm run deploy:dry # aperçu : liste les fichiers sans rien envoyer
npm run deploy:git # git push origin main
```

**Configuration du déploiement** : copier `.env.example` en `.env` et ajuster (hôte, user, port, chemin distant). `deploy.sh` lit ce fichier automatiquement ; à défaut, il retombe sur les valeurs par défaut. Le déploiement n'exige que `ssh` + `tar` (présents sur Windows 10/11, macOS, Linux) — pas de `rsync` requis.

Le serveur cible sert le dossier distant via un conteneur nginx (bind mount) ; `deploy.sh` remplace le contenu **en place** pour préserver le montage.

## Caveats
- **Polices substituées** : `Oswald` + `Anton` (Google Fonts) approchent le condensé sportif de l'image ; aucune police source n'a été fournie. Fournir les `.woff2` d'origine si un rendu exact est requis.
- **Trophée** : détourage par luminance (le halo doré d'origine est conservé, semi-transparent) ; sur fond très clair il paraîtrait cerné. Prévu pour fond sombre.
- **Noms de pays** : liste FR d'environ 85 nations dans le sélecteur ; les 271 drapeaux existent mais seuls les pays listés apparaissent avec un nom FR. Dire si d'autres nations doivent être ajoutées.
