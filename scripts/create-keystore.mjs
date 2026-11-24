// One-time: creates the release keystore outside the repo (default ~/.claudia-signing), with a random password.
// keytool runs in the same Docker image as the build, so no JDK is needed on the PC. Never overwrites an existing keystore.
import { execFileSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'

const IMAGE = 'ghcr.io/cirruslabs/android-sdk:36'
const dir = process.env.CLAUDIA_SIGNING_DIR ?? join(homedir(), '.claudia-signing')
const jks = join(dir, 'claudia-release.jks')

if (existsSync(jks)) {
  console.error(`Es gibt schon einen Keystore: ${jks}\nNicht überschreiben – mit einem neuen Schlüssel lassen sich keine Updates mehr installieren.`)
  process.exit(1)
}
mkdirSync(dir, { recursive: true })

// PKCS12 uses one password for store and key.
const password = randomBytes(24).toString('base64url')
execFileSync(
  'docker',
  [
    'run', '--rm', '-e', 'CLAUDIA_KS_PASS', '-v', `${dir}:/signing`, IMAGE,
    'keytool', '-genkeypair', '-keystore', '/signing/claudia-release.jks', '-storetype', 'PKCS12',
    '-alias', 'claudia', '-keyalg', 'RSA', '-keysize', '4096', '-validity', '36500',
    '-dname', 'CN=Claudia', '-storepass:env', 'CLAUDIA_KS_PASS', '-keypass:env', 'CLAUDIA_KS_PASS',
  ],
  { stdio: 'inherit', env: { ...process.env, CLAUDIA_KS_PASS: password } },
)
// paths as the build container sees them (mounted read-only at /signing)
writeFileSync(
  join(dir, 'signing.properties'),
  `storeFile=/signing/claudia-release.jks\nstorePassword=${password}\nkeyAlias=claudia\nkeyPassword=${password}\n`,
)
console.log(`Keystore angelegt in ${dir}\nJETZT SICHERN: den ganzen Ordner (Keystore + signing.properties) – siehe docs/apk-bauen.md.`)
