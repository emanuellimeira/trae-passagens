import React, { useState, useEffect } from 'react'
import {
  Box,
  Typography,
  Paper,
  Grid,
  TextField,
  Button,
  Card,
  CardContent,
  Chip,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Switch,
  FormControlLabel,
  InputAdornment,
  Alert,
  CircularProgress
} from '@mui/material'
import {
  Add,
  Edit,
  Delete,
  Monitor,
  Flight,
  AttachMoney,
  Email,
  Schedule
} from '@mui/icons-material'
import { DatePicker } from '@mui/x-date-pickers/DatePicker'
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider'
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs'
import dayjs from 'dayjs'
import api from '../services/api'
import toast from 'react-hot-toast'
import { useAuth } from '../contexts/AuthContext'

const Monitoring = () => {
  const { user } = useAuth()
  const [monitorings, setMonitorings] = useState([])
  const [loading, setLoading] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingMonitoring, setEditingMonitoring] = useState(null)
  const [formData, setFormData] = useState({
    origin: '',
    destination: '',
    departureDate: dayjs().add(1, 'day'),
    returnDate: null,
    maxPrice: '',
    email: '',
    roundTrip: false
  })

  useEffect(() => {
    fetchMonitorings()
  }, [])

  const fetchMonitorings = async () => {
    try {
      const response = await api.get('/monitoring')
      if (response.data.success) {
        setMonitorings(response.data.monitoring)
      }
    } catch (error) {
      console.error('Erro ao buscar monitoramentos:', error)
      toast.error('Erro ao carregar monitoramentos')
    } finally {
      setLoading(false)
    }
  }

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }))
  }

  const handleSubmit = async () => {
    if (!formData.origin || !formData.destination || !formData.departureDate || !formData.maxPrice) {
      toast.error('Preencha todos os campos obrigatórios')
      return
    }

    // Verificar se o usuário está logado ou se o email foi fornecido
    if (!user && !formData.email) {
      toast.error('Email é obrigatório para usuários não logados')
      return
    }

    try {
      const data = {
        origin: formData.origin,
        destination: formData.destination,
        departureDate: formData.departureDate.format('YYYY-MM-DD'),
        returnDate: formData.roundTrip && formData.returnDate ? formData.returnDate.format('YYYY-MM-DD') : null,
        maxPrice: parseFloat(formData.maxPrice),
        email: user ? user.email : formData.email
      }

      if (editingMonitoring) {
        await api.put(`/monitoring/${editingMonitoring.id}`, data)
        toast.success('Monitoramento atualizado com sucesso!')
      } else {
        await api.post('/monitoring', data)
        toast.success('Monitoramento criado com sucesso!')
      }

      setDialogOpen(false)
      resetForm()
      fetchMonitorings()
    } catch (error) {
      console.error('Erro ao salvar monitoramento:', error)
      toast.error('Erro ao salvar monitoramento')
    }
  }

  const handleEdit = (monitoring) => {
    setEditingMonitoring(monitoring)
    setFormData({
      origin: monitoring.origin,
      destination: monitoring.destination,
      departureDate: dayjs(monitoring.departure_date),
      returnDate: monitoring.return_date ? dayjs(monitoring.return_date) : null,
      maxPrice: monitoring.max_price.toString(),
      email: monitoring.email || '',
      roundTrip: !!monitoring.return_date
    })
    setDialogOpen(true)
  }

  const handleDelete = async (id) => {
    if (window.confirm('Tem certeza que deseja excluir este monitoramento?')) {
      try {
        await axios.delete(`/api/monitoring/${id}`)
        toast.success('Monitoramento excluído com sucesso!')
        fetchMonitorings()
      } catch (error) {
        console.error('Erro ao excluir monitoramento:', error)
        toast.error('Erro ao excluir monitoramento')
      }
    }
  }

  const handleToggleActive = async (id, currentStatus) => {
    try {
      await api.put(`/monitoring/${id}`, { active: !currentStatus })
      toast.success('Status atualizado com sucesso!')
      fetchMonitorings()
    } catch (error) {
      console.error('Erro ao atualizar status:', error)
      toast.error('Erro ao atualizar status')
    }
  }

  const resetForm = () => {
    setFormData({
      origin: '',
      destination: '',
      departureDate: dayjs().add(1, 'day'),
      returnDate: null,
      maxPrice: '',
      email: '',
      roundTrip: false
    })
    setEditingMonitoring(null)
  }

  const formatPrice = (price) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(price)
  }

  const formatDate = (dateString) => {
    return dayjs(dateString).format('DD/MM/YYYY')
  }

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '50vh' }}>
        <CircularProgress />
      </Box>
    )
  }

  return (
    <LocalizationProvider dateAdapter={AdapterDayjs}>
      <Box>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4 }}>
          <Typography variant="h4" component="h1" sx={{ fontWeight: 'bold' }}>
            📊 Monitoramento de Preços
          </Typography>
          
          <Button
            variant="contained"
            startIcon={<Add />}
            onClick={() => {
              resetForm()
              setDialogOpen(true)
            }}
            sx={{ fontWeight: 'bold', borderRadius: 2 }}
          >
            Novo Monitoramento
          </Button>
        </Box>

        {monitorings.length === 0 ? (
          <Paper elevation={1} sx={{ p: 6, textAlign: 'center', backgroundColor: 'grey.50', borderRadius: 3 }}>
            <Monitor sx={{ fontSize: 60, color: 'grey.400', mb: 2 }} />
            <Typography variant="h6" color="text.secondary" gutterBottom>
              Nenhum monitoramento ativo
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
              Crie seu primeiro monitoramento para receber alertas quando os preços caírem
            </Typography>
            <Button
              variant="contained"
              startIcon={<Add />}
              onClick={() => setDialogOpen(true)}
              sx={{ fontWeight: 'bold' }}
            >
              Criar Monitoramento
            </Button>
          </Paper>
        ) : (
          <TableContainer component={Paper} elevation={2} sx={{ borderRadius: 3 }}>
            <Table>
              <TableHead>
                <TableRow sx={{ backgroundColor: 'grey.50' }}>
                  <TableCell sx={{ fontWeight: 'bold' }}>Rota</TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }}>Data</TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }}>Preço Máximo</TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }}>Status</TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }}>Ações</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {monitorings.map((monitoring) => (
                  <TableRow key={monitoring.id} hover>
                    <TableCell>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Flight sx={{ fontSize: 16, color: 'primary.main' }} />
                        <Typography variant="body2" sx={{ fontWeight: 500 }}>
                          {monitoring.origin} → {monitoring.destination}
                        </Typography>
                      </Box>
                    </TableCell>
                    
                    <TableCell>
                      <Typography variant="body2">
                        {formatDate(monitoring.departure_date)}
                        {monitoring.return_date && (
                          <><br />↩ {formatDate(monitoring.return_date)}</>
                        )}
                      </Typography>
                    </TableCell>
                    
                    <TableCell>
                      <Typography variant="body2" sx={{ fontWeight: 'bold', color: 'success.main' }}>
                        {formatPrice(monitoring.max_price)}
                      </Typography>
                    </TableCell>
                    
                    <TableCell>
                      <Chip
                        label={monitoring.active ? 'Ativo' : 'Inativo'}
                        className={monitoring.active ? 'status-active' : 'status-inactive'}
                        size="small"
                      />
                    </TableCell>
                    
                    <TableCell>
                      <Box sx={{ display: 'flex', gap: 1 }}>
                        <IconButton
                          size="small"
                          onClick={() => handleToggleActive(monitoring.id, monitoring.active)}
                          color={monitoring.active ? 'warning' : 'success'}
                        >
                          <Switch checked={monitoring.active} size="small" />
                        </IconButton>
                        
                        <IconButton
                          size="small"
                          onClick={() => handleEdit(monitoring)}
                          color="primary"
                        >
                          <Edit fontSize="small" />
                        </IconButton>
                        
                        <IconButton
                          size="small"
                          onClick={() => handleDelete(monitoring.id)}
                          color="error"
                        >
                          <Delete fontSize="small" />
                        </IconButton>
                      </Box>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}

        {/* Dialog para criar/editar monitoramento */}
        <Dialog
          open={dialogOpen}
          onClose={() => setDialogOpen(false)}
          maxWidth="md"
          fullWidth
        >
          <DialogTitle sx={{ fontWeight: 'bold' }}>
            {editingMonitoring ? 'Editar Monitoramento' : 'Novo Monitoramento'}
          </DialogTitle>
          
          <DialogContent>
            <Grid container spacing={3} sx={{ mt: 1 }}>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="Origem"
                  placeholder="Ex: São Paulo, GRU"
                  value={formData.origin}
                  onChange={(e) => handleInputChange('origin', e.target.value)}
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <Flight sx={{ transform: 'rotate(45deg)' }} />
                      </InputAdornment>
                    ),
                  }}
                />
              </Grid>
              
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="Destino"
                  placeholder="Ex: Rio de Janeiro, GIG"
                  value={formData.destination}
                  onChange={(e) => handleInputChange('destination', e.target.value)}
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <Flight />
                      </InputAdornment>
                    ),
                  }}
                />
              </Grid>
              
              <Grid item xs={12} md={6}>
                <DatePicker
                  label="Data de Ida"
                  value={formData.departureDate}
                  onChange={(date) => handleInputChange('departureDate', date)}
                  minDate={dayjs()}
                  slotProps={{
                    textField: {
                      fullWidth: true,
                      InputProps: {
                        startAdornment: (
                          <InputAdornment position="start">
                            <Schedule />
                          </InputAdornment>
                        ),
                      }
                    }
                  }}
                />
              </Grid>
              
              <Grid item xs={12} md={6}>
                <DatePicker
                  label="Data de Volta (Opcional)"
                  value={formData.returnDate}
                  onChange={(date) => handleInputChange('returnDate', date)}
                  disabled={!formData.roundTrip}
                  minDate={formData.departureDate}
                  slotProps={{
                    textField: {
                      fullWidth: true,
                      InputProps: {
                        startAdornment: (
                          <InputAdornment position="start">
                            <Schedule />
                          </InputAdornment>
                        ),
                      }
                    }
                  }}
                />
              </Grid>
              
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="Preço Máximo"
                  type="number"
                  value={formData.maxPrice}
                  onChange={(e) => handleInputChange('maxPrice', e.target.value)}
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <AttachMoney />
                      </InputAdornment>
                    ),
                  }}
                  placeholder="Ex: 500.00"
                />
              </Grid>
              
              {!user && (
                <Grid item xs={12} md={6}>
                  <TextField
                    fullWidth
                    label="Email para Alertas"
                    type="email"
                    value={formData.email}
                    onChange={(e) => handleInputChange('email', e.target.value)}
                    required
                    InputProps={{
                      startAdornment: (
                        <InputAdornment position="start">
                          <Email />
                        </InputAdornment>
                      ),
                    }}
                    placeholder="seu@email.com"
                    helperText="Email obrigatório para usuários não logados"
                  />
                </Grid>
              )}
              
              {user && (
                <Grid item xs={12} md={6}>
                  <TextField
                    fullWidth
                    label="Email para Alertas"
                    type="email"
                    value={user.email}
                    disabled
                    InputProps={{
                      startAdornment: (
                        <InputAdornment position="start">
                          <Email />
                        </InputAdornment>
                      ),
                    }}
                    helperText="Email da conta logada será usado"
                  />
                </Grid>
              )}
              
              <Grid item xs={12}>
                <FormControlLabel
                  control={
                    <Switch
                      checked={formData.roundTrip}
                      onChange={(e) => {
                        handleInputChange('roundTrip', e.target.checked)
                        if (!e.target.checked) {
                          handleInputChange('returnDate', null)
                        }
                      }}
                    />
                  }
                  label="Ida e volta"
                />
              </Grid>
            </Grid>
          </DialogContent>
          
          <DialogActions sx={{ p: 3 }}>
            <Button onClick={() => setDialogOpen(false)}>
              Cancelar
            </Button>
            <Button
              variant="contained"
              onClick={handleSubmit}
              sx={{ fontWeight: 'bold' }}
            >
              {editingMonitoring ? 'Atualizar' : 'Criar'}
            </Button>
          </DialogActions>
        </Dialog>
      </Box>
    </LocalizationProvider>
  )
}

export default Monitoring