#!/bin/zsh -il
# Runs in Terminal. An interactive login shell, so node is found the same way
# as when you type the commands yourself.
RESOURCES="${0:A:h}"
# The folder this app is in. If the app was moved out on its own, the place it
# used to have to be.
PROJECT="${RESOURCES:h:h:h}"
[[ -f "$PROJECT/backend/server.mjs" ]] || PROJECT="$HOME/Documents/Code/ableton-archive"
clear

# Names the Terminal window.
title() { printf '\e]0;%s\a' "$1" }
title "Ableton Archive"

stop() {
  echo
  echo "$1"
  read -sk "?Press any key to close."
  exit 1
}

cd "$PROJECT" || stop "Can't find the rest of the app. Put Ableton Archive back in the folder it came in. To have it somewhere else too, drag it to the Dock."

# The setup guide puts Node in the project's own folder. Without that, it's
# whichever one is installed.
[[ -x "$PROJECT/node/bin/node" ]] && export PATH="$PROJECT/node/bin:$PATH"
command -v npm >/dev/null || stop "Can't find Node. Follow step 4 in docs/setup.md, then try again."

# Only installs when something's missing, so it still starts offline.
if ! npm ls >/dev/null 2>&1; then
  if [[ -d node_modules ]]; then
    title "Updating Ableton Archive"
    echo "Updating Ableton Archive. This needs internet, and can take a minute."
  else
    title "First Time Setup"
    echo "First time setup. This needs internet, just this once, and can take a minute."
  fi
  echo "The app opens by itself when it's done."
  npm install || stop "The install didn't finish. Check your internet, then try again."
  title "Ableton Archive"
  clear
fi

# Opens the window as soon as the app answers.
(
  for _ in {1..120}; do
    curl -sf -m 2 -o /dev/null http://localhost:8799/api/job && exec "$RESOURCES/open-window"
    sleep 0.5
  done
) &!

echo "Starting Ableton Archive. Keep this window open while you use it."
echo "To quit, press Control-C or close this window."
echo
npm start || stop "Ableton Archive stopped."
