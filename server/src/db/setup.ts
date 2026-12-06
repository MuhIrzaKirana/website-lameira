import { database } from './database.js'
import { dbBootstrap } from './bootstrap.js'

const shouldReset = process.argv.includes('--reset')

async function main() {
  console.log(`[db] driver: ${database.mode}`)
  if (shouldReset) {
    await dbBootstrap.reset()
    console.log('[db] schema recreated and seeded')
    return
  }
  const seeded = await dbBootstrap.ensure()
  console.log(seeded ? '[db] schema created and seeded' : '[db] schema up to date (already seeded)')
}

main()
  .catch((error) => {
    console.error('[db] setup failed', error)
    process.exitCode = 1
  })
  .finally(() => database.close())
