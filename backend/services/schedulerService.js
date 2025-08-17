const cron = require('node-cron')
const db = require('../database/init')
const flightService = require('./flightService')
const emailService = require('./emailService')

class SchedulerService {
  constructor() {
    this.jobs = new Map()
    this.isRunning = false
  }

  // Inicializar agendador
  init() {
    console.log('🕐 Inicializando serviço de agendamento...')
    
    // Verificar preços a cada 30 minutos
    this.scheduleJob('price-check', '*/30 * * * *', () => {
      this.checkAllMonitoringPrices()
    })

    // Limpeza de dados antigos - diariamente às 2:00
    this.scheduleJob('cleanup', '0 2 * * *', () => {
      this.cleanupOldData()
    })

    // Relatório diário - às 8:00
    this.scheduleJob('daily-report', '0 8 * * *', () => {
      this.generateDailyReport()
    })

    // Backup do banco de dados - às 3:00
    this.scheduleJob('backup', '0 3 * * *', () => {
      this.backupDatabase()
    })

    this.isRunning = true
    console.log('✅ Serviço de agendamento iniciado com sucesso!')
  }

  // Agendar um job
  scheduleJob(name, cronExpression, task) {
    try {
      if (this.jobs.has(name)) {
        console.log(`⚠️ Job '${name}' já existe, substituindo...`)
        this.jobs.get(name).destroy()
      }

      const job = cron.schedule(cronExpression, async () => {
        console.log(`🔄 Executando job: ${name}`)
        try {
          await task()
          console.log(`✅ Job '${name}' executado com sucesso`)
        } catch (error) {
          console.error(`❌ Erro no job '${name}':`, error.message)
        }
      }, {
        scheduled: true,
        timezone: 'America/Sao_Paulo'
      })

      this.jobs.set(name, job)
      console.log(`📅 Job '${name}' agendado: ${cronExpression}`)
    } catch (error) {
      console.error(`Erro ao agendar job '${name}':`, error.message)
    }
  }

  // Verificar preços de todos os monitoramentos ativos
  async checkAllMonitoringPrices() {
    try {
      console.log('🔍 Verificando preços de monitoramentos ativos...')
      
      const activeMonitoring = await this.getActiveMonitoring()
      
      if (activeMonitoring.length === 0) {
        console.log('📭 Nenhum monitoramento ativo encontrado')
        return
      }

      console.log(`📊 Verificando ${activeMonitoring.length} monitoramentos...`)
      
      const alerts = await flightService.checkPricesForMonitoring(activeMonitoring)
      
      if (alerts.length > 0) {
        console.log(`🚨 ${alerts.length} alertas gerados!`)
        await this.saveAlerts(alerts)
        
        // Enviar emails se configurado
        if (process.env.EMAIL_ENABLED === 'true') {
          await this.sendAlertEmails(alerts)
        }
      } else {
        console.log('📈 Nenhum preço baixo encontrado desta vez')
      }
      
      // Atualizar última verificação
      await this.updateLastCheck()
      
    } catch (error) {
      console.error('Erro na verificação de preços:', error.message)
    }
  }

  // Obter monitoramentos ativos
  async getActiveMonitoring() {
    return new Promise((resolve, reject) => {
      const database = db.getDatabase()
      
      database.all(`
        SELECT * FROM monitoring 
        WHERE active = 1 
        AND departure_date >= date('now')
        ORDER BY created_at DESC
      `, (err, rows) => {
        if (err) {
          reject(err)
        } else {
          resolve(rows)
        }
      })
    })
  }

  // Salvar alertas no banco
  async saveAlerts(alerts) {
    const database = db.getDatabase()
    
    for (const alert of alerts) {
      try {
        await new Promise((resolve, reject) => {
          database.run(`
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
            if (err) {
              reject(err)
            } else {
              resolve(this.lastID)
            }
          })
        })
      } catch (error) {
        console.error('Erro ao salvar alerta:', error.message)
      }
    }
  }

  // Enviar emails de alerta
  async sendAlertEmails(alerts) {
    try {
      for (const alert of alerts) {
        if (alert.email) {
          await emailService.sendPriceAlert(alert)
          
          // Marcar como enviado
          await this.markAlertAsSent(alert.id)
        }
      }
    } catch (error) {
      console.error('Erro ao enviar emails de alerta:', error.message)
    }
  }

  // Marcar alerta como enviado
  async markAlertAsSent(alertId) {
    return new Promise((resolve, reject) => {
      const database = db.getDatabase()
      
      database.run(`
        UPDATE alerts 
        SET sent = 1, sent_at = datetime('now') 
        WHERE id = ?
      `, [alertId], function(err) {
        if (err) {
          reject(err)
        } else {
          resolve(this.changes)
        }
      })
    })
  }

  // Atualizar última verificação
  async updateLastCheck() {
    try {
      const database = db.getDatabase()
      
      await new Promise((resolve, reject) => {
        database.run(`
          UPDATE monitoring 
          SET last_check = datetime('now') 
          WHERE active = 1
        `, function(err) {
          if (err) {
            reject(err)
          } else {
            resolve(this.changes)
          }
        })
      })
    } catch (error) {
      console.error('Erro ao atualizar última verificação:', error.message)
    }
  }

  // Limpeza de dados antigos
  async cleanupOldData() {
    try {
      console.log('🧹 Iniciando limpeza de dados antigos...')
      const database = db.getDatabase()
      
      // Remover histórico de preços com mais de 90 dias
      await new Promise((resolve, reject) => {
        database.run(`
          DELETE FROM price_history 
          WHERE search_date < datetime('now', '-90 days')
        `, function(err) {
          if (err) {
            reject(err)
          } else {
            console.log(`🗑️ ${this.changes} registros de histórico removidos`)
            resolve(this.changes)
          }
        })
      })

      // Remover buscas antigas (mais de 30 dias)
      await new Promise((resolve, reject) => {
        database.run(`
          DELETE FROM flights 
          WHERE search_date < datetime('now', '-30 days')
        `, function(err) {
          if (err) {
            reject(err)
          } else {
            console.log(`🗑️ ${this.changes} buscas antigas removidas`)
            resolve(this.changes)
          }
        })
      })

      // Remover alertas antigos enviados (mais de 60 dias)
      await new Promise((resolve, reject) => {
        database.run(`
          DELETE FROM alerts 
          WHERE sent = 1 AND sent_at < datetime('now', '-60 days')
        `, function(err) {
          if (err) {
            reject(err)
          } else {
            console.log(`🗑️ ${this.changes} alertas antigos removidos`)
            resolve(this.changes)
          }
        })
      })

      // Desativar monitoramentos de voos já passados
      await new Promise((resolve, reject) => {
        database.run(`
          UPDATE monitoring 
          SET active = 0 
          WHERE departure_date < date('now')
        `, function(err) {
          if (err) {
            reject(err)
          } else {
            console.log(`📅 ${this.changes} monitoramentos expirados desativados`)
            resolve(this.changes)
          }
        })
      })

      console.log('✅ Limpeza de dados concluída')
    } catch (error) {
      console.error('Erro na limpeza de dados:', error.message)
    }
  }

  // Gerar relatório diário
  async generateDailyReport() {
    try {
      console.log('📊 Gerando relatório diário...')
      
      const stats = await this.getDailyStats()
      
      console.log('📈 Estatísticas do dia:')
      console.log(`   • Buscas realizadas: ${stats.searches}`)
      console.log(`   • Alertas gerados: ${stats.alerts}`)
      console.log(`   • Monitoramentos ativos: ${stats.activeMonitoring}`)
      console.log(`   • Emails enviados: ${stats.emailsSent}`)
      
      // Se configurado, enviar relatório por email
      if (process.env.ADMIN_EMAIL && process.env.EMAIL_ENABLED === 'true') {
        await emailService.sendDailyReport(stats)
      }
      
    } catch (error) {
      console.error('Erro ao gerar relatório diário:', error.message)
    }
  }

  // Obter estatísticas diárias
  async getDailyStats() {
    const database = db.getDatabase()
    
    const stats = {
      searches: 0,
      alerts: 0,
      activeMonitoring: 0,
      emailsSent: 0
    }

    try {
      // Buscas do dia
      stats.searches = await new Promise((resolve, reject) => {
        database.get(`
          SELECT COUNT(*) as count 
          FROM flights 
          WHERE date(search_date) = date('now')
        `, (err, row) => {
          if (err) reject(err)
          else resolve(row.count)
        })
      })

      // Alertas do dia
      stats.alerts = await new Promise((resolve, reject) => {
        database.get(`
          SELECT COUNT(*) as count 
          FROM alerts 
          WHERE date(created_at) = date('now')
        `, (err, row) => {
          if (err) reject(err)
          else resolve(row.count)
        })
      })

      // Monitoramentos ativos
      stats.activeMonitoring = await new Promise((resolve, reject) => {
        database.get(`
          SELECT COUNT(*) as count 
          FROM monitoring 
          WHERE active = 1
        `, (err, row) => {
          if (err) reject(err)
          else resolve(row.count)
        })
      })

      // Emails enviados do dia
      stats.emailsSent = await new Promise((resolve, reject) => {
        database.get(`
          SELECT COUNT(*) as count 
          FROM alerts 
          WHERE sent = 1 AND date(sent_at) = date('now')
        `, (err, row) => {
          if (err) reject(err)
          else resolve(row.count)
        })
      })

    } catch (error) {
      console.error('Erro ao obter estatísticas:', error.message)
    }

    return stats
  }

  // Backup do banco de dados
  async backupDatabase() {
    try {
      console.log('💾 Iniciando backup do banco de dados...')
      
      // Implementação simples de backup
      // Em produção, você pode usar ferramentas mais robustas
      const fs = require('fs')
      const path = require('path')
      
      const dbPath = path.join(__dirname, '../database/flights.db')
      const backupPath = path.join(__dirname, '../backups')
      
      // Criar diretório de backup se não existir
      if (!fs.existsSync(backupPath)) {
        fs.mkdirSync(backupPath, { recursive: true })
      }
      
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-')
      const backupFile = path.join(backupPath, `flights_backup_${timestamp}.db`)
      
      // Copiar arquivo do banco
      fs.copyFileSync(dbPath, backupFile)
      
      console.log(`✅ Backup criado: ${backupFile}`)
      
      // Manter apenas os últimos 7 backups
      this.cleanupOldBackups(backupPath)
      
    } catch (error) {
      console.error('Erro no backup do banco:', error.message)
    }
  }

  // Limpar backups antigos
  cleanupOldBackups(backupPath) {
    try {
      const fs = require('fs')
      const path = require('path')
      
      const files = fs.readdirSync(backupPath)
        .filter(file => file.startsWith('flights_backup_'))
        .map(file => ({
          name: file,
          path: path.join(backupPath, file),
          time: fs.statSync(path.join(backupPath, file)).mtime
        }))
        .sort((a, b) => b.time - a.time)
      
      // Manter apenas os 7 mais recentes
      const filesToDelete = files.slice(7)
      
      filesToDelete.forEach(file => {
        fs.unlinkSync(file.path)
        console.log(`🗑️ Backup antigo removido: ${file.name}`)
      })
      
    } catch (error) {
      console.error('Erro ao limpar backups antigos:', error.message)
    }
  }

  // Parar um job específico
  stopJob(name) {
    if (this.jobs.has(name)) {
      this.jobs.get(name).stop()
      console.log(`⏹️ Job '${name}' parado`)
    }
  }

  // Iniciar um job específico
  startJob(name) {
    if (this.jobs.has(name)) {
      this.jobs.get(name).start()
      console.log(`▶️ Job '${name}' iniciado`)
    }
  }

  // Parar todos os jobs
  stopAll() {
    this.jobs.forEach((job, name) => {
      job.stop()
      console.log(`⏹️ Job '${name}' parado`)
    })
    this.isRunning = false
    console.log('🛑 Todos os jobs foram parados')
  }

  // Obter status dos jobs
  getJobsStatus() {
    const status = {}
    this.jobs.forEach((job, name) => {
      status[name] = {
        running: job.running,
        scheduled: job.scheduled
      }
    })
    return status
  }

  // Executar job manualmente
  async runJobManually(name) {
    if (this.jobs.has(name)) {
      console.log(`🔄 Executando job '${name}' manualmente...`)
      
      try {
        switch (name) {
          case 'price-check':
            await this.checkAllMonitoringPrices()
            break
          case 'cleanup':
            await this.cleanupOldData()
            break
          case 'daily-report':
            await this.generateDailyReport()
            break
          case 'backup':
            await this.backupDatabase()
            break
          default:
            throw new Error(`Job '${name}' não reconhecido`)
        }
        
        console.log(`✅ Job '${name}' executado manualmente com sucesso`)
        return { success: true, message: `Job '${name}' executado com sucesso` }
      } catch (error) {
        console.error(`❌ Erro na execução manual do job '${name}':`, error.message)
        return { success: false, error: error.message }
      }
    } else {
      return { success: false, error: `Job '${name}' não encontrado` }
    }
  }
}

module.exports = new SchedulerService()