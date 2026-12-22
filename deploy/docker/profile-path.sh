# /etc/profile.d/vibespace-path.sh in the fleet image (deploy/docker/Dockerfile).
# A login shell resets PATH in /etc/profile, so ~/.local/bin, where the agent programs a person installs live, has to be put
# back in front of the image's folders. It stands HERE and not in the home's own ~/.profile: the pod's start used to append a
# line to that file, and a home with no room left stopped the start. The home's own files are read after this one and win.
# Root keeps the image's folders first. Read by sh and by bash.
if [ "$(id -u)" != 0 ] && [ -n "${HOME:-}" ]; then
  case "$PATH" in
    "$HOME/.local/bin" | "$HOME/.local/bin:"*) ;;
    *) PATH="$HOME/.local/bin:$PATH" ;;
  esac
  export PATH
fi
