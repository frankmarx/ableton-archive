#!/bin/zsh -il
# Double-click to run. Keeps the Mac awake until it's done.
clear
echo "Copying music between your two drives."
echo "Leave both drives plugged in and the lid open. You can close Claude."
echo "To pause, press Control-C. Open this again to carry on."
caffeinate -i node "${0:A:h}/copy-drives.mjs"
echo
read -sk "?Press any key to close."
