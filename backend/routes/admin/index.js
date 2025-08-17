const express = require('express');
const { authenticateToken, requireAdmin } = require('../../middleware/auth');
const usersRoutes = require('./users');
const logsRoutes = require('./logs');

const router = express.Router();

// Aplicar middleware de autenticação e verificação de admin para todas as rotas
router.use(authenticateToken);
router.use(requireAdmin);

// Usar as rotas modulares
router.use('/users', usersRoutes);
router.use('/logs', logsRoutes);

// Rota principal do painel admin
router.get('/', (req, res) => {
  res.json({ 
    message: 'Painel Administrativo',
    user: {
      id: req.user.id,
      email: req.user.email,
      name: req.user.name
    }
  });
});

module.exports = router;