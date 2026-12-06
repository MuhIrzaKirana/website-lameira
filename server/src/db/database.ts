import fs from 'node:fs'
import pg from 'pg'
import { storeConfig } from '../config/storeConfig.js'

/**
 * Database gateway. Uses a real PostgreSQL server when DATABASE_URL is set,
 * otherwise falls back to an embedded PostgreSQL (PGlite) stored on disk so the
 * project runs out-of-the-box on a laptop without a Postgres installation.
 */
export const database = new class Database {
  private driver: Driver | null = null
  private connecting: Promise<Driver> | null = null

  get mode() {
    return storeConfig.database.url ? 'postgres' : 'pglite'
  }

  async query<T = Row>(sql: string, params: unknown[] = []): Promise<T[]> {
    const driver = await this.connect()
    return driver.query<T>(sql, params)
  }

  async one<T = Row>(sql: string, params: unknown[] = []): Promise<T | null> {
    const rows = await this.query<T>(sql, params)
    return rows[0] ?? null
  }

  async exec(sql: string): Promise<void> {
    const driver = await this.connect()
    await driver.exec(sql)
  }

  async transaction<T>(work: (tx: TxClient) => Promise<T>): Promise<T> {
    const driver = await this.connect()
    return driver.transaction(work)
  }

  async close() {
    if (!this.driver) return
    await this.driver.close()
    this.driver = null
    this.connecting = null
  }

  private connect(): Promise<Driver> {
    if (this.driver) return Promise.resolve(this.driver)
    if (!this.connecting) {
      this.connecting = (storeConfig.database.url ? createPgDriver() : createPgliteDriver()).then((driver) => {
        this.driver = driver
        return driver
      })
    }
    return this.connecting
  }
}()

async function createPgDriver(): Promise<Driver> {
  // Return NUMERIC & BIGINT as JS numbers (money values stay well inside safe range)
  pg.types.setTypeParser(1700, (value) => Number(value))
  pg.types.setTypeParser(20, (value) => Number(value))
  const pool = new pg.Pool({ connectionString: storeConfig.database.url, max: 10 })

  return {
    async query<T>(sql: string, params: unknown[]) {
      const result = await pool.query(sql, params)
      return result.rows as T[]
    },
    async exec(sql: string) {
      await pool.query(sql)
    },
    async transaction<T>(work: (tx: TxClient) => Promise<T>) {
      const client = await pool.connect()
      const tx: TxClient = {
        async query<R>(sql: string, params: unknown[] = []) {
          const result = await client.query(sql, params)
          return result.rows as R[]
        },
      }
      try {
        await client.query('BEGIN')
        const value = await work(tx)
        await client.query('COMMIT')
        return value
      } catch (error) {
        await client.query('ROLLBACK')
        throw error
      } finally {
        client.release()
      }
    },
    async close() {
      await pool.end()
    },
  }
}

async function createPgliteDriver(): Promise<Driver> {
  const { PGlite, types } = await import('@electric-sql/pglite')
  fs.mkdirSync(storeConfig.database.embeddedDataDir, { recursive: true })
  fs.rmSync(`${storeConfig.database.embeddedDataDir}/postmaster.pid`, { force: true })
  const db = await PGlite.create(storeConfig.database.embeddedDataDir, {
    parsers: {
      [types.NUMERIC]: (value: string) => Number(value),
      [types.INT8]: (value: string) => Number(value),
    },
  })
  let queue: Promise<unknown> = Promise.resolve()

  // PGlite is a single connection: serialise transactions so concurrent requests never interleave
  const serialise = <T>(work: () => Promise<T>): Promise<T> => {
    const next = queue.then(work, work)
    queue = next.catch(() => undefined)
    return next
  }

  return {
    query<T>(sql: string, params: unknown[]) {
      return serialise(async () => (await db.query<T>(sql, params)).rows)
    },
    exec(sql: string) {
      return serialise(async () => {
        await db.exec(sql)
      })
    },
    transaction<T>(work: (tx: TxClient) => Promise<T>) {
      return serialise(() =>
        db.transaction(async (inner) => {
          const tx: TxClient = {
            async query<R>(sql: string, params: unknown[] = []) {
              return (await inner.query<R>(sql, params)).rows
            },
          }
          return work(tx)
        }),
      )
    },
    async close() {
      await db.close()
    },
  }
}

type Row = Record<string, unknown>

export interface TxClient {
  query<T = Row>(sql: string, params?: unknown[]): Promise<T[]>
}

interface Driver {
  query<T>(sql: string, params: unknown[]): Promise<T[]>
  exec(sql: string): Promise<void>
  transaction<T>(work: (tx: TxClient) => Promise<T>): Promise<T>
  close(): Promise<void>
}
