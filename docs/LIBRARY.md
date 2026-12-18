# Personal music library

## Keep a stable address

Use the same browser profile and exact address each time. For the local production build use `npm run build` and `npm run preview -- --port 4186 --strictPort`, then open http://127.0.0.1:4186/. The dev server, localhost, a different port and any future deployment have separate storage. Brave, Chrome, Safari and Safari Dock web apps may each have separate data. No music migrates automatically. Use one active tab for edits. Simultaneous tabs can overwrite playlist or queue changes.

## Import and organize

- Drop one or more audio files, use Add music, or press L and select Upload Music. Folder selection depends on browser support. Files are copied into the browser. Originals remain unchanged. The first new song starts if playback is idle. Otherwise imports append without interruption.
- Duplicate detection compares the complete bytes using SHA-256. Renaming a file leaves its hash unchanged. Retagging or re-encoding produces different bytes. Files are processed sequentially, with one complete file buffered for hashing. Very large files may exceed memory. Codec decoding and finite duration metadata depend on the browser.
- Songs supports search by artist, album and title. Open the section selector for likes, history, recent additions, play counts and analysis groups. One play is counted when a loaded track first starts. Pausing and resuming the same load does not add another play.
- The three-dot menu provides local title, artist and album edits. Embedded pictures up to 10 MB are converted to square previews when supported. Unsupported tags fall back to the filename. Classical and modern formats vary in tag support.
- Mood is an estimate from the existing five-second heuristic. Energy averages normalized samples from playback. Summaries update every 24 playback time events. Short tracks or skipped portions may have no summary. Neither metric describes a full offline scan.
- Create a playlist from the list-plus icon or My Playlists. Add songs in the playlist or via a song's menu. A song can belong to multiple playlists. A list or queue holds one reference per song. Play Next and Add to Queue reposition existing entries. Shuffle play makes a randomized queue. Repeat cycles off, queue and track.
- Removing a queue entry or playlist membership keeps the song. Deleting a playlist leaves both files and the active queue intact. Confirmed deletion of a song erases the stored copy and removes it from history and every list. Demo tracks can be removed from the queue but stay in Songs.
- Closing the panel, switching views or hiding controls with H leaves playback running. Reopening the application restores the queue and position paused. Media Session actions depend on OS and browser support.

## Storage and backup

Open the drive icon for the sum of imported file sizes. The site's browser estimate also includes other storage and overhead. Available quota is approximate and can change. Request persistent storage where supported to reduce eviction risk. A browser may decline. Clearing website data still erases the library. On a quota failure, earlier successful imports remain. Release space and retry. A failed metadata write may leave a session-only change.

Keep originals backed up outside the browser. Export JSON per playlist and keep it private. It contains filenames or titles, artists, albums, hashes and order but no recordings. Restore by importing the same original bytes first, then use My Playlists → Import JSON. Only matching tracks are linked. Missing or repeated IDs are reported. This does not restore edits, listening history or likes. A full music archive was evaluated and deferred because building one in memory can duplicate a large collection and exhaust browser memory. The project Git bundle contains code and static assets only.

No account, remote audio service or telemetry is involved. Browser storage is not encrypted by this application. Anyone with access to this browser profile can access the collection. Keep exported playlists and personal audio outside the source tree.
