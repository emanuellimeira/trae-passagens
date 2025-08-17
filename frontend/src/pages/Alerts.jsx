import React, { useState, useEffect } from 'react'
import {
  Box,
  Typography,
  Paper,
  Card,
  CardContent,
  Grid,
  Chip,
  IconButton,
  Button,
  Alert,
  CircularProgress,
  Divider,
  Avatar,
  List,
  ListItem,
  ListItemAvatar,
  ListItemText,
  ListItemSecondaryAction,
  Tabs,
  Tab,
  Badge
} from '@mui/material'
import {
  Notifications,
  NotificationsActive,
  Flight,
  Delete,
  MarkEmailRead,
  TrendingDown,
  Schedule,
  AttachMoney,
  CheckCircle,
  Email
} from '@mui/icons-material'
import dayjs from 'dayjs'
import api from '../services/api'
import toast from 'react-hot-toast'

const Alerts = () => {
  const [alerts, setAlerts] = useState([])
  const [stats, setStats] = useState({})
  const [loading, setLoading] = useState(true)
  const [tabValue, setTabValue] = useState(0)
  const [sendingEmails, setSendingEmails] = useState(false)

  useEffect(() => {
    fetchAlerts()
    fetchStats()
  }, [])

  const fetchAlerts = async () => {
    try {
      const response = await api.get('/alerts')
      if (response.data.success) {
        setAlerts(response.data.alerts)
      }
    } catch (error) {
      console.error('Erro ao buscar alertas:', error)
      toast.error('Erro ao carregar alertas')
    } finally {
      setLoading(false)
    }
  }

  const fetchStats = async () => {
    try {
      const response = await api.get('/alerts/stats')
      if (response.data.success) {
        setStats(response.data.stats)
      }
    } catch (error) {
      console.error('Erro ao buscar estatísticas:', error)
    }
  }

  const handleMarkAsSent = async (alertId) => {
    try {
      await api.put(`/alerts/${alertId}/sent`)
      toast.success('Alerta marcado como enviado!')
      fetchAlerts()
      fetchStats()
    } catch (error) {
      console.error('Erro ao marcar alerta como enviado:', error)
      toast.error('Erro ao atualizar alerta')
    }
  }

  const handleDeleteAlert = async (alertId) => {
    if (window.confirm('Tem certeza que deseja excluir este alerta?')) {
      try {
        await api.delete(`/alerts/${alertId}`)
        toast.success('Alerta excluído com sucesso!')
        fetchAlerts()
        fetchStats()
      } catch (error) {
        console.error('Erro ao excluir alerta:', error)
        toast.error('Erro ao excluir alerta')
      }
    }
  }

  const handleSendPendingEmails = async () => {
    setSendingEmails(true)
    try {
      const response = await api.post('/alerts/send-pending')
      if (response.data.success) {
        toast.success(`${response.data.sent} emails enviados com sucesso!`)
        fetchAlerts()
        fetchStats()
      }
    } catch (error) {
      console.error('Erro ao enviar emails:', error)
      toast.error('Erro ao enviar emails')
    } finally {
      setSendingEmails(false)
    }
  }

  const formatDate = (dateString) => {
    return dayjs(dateString).format('DD/MM/YYYY HH:mm')
  }

  const getFilteredAlerts = () => {
    switch (tabValue) {
      case 0: // Todos
        return alerts
      case 1: // Não enviados
        return alerts.filter(alert => !alert.sent)
      case 2: // Enviados
        return alerts.filter(alert => alert.sent)
      default:
        return alerts
    }
  }

  const pendingAlerts = alerts.filter(alert => !alert.sent)
  const sentAlerts = alerts.filter(alert => alert.sent)

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '50vh' }}>
        <CircularProgress />
      </Box>
    )
  }

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4 }}>
        <Typography variant="h4" component="h1" sx={{ fontWeight: 'bold' }}>
          🔔 Alertas de Preços
        </Typography>
        
        {pendingAlerts.length > 0 && (
          <Button
            variant="contained"
            startIcon={sendingEmails ? <CircularProgress size={20} /> : <Email />}
            onClick={handleSendPendingEmails}
            disabled={sendingEmails}
            sx={{ fontWeight: 'bold', borderRadius: 2 }}
          >
            {sendingEmails ? 'Enviando...' : `Enviar ${pendingAlerts.length} Emails`}
          </Button>
        )}
      </Box>

      {/* Estatísticas */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} md={3}>
          <Card elevation={2} sx={{ borderRadius: 3, textAlign: 'center', p: 2 }}>
            <Avatar sx={{ width: 50, height: 50, backgroundColor: 'primary.main', margin: '0 auto 16px' }}>
              <Notifications />
            </Avatar>
            <Typography variant="h4" sx={{ fontWeight: 'bold', color: 'primary.main' }}>
              {stats.total || 0}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Total de Alertas
            </Typography>
          </Card>
        </Grid>
        
        <Grid item xs={12} md={3}>
          <Card elevation={2} sx={{ borderRadius: 3, textAlign: 'center', p: 2 }}>
            <Avatar sx={{ width: 50, height: 50, backgroundColor: 'warning.main', margin: '0 auto 16px' }}>
              <Schedule />
            </Avatar>
            <Typography variant="h4" sx={{ fontWeight: 'bold', color: 'warning.main' }}>
              {stats.pending || 0}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Pendentes
            </Typography>
          </Card>
        </Grid>
        
        <Grid item xs={12} md={3}>
          <Card elevation={2} sx={{ borderRadius: 3, textAlign: 'center', p: 2 }}>
            <Avatar sx={{ width: 50, height: 50, backgroundColor: 'success.main', margin: '0 auto 16px' }}>
              <CheckCircle />
            </Avatar>
            <Typography variant="h4" sx={{ fontWeight: 'bold', color: 'success.main' }}>
              {stats.sent || 0}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Enviados
            </Typography>
          </Card>
        </Grid>
        
        <Grid item xs={12} md={3}>
          <Card elevation={2} sx={{ borderRadius: 3, textAlign: 'center', p: 2 }}>
            <Avatar sx={{ width: 50, height: 50, backgroundColor: 'info.main', margin: '0 auto 16px' }}>
              <TrendingDown />
            </Avatar>
            <Typography variant="h4" sx={{ fontWeight: 'bold', color: 'info.main' }}>
              30%
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Economia Média
            </Typography>
          </Card>
        </Grid>
      </Grid>

      {/* Tabs */}
      <Paper elevation={2} sx={{ borderRadius: 3 }}>
        <Tabs
          value={tabValue}
          onChange={(e, newValue) => setTabValue(newValue)}
          sx={{ borderBottom: 1, borderColor: 'divider', px: 2 }}
        >
          <Tab
            label={
              <Badge badgeContent={alerts.length} color="primary">
                Todos
              </Badge>
            }
          />
          <Tab
            label={
              <Badge badgeContent={pendingAlerts.length} color="warning">
                Pendentes
              </Badge>
            }
          />
          <Tab
            label={
              <Badge badgeContent={sentAlerts.length} color="success">
                Enviados
              </Badge>
            }
          />
        </Tabs>

        {/* Lista de Alertas */}
        <Box sx={{ p: 2 }}>
          {getFilteredAlerts().length === 0 ? (
            <Box sx={{ textAlign: 'center', py: 6 }}>
              <NotificationsActive sx={{ fontSize: 60, color: 'grey.400', mb: 2 }} />
              <Typography variant="h6" color="text.secondary" gutterBottom>
                {tabValue === 1 ? 'Nenhum alerta pendente' : 
                 tabValue === 2 ? 'Nenhum alerta enviado' : 
                 'Nenhum alerta encontrado'}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {tabValue === 0 && 'Crie monitoramentos para receber alertas quando os preços caírem'}
              </Typography>
            </Box>
          ) : (
            <List>
              {getFilteredAlerts().map((alert, index) => (
                <React.Fragment key={alert.id}>
                  <ListItem
                    sx={{
                      borderRadius: 2,
                      mb: 1,
                      backgroundColor: alert.sent ? 'grey.50' : 'warning.50',
                      border: '1px solid',
                      borderColor: alert.sent ? 'grey.200' : 'warning.200'
                    }}
                  >
                    <ListItemAvatar>
                      <Avatar
                        sx={{
                          backgroundColor: alert.sent ? 'success.main' : 'warning.main'
                        }}
                      >
                        {alert.sent ? <CheckCircle /> : <NotificationsActive />}
                      </Avatar>
                    </ListItemAvatar>
                    
                    <ListItemText
                      primary={
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                          <Flight sx={{ fontSize: 16, color: 'primary.main' }} />
                          <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>
                            {alert.origin} → {alert.destination}
                          </Typography>
                          <Chip
                            label={alert.sent ? 'Enviado' : 'Pendente'}
                            size="small"
                            color={alert.sent ? 'success' : 'warning'}
                            variant="outlined"
                          />
                        </Box>
                      }
                      secondary={
                        <Box>
                          <Typography variant="body2" sx={{ mb: 1 }}>
                            {alert.message}
                          </Typography>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                            <Typography variant="caption" color="text.secondary">
                              📅 {formatDate(alert.created_at)}
                            </Typography>
                            {alert.email && (
                              <Typography variant="caption" color="text.secondary">
                                📧 {alert.email}
                              </Typography>
                            )}
                          </Box>
                        </Box>
                      }
                    />
                    
                    <ListItemSecondaryAction>
                      <Box sx={{ display: 'flex', gap: 1 }}>
                        {!alert.sent && (
                          <IconButton
                            size="small"
                            onClick={() => handleMarkAsSent(alert.id)}
                            color="success"
                            title="Marcar como enviado"
                          >
                            <MarkEmailRead fontSize="small" />
                          </IconButton>
                        )}
                        
                        <IconButton
                          size="small"
                          onClick={() => handleDeleteAlert(alert.id)}
                          color="error"
                          title="Excluir alerta"
                        >
                          <Delete fontSize="small" />
                        </IconButton>
                      </Box>
                    </ListItemSecondaryAction>
                  </ListItem>
                  
                  {index < getFilteredAlerts().length - 1 && (
                    <Divider sx={{ my: 1 }} />
                  )}
                </React.Fragment>
              ))}
            </List>
          )}
        </Box>
      </Paper>

      {/* Informações adicionais */}
      {alerts.length > 0 && (
        <Alert
          severity="info"
          sx={{ mt: 3, borderRadius: 2 }}
          icon={<Notifications />}
        >
          <Typography variant="body2">
            <strong>Dica:</strong> Os alertas são gerados automaticamente quando encontramos preços abaixo do valor máximo definido nos seus monitoramentos. 
            Você pode configurar o envio automático de emails nas configurações.
          </Typography>
        </Alert>
      )}
    </Box>
  )
}

export default Alerts