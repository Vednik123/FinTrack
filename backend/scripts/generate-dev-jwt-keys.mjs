import { generateKeyPairSync } from 'node:crypto'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const scriptDirectory = dirname(fileURLToPath(import.meta.url))
const outputDirectory = resolve(scriptDirectory, '..', '.local')
const privateKeyPath = resolve(outputDirectory, 'jwt-private.pem')
const publicKeyPath = resolve(outputDirectory, 'jwt-public.pem')

mkdirSync(outputDirectory, { recursive: true })

if (!existsSync(privateKeyPath) && !existsSync(publicKeyPath)) {
  const { privateKey, publicKey } = generateKeyPairSync('rsa', {
    modulusLength: 2048,
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
    publicKeyEncoding: { type: 'spki', format: 'pem' },
  })
  writeFileSync(privateKeyPath, privateKey, { mode: 0o600 })
  writeFileSync(publicKeyPath, publicKey)
} else if (!existsSync(privateKeyPath) || !existsSync(publicKeyPath)) {
  throw new Error('Only one local JWT key exists; remove the incomplete pair and run this script again.')
}

process.stdout.write(JSON.stringify({
  publicKeyLocation: pathToFileURL(publicKeyPath).href,
  privateKeyLocation: pathToFileURL(privateKeyPath).href,
}))
