const express = require('express');
const { getDatabase } = require('../database/init');
const router = express.Router();
const emailService = require('../services/emailService');

// Listar alertas
router.get('/', async (req, res) => {
  try {
    const { monitoringId, sent, limit = 50 } = req.query;
    const db = getDatabase();
    
    let query = `
      SELECT 
        a.*,
        m.origin,
        m.destination,
        m.departure_date,
        m.email
      FROM alerts a
      LEFT JOIN monitoring m ON a.monitoring_id = m.id
      WHERE 1=1
    `;
    const params = [];

    if (monitoringId) {
      query += ' AND a.monitoring_id = ?';
      params.push(monitoringId);
    }

    if (sent !== undefined) {
      query += ' AND a.sent = ?';
      params.push(sent === 'true' ? 1 : 0);
    }

    query += ' ORDER BY a.created_at DESC LIMIT ?';
    params.push(parseInt(limit));

    db.all(query, params, (err, rows) => {
      if (err) {
        console.error('Erro ao buscar alertas:', err);
        return res.status(500).json({ error: 'Erro ao buscar alertas' });
      }

      res.json({
        success: true,
        alerts: rows
      });
    });

  } catch (error) {
    console.error('Erro ao buscar alertas:', error);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
});

// Marcar alerta como enviado
router.put('/:id/sent', async (req, res) => {
  try {
    const { id } = req.params;
    const db = getDatabase();

    db.run('UPDATE alerts SET sent = 1 WHERE id = ?', [id], function(err) {
      if (err) {
        console.error('Erro ao marcar alerta como enviado:', err);
        return res.status(500).json({ error: 'Erro ao atualizar alerta' });
      }

      if (this.changes === 0) {
        return res.status(404).json({ error: 'Alerta não encontrado' });
      }

      res.json({
        success: true,
        message: 'Alerta marcado como enviado!'
      });
    });

  } catch (error) {
    console.error('Erro ao marcar alerta como enviado:', error);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
});

// Deletar alerta
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const db = getDatabase();

    db.run('DELETE FROM alerts WHERE id = ?', [id], function(err) {
      if (err) {
        console.error('Erro ao deletar alerta:', err);
        return res.status(500).json({ error: 'Erro ao deletar alerta' });
      }

      if (this.changes === 0) {
        return res.status(404).json({ error: 'Alerta não encontrado' });
      }

      res.json({
        success: true,
        message: 'Alerta removido com sucesso!'
      });
    });

  } catch (error) {
    console.error('Erro ao deletar alerta:', error);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
});

// Obter estatísticas de alertas
router.get('/stats', async (req, res) => {
  try {
    const { days = 30 } = req.query;
    const db = getDatabase();

    const queries = {
      total: 'SELECT COUNT(*) as count FROM alerts WHERE created_at >= datetime("now", "-' + days + ' days")',
      sent: 'SELECT COUNT(*) as count FROM alerts WHERE sent = 1 AND created_at >= datetime("now", "-' + days + ' days")',
      pending: 'SELECT COUNT(*) as count FROM alerts WHERE sent = 0 AND created_at >= datetime("now", "-' + days + ' days")',
      byDay: `
        SELECT 
          DATE(created_at) as date,
          COUNT(*) as count
        FROM alerts 
        WHERE created_at >= datetime('now', '-${days} days')
        GROUP BY DATE(created_at)
        ORDER BY date DESC
      `
    };

    const stats = {};

    // Executar queries em paralelo
    const promises = Object.entries(queries).map(([key, query]) => {
      return new Promise((resolve, reject) => {
        if (key === 'byDay') {
          db.all(query, [], (err, rows) => {
            if (err) reject(err);
            else resolve([key, rows]);
          });
        } else {
          db.get(query, [], (err, row) => {
            if (err) reject(err);
            else resolve([key, row.count]);
          });
        }
      });
    });

    Promise.all(promises)
      .then(results => {
        results.forEach(([key, value]) => {
          stats[key] = value;
        });

        res.json({
          success: true,
          stats,
          period: `${days} dias`
        });
      })
      .catch(err => {
        console.error('Erro ao buscar estatísticas:', err);
        res.status(500).json({ error: 'Erro ao buscar estatísticas' });
      });

  } catch (error) {
    console.error('Erro ao buscar estatísticas:', error);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
});

// Enviar alertas pendentes por email
router.post('/send-pending', async (req, res) => {
  try {
    const db = getDatabase();
    
    // Buscar alertas não enviados
    const query = `
      SELECT 
        a.*,
        m.email,
        m.origin,
        m.destination
      FROM alerts a
      LEFT JOIN monitoring m ON a.monitoring_id = m.id
      WHERE a.sent = 0 AND m.email IS NOT NULL
      ORDER BY a.created_at ASC
      LIMIT 10
    `;

    db.all(query, [], async (err, alerts) => {
      if (err) {
        console.error('Erro ao buscar alertas pendentes:', err);
        return res.status(500).json({ error: 'Erro ao buscar alertas pendentes' });
      }

      const sentAlerts = [];
      let sentCount = 0;

      // Enviar emails usando o serviço de email
      for (const alert of alerts) {
        try {
          const emailSent = await emailService.sendPriceAlert({
            email: alert.email,
            origin: alert.origin,
            destination: alert.destination,
            currentPrice: alert.current_price,
            maxPrice: alert.max_price,
            savings: alert.savings,
            flightDetails: alert.flight_details ? JSON.parse(alert.flight_details) : null
          });
          
          if (emailSent) {
            // Marcar como enviado
            db.run('UPDATE alerts SET sent = 1, sent_at = datetime("now") WHERE id = ?', [alert.id]);
            
            sentAlerts.push({
              id: alert.id,
              email: alert.email,
              message: alert.message
            });
            
            sentCount++;
          }
        } catch (error) {
          console.error(`Erro ao enviar alerta ${alert.id}:`, error);
        }
      }

      res.json({
        success: true,
        total_pending: alerts.length,
        sent: sentCount,
        failed: alerts.length - sentCount,
        alerts: sentAlerts
      });
    });

  } catch (error) {
    console.error('Erro ao enviar alertas:', error);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
});

module.exports = router;