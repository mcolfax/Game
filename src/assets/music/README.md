# Music

There is no track right now: the old theme was removed and a new song is on its way. Until then the game plays only its
sound effects. The Music button and Music setting are kept on purpose, but do nothing until there is a track.

To add the new song, put these files here; no code change is needed:

- `theme.mp3`: the full-quality track (128 kbps is plenty). It loops for the whole session, and each pass crossfades into
  the next over its last 3 seconds, so a short fade-out at the end works well.
- `theme-64k.mp3` (optional): a smaller copy for the hosted web page, which carries the track inline:
  `ffmpeg -i theme.mp3 -b:a 64k theme-64k.mp3`

Playback, volume and the "underwater" sound of a lost run are in `src/ui/audio.ts`.
