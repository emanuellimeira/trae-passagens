const passport = require('passport')
const GoogleStrategy = require('passport-google-oauth20').Strategy
const FacebookStrategy = require('passport-facebook').Strategy
const MicrosoftStrategy = require('passport-microsoft').Strategy
const AppleStrategy = require('passport-apple')
const { getDatabase } = require('../database/init')
const { updateUserAvatar } = require('../utils/gravatar')
const jwt = require('jsonwebtoken')

// Configuração do Google OAuth
if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
  passport.use(new GoogleStrategy({
    clientID: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    callbackURL: '/auth/google/callback'
  },
  async (accessToken, refreshToken, profile, done) => {
    try {
      console.log('🔍 Iniciando autenticação Google para:', profile.emails[0]?.value)
      const db = getDatabase()
      
      if (!db) {
        console.error('❌ Erro: Conexão com banco de dados não disponível')
        return done(new Error('Erro de conexão com banco de dados'), null)
      }
      
      // Verificar se usuário já existe
      try {
        const existingUser = await new Promise((resolve, reject) => {
          db.get('SELECT * FROM users WHERE google_id = ? OR email = ?', [profile.id, profile.emails[0].value], (err, row) => {
            if (err) reject(err)
            else resolve(row)
          })
        })
        
        console.log('🔍 Resultado da consulta:', existingUser)
        console.log('🔍 Tipo do resultado:', typeof existingUser, existingUser?.constructor?.name)
         
         if (existingUser && existingUser.id) {
          console.log('👤 Usuário existente encontrado:', existingUser.email, 'ID:', existingUser.id)
          // Atualizar informações se necessário
          if (!existingUser.google_id) {
            await new Promise((resolve, reject) => {
              db.run('UPDATE users SET google_id = ? WHERE id = ?', [profile.id, existingUser.id], (err) => {
                if (err) reject(err)
                else resolve()
              })
            })
            console.log('🔄 Google ID atualizado para usuário existente')
            existingUser.google_id = profile.id
          }
          console.log('✅ Retornando usuário existente:', existingUser.id)
          return done(null, updateUserAvatar(existingUser))
        }
      } catch (sqlError) {
        console.error('❌ Erro SQL na consulta de usuário:', sqlError)
        return done(new Error('Erro na consulta do banco de dados'), null)
      }
      
      // Criar novo usuário
      console.log('🆕 Criando novo usuário Google')
      const newUser = {
        google_id: profile.id,
        email: profile.emails[0].value,
        name: profile.displayName,
        avatar: profile.photos[0]?.value,
        provider: 'google',
        verified: true,
        created_at: new Date().toISOString()
      }
      
      // Atualizar avatar com Gravatar
      updateUserAvatar(newUser)
      
      console.log('📝 Dados do novo usuário:', {
        google_id: newUser.google_id,
        email: newUser.email,
        name: newUser.name
      })
      
      const result = await new Promise((resolve, reject) => {
        db.run(`
          INSERT INTO users (google_id, email, name, avatar, provider, verified, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?)
        `, [
          newUser.google_id,
          newUser.email,
          newUser.name,
          newUser.avatar,
          newUser.provider,
          newUser.verified,
          newUser.created_at
        ], function(err) {
          if (err) reject(err)
          else resolve({ lastID: this.lastID })
        })
      })
      
      console.log('🔍 Resultado do INSERT:', result)
      console.log('🔍 lastID:', result.lastID, typeof result.lastID)
      
      newUser.id = Number(result.lastID)
      console.log('✅ Novo usuário criado via Google:', newUser.email, 'ID:', newUser.id)
      
      // Verificar se o usuário foi criado corretamente
      if (!newUser.id || typeof newUser.id !== 'number') {
        console.error('❌ Erro: ID do usuário inválido:', newUser.id)
        return done(new Error('Falha ao criar usuário'), null)
      }
      
      return done(null, updateUserAvatar(newUser))
    } catch (error) {
      console.error('❌ Erro na autenticação Google:', error)
      
      // Se for erro de UNIQUE constraint, o usuário já existe
      if (error.code === 'SQLITE_CONSTRAINT' && error.message.includes('UNIQUE constraint failed')) {
        console.log('🔍 Usuário já existe, buscando pelo email...')
        try {
           const existingUserByEmail = await new Promise((resolve, reject) => {
             db.get('SELECT * FROM users WHERE email = ?', [profile.emails[0].value], (err, row) => {
               if (err) reject(err)
               else resolve(row)
             })
           })
           if (existingUserByEmail) {
             // Atualizar o google_id se não existir
             if (!existingUserByEmail.google_id) {
               await new Promise((resolve, reject) => {
                 db.run('UPDATE users SET google_id = ? WHERE id = ?', [profile.id, existingUserByEmail.id], (err) => {
                   if (err) reject(err)
                   else resolve()
                 })
               })
               existingUserByEmail.google_id = profile.id
             }
             console.log('✅ Usuário existente encontrado e atualizado:', existingUserByEmail.email)
              return done(null, updateUserAvatar(existingUserByEmail))
           }
         } catch (searchError) {
           console.error('❌ Erro ao buscar usuário existente:', searchError)
         }
      }
      
      return done(error, null)
    }
  }))
}

// Configuração do Microsoft OAuth
if (process.env.MICROSOFT_CLIENT_ID && process.env.MICROSOFT_CLIENT_SECRET) {
  passport.use(new MicrosoftStrategy({
    clientID: process.env.MICROSOFT_CLIENT_ID,
    clientSecret: process.env.MICROSOFT_CLIENT_SECRET,
    callbackURL: '/auth/microsoft/callback',
    scope: ['user.read']
  },
  async (accessToken, refreshToken, profile, done) => {
    try {
      const db = getDatabase()
      
      // Verificar se usuário já existe
      const existingUser = db.prepare('SELECT * FROM users WHERE microsoft_id = ? OR email = ?')
        .get(profile.id, profile.emails[0].value)
      
      if (existingUser) {
        // Atualizar informações se necessário
        if (!existingUser.microsoft_id) {
          db.prepare('UPDATE users SET microsoft_id = ? WHERE id = ?')
            .run(profile.id, existingUser.id)
        }
        return done(null, existingUser)
      }
      
      // Criar novo usuário
      const newUser = {
        microsoft_id: profile.id,
        email: profile.emails[0].value,
        name: profile.displayName,
        avatar: profile.photos[0]?.value,
        provider: 'microsoft',
        verified: true,
        created_at: new Date().toISOString()
      }
      
      const result = db.prepare(`
        INSERT INTO users (microsoft_id, email, name, avatar, provider, verified, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(
        newUser.microsoft_id,
        newUser.email,
        newUser.name,
        newUser.avatar,
        newUser.provider,
        newUser.verified,
        newUser.created_at
      )
      
      newUser.id = Number(result.lastInsertRowid)
      console.log('✅ Novo usuário criado via Microsoft:', newUser.email)
      
      return done(null, newUser)
    } catch (error) {
      console.error('❌ Erro na autenticação Microsoft:', error)
      return done(error, null)
    }
  }))
}

// Configuração do Facebook OAuth
if (process.env.FACEBOOK_APP_ID && process.env.FACEBOOK_APP_SECRET) {
  passport.use(new FacebookStrategy({
    clientID: process.env.FACEBOOK_APP_ID,
    clientSecret: process.env.FACEBOOK_APP_SECRET,
    callbackURL: '/auth/facebook/callback',
    profileFields: ['id', 'emails', 'name', 'picture.type(large)']
  },
  async (accessToken, refreshToken, profile, done) => {
    try {
      const db = getDatabase()
      
      // Verificar se usuário já existe
      const existingUser = db.prepare('SELECT * FROM users WHERE facebook_id = ? OR email = ?')
        .get(profile.id, profile.emails?.[0]?.value)
      
      if (existingUser) {
        // Atualizar informações se necessário
        if (!existingUser.facebook_id) {
          db.prepare('UPDATE users SET facebook_id = ? WHERE id = ?')
            .run(profile.id, existingUser.id)
        }
        return done(null, existingUser)
      }
      
      // Criar novo usuário
      const newUser = {
        facebook_id: profile.id,
        email: profile.emails?.[0]?.value || `${profile.id}@facebook.com`,
        name: `${profile.name.givenName} ${profile.name.familyName}`,
        avatar: profile.photos[0]?.value,
        provider: 'facebook',
        verified: true,
        created_at: new Date().toISOString()
      }
      
      const result = db.prepare(`
        INSERT INTO users (facebook_id, email, name, avatar, provider, verified, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(
        newUser.facebook_id,
        newUser.email,
        newUser.name,
        newUser.avatar,
        newUser.provider,
        newUser.verified,
        newUser.created_at
      )
      
      newUser.id = Number(result.lastInsertRowid)
      console.log('✅ Novo usuário criado via Facebook:', newUser.email)
      
      return done(null, newUser)
    } catch (error) {
      console.error('❌ Erro na autenticação Facebook:', error)
      return done(error, null)
    }
  }))
}

// Configuração do Apple OAuth
if (process.env.APPLE_CLIENT_ID && process.env.APPLE_TEAM_ID && process.env.APPLE_KEY_ID) {
  passport.use(new AppleStrategy({
    clientID: process.env.APPLE_CLIENT_ID,
    teamID: process.env.APPLE_TEAM_ID,
    keyID: process.env.APPLE_KEY_ID,
    privateKeyLocation: process.env.APPLE_PRIVATE_KEY_PATH || './config/apple-key.p8',
    callbackURL: '/auth/apple/callback',
    scope: ['name', 'email']
  },
  async (accessToken, refreshToken, idToken, profile, done) => {
    try {
      const db = getDatabase()
      
      // Apple retorna dados diferentes
      const appleId = profile.id || idToken.sub
      const email = profile.email || idToken.email
      const name = profile.name ? `${profile.name.firstName} ${profile.name.lastName}` : email.split('@')[0]
      
      // Verificar se usuário já existe
      const existingUser = db.prepare('SELECT * FROM users WHERE apple_id = ? OR email = ?')
        .get(appleId, email)
      
      if (existingUser) {
        // Atualizar informações se necessário
        if (!existingUser.apple_id) {
          db.prepare('UPDATE users SET apple_id = ? WHERE id = ?')
            .run(appleId, existingUser.id)
        }
        return done(null, existingUser)
      }
      
      // Criar novo usuário
      const newUser = {
        apple_id: appleId,
        email: email,
        name: name,
        provider: 'apple',
        verified: true,
        created_at: new Date().toISOString()
      }
      
      const result = db.prepare(`
        INSERT INTO users (apple_id, email, name, provider, verified, created_at)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(
        newUser.apple_id,
        newUser.email,
        newUser.name,
        newUser.provider,
        newUser.verified,
        newUser.created_at
      )
      
      newUser.id = Number(result.lastInsertRowid)
      console.log('✅ Novo usuário criado via Apple:', newUser.email)
      
      return done(null, newUser)
    } catch (error) {
      console.error('❌ Erro na autenticação Apple:', error)
      return done(error, null)
    }
  }))
}

// Serialização do usuário para sessão
passport.serializeUser((user, done) => {
  if (!user || !user.id) {
    console.error('❌ Erro: Tentativa de serializar usuário inválido:', user)
    return done(new Error('Usuário inválido para serialização'), null)
  }
  console.log('🔄 Serializando usuário:', user.id, typeof user.id)
  done(null, Number(user.id))
})

// Deserialização do usuário da sessão
passport.deserializeUser((id, done) => {
  try {
    const db = getDatabase()
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(id)
    done(null, user)
  } catch (error) {
    done(error, null)
  }
})

// Função para gerar JWT
function generateJWT(user) {
  const payload = {
    id: user.id,
    email: user.email,
    name: user.name,
    provider: user.provider
  }
  
  return jwt.sign(payload, process.env.JWT_SECRET || 'trae-passagens-secret', {
    expiresIn: '7d'
  })
}

// Middleware para verificar JWT
function verifyJWT(req, res, next) {
  const token = req.headers.authorization?.replace('Bearer ', '') || req.query.token
  
  if (!token) {
    return res.status(401).json({ error: 'Token de acesso requerido' })
  }
  
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'trae-passagens-secret')
    req.user = decoded
    next()
  } catch (error) {
    return res.status(401).json({ error: 'Token inválido' })
  }
}

module.exports = {
  passport,
  generateJWT,
  verifyJWT
}