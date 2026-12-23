#!/bin/zsh -il
# Runs in Terminal. An interactive login shell, so node is found the same way
# as when you type the commands yourself.
RESOURCES="${0:A:h}"
PROJECT="$HOME/Documents/Code/ableton-archive"
clear

stop() {
  echo
  echo "$1"
  read -sk "?Press any key to close."
  exit 1
}

cd "$PROJECT" || stop "Can't open $PROJECT. If the folder moved, change PROJECT in this script."

# Only installs when something's missing, so it still starts offline.
if ! npm ls >/dev/null 2>&1; then
  echo "Installing what the app needs. This needs internet, just this once."
  npm install || stop "The install didn't finish. Check your internet, then try again."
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
