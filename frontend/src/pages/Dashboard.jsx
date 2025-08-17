import React, { useState, useEffect } from 'react'
import {
  Box,
  Typography,
  Paper,
  Card,
  CardContent,
  Grid,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  CircularProgress,
  Alert,
  Chip,
  Avatar,
  List,
  ListItem,
  ListItemAvatar,
  ListItemText,
  Divider,
  Button
} from '@mui/material'
import {
  TrendingUp,
  TrendingDown,
  Flight,
  MonitorHeart,
  Notifications,
  AttachMoney,
  Schedule,
  Analytics,
  FlightTakeoff,
  FlightLand,
  DateRange,
  PriceCheck
} from '@mui/icons-material'
import dayjs from 'dayjs'
import api from '../services/api'
import toast from 'react-hot-toast'

const Dashboard = () => {
  const [loading, setLoading] = useState(true)
  const [priceHistory, setPriceHistory] = useState([])
  const [monitoring, setMonitoring] = useState([])
  const [alerts, setAlerts] = useState([])
  const [selectedRoute, setSelectedRoute] = useState('')
  const [stats, setStats] = useState({
    totalSearches: 0,
    activeMonitoring: 0,
    totalAlerts: 0,
    averageSavings: 0
  })

  useEffect(() => {
    fetchDashboardData()
  }, [])

  const fetchDashboardData = async () => {
    try {
      setLoading(true)
      
      // Buscar dados de monitoramento
      const monitoringResponse = await api.get('/monitoring')
      if (monitoringResponse.data.success) {
        setMonitoring(monitoringResponse.data.monitoring)
      }

      // Buscar alertas
      const alertsResponse = await api.get('/alerts')
      if (alertsResponse.data.success) {
        setAlerts(alertsResponse.data.alerts)
      }

      // Buscar histórico de preços
      const historyResponse = await api.get('/flights/history')
      if (historyResponse.data.success) {
        setPriceHistory(historyResponse.data.history)
      }

      // Calcular estatísticas
      calculateStats(monitoringResponse.data.monitoring || [], alertsResponse.data.alerts || [])
      
    } catch (error) {
      console.error('Erro ao carregar dados do dashboard:', error)
      toast.error('Erro ao carregar dados do dashboard')
    } finally {
      setLoading(false)
    }
  }

  const calculateStats = (monitoringData, alertsData) => {
    const activeMonitoring = monitoringData.filter(m => m.active).length
    const totalAlerts = alertsData.length
    const pendingAlerts = alertsData.filter(a => !a.sent).length
    
    setStats({
      totalSearches: priceHistory.length,
      activeMonitoring,
      totalAlerts,
      pendingAlerts,
      averageSavings: 25 // Valor simulado
    })
  }

  const getUniqueRoutes = () => {
    const routes = new Set()
    monitoring.forEach(m => {
      routes.add(`${m.origin} → ${m.destination}`)
    })
    return Array.from(routes)
  }

  const getFilteredPriceHistory = () => {
    if (!selectedRoute) return priceHistory
    const [origin, destination] = selectedRoute.split(' → ')
    return priceHistory.filter(h => h.origin === origin && h.destination === destination)
  }

  const getRecentActivity = () => {
    const activities = []
    
    // Adicionar monitoramentos recentes
    monitoring.slice(0, 3).forEach(m => {
      activities.push({
        type: 'monitoring',
        title: `Monitoramento criado: ${m.origin} → ${m.destination}`,
        subtitle: `Preço máximo: R$ ${m.max_price}`,
        date: m.created_at,
        icon: <MonitorHeart />,
        color: 'primary'
      })
    })

    // Adicionar alertas recentes
    alerts.slice(0, 3).forEach(a => {
      activities.push({
        type: 'alert',
        title: `Alerta de preço: ${a.origin} → ${a.destination}`,
        subtitle: a.message,
        date: a.created_at,
        icon: <Notifications />,
        color: a.sent ? 'success' : 'warning'
      })
    })

    // Ordenar por data
    return activities.sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 5)
  }

  const formatDate = (dateString) => {
    return dayjs(dateString).format('DD/MM/YYYY HH:mm')
  }

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value)
  }

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '50vh' }}>
        <CircularProgress />
      </Box>
    )
  }

  return (
    <Box>
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" component="h1" sx={{ fontWeight: 'bold', mb: 1 }}>
          📊 Dashboard
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Acompanhe suas pesquisas, monitoramentos e alertas de preços
        </Typography>
      </Box>

      {/* Estatísticas Principais */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} md={3}>
          <Card elevation={2} sx={{ borderRadius: 3, textAlign: 'center', p: 2 }}>
            <Avatar sx={{ width: 50, height: 50, backgroundColor: 'primary.main', margin: '0 auto 16px' }}>
              <Flight />
            </Avatar>
            <Typography variant="h4" sx={{ fontWeight: 'bold', color: 'primary.main' }}>
              {stats.totalSearches}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Pesquisas Realizadas
            </Typography>
          </Card>
        </Grid>
        
        <Grid item xs={12} md={3}>
          <Card elevation={2} sx={{ borderRadius: 3, textAlign: 'center', p: 2 }}>
            <Avatar sx={{ width: 50, height: 50, backgroundColor: 'success.main', margin: '0 auto 16px' }}>
              <MonitorHeart />
            </Avatar>
            <Typography variant="h4" sx={{ fontWeight: 'bold', color: 'success.main' }}>
              {stats.activeMonitoring}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Monitoramentos Ativos
            </Typography>
          </Card>
        </Grid>
        
        <Grid item xs={12} md={3}>
          <Card elevation={2} sx={{ borderRadius: 3, textAlign: 'center', p: 2 }}>
            <Avatar sx={{ width: 50, height: 50, backgroundColor: 'warning.main', margin: '0 auto 16px' }}>
              <Notifications />
            </Avatar>
            <Typography variant="h4" sx={{ fontWeight: 'bold', color: 'warning.main' }}>
              {stats.totalAlerts}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Alertas Gerados
            </Typography>
          </Card>
        </Grid>
        
        <Grid item xs={12} md={3}>
          <Card elevation={2} sx={{ borderRadius: 3, textAlign: 'center', p: 2 }}>
            <Avatar sx={{ width: 50, height: 50, backgroundColor: 'info.main', margin: '0 auto 16px' }}>
              <TrendingDown />
            </Avatar>
            <Typography variant="h4" sx={{ fontWeight: 'bold', color: 'info.main' }}>
              {stats.averageSavings}%
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Economia Média
            </Typography>
          </Card>
        </Grid>
      </Grid>

      <Grid container spacing={3}>
        {/* Histórico de Preços */}
        <Grid item xs={12} lg={8}>
          <Paper elevation={2} sx={{ borderRadius: 3, p: 3 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
              <Typography variant="h6" sx={{ fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: 1 }}>
                <Analytics /> Histórico de Preços
              </Typography>
              
              <FormControl size="small" sx={{ minWidth: 200 }}>
                <InputLabel>Filtrar por Rota</InputLabel>
                <Select
                  value={selectedRoute}
                  onChange={(e) => setSelectedRoute(e.target.value)}
                  label="Filtrar por Rota"
                >
                  <MenuItem value="">Todas as rotas</MenuItem>
                  {getUniqueRoutes().map((route) => (
                    <MenuItem key={route} value={route}>
                      {route}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Box>

            {getFilteredPriceHistory().length === 0 ? (
              <Box sx={{ textAlign: 'center', py: 4 }}>
                <Analytics sx={{ fontSize: 60, color: 'grey.400', mb: 2 }} />
                <Typography variant="h6" color="text.secondary" gutterBottom>
                  Nenhum histórico encontrado
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Realize algumas pesquisas para ver o histórico de preços
                </Typography>
              </Box>
            ) : (
              <Box>
                {/* Simulação de gráfico com cards */}
                <Grid container spacing={2}>
                  {getFilteredPriceHistory().slice(0, 6).map((item, index) => (
                    <Grid item xs={12} sm={6} md={4} key={index}>
                      <Card 
                        variant="outlined" 
                        sx={{ 
                          borderRadius: 2,
                          '&:hover': { boxShadow: 2 }
                        }}
                      >
                        <CardContent sx={{ p: 2 }}>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                            <FlightTakeoff sx={{ fontSize: 16, color: 'primary.main' }} />
                            <Typography variant="subtitle2" sx={{ fontWeight: 'bold' }}>
                              {item.origin}
                            </Typography>
                            <FlightLand sx={{ fontSize: 16, color: 'primary.main' }} />
                            <Typography variant="subtitle2" sx={{ fontWeight: 'bold' }}>
                              {item.destination}
                            </Typography>
                          </Box>
                          
                          <Typography variant="h6" color="primary.main" sx={{ fontWeight: 'bold', mb: 1 }}>
                            {formatCurrency(item.price)}
                          </Typography>
                          
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <DateRange sx={{ fontSize: 14, color: 'text.secondary' }} />
                            <Typography variant="caption" color="text.secondary">
                              {formatDate(item.search_date)}
                            </Typography>
                          </Box>
                        </CardContent>
                      </Card>
                    </Grid>
                  ))}
                </Grid>
                
                {getFilteredPriceHistory().length > 6 && (
                  <Box sx={{ textAlign: 'center', mt: 2 }}>
                    <Button variant="outlined" size="small">
                      Ver mais resultados
                    </Button>
                  </Box>
                )}
              </Box>
            )}
          </Paper>
        </Grid>

        {/* Atividade Recente */}
        <Grid item xs={12} lg={4}>
          <Paper elevation={2} sx={{ borderRadius: 3, p: 3 }}>
            <Typography variant="h6" sx={{ fontWeight: 'bold', mb: 3, display: 'flex', alignItems: 'center', gap: 1 }}>
              <Schedule /> Atividade Recente
            </Typography>

            {getRecentActivity().length === 0 ? (
              <Box sx={{ textAlign: 'center', py: 4 }}>
                <Schedule sx={{ fontSize: 40, color: 'grey.400', mb: 1 }} />
                <Typography variant="body2" color="text.secondary">
                  Nenhuma atividade recente
                </Typography>
              </Box>
            ) : (
              <List sx={{ p: 0 }}>
                {getRecentActivity().map((activity, index) => (
                  <React.Fragment key={index}>
                    <ListItem sx={{ px: 0, py: 1 }}>
                      <ListItemAvatar>
                        <Avatar 
                          sx={{ 
                            width: 40, 
                            height: 40, 
                            backgroundColor: `${activity.color}.main` 
                          }}
                        >
                          {activity.icon}
                        </Avatar>
                      </ListItemAvatar>
                      
                      <ListItemText
                        primary={
                          <Typography variant="body2" sx={{ fontWeight: 'medium' }}>
                            {activity.title}
                          </Typography>
                        }
                        secondary={
                          <Box>
                            <Typography variant="caption" color="text.secondary">
                              {activity.subtitle}
                            </Typography>
                            <br />
                            <Typography variant="caption" color="text.secondary">
                              {formatDate(activity.date)}
                            </Typography>
                          </Box>
                        }
                      />
                    </ListItem>
                    
                    {index < getRecentActivity().length - 1 && (
                      <Divider sx={{ my: 1 }} />
                    )}
                  </React.Fragment>
                ))}
              </List>
            )}
          </Paper>
        </Grid>
      </Grid>

      {/* Dicas e Informações */}
      <Alert
        severity="info"
        sx={{ mt: 3, borderRadius: 2 }}
        icon={<PriceCheck />}
      >
        <Typography variant="body2">
          <strong>Dica:</strong> Configure monitoramentos para rotas que você viaja frequentemente. 
          Nosso sistema verifica os preços automaticamente e envia alertas quando encontra ofertas especiais.
        </Typography>
      </Alert>
    </Box>
  )
}

export default Dashboard