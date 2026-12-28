# Book Shelf desktop app

A small Windows, Mac and Linux app that opens the Book Shelf website
(https://book-shelf-ll90.onrender.com) in its own window, with its own icon and
Start menu / Dock / app menu entry. It always shows the latest version of the site,
and your account syncs with your phone.

## Getting the installers

GitHub builds them every time something in `desktop/` changes:
open the repo's **Actions** tab, click the latest **Desktop apps** run, and download
from **Artifacts** at the bottom:

| Download | What's inside |
|---|---|
| Book-Shelf-Windows | `Book-Shelf-Setup-1.0.0.exe` (installer) and `Book-Shelf-Portable-1.0.0.exe` (no install) |
| Book-Shelf-Mac | `.dmg` for Apple Silicon (`arm64`) and Intel (`x64`) Macs |
| Book-Shelf-Linux | `.AppImage` (any Linux) and `.deb` (Ubuntu, Debian, Zorin, Mint) |

You can also run the "Desktop apps" workflow by hand from the Actions tab.

## First open

The apps are not signed with a paid certificate, so the first open needs one extra click:

- **Windows:** "Windows protected your PC" → **More info** → **Run anyway**.
- **Mac:** open the `.dmg`, drag Book Shelf into Applications, then right-click it → **Open** → **Open**.
  If macOS says it is damaged, run `xattr -cr "/Applications/Book Shelf.app"` in Terminal once.
- **Linux AppImage:** right-click → Properties → allow running as a program (or `chmod +x`), then double-click.

## Building on your own computer

```bash
cd desktop
npm install
npm start          # try it
npm run dist       # Windows + Linux installers (Windows installer needs Windows or Wine)
npm run dist:mac   # Mac .dmg (needs a Mac)
```
