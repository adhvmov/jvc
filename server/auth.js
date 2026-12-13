const jwt = require('jsonwebtoken')

function signToken(payload) {
  const secret = process.env.JWT_SECRET
  if (!secret) throw new Error('JWT_SECRET is required')
  return jwt.sign(payload, secret, { expiresIn: '7d' })
}

function verifyToken(token) {
  const secret = process.env.JWT_SECRET
  if (!secret) throw new Error('JWT_SECRET is required')
  return jwt.verify(token, secret)
}

function requireAuth(req, res, next) {
  const header = req.headers.authorization || ''
  const [type, token] = header.split(' ')
  if (type !== 'Bearer' || !token) {
    return res.status(401).json({ error: 'Unauthorized' })
  }
  try {
    req.user = verifyToken(token)
    return next()
  } catch (e) {
    return res.status(401).json({ error: 'Unauthorized' })
  }
}

module.exports = { signToken, requireAuth }


