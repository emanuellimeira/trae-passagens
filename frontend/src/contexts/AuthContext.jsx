import React, { createContext, useContext, useState, useEffect } from 'react'
import axios from 'axios'

const AuthContext = createContext()

// Configurar axios com base URL
axios.defaults.baseURL = 'http://localhost:5000'
axios.defaults.withCredentials = true

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth deve ser usado dentro de um AuthProvider')
  }
  return context
}

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [token, setToken] = useState(localStorage.getItem('token'))

  // Configurar interceptor do axios para incluir token
  useEffect(() => {
    if (token) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`
    } else {
      delete axios.defaults.headers.common['Authorization']
    }
  }, [token])

  // Verificar token ao carregar a aplicação
  useEffect(() => {
    const checkAuth = async () => {
      if (token) {
        try {
          const response = await axios.get('/api/auth/me')
          if (response.data.success) {
            setUser(response.data.user)
          } else {
            // Token inválido
            localStorage.removeItem('token')
            setToken(null)
          }
        } catch (error) {
          console.error('Erro ao verificar token:', error)
          localStorage.removeItem('token')
          setToken(null)
        }
      }
      setLoading(false)
    }

    checkAuth()
  }, [token])

  // Login com email e senha
  const login = async (email, password) => {
    try {
      const response = await axios.post('/api/auth/login', { email, password })
      
      if (response.data.success) {
        const { user, token: newToken } = response.data
        console.log('Login bem-sucedido, definindo usuário:', user)
        setUser(user)
        setToken(newToken)
        localStorage.setItem('token', newToken)
        return { success: true, user }
      } else {
        console.log('Login falhou:', response.data.error)
        return { success: false, error: response.data.error }
      }
    } catch (error) {
      const errorMessage = error.response?.data?.error || 'Erro ao fazer login'
      return { success: false, error: errorMessage }
    }
  }

  // Registro com email e senha
  const register = async (name, email, password) => {
    try {
      const response = await axios.post('/api/auth/register', { name, email, password })
      
      if (response.data.success) {
        const { user, token: newToken } = response.data
        console.log('Cadastro bem-sucedido, definindo usuário:', user)
        setUser(user)
        setToken(newToken)
        localStorage.setItem('token', newToken)
        return { success: true, user }
      } else {
        console.log('Cadastro falhou:', response.data.error)
        return { success: false, error: response.data.error }
      }
    } catch (error) {
      const errorMessage = error.response?.data?.error || 'Erro ao criar conta'
      return { success: false, error: errorMessage }
    }
  }

  // Login social
  const loginSocial = (provider) => {
    window.location.href = `http://localhost:5000/api/auth/${provider}`
  }

  // Processar token do login social
  const handleSocialCallback = (tokenFromUrl) => {
    if (tokenFromUrl) {
      setToken(tokenFromUrl)
      localStorage.setItem('token', tokenFromUrl)
      // O useEffect irá verificar o token e definir o usuário
    }
  }

  // Logout
  const logout = async () => {
    try {
      await axios.post('/api/auth/logout')
    } catch (error) {
      console.error('Erro ao fazer logout:', error)
    } finally {
      setUser(null)
      setToken(null)
      localStorage.removeItem('token')
      delete axios.defaults.headers.common['Authorization']
    }
  }

  // Atualizar perfil
  const updateProfile = async (userData) => {
    try {
      const response = await axios.put('/api/auth/profile', userData)
      
      if (response.data.success) {
        setUser(response.data.user)
        return { success: true, user: response.data.user }
      } else {
        return { success: false, error: response.data.error }
      }
    } catch (error) {
      const errorMessage = error.response?.data?.error || 'Erro ao atualizar perfil'
      return { success: false, error: errorMessage }
    }
  }

  // Obter provedores OAuth disponíveis
  const getOAuthProviders = async () => {
    try {
      const response = await axios.get('/api/auth/providers')
      return response.data.providers || []
    } catch (error) {
      console.error('Erro ao obter provedores OAuth:', error)
      return []
    }
  }

  // Obter contas sociais conectadas
  const getSocialAccounts = async () => {
    try {
      const response = await axios.get('/api/auth/social-accounts')
      return response.data.connectedAccounts || []
    } catch (error) {
      console.error('Erro ao obter contas sociais:', error)
      return []
    }
  }

  const value = {
    user,
    loading,
    isAuthenticated: !!user,
    login,
    register,
    loginSocial,
    handleSocialCallback,
    logout,
    updateProfile,
    getOAuthProviders,
    getSocialAccounts
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

export default AuthContext