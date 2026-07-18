---
name: coupe-du-monde-design
description: Use this skill to generate well-branded interfaces and assets for the Coupe du Monde bracket design system (dark cinematic + gold), either for production or throwaway prototypes/mocks/etc. Contains essential design guidelines, colors, type, fonts, flag assets, the trophy, and the interactive bracket tool.
user-invocable: true
---

Read the `readme.md` file within this skill, and explore the other available files.

If creating visual artifacts (affiches, mocks, prototypes jetables, etc.), copy assets out (`assets/flags/*.svg`, `assets/trophy.png`) and create static HTML files for the user to view. If working on production code, copy assets and read the rules here to become an expert in designing with this brand.

Key entry points:
- `styles.css` — link this one file to inherit all tokens (`tokens/colors.css`, `tokens/typography.css`).
- `Bracket Coupe du Monde.html` + `bracket.js` + `data/teams.js` — the interactive 16:9 bracket (editable teams, country picker, PNG export). Fork this for any bracket/tableau need.
- `cards/*.html` — foundation & component specimens.

Design rules in brief: near-black grounds, a single gold accent, `Oswald` condensed for names/labels + `Anton` for FINALE, uppercase French labels, 14px-radius match boxes with gold borders, rounded gold SVG connectors, flags as the primary iconography, no emoji, minimal motion (hover/press only).

If the user invokes this skill without other guidance, ask them what they want to build or design, ask some questions, and act as an expert designer who outputs HTML artifacts _or_ production code, depending on the need.
