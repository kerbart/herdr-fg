#!/bin/sh
# Style du terminal : oh-my-zsh + powerlevel10k, avec la configuration de l'équipe (shell/p10k.zsh).
# Ne s'applique que si le terminal n'est pas déjà personnalisé ; sinon on ne touche à rien.
# L'ancien ~/.zshrc est gardé en ~/.zshrc.avant-herdr-fg et son contenu reste en place, sous notre bloc.
# Archives GitHub plutôt que git clone : pas besoin des outils de développement Apple (ni de leur fenêtre).
set -eu
SRC=$(cd "$(dirname "$0")" && pwd)
. "$SRC/ui.sh"
RC="$HOME/.zshrc"
Z="$HOME/.oh-my-zsh"

if [ -d "$Z" ] || [ -f "$HOME/.p10k.zsh" ] || [ -f "$HOME/.config/starship.toml" ] || [ -d "$HOME/.zprezto" ] \
   || { [ -f "$RC" ] && grep -q -i -E 'oh-my-zsh|powerlevel|p10k|starship|prezto|zinit|antigen|antidote|^[[:space:]]*(export[[:space:]]+)?(PROMPT|PS1)=' "$RC"; }; then
  skip "your terminal is already customised: left as is"
  exit 0
fi

# Tout est posé dans un dossier temporaire, puis mis en place d'un coup : une coupure réseau ne laisse rien à moitié.
fetch() { # fetch <dépôt github> <dossier>
  mkdir -p "$2" && curl -fsSL "https://codeload.github.com/$1/tar.gz/HEAD" | tar -xz -C "$2" --strip-components 1
}
build() {
  t="$1"
  fetch ohmyzsh/ohmyzsh "$t/omz"
  fetch romkatv/powerlevel10k "$t/omz/custom/themes/powerlevel10k"
  fetch zsh-users/zsh-autosuggestions "$t/omz/custom/plugins/zsh-autosuggestions"
  fetch zsh-users/zsh-syntax-highlighting "$t/omz/custom/plugins/zsh-syntax-highlighting"
}
t=$(mktemp -d)
if ! run "oh-my-zsh, powerlevel10k and two plugins" build "$t"; then rm -rf "${t:?}"; exit 1; fi
mv "$t/omz" "$Z"; rm -rf "${t:?}"
cp "$SRC/shell/p10k.zsh" "$HOME/.p10k.zsh"

[ -f "$RC" ] && cp "$RC" "$RC.avant-herdr-fg"
tmp=$(mktemp)
cat > "$tmp" <<'RC'
# >>> herdr-fg: terminal style (oh-my-zsh + powerlevel10k). Remove this block to go back.
export ZSH="$HOME/.oh-my-zsh"
ZSH_THEME="powerlevel10k/powerlevel10k"
zstyle ':omz:update' mode disabled   # installed without git: its updates would fail
plugins=(git zsh-autosuggestions zsh-syntax-highlighting)
source "$ZSH/oh-my-zsh.sh"
[[ -f ~/.p10k.zsh ]] && source ~/.p10k.zsh
# <<< herdr-fg

RC
[ -f "$RC" ] && cat "$RC" >> "$tmp"
mv "$tmp" "$RC"
ok "style applied to new terminals$( [ -f "$RC.avant-herdr-fg" ] && echo " (your previous ~/.zshrc is kept as ~/.zshrc.avant-herdr-fg)")"
