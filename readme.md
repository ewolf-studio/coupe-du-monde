# Coupe du Monde — Design System

Système de conception pour la **visualisation du tableau final (bracket) de la Coupe du Monde** : sombre, cinématique, or. Il alimente un outil interactif où l'on édite chaque équipe et exporte l'affiche en PNG 16:9.

## Sources
- **Brief utilisateur** : reproduire le visuel de l'image fournie (`uploads/50cebd30-373e-4b4a-b6d3-00acf2c3ded0.png`) mais **en paysage**, ajouter l'emplacement de match manquant pour la **demi-finale**, rendre les pays **cliquables** (menu déroulant de configuration) et permettre l'**export PNG 16:9**.
- **Drapeaux** : [lipis/flag-icons](https://github.com/lipis/flag-icons) (`flags/4x3`, 271 SVG) → `assets/flags/`.
- **Trophée** : détouré depuis l'image fournie → `assets/trophy.png` (fond sombre rendu transparent).

## Livrable principal
`Bracket Coupe du Monde.html` — tableau final interactif 32 équipes, 16:9 (1920×1080).
- Clic sur une équipe → sélecteur de pays (recherche + 271 drapeaux), bouton **Vider**.
- Titre « FINALE » et date éditables en place.
- **Réinitialiser** (équipes par défaut, identiques à l'image de référence).
- **Exporter en PNG** → `coupe-du-monde-tableau.png` en 3840×2160 (16:9, ×2).
- État persistant (localStorage `wc-bracket-v2`).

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
- **Drapeaux** = système visuel principal : 271 SVG `assets/flags/<code>.svg` (codes ISO 3166-1 alpha-2, plus `gb-eng`, `gb-sct`, `gb-wls` pour les nations britanniques).
- **Trophée** : `assets/trophy.png` (raster détouré). Aucun logo de marque n'a été fourni ni inventé.

## Index / manifeste
- `styles.css` — point d'entrée (imports uniquement).
- `tokens/colors.css`, `tokens/typography.css` — jetons.
- `Bracket Coupe du Monde.html` + `bracket.js` + `data/teams.js` — l'outil.
- `assets/flags/*.svg` (271), `assets/trophy.png`.
- `cards/*.html` — spécimens (Colors, Type, Components, Brand) pour l'onglet Design System.
- `SKILL.md` — usage en tant qu'Agent Skill.

## Composants
- **Match box** (`cards/component-matchbox.html`) : la brique d'affrontement (2 slots équipe, variante « champion » et « à définir »). Rendue en HTML/CSS dans l'outil ; documentée comme spécimen.

## Caveats
- **Polices substituées** : `Oswald` + `Anton` (Google Fonts) approchent le condensé sportif de l'image ; aucune police source n'a été fournie. Fournir les `.woff2` d'origine si un rendu exact est requis.
- **Trophée** : détourage par luminance (le halo doré d'origine est conservé, semi-transparent) ; sur fond très clair il paraîtrait cerné. Prévu pour fond sombre.
- **Noms de pays** : liste FR d'environ 85 nations dans le sélecteur ; les 271 drapeaux existent mais seuls les pays listés apparaissent avec un nom FR. Dire si d'autres nations doivent être ajoutées.
