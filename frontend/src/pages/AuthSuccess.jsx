import React, { useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { Box, CircularProgress, Typography } from '@mui/material'

const AuthSuccess = () => {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { handleSocialCallback } = useAuth()

  useEffect(() => {
    const token = searchParams.get('token')
    const error = searchParams.get('error')

    if (error) {
      // Redirecionar para login com erro
      navigate(`/login?error=${error}`, { replace: true })
      return
    }

    if (token) {
      // Processar token do OAuth
      handleSocialCallback(token)
      
      // Redirecionar para dashboard após sucesso
      setTimeout(() => {
        navigate('/dashboard', { replace: true })
      }, 1000)
    } else {
      // Sem token, redirecionar para login
      navigate('/login', { replace: true })
    }
  }, [searchParams, navigate, handleSocialCallback])

  return (
    <Box
      display="flex"
      flexDirection="column"
      alignItems="center"
      justifyContent="center"
      minHeight="100vh"
      gap={2}
    >
      <CircularProgress size={60} />
      <Typography variant="h6" color="text.secondary">
        Processando autenticação...
      </Typography>
      <Typography variant="body2" color="text.secondary">
        Você será redirecionado em instantes.
      </Typography>
    </Box>
  )
}

export default AuthSuccess