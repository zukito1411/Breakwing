"""Guard against 3D Android releases overwriting the original 2D installation."""

import re
from pathlib import Path
from struct import unpack

ROOT = Path(__file__).resolve().parent.parent
APP_ID = "com.zukito.spaceimpactdefender3d.nightly"
APP_NAME = "Breakwing-Nightly"
MEDIA_URL = "https://github.com/zukito1411/Breakwing/releases/download/android-nightly-assets-v1/"

def source(name: str) -> str:
    return (ROOT / name).read_text(encoding="utf-8")

capacitor = source("capacitor.config.ts")
gradle = source("android/app/build.gradle")
labels = source("android/app/src/main/res/values/strings.xml")
native_assets = source("android/app/src/main/java/com/zukito/spaceimpactdefender/GameAssetStore.java")
packager = source("scripts/package-android-assets.py")
workflow = source(".github/workflows/android-release.yml")
verify = source(".github/workflows/verify.yml")

assert f"appId: '{APP_ID}'" in capacitor
assert f"appName: '{APP_NAME}'" in capacitor
assert f'applicationId "{APP_ID}"' in gradle
assert "Breakwing-Nightly-${variant.name}.apk" in gradle
assert f'<string name="app_name">{APP_NAME}</string>' in labels
assert f'<string name="package_name">{APP_ID}</string>' in labels
assert f'<string name="custom_url_scheme">{APP_ID}</string>' in labels
assert f'<string name="title_activity_main">{APP_NAME}</string>' in labels
assert 'VAULT_TAG="space-impact-3d-private-signing-vault-v1"' in workflow
assert 'VAULT_ASSET="SpaceImpactDefenders3D-private-signing-vault-v1.tar.gz"' in workflow
assert 'INSTALLED_CERT="9189cd4fe6076d0aea65dc8077f3f323c72d1c93ead256bb5d10a7255f3fbd41"' in workflow
assert '"$ACTUAL_CERT" != "$INSTALLED_CERT"' in workflow
assert 'keytool -genkeypair' not in workflow
for density, side in [('mdpi', 48), ('hdpi', 72), ('xhdpi', 96), ('xxhdpi', 144), ('xxxhdpi', 192)]:
    for suffix, size in [('', side), ('_round', side), ('_foreground', side * 9 // 4)]:
        icon = ROOT / f'android/app/src/main/res/mipmap-{density}/ic_launcher{suffix}.png'
        header = icon.read_bytes()[:24]
        assert header.startswith(b'\x89PNG') and unpack('>II', header[16:24]) == (size, size), icon
# The publisher may add a new version and missing media, never prune history.
release_actions = set(re.findall(r'\bgh release ([a-z-]+)', workflow))
assert release_actions <= {"create", "download", "list", "upload", "view"}, release_actions
assert "--clobber" not in workflow
assert "--cleanup-tag" not in workflow
assert MEDIA_URL in native_assets
assert "Breakwing/releases/download/{RELEASE}/" in packager
assert 'RELEASE = "android-nightly-assets-v1"' in packager
assert '"game-assets-v1"' in native_assets  # Keep installed, hash-addressed media across release tags.
assert "Breakwing-Nightly-release.apk" in workflow
assert "Breakwing-Nightly-release.apk" in verify
assert 'TAG="android-nightly-v${GITHUB_RUN_NUMBER}"' in workflow
assert "com.zukito.spaceimpactdefender3d.nightly" in workflow
assert "publish-itch-android:" not in workflow and "BUTLER_API_KEY" not in workflow
assert "--prerelease --latest=false" in workflow
assert "github.ref == 'refs/heads/nightly'" in workflow
assert "Breakwing-Nightly-v${GITHUB_RUN_NUMBER}-release.apk" in workflow
assert "android-nightly-assets-v" in workflow
print("Verified Nightly package, label, signing guard and isolated prerelease channel")
