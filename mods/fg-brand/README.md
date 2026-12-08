# fg-brand — SDLC Forge (en-tête)

Tuile du [layout Herdr SDLC Forge](../../README.md) · [toutes les tuiles](https://sdlc-forge.com/herdr/modules/)

L'en-tête du layout : le logo SDLC Forge, en version claire ou sombre selon le thème. Aucune commande, rien sur
le réseau. Les thèmes `fg-dark` et `fg-light` (orange `#F25C1F`) sont livrés avec le layout complet.

## Dans Herdr, avec le layout SDLC Forge

La tuile est posée par l'installation complète, avec les autres tuiles et l'agent de ton choix :

```sh
curl -fsSL https://sdlc-forge.com/herdr/install.sh | sh
herdr-fg-verify          # sommes SHA-256 du paquet et des fichiers posés
```

La tuile y est déjà placée ; rien d'autre à faire.

## Dans Herdr, la tuile seule (sans le layout SDLC Forge)

Pour l'ajouter à un layout Herdr existant. Linux : `sha256sum` ; macOS : `shasum -a 256`.

```sh
mkdir -p ~/fg && cd ~/fg
curl -fsSL https://sdlc-forge.com/herdr/SHA256SUMS -o SHA256SUMS
curl -fsSL --create-dirs https://sdlc-forge.com/herdr/mods/fg-brand.tar.gz -o mods/fg-brand.tar.gz
grep ' mods/fg-brand.tar.gz$' SHA256SUMS | sha256sum -c -        # doit afficher « OK »
mkdir -p ~/.config/herdr-app/mods
tar -xzf mods/fg-brand.tar.gz -C ~/.config/herdr-app/mods
(cd ~/.config/herdr-app/mods/fg-brand && sha256sum -c MANIFEST.sha256 && echo conforme)
herdr-app check ~/.config/herdr-app/mods/fg-brand
```

Ajoute ensuite ce bloc dans la colonne de droite, en premier de ton layout (`~/.config/herdr-app/layouts/<layout>.json`), puis recharge le
layout (ctrl-shift-L) :

```json
{ "id": "fg-brand", "type": "block", "size": { "px": 64 }, "content": { "mod": "fg-brand" } }
```

## Sans Herdr

Sans objet : c'est un élément visuel de Herdr. Les logos (`logo-dark.png`, `logo-light.png`) sont dans l'archive.

## Vérifier

- **Avant d'installer** : la somme de `fg-brand.tar.gz` est dans [`SHA256SUMS`](https://sdlc-forge.com/herdr/SHA256SUMS), publiée sur le site et
  jointe à chaque [release GitHub](https://github.com/kerbart/herdr-fg/releases). Les deux doivent être identiques.
- **Une fois posée** : chaque tuile contient son `MANIFEST.sha256` (une ligne par fichier).
  `herdr-fg-verify` les contrôle toutes ; pour cette tuile seule :
  `cd ~/.config/herdr-app/mods/fg-brand && sha256sum -c MANIFEST.sha256`.

## Désinstaller

Retire le bloc `fg-brand` du layout, puis `rm -rf ~/.config/herdr-app/mods/fg-brand`.
