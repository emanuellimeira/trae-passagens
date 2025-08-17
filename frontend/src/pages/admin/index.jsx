import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Box,
  Typography,
  Paper,
  Grid,
  Card,
  CardContent,
  CircularProgress,
  Alert,
  Tabs,
  Tab
} from '@mui/material'
import {
  Person,
  AdminPanelSettings,
  History,
  CheckCircle,
  Block,
  Group,
  Description,
  BarChart
} from '@mui/icons-material'
import Users from './Users'
import Logs from './Logs'
import api from '../../services/api'

const Admin = () => {
  const [activeTab, setActiveTab] = useState('dashboard')
  const [loading, setLoading] = useState(true)
  const [dashboardData, setDashboardData] = useState(null)
  const navigate = useNavigate()

  useEffect(() => {
    const token = localStorage.getItem('token')
    if (!token) {
      navigate('/login')
      return
    }

    fetchDashboardData()
  }, [navigate])

  const fetchDashboardData = async () => {
    try {
      setLoading(true)
      const response = await api.get('/admin')
      setDashboardData(response.data)
    } catch (error) {
      console.error('Erro ao carregar dados do dashboard:', error)
      if (error.response?.status === 403) {
        alert('Acesso negado. Você não tem permissão para acessar esta página.')
        navigate('/')
      }
    } finally {
      setLoading(false)
    }
  }

  const renderTabContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return (
          <Grid container spacing={3}>
            <Grid item xs={12} md={4}>
              <Card>
                <CardContent>
                  <Box sx={{ display: 'flex', alignItems: 'center' }}>
                    <Person sx={{ fontSize: 40, color: 'primary.main', mr: 2 }} />
                    <Box>
                      <Typography variant="h4" sx={{ fontWeight: 'bold' }}>
                        {dashboardData?.totalUsers || 0}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        Total de Usuários
                      </Typography>
                    </Box>
                  </Box>
                </CardContent>
              </Card>
            </Grid>
            
            <Grid item xs={12} md={4}>
              <Card>
                <CardContent>
                  <Box sx={{ display: 'flex', alignItems: 'center' }}>
                    <CheckCircle sx={{ fontSize: 40, color: 'success.main', mr: 2 }} />
                    <Box>
                      <Typography variant="h4" sx={{ fontWeight: 'bold' }}>
                        {dashboardData?.activeUsers || 0}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        Usuários Ativos
                      </Typography>
                    </Box>
                  </Box>
                </CardContent>
              </Card>
            </Grid>
            
            <Grid item xs={12} md={4}>
              <Card>
                <CardContent>
                  <Box sx={{ display: 'flex', alignItems: 'center' }}>
                    <Block sx={{ fontSize: 40, color: 'error.main', mr: 2 }} />
                    <Box>
                      <Typography variant="h4" sx={{ fontWeight: 'bold' }}>
                        {dashboardData?.blockedUsers || 0}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        Usuários Bloqueados
                      </Typography>
                    </Box>
                  </Box>
                </CardContent>
              </Card>
            </Grid>
          </Grid>
        )
      case 'users':
        return <Users />
      case 'logs':
        return <Logs />
      default:
        return null
    }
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
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 4 }}>
        <AdminPanelSettings sx={{ fontSize: 40, color: 'primary.main', mr: 2 }} />
        <Typography variant="h4" component="h1" sx={{ fontWeight: 'bold' }}>
          Painel Administrativo
        </Typography>
      </Box>

      {/* Tabs de navegação */}
      <Paper sx={{ mb: 3 }}>
        <Tabs 
          value={activeTab} 
          onChange={(e, newValue) => setActiveTab(newValue)}
          variant="fullWidth"
        >
          <Tab 
            label="Dashboard" 
            value="dashboard"
            icon={<BarChart />} 
          />
          <Tab 
            label="Usuários" 
            value="users"
            icon={<Group />} 
          />
          <Tab 
            label="Logs" 
            value="logs"
            icon={<Description />} 
          />
        </Tabs>
      </Paper>

      {/* Conteúdo das tabs */}
      {renderTabContent()}
    </Box>
  )
}

export default Admin