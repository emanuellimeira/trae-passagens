const express = require('express')
const { passport, generateJWT, verifyJWT } = require('../config/passport')
const { getDatabase } = require('../database/init')
const bcrypt = require('bcryptjs')
const router = express.Router()

// Middleware para verificar autenticação
const requireAuth = verifyJWT

// ==================== ROTAS DE AUTENTICAÇÃO SOCIAL ====================

// Google OAuth
router.get('/google',
  passport.authenticate('google', { scope: ['profile', 'email'] })
)

router.get('/google/callback',
  passport.authenticate('google', { failureRedirect: '/login?error=google_auth_failed' }),
  (req, res) => {
    try {
      if (!req.user) {
        console.error('❌ Usuário não encontrado após autenticação Google')
        return res.redirect(`${process.env.FRONTEND_URL || 'http://localhost:3000'}/login?error=user_not_found`)
      }
      
      const token = generateJWT(req.user)
      console.log('✅ Token JWT gerado para usuário:', req.user.email)
      res.redirect(`${process.env.FRONTEND_URL || 'http://localhost:3000'}/auth/success?token=${token}`)
    } catch (error) {
      console.error('❌ Erro no callback Google:', error)
      res.redirect(`${process.env.FRONTEND_URL || 'http://localhost:3000'}/login?error=callback_error`)
    }
  }
)

// Microsoft OAuth
router.get('/microsoft',
  passport.authenticate('microsoft', { scope: ['user.read'] })
)

router.get('/microsoft/callback',
  passport.authenticate('microsoft', { failureRedirect: '/login?error=microsoft_auth_failed' }),
  (req, res) => {
    const token = generateJWT(req.user)
    res.redirect(`${process.env.FRONTEND_URL || 'http://localhost:3000'}/auth/success?token=${token}`)
  }
)

// Facebook OAuth
router.get('/facebook',
  passport.authenticate('facebook', { scope: ['email'] })
)

router.get('/facebook/callback',
  passport.authenticate('facebook', { failureRedirect: '/login?error=facebook_auth_failed' }),
  (req, res) => {
    const token = generateJWT(req.user)
    res.redirect(`${process.env.FRONTEND_URL || 'http://localhost:3000'}/auth/success?token=${token}`)
  }
)

// Apple OAuth
router.get('/apple',
  passport.authenticate('apple')
)

router.post('/apple/callback',
  passport.authenticate('apple', { failureRedirect: '/login?error=apple_auth_failed' }),
  (req, res) => {
    const token = generateJWT(req.user)
    res.redirect(`${process.env.FRONTEND_URL || 'http://localhost:3000'}/auth/success?token=${token}`)
  }
)

// ==================== AUTENTICAÇÃO TRADICIONAL ====================

// Registro com email e senha
router.post('/register', async (req, res) => {
  try {
    const { email, password, name } = req.body
    
    if (!email || !password || !name) {
      return res.status(400).json({
        success: false,
        error: 'Email, senha e nome são obrigatórios'
      })
    }
    
    // Validar email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email)) {
      return res.status(400).json({
        success: false,
        error: 'Email inválido'
      })
    }
    
    // Validar senha
    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        error: 'Senha deve ter pelo menos 6 caracteres'
      })
    }
    
    const db = getDatabase()
    
    // Verificar se email já existe
    const existingUser = db.prepare('SELECT * FROM users WHERE email = ?').get(email)
    if (existingUser && existingUser.email) {
      return res.status(400).json({
        success: false,
        error: 'Email já está em uso'
      })
    }
    
    // Hash da senha
    const hashedPassword = await bcrypt.hash(password, 12)
    
    // Criar usuário
    const result = db.prepare(`
      INSERT INTO users (email, password, name, provider, verified, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(
      email,
      hashedPassword,
      name,
      'email',
      false,
      new Date().toISOString()
    )
    
    const newUser = {
      id: Number(result.lastInsertRowid),
      email,
      name,
      provider: 'email',
      verified: false
    }
    
    const token = generateJWT(newUser)
    
    console.log('✅ Novo usuário registrado:', email)
    
    res.json({
      success: true,
      message: 'Usuário criado com sucesso',
      user: {
        id: newUser.id,
        email: newUser.email,
        name: newUser.name,
        provider: newUser.provider,
        verified: newUser.verified
      },
      token
    })
    
  } catch (error) {
    console.error('❌ Erro no registro:', error)
    res.status(500).json({
      success: false,
      error: 'Erro interno do servidor'
    })
  }
})

// Login com email e senha
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body
    
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        error: 'Email e senha são obrigatórios'
      })
    }
    
    const db = getDatabase()
    
    db.get('SELECT * FROM users WHERE email = ?', [email], async (err, user) => {
      if (err) {
        console.error('❌ Erro na consulta:', err)
        return res.status(500).json({
          success: false,
          error: 'Erro interno do servidor'
        })
      }
      
      if (!user) {
        return res.status(401).json({
          success: false,
          error: 'Email ou senha incorretos'
        })
      }
      
      // Verificar se é usuário social sem senha
      if (!user.password && user.provider !== 'email') {
        return res.status(400).json({
          success: false,
          error: `Esta conta foi criada via ${user.provider}. Use o login social.`,
          provider: user.provider
        })
      }
      
      // Verificar senha
      const isValidPassword = await bcrypt.compare(password, user.password)
      if (!isValidPassword) {
        return res.status(401).json({
          success: false,
          error: 'Email ou senha incorretos'
        })
      }
      
      const token = generateJWT(user)
      
      console.log('✅ Login realizado:', email)
      
      res.json({
         success: true,
         message: 'Login realizado com sucesso',
         user: {
           id: user.id,
           email: user.email,
           name: user.name,
           avatar: user.avatar,
           provider: user.provider,
           verified: user.verified
         },
         token
       })
       
       db.close()
     })
     
   } catch (error) {
     console.error('❌ Erro no login:', error)
     res.status(500).json({
       success: false,
       error: 'Erro interno do servidor'
     })
   }
 })

// ==================== ROTAS PROTEGIDAS ====================

// Obter perfil do usuário
router.get('/profile', requireAuth, (req, res) => {
  try {
    const db = getDatabase()
    const user = db.prepare('SELECT id, email, name, avatar, provider, verified, created_at FROM users WHERE id = ?')
      .get(req.user.id)
    
    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'Usuário não encontrado'
      })
    }
    
    res.json({
      success: true,
      user
    })
    
  } catch (error) {
    console.error('❌ Erro ao obter perfil:', error)
    res.status(500).json({
      success: false,
      error: 'Erro interno do servidor'
    })
  }
})

// Atualizar perfil do usuário
router.put('/profile', requireAuth, async (req, res) => {
  try {
    const { name, email } = req.body
    const db = getDatabase()
    
    // Verificar se email já está em uso por outro usuário
    if (email) {
      const existingUser = db.prepare('SELECT * FROM users WHERE email = ? AND id != ?')
        .get(email, req.user.id)
      
      if (existingUser) {
        return res.status(400).json({
          success: false,
          error: 'Email já está em uso'
        })
      }
    }
    
    // Atualizar dados
    const updates = []
    const values = []
    
    if (name) {
      updates.push('name = ?')
      values.push(name)
    }
    
    if (email) {
      updates.push('email = ?')
      values.push(email)
    }
    
    if (updates.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Nenhum campo para atualizar'
      })
    }
    
    values.push(req.user.id)
    
    db.prepare(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`)
      .run(...values)
    
    // Buscar usuário atualizado
    const updatedUser = db.prepare('SELECT id, email, name, avatar, provider, verified, created_at FROM users WHERE id = ?')
      .get(req.user.id)
    
    console.log('✅ Perfil atualizado:', updatedUser.email)
    
    res.json({
      success: true,
      message: 'Perfil atualizado com sucesso',
      user: updatedUser
    })
    
  } catch (error) {
    console.error('❌ Erro ao atualizar perfil:', error)
    res.status(500).json({
      success: false,
      error: 'Erro interno do servidor'
    })
  }
})

// Logout
router.post('/logout', requireAuth, (req, res) => {
  try {
    // Limpar sessão se existir
    if (req.session) {
      req.session.destroy((err) => {
        if (err) {
          console.error('❌ Erro ao destruir sessão:', err)
        }
      })
    }
    
    // Invalidar token (em uma implementação real, você adicionaria o token a uma blacklist)
    res.json({
      success: true,
      message: 'Logout realizado com sucesso'
    })
  } catch (error) {
    console.error('❌ Erro no logout:', error)
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    })
  }
})

// Limpar cache OAuth
router.post('/clear-oauth-cache', (req, res) => {
  try {
    if (req.session) {
      req.session.destroy((err) => {
        if (err) {
          console.error('❌ Erro ao limpar cache OAuth:', err)
          return res.status(500).json({ success: false, message: 'Erro ao limpar cache' })
        }
        console.log('✅ Cache OAuth limpo com sucesso')
        res.json({ success: true, message: 'Cache OAuth limpo' })
      })
    } else {
      res.json({ success: true, message: 'Nenhuma sessão para limpar' })
    }
  } catch (error) {
    console.error('❌ Erro ao limpar cache OAuth:', error)
    res.status(500).json({ success: false, message: 'Erro interno' })
  }
})

// Verificar token
router.get('/verify', requireAuth, (req, res) => {
  res.json({
    success: true,
    user: req.user
  })
})

// Rota para obter informações do usuário logado
router.get('/me', verifyJWT, (req, res) => {
  try {
    const { updateUserAvatar } = require('../utils/gravatar')
    const userWithAvatar = updateUserAvatar(req.user)
    
    res.json({
      success: true,
      user: {
        id: userWithAvatar.id,
        email: userWithAvatar.email,
        name: userWithAvatar.name,
        avatar: userWithAvatar.avatar,
        provider: userWithAvatar.provider,
        verified: userWithAvatar.verified,
        created_at: userWithAvatar.created_at
      }
    })
  } catch (error) {
    console.error('❌ Erro ao obter dados do usuário:', error)
    res.status(500).json({ success: false, message: 'Erro interno do servidor' })
  }
})

// ==================== ROTAS DE INFORMAÇÃO ====================

// Listar provedores OAuth disponíveis
router.get('/providers', (req, res) => {
  const providers = []
  
  if (process.env.GOOGLE_CLIENT_ID) {
    providers.push({
      name: 'google',
      displayName: 'Google',
      url: '/auth/google'
    })
  }
  
  if (process.env.MICROSOFT_CLIENT_ID) {
    providers.push({
      name: 'microsoft',
      displayName: 'Microsoft',
      url: '/auth/microsoft'
    })
  }
  
  if (process.env.FACEBOOK_APP_ID) {
    providers.push({
      name: 'facebook',
      displayName: 'Facebook',
      url: '/auth/facebook'
    })
  }
  
  if (process.env.APPLE_CLIENT_ID) {
    providers.push({
      name: 'apple',
      displayName: 'Apple',
      url: '/auth/apple'
    })
  }
  
  res.json({
    success: true,
    providers,
    emailAuth: true
  })
})

// Obter contas sociais conectadas do usuário
router.get('/social-accounts', requireAuth, (req, res) => {
  try {
    const db = getDatabase()
    const user = db.prepare('SELECT google_id, facebook_id, microsoft_id, apple_id FROM users WHERE id = ?')
      .get(req.user.id)
    
    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'Usuário não encontrado'
      })
    }
    
    const connectedAccounts = []
    
    if (user.google_id) {
      connectedAccounts.push({
        provider: 'google',
        displayName: 'Google',
        connected: true
      })
    }
    
    if (user.facebook_id) {
      connectedAccounts.push({
        provider: 'facebook',
        displayName: 'Facebook',
        connected: true
      })
    }
    
    if (user.microsoft_id) {
      connectedAccounts.push({
        provider: 'microsoft',
        displayName: 'Microsoft',
        connected: true
      })
    }
    
    if (user.apple_id) {
      connectedAccounts.push({
        provider: 'apple',
        displayName: 'Apple',
        connected: true
      })
    }
    
    res.json({
      success: true,
      connectedAccounts
    })
    
  } catch (error) {
    console.error('❌ Erro ao obter contas sociais:', error)
    res.status(500).json({
      success: false,
      error: 'Erro interno do servidor'
    })
  }
})

module.exports = router