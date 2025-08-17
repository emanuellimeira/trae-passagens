const express = require('express');
const db = require('../../database/init');

const router = express.Router();

// Os middlewares authenticateToken e requireAdmin são aplicados no arquivo principal

// Listar todos os logs administrativos
router.get('/', (req, res) => {
  const { page = 1, limit = 50, action, admin_id } = req.query;
  const offset = (page - 1) * limit;
  
  let query = `
    SELECT 
      al.id,
      al.admin_id,
      al.action,
      al.details,
      al.created_at,
      u.name as admin_name,
      u.email as admin_email
    FROM admin_logs al
    LEFT JOIN users u ON al.admin_id = u.id
  `;
  
  const conditions = [];
  const params = [];
  
  if (action) {
    conditions.push('al.action = ?');
    params.push(action);
  }
  
  if (admin_id) {
    conditions.push('al.admin_id = ?');
    params.push(admin_id);
  }
  
  if (conditions.length > 0) {
    query += ' WHERE ' + conditions.join(' AND ');
  }
  
  query += ' ORDER BY al.created_at DESC LIMIT ? OFFSET ?';
  params.push(parseInt(limit), parseInt(offset));
  
  db.all(query, params, (err, logs) => {
    if (err) {
      console.error('Erro ao buscar logs:', err);
      return res.status(500).json({ error: 'Erro interno do servidor' });
    }
    
    // Contar total de logs para paginação
    let countQuery = 'SELECT COUNT(*) as total FROM admin_logs al';
    const countParams = [];
    
    if (conditions.length > 0) {
      countQuery += ' WHERE ' + conditions.join(' AND ');
      if (action) countParams.push(action);
      if (admin_id) countParams.push(admin_id);
    }
    
    db.get(countQuery, countParams, (err, countResult) => {
      if (err) {
        console.error('Erro ao contar logs:', err);
        return res.status(500).json({ error: 'Erro interno do servidor' });
      }
      
      res.json({
        logs: logs.map(log => ({
          ...log,
          details: log.details ? JSON.parse(log.details) : null
        })),
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total: countResult.total,
          pages: Math.ceil(countResult.total / limit)
        }
      });
    });
  });
});

// Obter estatísticas dos logs
router.get('/stats', (req, res) => {
  const queries = {
    totalLogs: 'SELECT COUNT(*) as count FROM admin_logs',
    logsByAction: `
      SELECT action, COUNT(*) as count 
      FROM admin_logs 
      GROUP BY action 
      ORDER BY count DESC
    `,
    logsByAdmin: `
      SELECT 
        al.admin_id,
        u.name as admin_name,
        u.email as admin_email,
        COUNT(*) as count
      FROM admin_logs al
      LEFT JOIN users u ON al.admin_id = u.id
      GROUP BY al.admin_id, u.name, u.email
      ORDER BY count DESC
    `,
    recentActivity: `
      SELECT 
        DATE(created_at) as date,
        COUNT(*) as count
      FROM admin_logs
      WHERE created_at >= datetime('now', '-30 days')
      GROUP BY DATE(created_at)
      ORDER BY date DESC
    `
  };
  
  const results = {};
  let completed = 0;
  const total = Object.keys(queries).length;
  
  Object.entries(queries).forEach(([key, query]) => {
    db.all(query, [], (err, rows) => {
      if (err) {
        console.error(`Erro ao executar query ${key}:`, err);
        results[key] = [];
      } else {
        results[key] = rows;
      }
      
      completed++;
      if (completed === total) {
        res.json(results);
      }
    });
  });
});

// Limpar logs antigos (manter apenas os últimos 90 dias)
router.delete('/cleanup', (req, res) => {
  const { days = 90 } = req.query;
  
  const query = `
    DELETE FROM admin_logs 
    WHERE created_at < datetime('now', '-${parseInt(days)} days')
  `;
  
  db.run(query, [], function(err) {
    if (err) {
      console.error('Erro ao limpar logs:', err);
      return res.status(500).json({ error: 'Erro interno do servidor' });
    }
    
    // Log da ação de limpeza
    const logQuery = `
      INSERT INTO admin_logs (admin_id, action, details)
      VALUES (?, ?, ?)
    `;
    
    db.run(logQuery, [
      req.user.id,
      'CLEANUP_LOGS',
      JSON.stringify({ days: parseInt(days), deleted_count: this.changes })
    ]);
    
    res.json({ 
      message: 'Logs limpos com sucesso',
      deleted_count: this.changes
    });
  });
});

module.exports = router;