const express = require('express');
const db = require('../../database/init');
const bcrypt = require('bcryptjs');

const router = express.Router();

// Os middlewares authenticateToken e requireAdmin são aplicados no arquivo principal

// Listar todos os usuários
router.get('/', (req, res) => {
  const query = `
    SELECT id, email, name, is_admin, created_at, last_login
    FROM users 
    ORDER BY created_at DESC
  `;
  
  db.all(query, [], (err, users) => {
    if (err) {
      console.error('Erro ao buscar usuários:', err);
      return res.status(500).json({ error: 'Erro interno do servidor' });
    }
    res.json(users);
  });
});

// Criar novo usuário
router.post('/', async (req, res) => {
  const { email, name, password, is_admin } = req.body;
  
  if (!email || !name || !password) {
    return res.status(400).json({ error: 'Email, nome e senha são obrigatórios' });
  }
  
  try {
    // Verificar se o usuário já existe
    const existingUser = await new Promise((resolve, reject) => {
      db.get('SELECT id FROM users WHERE email = ?', [email], (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });
    
    if (existingUser) {
      return res.status(400).json({ error: 'Usuário já existe' });
    }
    
    const hashedPassword = await bcrypt.hash(password, 10);
    
    const query = `
      INSERT INTO users (email, name, password, is_admin)
      VALUES (?, ?, ?, ?)
    `;
    
    db.run(query, [email, name, hashedPassword, is_admin ? 1 : 0], function(err) {
      if (err) {
        console.error('Erro ao criar usuário:', err);
        return res.status(500).json({ error: 'Erro interno do servidor' });
      }
      
      // Log da ação
      const logQuery = `
        INSERT INTO admin_logs (admin_id, action, details)
        VALUES (?, ?, ?)
      `;
      
      db.run(logQuery, [
        req.user.id,
        'CREATE_USER',
        JSON.stringify({ created_user_id: this.lastID, email, name, is_admin })
      ]);
      
      res.status(201).json({ 
        message: 'Usuário criado com sucesso',
        user_id: this.lastID
      });
    });
  } catch (error) {
    console.error('Erro ao criar usuário:', error);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
});

// Atualizar usuário
router.put('/:id', async (req, res) => {
  const { id } = req.params;
  const { email, name, is_admin } = req.body;
  
  if (!email || !name) {
    return res.status(400).json({ error: 'Email e nome são obrigatórios' });
  }
  
  try {
    const query = `
      UPDATE users 
      SET email = ?, name = ?, is_admin = ?
      WHERE id = ?
    `;
    
    db.run(query, [email, name, is_admin ? 1 : 0, id], function(err) {
      if (err) {
        console.error('Erro ao atualizar usuário:', err);
        return res.status(500).json({ error: 'Erro interno do servidor' });
      }
      
      if (this.changes === 0) {
        return res.status(404).json({ error: 'Usuário não encontrado' });
      }
      
      // Log da ação
      const logQuery = `
        INSERT INTO admin_logs (admin_id, action, details)
        VALUES (?, ?, ?)
      `;
      
      db.run(logQuery, [
        req.user.id,
        'UPDATE_USER',
        JSON.stringify({ updated_user_id: id, email, name, is_admin })
      ]);
      
      res.json({ message: 'Usuário atualizado com sucesso' });
    });
  } catch (error) {
    console.error('Erro ao atualizar usuário:', error);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
});

// Deletar usuário
router.delete('/:id', (req, res) => {
  const { id } = req.params;
  
  // Não permitir deletar o próprio usuário
  if (parseInt(id) === req.user.id) {
    return res.status(400).json({ error: 'Não é possível deletar seu próprio usuário' });
  }
  
  const query = 'DELETE FROM users WHERE id = ?';
  
  db.run(query, [id], function(err) {
    if (err) {
      console.error('Erro ao deletar usuário:', err);
      return res.status(500).json({ error: 'Erro interno do servidor' });
    }
    
    if (this.changes === 0) {
      return res.status(404).json({ error: 'Usuário não encontrado' });
    }
    
    // Log da ação
    const logQuery = `
      INSERT INTO admin_logs (admin_id, action, details)
      VALUES (?, ?, ?)
    `;
    
    db.run(logQuery, [
      req.user.id,
      'DELETE_USER',
      JSON.stringify({ deleted_user_id: id })
    ]);
    
    res.json({ message: 'Usuário deletado com sucesso' });
  });
});

module.exports = router;