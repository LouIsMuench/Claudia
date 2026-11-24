// Builds the Android APK in Docker: the PC needs only Docker Desktop (no JDK, no Android Studio).
// Signed release APK if a keystore is set up (see docs/apk-bauen.md), otherwise a debug APK that must never go to the user.
// Node instead of a shell script so it runs on Windows without path rewriting.
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { copyFileSync, existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join, resolve } from 'node:path'

// compileSdk of Capacitor 8 is 36 (android/variables.gradle); the image brings JDK 21 and the SDK.
const IMAGE = 'ghcr.io/cirruslabs/android-sdk:36'
const root = resolve(import.meta.dirname, '..')
const signingDir = process.env.CLAUDIA_SIGNING_DIR ?? join(homedir(), '.claudia-signing')
const signed = existsSync(join(signingDir, 'signing.properties'))

const run = (cmd, args, opts = {}) => execFileSync(cmd, args, { cwd: root, stdio: 'inherit', shell: process.platform === 'win32' && cmd === 'npx', ...opts })
const out = (cmd, args) => execFileSync(cmd, args, { cwd: root, encoding: 'utf8' }).trim()

try {
  out('docker', ['info', '--format', '{{.ServerVersion}}'])
} catch {
  console.error('Docker läuft nicht. Starte Docker Desktop und versuch es noch mal.')
  process.exit(1)
}

// Without a rising versionCode Android refuses to install an update over the old version.
const versionCode = out('git', ['rev-list', '--count', 'HEAD'])
const versionName = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).version

run('npm', ['run', 'build:native'], { shell: process.platform === 'win32' })
run('npx', ['cap', 'sync', 'android'])

// services.gradle.org is very slow from inside Docker Desktop (measured 60–150 KB/s vs 3 MB/s on the host):
// fetch the Gradle distribution on the host once and drop it where the wrapper looks (md5 of the URL in base 36).
const distUrl = readFileSync(join(root, 'android/gradle/wrapper/gradle-wrapper.properties'), 'utf8')
  .match(/^distributionUrl=(.+)$/m)[1].trim().replaceAll('\\:', ':')
const distName = distUrl.split('/').pop()
const distCache = join(homedir(), '.claudia-gradle-dist')
if (!existsSync(join(distCache, distName))) {
  console.log(`Lade ${distName} …`)
  const res = await fetch(distUrl)
  if (!res.ok) throw new Error(`Download fehlgeschlagen: ${res.status} ${distUrl}`)
  mkdirSync(distCache, { recursive: true })
  writeFileSync(join(distCache, `${distName}.part`), Buffer.from(await res.arrayBuffer()))
  renameSync(join(distCache, `${distName}.part`), join(distCache, distName))
}
const wrapperDir = `/root/.gradle/wrapper/dists/${distName.replace(/\.zip$/, '')}/${BigInt('0x' + createHash('md5').update(distUrl).digest('hex')).toString(36)}`
const seed = `mkdir -p ${wrapperDir} && ([ -f ${wrapperDir}/${distName} ] || cp /gradle-dist/${distName} ${wrapperDir}/)`

const gradleArgs = [signed ? 'assembleRelease' : 'assembleDebug', `-PclaudiaVersionCode=${versionCode}`, `-PclaudiaVersionName=${versionName}`]
if (signed) gradleArgs.push('-PclaudiaSigning=/signing/signing.properties')
run('docker', [
  'run', '--rm',
  '-v', `${root}:/app`,
  '-v', 'claudia-gradle:/root/.gradle',
  '-v', `${distCache}:/gradle-dist:ro`,
  ...(signed ? ['-v', `${signingDir}:/signing:ro`] : []),
  '-w', '/app/android',
  IMAGE,
  'sh', '-c', `${seed} && sh gradlew --no-daemon ${gradleArgs.join(' ')}`,
])

const type = signed ? 'release' : 'debug'
const built = join(root, 'android', 'app', 'build', 'outputs', 'apk', type, `app-${type}.apk`)
mkdirSync(join(root, 'apk'), { recursive: true })
const name = signed
  ? `claudia-${versionName}-${versionCode}.apk`
  : `claudia-${versionName}-${versionCode}-DEBUG-NICHT-AN-DIE-NUTZERIN.apk`
copyFileSync(built, join(root, 'apk', name))
console.log(`\nFertig: apk/${name}`)
if (!signed)
  console.warn(
    `\nWARNUNG: kein Keystore in ${signingDir} – das ist eine DEBUG-APK mit anderem Schlüssel.\n` +
      'Ein späterer Wechsel auf die signierte App geht nur über Deinstallieren, dabei sind alle Daten weg.',
  )
