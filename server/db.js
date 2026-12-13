const { Pool } = require('pg')

let pool
const queryQueue = []
let isProcessingQueue = false

// Query queue to serialize queries and prevent connection pool exhaustion
async function processQueryQueue() {
  if (isProcessingQueue || queryQueue.length === 0) return
  
  isProcessingQueue = true
  
  while (queryQueue.length > 0) {
    const { text, params, resolve, reject } = queryQueue.shift()
    
    try {
      const result = await executeQueryWithClient(text, params)
      resolve(result)
      // Small delay between queries to ensure connections are properly released
      if (queryQueue.length > 0) {
        await new Promise(resolve => setTimeout(resolve, 100))
      }
    } catch (error) {
      reject(error)
    }
  }
  
  isProcessingQueue = false
}

// Execute query with explicit client management
async function executeQueryWithClient(text, params) {
  const p = getPool()
  let client
  
  try {
    // Acquire client with timeout
    client = await Promise.race([
      p.connect(),
      new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Connection timeout after 8 seconds')), 8000)
      )
    ])
  } catch (error) {
    // If connection acquisition fails, wait and retry once
    if (error.message.includes('timeout') || error.message.includes('MaxClients')) {
      await new Promise(resolve => setTimeout(resolve, 300))
      try {
        client = await p.connect()
      } catch (retryError) {
        throw new Error(`Failed to acquire database connection: ${retryError.message}`)
      }
    } else {
      throw error
    }
  }
  
  try {
    const result = await client.query(text, params)
    return result
  } finally {
    // Always release client back to pool
    if (client) {
      client.release()
    }
  }
}

function getPool() {
  if (pool) return pool
  const connectionString = process.env.DATABASE_URL
  if (!connectionString) {
    throw new Error('DATABASE_URL is required')
  }
  
  // Only use SSL for cloud databases (Supabase, etc.)
  const isLocalDb = /localhost|127\.0\.0\.1/i.test(connectionString)
  const needsSsl =
    !isLocalDb && (/supabase\.com/i.test(connectionString) || /sslmode=require/i.test(connectionString))

  // Local database can use more connections
  const maxConnections = isLocalDb ? 10 : 2

  pool = new Pool({
    connectionString,
    ssl: needsSsl ? { rejectUnauthorized: false } : false,
    max: parseInt(process.env.DB_POOL_MAX || String(maxConnections), 10),
    min: 0,
    idleTimeoutMillis: isLocalDb ? 30000 : 3000, // Local can keep connections longer
    connectionTimeoutMillis: 8000,
    allowExitOnIdle: true,
  })

  // Handle pool errors gracefully - don't crash on errors
  pool.on('error', (err, client) => {
    console.error('[db] Pool error (recovering):', err.message)
    // Try to release the client if it's still connected
    if (client && !client._ended) {
      client.release(true) // Force release
    }
  })

  return pool
}

async function query(text, params) {
  // Queue all queries to serialize database access
  return new Promise((resolve, reject) => {
    queryQueue.push({ text, params, resolve, reject })
    
    // Start processing queue if not already processing
    if (!isProcessingQueue) {
      processQueryQueue().catch(err => {
        console.error('[db] Queue processing error:', err.message)
        // Reject the first queued item if queue processing fails
        const queued = queryQueue.shift()
        if (queued) queued.reject(err)
        isProcessingQueue = false
      })
    }
  })
}

// Graceful shutdown function
async function closePool() {
  // Wait for queue to empty
  while (queryQueue.length > 0 || isProcessingQueue) {
    await new Promise(resolve => setTimeout(resolve, 100))
  }
  
  if (pool) {
    await pool.end()
    pool = null
    console.log('[db] Connection pool closed')
  }
}

// Handle process termination
process.on('SIGINT', async () => {
  console.log('\n[db] Shutting down database connections...')
  await closePool()
  process.exit(0)
})

process.on('SIGTERM', async () => {
  console.log('\n[db] Shutting down database connections...')
  await closePool()
  process.exit(0)
})

module.exports = { getPool, query, closePool }
