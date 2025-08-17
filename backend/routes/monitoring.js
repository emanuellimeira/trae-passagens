const express = require('express');
const db = require('../database/init');
const { authenticateToken } = require('../middleware/auth');
const router = express.Router();
const flightService = require('../services/flightService');

// Criar novo monitoramento
router.post('/', authenticateToken, async (req, res) => {
  try {
    const { origin, destination, departureDate, returnDate, maxPrice, email } = req.body;
    const userId = req.user.id;

    // Validação de campos obrigatórios
    if (!origin || !destination || !departureDate || !maxPrice) {
      return res.status(400).json({
        success: false,
        error: 'Parâmetros obrigatórios: origin, destination, departureDate, maxPrice'
      });
    }

    // Validação de preço
    if (isNaN(maxPrice) || maxPrice <= 0) {
      return res.status(400).json({
        success: false,
        error: 'Preço máximo deve ser um número positivo'
      });
    }

    // db já está importado no topo do arquivo
    const query = `
      INSERT INTO monitoring (user_id, origin, destination, departure_date, return_date, max_price, email, active, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
    `;
    
    const now = new Date().toISOString();

    db.run(query, [userId, origin, destination, departureDate, returnDate || null, parseFloat(maxPrice), email || req.user.email, now, now], function(err) {
      if (err) {
        console.error('Erro ao criar monitoramento:', err);
        return res.status(500).json({ 
          success: false,
          error: 'Erro ao salvar monitoramento no banco de dados'
        });
      }

      console.log(`✅ Monitoramento criado com ID: ${this.lastID}`);
      res.json({
        success: true,
        monitoringId: this.lastID,
        message: 'Monitoramento criado com sucesso!',
        data: {
          id: this.lastID,
          origin,
          destination,
          departureDate,
          returnDate,
          maxPrice: parseFloat(maxPrice),
          email,
          active: true
        }
      });
    });

  } catch (error) {
    console.error('Erro ao criar monitoramento:', error);
    res.status(500).json({ 
      success: false,
      error: 'Erro interno do servidor' 
    });
  }
});

// Listar monitoramentos do usuário logado
router.get('/', authenticateToken, async (req, res) => {
  try {
    // db já está importado no topo do arquivo
    const userId = req.user.id;
    const query = 'SELECT * FROM monitoring WHERE user_id = ? ORDER BY created_at DESC';
    
    db.all(query, [userId], (err, rows) => {
      if (err) {
        console.error('Erro ao buscar monitoramentos:', err);
        return res.status(500).json({ 
          success: false,
          error: 'Erro ao buscar monitoramentos'
        });
      }

      res.json({
        success: true,
        monitoring: rows || []
      });
    });
  } catch (error) {
    console.error('Erro no endpoint de monitoramentos:', error);
    res.status(500).json({ 
      success: false,
      error: 'Erro interno do servidor'
    });
  }
});

// Atualizar monitoramento
router.put('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const { maxPrice, active, email } = req.body;
    // db já está importado no topo do arquivo

    const updates = [];
    const params = [];

    if (maxPrice !== undefined) {
      updates.push('max_price = ?');
      params.push(maxPrice);
    }

    if (active !== undefined) {
      updates.push('active = ?');
      params.push(active ? 1 : 0);
    }

    if (email !== undefined) {
      updates.push('email = ?');
      params.push(email);
    }

    if (updates.length === 0) {
      return res.status(400).json({ error: 'Nenhum campo para atualizar' });
    }

    updates.push('updated_at = ?');
    params.push(new Date().toISOString());
    params.push(id);
    params.push(userId);
    const query = `UPDATE monitoring SET ${updates.join(', ')} WHERE id = ? AND user_id = ?`;

    db.run(query, params, function(err) {
      if (err) {
        console.error('Erro ao atualizar monitoramento:', err);
        return res.status(500).json({ error: 'Erro ao atualizar monitoramento' });
      }

      if (this.changes === 0) {
        return res.status(404).json({ error: 'Monitoramento não encontrado' });
      }

      res.json({
        success: true,
        message: 'Monitoramento atualizado com sucesso!'
      });
    });

  } catch (error) {
    console.error('Erro ao atualizar monitoramento:', error);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
});

// Deletar monitoramento
router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    // db já está importado no topo do arquivo

    db.run('DELETE FROM monitoring WHERE id = ? AND user_id = ?', [id, userId], function(err) {
      if (err) {
        console.error('Erro ao deletar monitoramento:', err);
        return res.status(500).json({ error: 'Erro ao deletar monitoramento' });
      }

      if (this.changes === 0) {
        return res.status(404).json({ error: 'Monitoramento não encontrado' });
      }

      res.json({
        success: true,
        message: 'Monitoramento removido com sucesso!'
      });
    });

  } catch (error) {
    console.error('Erro ao deletar monitoramento:', error);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
});

// Verificar preços para monitoramentos ativos
router.post('/check-prices', async (req, res) => {
  try {
    // db já está importado no topo do arquivo
    
    // Buscar monitoramentos ativos
    const activeMonitoring = await new Promise((resolve, reject) => {
      db.all(`
        SELECT * FROM monitoring 
        WHERE active = 1 
        AND departure_date >= date('now')
      `, (err, rows) => {
        if (err) reject(err)
        else resolve(rows)
      })
    })

    // Usar o serviço de voos para verificar preços
    const alerts = await flightService.checkPricesForMonitoring(activeMonitoring)
    
    // Salvar alertas no banco
    for (const alert of alerts) {
      await new Promise((resolve, reject) => {
        db.run(`
          INSERT INTO alerts (
            monitoring_id, origin, destination, current_price, 
            max_price, savings, flight_details, email, message, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
        `, [
          alert.monitoring_id,
          alert.origin,
          alert.destination,
          alert.current_price,
          alert.max_price,
          alert.savings,
          alert.flight_details,
          alert.email,
          alert.message
        ], function(err) {
          if (err) reject(err)
          else resolve(this.lastID)
        })
      })
    }
    
    res.json({
      success: true,
      checked: activeMonitoring.length,
      alerts_generated: alerts.length,
      alerts
    })
  } catch (error) {
    console.error('Erro na verificação de preços:', error)
    res.status(500).json({
      success: false,
      error: 'Erro interno do servidor'
    })
  }
});

module.exports = router;