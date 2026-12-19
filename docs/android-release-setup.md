# Breakwing Android updates

Breakwing retains the 3D app ID `com.zukito.spaceimpactdefender3d` and release certificate. The installer filename is independent of both. Preserve the existing vault tag, archive and keystore names. The signed workflow will stop if the vault is unavailable.

## Why v19 and earlier cannot update normally

Before v20, the workflow generated a **fresh temporary signing key for every build**, then discarded it. Android correctly rejects in-place installation when signing certificates differ. Those private keys were not retained, so their certificates cannot be reproduced. **An installed v19 or earlier needs one final uninstall before installing the first persistent-key build.** Back up or sync local game saves first.

Once a persistent-key APK is installed, higher-version-code APKs signed with this same key should install **without uninstalling or losing local saves**.

## How permanent signing works

1. The signed workflow checks that the original signing vault is still a draft and restores its keystore.
2. The APK must pass `apksigner verify`. Its signing certificate must match both the restored keystore and the public SHA-256 fingerprint recorded for Android release 266.
3. Publishing a build preserves previously released APKs and tags. The signing vault has a separate tag.

To regenerate the launcher resources from `public/pwa-512x512.png`, run `bash scripts/build-launcher-icons.sh` with ImageMagick 7 and commit the outputs. The Android job checks their dimensions after Capacitor sync.

Workflow: `.github/workflows/android-release.yml`

## CRITICAL security and recovery guidance

The draft vault contains **the private signing key and passwords**, protected by GitHub draft-release access controls: repository collaborators with write access can read it. It must **never be published, shared, or deleted**. This is a convenient persistence fallback, but it is **not equivalent to GitHub Actions Secrets or an HSM**. Protect repository write access and back up the vault securely when possible. Later migration to dedicated secrets must use the **same existing certificate**, not generate a new one.

If the vault is missing or made public after APKs have shipped, stop releasing, investigate, and recover/secure the key. Do not silently rotate signing credentials. The Actions workflow now prevents simultaneous signing-vault initialization from concurrent pushes.

## itch.io Android delivery

The 3D workflow downloads the same verified, permanently signed APK from the release for the current
run and publishes it to the [itch.io game page](https://zukiaoki.itch.io/spaceimpactdefender).
Configure the repository Actions secret `BUTLER_API_KEY` with a key for the game
owner, in **this 3D repository**. The job uses the `android` channel by default. If the game already has a
Butler-managed Android channel under another name, set the repository Actions
variable `ITCH_ANDROID_CHANNEL` to that channel. The job uploads one file with a
stable name and stamps it with the Android release version. The existing `android` channel is replaced with `Breakwing-release.apk`;
the original 2D application ID and signing identity remain separate. Disable the
old repository’s itch.io publishing job so later 2D builds cannot overwrite this channel.

## Performance diagnostics

Breakwing presents at the display's native requestAnimationFrame cadence, without an application FPS cap, automatic 30 FPS fallback, or automatic resolution reduction. Generated combat atlases and warm sprite reserves move common projectile/effect work into shared GPU batches. Quality follows the player's explicit graphics setting. Actual FPS still depends on device and display capability.

In Air Raid, open **Pause → Settings → Show FPS and performance timings (Air Raid)**. The overlay reports actual displayed FPS, average simulation CPU time, average render CPU time, the maximum frame interval over a one-second window, and p50/p95/p99 callback intervals over the latest 256 samples. These help distinguish logic/CPU costs from drawing/GPU/thermal limits; the build process cannot measure physical-device FPS.

## Links

- [Latest Android releases](https://github.com/zukito1411/Space-Impact-Defenders-3D-/releases)
- [Build and signature verification](https://github.com/zukito1411/Space-Impact-Defenders-3D-/actions/workflows/android-release.yml)

## Android asset downloads

On a fresh install, the Android startup screen asks players to download the
required game files before opening the command deck. It shows the download size
and progress, and lets players retry an interrupted download. After the files
are installed, the app opens directly on later launches. When an update needs
additional media, Android reuses the files it has and fetches only missing packs.

The signed release workflow uploads the content-addressed ZIPs to
the versioned asset release named by the APK's manifest before making the APK
available. Current builds use `android-3d-assets-v2`. Earlier APKs still use
`android-3d-assets-v1`, so keep both releases and their existing packs. The
cache is keyed by file hash and survives the release change. Regular APK
retention applies only to `android-3d-vN` releases.
