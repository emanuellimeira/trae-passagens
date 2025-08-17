import React, { useState, useEffect } from 'react'
import {
  Container,
  Paper,
  Typography,
  Box,
  Avatar,
  TextField,
  Button,
  IconButton,
  Alert,
  Snackbar,
  Divider,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  ListItemSecondaryAction,
  Chip,
  Card,
  CardContent,
  CircularProgress,
  Grid,
  Link
} from '@mui/material'
import {
  Edit as EditIcon,
  Save as SaveIcon,
  Cancel as CancelIcon,
  Person as PersonIcon,
  Email as EmailIcon,
  CalendarToday as CalendarIcon,
  ExitToApp as LogoutIcon,
  Link as LinkIcon,
  LinkOff as UnlinkIcon,
  AccountCircle as AccountIcon
} from '@mui/icons-material'
import { useAuth } from '../contexts/AuthContext'
import { getAvatarUrl } from '../utils/gravatar'
import axios from 'axios'

const Profile = () => {
  const { user: authUser, updateProfile, logout, getOAuthProviders, getSocialAccounts } = useAuth()
  const [user, setUser] = useState(null)
  const [isEditing, setIsEditing] = useState(false)
  const [formData, setFormData] = useState({
    name: '',
    email: ''
  })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [snackbarOpen, setSnackbarOpen] = useState(false)
  const [avatarUrl, setAvatarUrl] = useState('')
  const [oauthProviders, setOauthProviders] = useState([])
  const [connectedAccounts, setConnectedAccounts] = useState([])

  // Carregar dados do usuário
  const loadUserData = async () => {
    try {
      setLoading(true)
      const response = await axios.get('/api/auth/profile')
      if (response.data.success) {
        const userData = response.data.user
        setUser(userData)
        setFormData({
          name: userData.name || '',
          email: userData.email || ''
        })
        
        // Gerar URL do avatar
        const gravatarUrl = userData.avatar || getAvatarUrl(userData.email, userData.name)
        setAvatarUrl(gravatarUrl)
      }
    } catch (error) {
      console.error('Erro ao carregar dados do usuário:', error)
      setError('Erro ao carregar dados do usuário')
    } finally {
      setLoading(false)
    }
  }

  // Carregar provedores OAuth e contas conectadas
  const loadSocialData = async () => {
    try {
      const [providers, accounts] = await Promise.all([
        getOAuthProviders(),
        getSocialAccounts()
      ])
      setOauthProviders(providers)
      setConnectedAccounts(accounts)
    } catch (error) {
      console.error('Erro ao carregar dados sociais:', error)
    }
  }

  useEffect(() => {
    if (authUser) {
      loadUserData()
      loadSocialData()
    }
  }, [authUser])

  const handleInputChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value
    }))
  }

  const handleSave = async () => {
    if (!formData.name.trim() || !formData.email.trim()) {
      setError('Nome e email são obrigatórios')
      setSnackbarOpen(true)
      return
    }

    setSaving(true)
    setError('')
    setMessage('')

    try {
      await updateProfile(formData)
      setMessage('Perfil atualizado com sucesso!')
      setSnackbarOpen(true)
      setIsEditing(false)
      // Recarregar dados do usuário
      await loadUserData()
    } catch (error) {
      setError(error.message || 'Erro ao atualizar perfil')
      setSnackbarOpen(true)
    } finally {
      setSaving(false)
    }
  }

  const handleCancel = () => {
    setFormData({
      name: user?.name || '',
      email: user?.email || ''
    })
    setIsEditing(false)
    setError('')
  }

  const handleLogout = () => {
    logout()
  }

  const handleSocialConnect = (provider) => {
    // Redirecionar para autenticação OAuth
    window.location.href = `/api/auth/${provider}`
  }

  const handleSocialDisconnect = (provider) => {
    // Implementar desconexão da rede social
    console.log('Desconectar de:', provider)
    // Esta funcionalidade pode ser implementada posteriormente
  }

  const handleCloseSnackbar = () => {
    setSnackbarOpen(false)
  }

  // Verificar se é conta social
  const isSocialAccount = user && user.provider !== 'email'
  
  // Obter provedores disponíveis que não estão conectados
  const availableProviders = oauthProviders.filter(provider => 
    !connectedAccounts.some(account => account.provider === provider.name)
  )

  if (loading) {
    return (
      <Container maxWidth="md" sx={{ mt: 4, display: 'flex', justifyContent: 'center' }}>
        <CircularProgress />
      </Container>
    )
  }

  if (!authUser) {
    return (
      <Container maxWidth="md" sx={{ mt: 4 }}>
        <Alert severity="warning">
          Você precisa estar logado para acessar esta página.
        </Alert>
      </Container>
    )
  }

  if (!user) {
    return (
      <Container maxWidth="md" sx={{ mt: 4 }}>
        <Alert severity="error">
          Erro ao carregar dados do usuário.
        </Alert>
      </Container>
    )
  }

  return (
    <Container maxWidth="md" sx={{ mt: 4, mb: 4 }}>
      <Paper elevation={3} sx={{ p: 4 }}>
        {/* Header */}
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 4 }}>
          <Avatar
            src={avatarUrl}
            sx={{
              width: 80,
              height: 80,
              bgcolor: 'primary.main',
              mr: 3,
              fontSize: '2rem'
            }}
          >
            {user?.name ? user.name.charAt(0).toUpperCase() : <PersonIcon />}
          </Avatar>
          <Box sx={{ flexGrow: 1 }}>
            <Typography variant="h4" component="h1" gutterBottom>
              Meu Perfil
            </Typography>
            <Typography variant="body1" color="text.secondary">
              Gerencie suas informações pessoais
            </Typography>
          </Box>
          {!isEditing && (
            <IconButton
              color="primary"
              onClick={() => setIsEditing(true)}
              sx={{ ml: 2 }}
            >
              <EditIcon />
            </IconButton>
          )}
        </Box>

        <Divider sx={{ mb: 4 }} />

        {/* Messages */}
        {message && (
          <Alert severity="success" sx={{ mb: 3 }}>
            {message}
          </Alert>
        )}
        {error && (
          <Alert severity="error" sx={{ mb: 3 }}>
            {error}
          </Alert>
        )}

        {/* Profile Information */}
        <Grid container spacing={3}>
          <Grid item xs={12}>
            <Card variant="outlined">
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                  <AccountIcon sx={{ mr: 1, color: 'primary.main' }} />
                  <Typography variant="h6">Informações Pessoais</Typography>
                </Box>
                
                <Grid container spacing={3}>
                  <Grid item xs={12} md={6}>
                    <TextField
                      fullWidth
                      label="Nome"
                      name="name"
                      value={formData.name}
                      onChange={handleInputChange}
                      disabled={!isEditing || loading}
                      variant={isEditing ? "outlined" : "filled"}
                      InputProps={{
                        readOnly: !isEditing
                      }}
                    />
                  </Grid>
                  
                  <Grid item xs={12} md={6}>
                    <TextField
                      fullWidth
                      label="Email"
                      name="email"
                      value={formData.email}
                      onChange={handleInputChange}
                      disabled={!isEditing || loading || isSocialAccount}
                      variant={isEditing && !isSocialAccount ? "outlined" : "filled"}
                      InputProps={{
                        readOnly: !isEditing || isSocialAccount,
                        startAdornment: <EmailIcon sx={{ mr: 1, color: 'text.secondary' }} />
                      }}
                      helperText={isSocialAccount ? "Email não pode ser alterado para contas sociais" : ""}
                    />
                  </Grid>
                </Grid>

                {/* Action Buttons */}
                {isEditing && (
                  <Box sx={{ mt: 3, display: 'flex', gap: 2, justifyContent: 'flex-end' }}>
                    <Button
                      variant="outlined"
                      onClick={handleCancel}
                      disabled={saving}
                      startIcon={<CancelIcon />}
                    >
                      Cancelar
                    </Button>
                    <Button
                      variant="contained"
                      onClick={handleSave}
                      disabled={saving}
                      startIcon={<SaveIcon />}
                    >
                      {saving ? 'Salvando...' : 'Salvar'}
                    </Button>
                  </Box>
                )}
              </CardContent>
            </Card>
          </Grid>

          {/* Social Accounts */}
          <Grid item xs={12}>
            <Card variant="outlined">
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                  <LinkIcon sx={{ mr: 1, color: 'primary.main' }} />
                  <Typography variant="h6">Contas Vinculadas</Typography>
                </Box>
                
                {/* Connected Accounts */}
                {connectedAccounts.length > 0 && (
                  <Box sx={{ mb: 3 }}>
                    <Typography variant="body2" color="text.secondary" gutterBottom>
                      Contas conectadas:
                    </Typography>
                    <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                      {connectedAccounts.map((account) => (
                        <Chip
                          key={account.provider}
                          icon={<LinkIcon />}
                          label={account.displayName || account.provider}
                          color="success"
                          variant="outlined"
                        />
                      ))}
                    </Box>
                  </Box>
                )}

                {/* Available Providers */}
                {availableProviders.length > 0 && (
                  <Box sx={{ mb: 2 }}>
                    <Typography variant="body2" color="text.secondary" gutterBottom>
                      Vincular outras contas:
                    </Typography>
                    <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                      {availableProviders.map((provider) => (
                        <Button
                          key={provider.name}
                          variant="outlined"
                          size="small"
                          startIcon={<LinkIcon />}
                          onClick={() => handleSocialConnect(provider.name)}
                        >
                          Conectar {provider.displayName || provider.name}
                        </Button>
                      ))}
                    </Box>
                  </Box>
                )}

                {/* Gravatar Info */}
                <Box sx={{ mt: 3, p: 2, bgcolor: 'grey.50', borderRadius: 1 }}>
                  <Typography variant="body2" gutterBottom>
                    <strong>Sobre seu avatar:</strong>
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Sua foto de perfil é fornecida pelo{' '}
                    <Link href="https://gravatar.com" target="_blank" rel="noopener">
                      Gravatar
                    </Link>
                    {' '}baseada no seu email. Para alterar sua foto, visite o site do Gravatar.
                  </Typography>
                </Box>
              </CardContent>
            </Card>
          </Grid>

          {/* Account Actions */}
          <Grid item xs={12}>
            <Card variant="outlined">
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Ações da Conta
                </Typography>
                <Box sx={{ mt: 2 }}>
                  <Button
                    variant="outlined"
                    color="error"
                    onClick={handleLogout}
                    sx={{ mr: 2 }}
                  >
                    Sair da Conta
                  </Button>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      </Paper>
    </Container>
  )
}

export default Profile