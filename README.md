# koalacut-engines

**The signed lists of what KoalaCut downloads: its add-on engines (`manifest.json`) and its own
update feed (`updates.json`).**

Nothing here is compiled. `manifest.json` points at the original files (OpenCV's model zoo,
npm, Google's model storage) with each file's exact sha256 and size. KoalaCut reads this list,
checks it was signed by the KoalaCut key, downloads from the links, and refuses any file whose
checksum doesn't match.

If an upstream file moves, change its `url` here, sign, push — every KoalaCut install follows
on its next update check. No KoalaCut release needed.

| Engine id | What | Upstream |
|---|---|---|
| `face-yunet` | Face tracking · Sharper | OpenCV model zoo (`models/face_detection_yunet`), pinned to a commit |
| `onnxruntime-web` | Runs YuNet in KoalaCut's window | npm `onnxruntime-web`, exact version via jsDelivr |
| `face-mediapipe` | Face tracking · Detailed | npm `@mediapipe/tasks-vision` (1.x **module** files) + Google's `face_landmarker.task` |
| `whisper-vulkan` | GPU speech to text (whisper.cpp, Vulkan) | Releases of `Tactical-Koala/koalacut-whisper-vulkan` (KoalaCut 0.9.2+) |

## Files

| File | Purpose |
|---|---|
| `manifest.json` | The list: engines, versions, links, sha256, sizes, backup links |
| `manifest.json.sig` | Ed25519 signature of `manifest.json` |
| `updates.json` + `.sig` | KoalaCut's own update feed (KoalaCut 0.9.2+). The website serves the same two files at `khalmcoastlabs.com/koalacut/`; this copy is the backup |
| `Sign-Release.bat` | Double-click: signs `manifest.json` and `updates.json`. Drag other files onto it to sign them too |
| `tools/sign-file.mjs` | Sign any file with the same key (refuses an `updates.json` KoalaCut would reject) |
| `tools/public-key.pem` | The public half of the signing key (also built into KoalaCut) |
| `tools/keygen.mjs` | One-time: make the signing key pair |
| `tools/add-file.mjs` | Add/update a file — downloads it and fills in sha256 and size |
| `tools/sign.mjs` | Sign `manifest.json` after any change |
| `tools/check-links.mjs` | Check the signature and download every link |
| `tools/fetch-engine.mjs` | Download one engine's files (for mirrors and KoalaCut's `vendor\`) |
| `.github/workflows/check-links.yml` | Weekly link check, emails you on failure |
| `.github/workflows/mirror.yml` | Optional: publish backup copies as a release |
| `koalacut-side/engineManifest.ts` | Reference code for KoalaCut (`server/engineManifest.ts`) |

Needs Node.js 18 or newer. No npm install.

## Everyday jobs

```powershell
# A link moved (same file):
node tools/add-file.mjs --engine face-yunet --path face_detection_yunet_2026may.onnx --url <new link>
node tools/sign.mjs
git add manifest.json manifest.json.sig; git commit -m "face-yunet: new link"; git push

# New npm version:
node tools/add-file.mjs --latest onnxruntime-web
node tools/add-file.mjs --engine onnxruntime-web --path ort-wasm-simd-threaded.wasm --npm onnxruntime-web@<ver> --file dist/ort-wasm-simd-threaded.wasm
#   ...repeat for each file of that engine, then:
node tools/sign.mjs
node tools/check-links.mjs
```

Rules:
- **Always sign after editing**, and commit `manifest.json` and `manifest.json.sig` together.
- **Pin links**: a commit ID for GitHub files, an exact version for npm. Never `main` or `@latest`.
- **Git LFS files** (like the YuNet model) must use `media.githubusercontent.com/media/…`.
  A `raw.githubusercontent.com` link only returns a small pointer file — `add-file` warns you.
- **Never commit the private key.** It lives in `C:\Dev\KCL-signing\manifest-signing.pem` (moved there
  2 Dec 2026), with a copy in the password manager. The tools find it through the user environment variable
  `KOALACUT_SIGNING_KEY` (Start → *Edit environment variables for your account*). Without it they look in
  `%USERPROFILE%\.koalacut\manifest-signing.pem`.

## Releasing a KoalaCut version (update feed)

1. Put the release zip on GitHub Releases and note its link, size (bytes) and SHA-256
   (PowerShell: `Get-FileHash <zip> -Algorithm SHA256`, then lower-case it).
2. Edit `updates.json`:
   ```json
   { "version": "0.9.2", "url": "https://github.com/…/KoalaCut-0.9.2-win-x64.zip", "size": 160000000,
     "sha256": "<64 lower-case hex>", "notes": "One line about what's new.",
     "page": "https://khalmcoastlabs.com/koalacut/updates" }
   ```
   `url`, `size` and `sha256` go together: KoalaCut only offers the download when all three are there and
   the signature checks out, and it checks the zip against `sha256` before saying it's ready.
3. Double-click `Sign-Release.bat`. Commit `updates.json` and `updates.json.sig` together, and push.
4. Copy the same two files to the website's `koalacut/` folder.

## Licences

The tools and docs here: MIT © 2026 Khalm Coast Labs. The engines keep their own licences
(YuNet: MIT; ONNX Runtime: MIT; MediaPipe: Apache-2.0) and are downloaded from their publishers.
