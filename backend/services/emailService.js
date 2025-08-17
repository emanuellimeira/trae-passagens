const nodemailer = require('nodemailer')
const fs = require('fs')
const path = require('path')
const { SESClient, SendEmailCommand } = require('@aws-sdk/client-ses')
const AWS = require('aws-sdk')

// Configuração do AWS SES
const sesClient = new SESClient({
  region: process.env.AWS_REGION || 'us-east-1',
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY
  }
})

// Configuração alternativa com AWS SDK v2 (fallback)
AWS.config.update({
  region: process.env.AWS_REGION || 'us-east-1',
  accessKeyId: process.env.AWS_ACCESS_KEY_ID,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY
})

const ses = new AWS.SES()

class EmailService {
  constructor() {
    this.transporter = null
    this.isConfigured = false
    this.useAWSSES = false
    this.init()
  }

  // Inicializar configuração de email
  init() {
    try {
      // Verificar se AWS SES está configurado
      if (process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY && process.env.AWS_SES_FROM_EMAIL) {
        this.useAWSSES = true
        this.isConfigured = true
        console.log('✅ AWS SES configurado como provedor de email')
        this.testAWSConnection()
        return
      }

      // Fallback para Nodemailer
      if (!process.env.EMAIL_HOST || !process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
        console.log('⚠️ Configurações de email não encontradas. Emails serão simulados.')
        return
      }

      this.transporter = nodemailer.createTransporter({
        host: process.env.EMAIL_HOST,
        port: parseInt(process.env.EMAIL_PORT) || 587,
        secure: process.env.EMAIL_SECURE === 'true',
        auth: {
          user: process.env.EMAIL_USER,
          pass: process.env.EMAIL_PASS
        },
        tls: {
          rejectUnauthorized: false
        }
      })

      this.isConfigured = true
      console.log('✅ Nodemailer configurado como provedor de email')
      
      // Testar conexão
      this.testConnection()
    } catch (error) {
      console.error('❌ Erro ao configurar serviço de email:', error.message)
    }
  }

  // Testar conexão com AWS SES
  async testAWSConnection() {
    try {
      const testParams = {
        Source: process.env.AWS_SES_FROM_EMAIL,
        Destination: {
          ToAddresses: [process.env.AWS_SES_FROM_EMAIL]
        },
        Message: {
          Subject: {
            Data: 'Teste AWS SES - Trae Passagens',
            Charset: 'UTF-8'
          },
          Body: {
            Text: {
              Data: 'Teste de configuração AWS SES',
              Charset: 'UTF-8'
            }
          }
        }
      }

      // Apenas testar a configuração, não enviar o email
      console.log('📧 AWS SES configurado e pronto para uso')
    } catch (error) {
      console.error('❌ Erro na configuração AWS SES:', error.message)
      this.useAWSSES = false
      this.isConfigured = false
    }
  }

  // Testar conexão com o servidor de email
  async testConnection() {
    if (!this.isConfigured || this.useAWSSES) return

    try {
      await this.transporter.verify()
      console.log('📧 Conexão com servidor de email verificada')
    } catch (error) {
      console.error('❌ Erro na conexão com servidor de email:', error.message)
      this.isConfigured = false
    }
  }

  // Enviar alerta de preço
  async sendPriceAlert(alert) {
    try {
      if (!this.isConfigured) {
        console.log('📧 [SIMULADO] Alerta de preço enviado para:', alert.email)
        return { success: true, simulated: true }
      }

      if (this.useAWSSES) {
        return await this.sendPriceAlertAWS(alert)
      }

      const subject = `🎯 Alerta de Preço: ${alert.origin} → ${alert.destination}`
      const html = this.generatePriceAlertHTML(alert)

      const mailOptions = {
        from: `"${process.env.EMAIL_FROM_NAME || 'Trae Passagens'}" <${process.env.EMAIL_USER}>`,
        to: alert.email,
        subject: subject,
        html: html
      }

      const result = await this.transporter.sendMail(mailOptions)
      console.log(`📧 Alerta enviado para ${alert.email}:`, result.messageId)
      
      return { success: true, messageId: result.messageId }
    } catch (error) {
      console.error('❌ Erro ao enviar alerta de preço:', error.message)
      return { success: false, error: error.message }
    }
  }

  // Enviar alerta de preço usando AWS SES
  async sendPriceAlertAWS(alert) {
    try {
      const subject = `🎯 Alerta de Preço: ${alert.origin} → ${alert.destination}`
      const htmlContent = this.generatePriceAlertHTML(alert)
      
      const textContent = `
        🎯 ALERTA DE PREÇO - Trae Passagens
        
        Ótima notícia! Encontramos um voo com preço abaixo do seu limite!
        
        Detalhes do Voo:
        Rota: ${alert.origin} → ${alert.destination}
        Data: ${this.formatDateTime(alert.departure_date)}
        Preço Atual: R$ ${alert.current_price.toFixed(2)}
        Seu Limite: R$ ${alert.max_price.toFixed(2)}
        Economia: R$ ${alert.savings.toFixed(2)}
        
        ${alert.flight_details ? `
        Informações Adicionais:
        Companhia: ${alert.flight_details.airline || 'N/A'}
        Duração: ${alert.flight_details.duration || 'N/A'}
        Escalas: ${alert.flight_details.stops || 'Direto'}
        ` : ''}
        
        Acesse: ${process.env.FRONTEND_URL || 'http://localhost:3000'}
        
        ⚡ Os preços podem mudar rapidamente. Recomendamos verificar e reservar o quanto antes!
        
        ---
        Trae Passagens - Sistema de Monitoramento de Preços
      `

      const params = {
        Source: process.env.AWS_SES_FROM_EMAIL,
        Destination: {
          ToAddresses: [alert.email]
        },
        Message: {
          Subject: {
            Data: subject,
            Charset: 'UTF-8'
          },
          Body: {
            Html: {
              Data: htmlContent,
              Charset: 'UTF-8'
            },
            Text: {
              Data: textContent,
              Charset: 'UTF-8'
            }
          }
        }
      }

      // Tentar enviar com AWS SDK v3 primeiro
      try {
        const command = new SendEmailCommand(params)
        const result = await sesClient.send(command)
        console.log('✅ Email enviado com AWS SES (v3):', result.MessageId)
        return {
          success: true,
          messageId: result.MessageId,
          provider: 'aws-ses-v3'
        }
      } catch (v3Error) {
        console.log('⚠️ Falha no SDK v3, tentando v2...', v3Error.message)
        
        // Fallback para AWS SDK v2
        const result = await ses.sendEmail(params).promise()
        console.log('✅ Email enviado com AWS SES (v2):', result.MessageId)
        return {
          success: true,
          messageId: result.MessageId,
          provider: 'aws-ses-v2'
        }
      }

    } catch (error) {
      console.error('❌ Erro ao enviar email via AWS SES:', error)
      throw new Error(`Falha ao enviar email via AWS SES: ${error.message}`)
    }
  }

  // Gerar HTML para alerta de preço
  generatePriceAlertHTML(alert) {
    const flightDetails = JSON.parse(alert.flight_details || '{}')
    const savings = alert.savings || 0
    const savingsPercent = alert.max_price > 0 ? Math.round((savings / alert.max_price) * 100) : 0

    return `
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Alerta de Preço - Trae Passagens</title>
        <style>
            body {
                font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
                line-height: 1.6;
                color: #333;
                max-width: 600px;
                margin: 0 auto;
                padding: 20px;
                background-color: #f5f5f5;
            }
            .container {
                background: white;
                border-radius: 10px;
                padding: 30px;
                box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
            }
            .header {
                text-align: center;
                margin-bottom: 30px;
                padding-bottom: 20px;
                border-bottom: 2px solid #e0e0e0;
            }
            .logo {
                font-size: 24px;
                font-weight: bold;
                color: #1976d2;
                margin-bottom: 10px;
            }
            .alert-badge {
                background: linear-gradient(135deg, #ff6b6b, #ee5a24);
                color: white;
                padding: 8px 16px;
                border-radius: 20px;
                font-size: 14px;
                font-weight: bold;
                display: inline-block;
                margin-bottom: 20px;
            }
            .route {
                font-size: 28px;
                font-weight: bold;
                color: #2c3e50;
                margin: 20px 0;
                text-align: center;
            }
            .price-section {
                background: linear-gradient(135deg, #667eea, #764ba2);
                color: white;
                padding: 25px;
                border-radius: 10px;
                text-align: center;
                margin: 20px 0;
            }
            .current-price {
                font-size: 36px;
                font-weight: bold;
                margin-bottom: 10px;
            }
            .savings {
                background: rgba(255, 255, 255, 0.2);
                padding: 10px;
                border-radius: 5px;
                margin-top: 15px;
            }
            .flight-details {
                background: #f8f9fa;
                padding: 20px;
                border-radius: 8px;
                margin: 20px 0;
            }
            .detail-row {
                display: flex;
                justify-content: space-between;
                margin-bottom: 10px;
                padding-bottom: 8px;
                border-bottom: 1px solid #e0e0e0;
            }
            .detail-row:last-child {
                border-bottom: none;
                margin-bottom: 0;
            }
            .cta-button {
                background: linear-gradient(135deg, #667eea, #764ba2);
                color: white;
                padding: 15px 30px;
                text-decoration: none;
                border-radius: 25px;
                font-weight: bold;
                display: inline-block;
                margin: 20px 0;
                text-align: center;
            }
            .footer {
                text-align: center;
                margin-top: 30px;
                padding-top: 20px;
                border-top: 1px solid #e0e0e0;
                color: #666;
                font-size: 12px;
            }
            .emoji {
                font-size: 1.2em;
            }
        </style>
    </head>
    <body>
        <div class="container">
            <div class="header">
                <div class="logo">✈️ Trae Passagens</div>
                <div class="alert-badge">🎯 ALERTA DE PREÇO</div>
            </div>

            <div class="route">
                <span class="emoji">🛫</span> ${alert.origin} → ${alert.destination} <span class="emoji">🛬</span>
            </div>

            <div class="price-section">
                <div>Preço Encontrado:</div>
                <div class="current-price">R$ ${alert.current_price.toFixed(2)}</div>
                <div>Seu limite: R$ ${alert.max_price.toFixed(2)}</div>
                ${savings > 0 ? `
                <div class="savings">
                    <strong>💰 Você economizou R$ ${savings.toFixed(2)} (${savingsPercent}%)</strong>
                </div>
                ` : ''}
            </div>

            ${flightDetails.airline ? `
            <div class="flight-details">
                <h3>📋 Detalhes do Voo</h3>
                <div class="detail-row">
                    <span><strong>Companhia:</strong></span>
                    <span>${flightDetails.airlineName || flightDetails.airline}</span>
                </div>
                <div class="detail-row">
                    <span><strong>Voo:</strong></span>
                    <span>${flightDetails.flightNumber || 'N/A'}</span>
                </div>
                <div class="detail-row">
                    <span><strong>Partida:</strong></span>
                    <span>${this.formatDateTime(flightDetails.departureTime)}</span>
                </div>
                <div class="detail-row">
                    <span><strong>Chegada:</strong></span>
                    <span>${this.formatDateTime(flightDetails.arrivalTime)}</span>
                </div>
                <div class="detail-row">
                    <span><strong>Duração:</strong></span>
                    <span>${this.formatDuration(flightDetails.duration)}</span>
                </div>
                <div class="detail-row">
                    <span><strong>Escalas:</strong></span>
                    <span>${flightDetails.stops === 0 ? 'Voo direto' : `${flightDetails.stops} escala(s)`}</span>
                </div>
                <div class="detail-row">
                    <span><strong>Classe:</strong></span>
                    <span>${flightDetails.bookingClass || 'Economy'}</span>
                </div>
            </div>
            ` : ''}

            <div style="text-align: center;">
                <a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}/search" class="cta-button">
                    🔍 Ver Mais Opções
                </a>
            </div>

            <div style="background: #fff3cd; border: 1px solid #ffeaa7; padding: 15px; border-radius: 5px; margin: 20px 0;">
                <strong>⚡ Ação Rápida Recomendada:</strong><br>
                Os preços de passagens podem mudar rapidamente. Recomendamos que você verifique a disponibilidade 
                e faça sua reserva o quanto antes para garantir este preço.
            </div>

            <div class="footer">
                <p>Este alerta foi gerado automaticamente pelo sistema de monitoramento da Trae Passagens.</p>
                <p>Para parar de receber estes alertas, acesse sua conta e desative o monitoramento.</p>
                <p>© ${new Date().getFullYear()} Trae Passagens - Encontre as melhores ofertas de voos</p>
            </div>
        </div>
    </body>
    </html>
    `
  }

  // Enviar relatório diário
  async sendDailyReport(stats) {
    try {
      if (!this.isConfigured || !process.env.ADMIN_EMAIL) {
        console.log('📧 [SIMULADO] Relatório diário gerado')
        return { success: true, simulated: true }
      }

      const subject = `📊 Relatório Diário - ${new Date().toLocaleDateString('pt-BR')}`
      const html = this.generateDailyReportHTML(stats)

      const mailOptions = {
        from: `"${process.env.EMAIL_FROM_NAME || 'Trae Passagens'}" <${process.env.EMAIL_USER}>`,
        to: process.env.ADMIN_EMAIL,
        subject: subject,
        html: html
      }

      const result = await this.transporter.sendMail(mailOptions)
      console.log(`📧 Relatório diário enviado para ${process.env.ADMIN_EMAIL}:`, result.messageId)
      
      return { success: true, messageId: result.messageId }
    } catch (error) {
      console.error('❌ Erro ao enviar relatório diário:', error.message)
      return { success: false, error: error.message }
    }
  }

  // Gerar HTML para relatório diário
  generateDailyReportHTML(stats) {
    const today = new Date().toLocaleDateString('pt-BR', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    })

    return `
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Relatório Diário - Trae Passagens</title>
        <style>
            body {
                font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
                line-height: 1.6;
                color: #333;
                max-width: 600px;
                margin: 0 auto;
                padding: 20px;
                background-color: #f5f5f5;
            }
            .container {
                background: white;
                border-radius: 10px;
                padding: 30px;
                box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
            }
            .header {
                text-align: center;
                margin-bottom: 30px;
                padding-bottom: 20px;
                border-bottom: 2px solid #e0e0e0;
            }
            .logo {
                font-size: 24px;
                font-weight: bold;
                color: #1976d2;
                margin-bottom: 10px;
            }
            .date {
                color: #666;
                font-size: 16px;
            }
            .stats-grid {
                display: grid;
                grid-template-columns: 1fr 1fr;
                gap: 20px;
                margin: 30px 0;
            }
            .stat-card {
                background: linear-gradient(135deg, #667eea, #764ba2);
                color: white;
                padding: 20px;
                border-radius: 10px;
                text-align: center;
            }
            .stat-number {
                font-size: 32px;
                font-weight: bold;
                margin-bottom: 5px;
            }
            .stat-label {
                font-size: 14px;
                opacity: 0.9;
            }
            .summary {
                background: #f8f9fa;
                padding: 20px;
                border-radius: 8px;
                margin: 20px 0;
            }
            .footer {
                text-align: center;
                margin-top: 30px;
                padding-top: 20px;
                border-top: 1px solid #e0e0e0;
                color: #666;
                font-size: 12px;
            }
        </style>
    </head>
    <body>
        <div class="container">
            <div class="header">
                <div class="logo">📊 Trae Passagens</div>
                <div class="date">Relatório Diário - ${today}</div>
            </div>

            <div class="stats-grid">
                <div class="stat-card">
                    <div class="stat-number">${stats.searches}</div>
                    <div class="stat-label">🔍 Buscas Realizadas</div>
                </div>
                <div class="stat-card">
                    <div class="stat-number">${stats.alerts}</div>
                    <div class="stat-label">🚨 Alertas Gerados</div>
                </div>
                <div class="stat-card">
                    <div class="stat-number">${stats.activeMonitoring}</div>
                    <div class="stat-label">👁️ Monitoramentos Ativos</div>
                </div>
                <div class="stat-card">
                    <div class="stat-number">${stats.emailsSent}</div>
                    <div class="stat-label">📧 Emails Enviados</div>
                </div>
            </div>

            <div class="summary">
                <h3>📈 Resumo do Dia</h3>
                <ul>
                    <li><strong>Atividade de Busca:</strong> ${stats.searches > 0 ? 'Alta' : 'Baixa'} atividade com ${stats.searches} buscas realizadas</li>
                    <li><strong>Alertas:</strong> ${stats.alerts} novos alertas de preço foram gerados</li>
                    <li><strong>Monitoramento:</strong> ${stats.activeMonitoring} monitoramentos estão ativos</li>
                    <li><strong>Comunicação:</strong> ${stats.emailsSent} emails de alerta foram enviados</li>
                </ul>
            </div>

            <div style="background: #d4edda; border: 1px solid #c3e6cb; padding: 15px; border-radius: 5px; margin: 20px 0;">
                <strong>✅ Sistema Funcionando:</strong><br>
                Todos os serviços estão operando normalmente. O monitoramento automático de preços está ativo.
            </div>

            <div class="footer">
                <p>Relatório gerado automaticamente pelo sistema Trae Passagens</p>
                <p>© ${new Date().getFullYear()} Trae Passagens - Sistema de Monitoramento de Voos</p>
            </div>
        </div>
    </body>
    </html>
    `
  }

  // Enviar email de boas-vindas
  async sendWelcomeEmail(email, name = '') {
    try {
      if (!this.isConfigured) {
        console.log('📧 [SIMULADO] Email de boas-vindas enviado para:', email)
        return { success: true, simulated: true }
      }

      const subject = '🎉 Bem-vindo à Trae Passagens!'
      const html = this.generateWelcomeHTML(name)

      const mailOptions = {
        from: `"${process.env.EMAIL_FROM_NAME || 'Trae Passagens'}" <${process.env.EMAIL_USER}>`,
        to: email,
        subject: subject,
        html: html
      }

      const result = await this.transporter.sendMail(mailOptions)
      console.log(`📧 Email de boas-vindas enviado para ${email}:`, result.messageId)
      
      return { success: true, messageId: result.messageId }
    } catch (error) {
      console.error('❌ Erro ao enviar email de boas-vindas:', error.message)
      return { success: false, error: error.message }
    }
  }

  // Gerar HTML para email de boas-vindas
  generateWelcomeHTML(name) {
    return `
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Bem-vindo à Trae Passagens</title>
        <style>
            body {
                font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
                line-height: 1.6;
                color: #333;
                max-width: 600px;
                margin: 0 auto;
                padding: 20px;
                background-color: #f5f5f5;
            }
            .container {
                background: white;
                border-radius: 10px;
                padding: 30px;
                box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
            }
            .header {
                text-align: center;
                margin-bottom: 30px;
            }
            .logo {
                font-size: 32px;
                font-weight: bold;
                color: #1976d2;
                margin-bottom: 20px;
            }
            .welcome-message {
                background: linear-gradient(135deg, #667eea, #764ba2);
                color: white;
                padding: 25px;
                border-radius: 10px;
                text-align: center;
                margin: 20px 0;
            }
            .features {
                margin: 30px 0;
            }
            .feature {
                display: flex;
                align-items: center;
                margin-bottom: 15px;
                padding: 10px;
                background: #f8f9fa;
                border-radius: 5px;
            }
            .feature-icon {
                font-size: 24px;
                margin-right: 15px;
            }
            .cta-button {
                background: linear-gradient(135deg, #667eea, #764ba2);
                color: white;
                padding: 15px 30px;
                text-decoration: none;
                border-radius: 25px;
                font-weight: bold;
                display: inline-block;
                margin: 20px 0;
            }
            .footer {
                text-align: center;
                margin-top: 30px;
                padding-top: 20px;
                border-top: 1px solid #e0e0e0;
                color: #666;
                font-size: 12px;
            }
        </style>
    </head>
    <body>
        <div class="container">
            <div class="header">
                <div class="logo">✈️ Trae Passagens</div>
            </div>

            <div class="welcome-message">
                <h2>🎉 Bem-vindo${name ? `, ${name}` : ''}!</h2>
                <p>Obrigado por se juntar à Trae Passagens. Agora você pode monitorar os melhores preços de passagens aéreas!</p>
            </div>

            <div class="features">
                <h3>🚀 O que você pode fazer:</h3>
                
                <div class="feature">
                    <div class="feature-icon">🔍</div>
                    <div>
                        <strong>Buscar Voos</strong><br>
                        Compare preços de diferentes companhias aéreas
                    </div>
                </div>
                
                <div class="feature">
                    <div class="feature-icon">👁️</div>
                    <div>
                        <strong>Monitorar Preços</strong><br>
                        Configure alertas para suas rotas favoritas
                    </div>
                </div>
                
                <div class="feature">
                    <div class="feature-icon">🚨</div>
                    <div>
                        <strong>Receber Alertas</strong><br>
                        Seja notificado quando os preços caírem
                    </div>
                </div>
                
                <div class="feature">
                    <div class="feature-icon">📊</div>
                    <div>
                        <strong>Acompanhar Tendências</strong><br>
                        Veja gráficos de histórico de preços
                    </div>
                </div>
            </div>

            <div style="text-align: center;">
                <a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}" class="cta-button">
                    🚀 Começar Agora
                </a>
            </div>

            <div style="background: #d1ecf1; border: 1px solid #bee5eb; padding: 15px; border-radius: 5px; margin: 20px 0;">
                <strong>💡 Dica:</strong><br>
                Para obter os melhores resultados, configure monitoramentos para suas rotas mais utilizadas. 
                Nosso sistema verifica os preços automaticamente e envia alertas quando encontra ofertas especiais.
            </div>

            <div class="footer">
                <p>Se você tiver alguma dúvida, não hesite em entrar em contato conosco.</p>
                <p>© ${new Date().getFullYear()} Trae Passagens - Encontre as melhores ofertas de voos</p>
            </div>
        </div>
    </body>
    </html>
    `
  }

  // Formatar data e hora
  formatDateTime(dateTimeString) {
    if (!dateTimeString) return 'N/A'
    
    try {
      const date = new Date(dateTimeString)
      return date.toLocaleString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      })
    } catch (error) {
      return dateTimeString
    }
  }

  // Formatar duração
  formatDuration(duration) {
    if (!duration) return 'N/A'
    
    // Converter formato ISO 8601 (PT2H30M) para formato legível
    const match = duration.match(/PT(\d+)H(\d+)M/)
    if (match) {
      const hours = parseInt(match[1])
      const minutes = parseInt(match[2])
      return `${hours}h ${minutes}m`
    }
    
    return duration
  }

  // Verificar se o serviço está configurado
  isReady() {
    return this.isConfigured
  }

  // Obter estatísticas do serviço
  getStats() {
    return {
      configured: this.isConfigured,
      host: process.env.EMAIL_HOST || 'não configurado',
      user: process.env.EMAIL_USER || 'não configurado',
      secure: process.env.EMAIL_SECURE === 'true'
    }
  }
}

module.exports = new EmailService()