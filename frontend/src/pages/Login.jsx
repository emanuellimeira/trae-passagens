import React, { useState, useEffect } from 'react'
import { useNavigate, useLocation, Link } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import './Login.css'

const Login = () => {
  const navigate = useNavigate()
  const location = useLocation()
  const { login, register, loginSocial, getOAuthProviders, user } = useAuth()
  const [isLogin, setIsLogin] = useState(true)
  const [formData, setFormData] = useState({ 
    email: '', 
    password: '', 
    name: '', 
    confirmPassword: '' 
  })
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [providers, setProviders] = useState([])

  useEffect(() => {
    console.log('useEffect executado - user:', user)
    if (user) {
      const from = location.state?.from?.pathname || '/'
      console.log('Redirecionando para:', from)
      navigate(from, { replace: true })
    }
  }, [user, navigate, location])

  useEffect(() => {
    const loadProviders = async () => {
      try {
        const data = await getOAuthProviders()
        setProviders(data || [])
      } catch (error) {
        console.error('Erro ao carregar provedores:', error)
      }
    }
    loadProviders()
  }, [getOAuthProviders])

  const handleInputChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value })
    setError('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    try {
      let result
      if (isLogin) {
        result = await login(formData.email, formData.password)
      } else {
        if (formData.password !== formData.confirmPassword) {
          setError('As senhas não coincidem')
          setLoading(false)
          return
        }
        result = await register(formData.name, formData.email, formData.password)
      }
      
      console.log('Resultado da autenticação:', result)
      if (result.success) {
        // Login/registro bem-sucedido - o useEffect irá redirecionar
        console.log('Autenticação bem-sucedida, redirecionando...')
      } else {
        console.log('Erro na autenticação:', result.error)
        setError(result.error || 'Erro ao processar solicitação')
      }
    } catch (error) {
      setError(error.message || 'Erro ao processar solicitação')
    } finally {
      setLoading(false)
    }
  }

  const handleSocialLogin = async (provider) => {
    try {
      await loginSocial(provider)
    } catch (error) {
      setError(`Erro no login com ${provider}: ${error.message}`)
    }
  }

  return (
    <div className="login-page">
      <div className="login-container">
        <div className="login-header">
          <Link to="/" className="logo-link">
            <h1>Trae Passagens</h1>
          </Link>
        </div>

        <div className="login-form-container">
          <div className="login-tabs">
            <button 
              className={`tab ${isLogin ? 'active' : ''}`}
              onClick={() => setIsLogin(true)}
            >
              Entrar
            </button>
            <button 
              className={`tab ${!isLogin ? 'active' : ''}`}
              onClick={() => setIsLogin(false)}
            >
              Cadastrar
            </button>
          </div>

          {error && <div className="error-message">{error}</div>}

          <div className="social-login-section">
            <button 
              className="social-btn facebook-btn"
              onClick={() => handleSocialLogin('facebook')}
            >
              <i className="fab fa-facebook-f"></i>
              Continue com Facebook
            </button>
            
            <button 
              className="social-btn google-btn"
              onClick={() => handleSocialLogin('google')}
            >
              <i className="fab fa-google"></i>
              Continue com Google
            </button>
            
            <button 
              className="social-btn apple-btn"
              onClick={() => handleSocialLogin('apple')}
            >
              <i className="fab fa-apple"></i>
              Continue com Apple
            </button>
          </div>

          <div className="divider">
            <span>Ou</span>
          </div>

          <form onSubmit={handleSubmit} className="login-form">
            {!isLogin && (
              <div className="form-group">
                <label htmlFor="name">Nome Completo</label>
                <input
                  type="text"
                  id="name"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  required={!isLogin}
                  placeholder="Seu nome completo"
                />
              </div>
            )}

            <div className="form-group">
              <label htmlFor="email">Email</label>
              <input
                type="email"
                id="email"
                name="email"
                value={formData.email}
                onChange={handleInputChange}
                required
                placeholder="seu@email.com"
              />
            </div>

            <div className="form-group">
              <label htmlFor="password">Senha</label>
              <div className="password-input">
                <input
                  type={showPassword ? 'text' : 'password'}
                  id="password"
                  name="password"
                  value={formData.password}
                  onChange={handleInputChange}
                  required
                  placeholder="Sua senha"
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  <i className={`fas ${showPassword ? 'fa-eye-slash' : 'fa-eye'}`}></i>
                </button>
              </div>
            </div>

            {!isLogin && (
              <div className="form-group">
                <label htmlFor="confirmPassword">Confirmar Senha</label>
                <input
                  type="password"
                  id="confirmPassword"
                  name="confirmPassword"
                  value={formData.confirmPassword}
                  onChange={handleInputChange}
                  required={!isLogin}
                  placeholder="Confirme sua senha"
                />
              </div>
            )}

            {isLogin && (
              <div className="forgot-password">
                <Link to="/forgot-password">Esqueceu sua senha?</Link>
              </div>
            )}

            <button 
              type="submit" 
              className="submit-btn"
              disabled={loading}
            >
              {loading ? 'Processando...' : (isLogin ? 'Entrar' : 'Cadastrar')}
            </button>
          </form>

          <div className="switch-mode">
            {isLogin ? (
              <p>
                Ainda não criou sua conta na Trae Passagens?{' '}
                <button 
                  type="button" 
                  className="link-btn"
                  onClick={() => setIsLogin(false)}
                >
                  Cadastre-se
                </button>
              </p>
            ) : (
              <p>
                Já tem uma conta?{' '}
                <button 
                  type="button" 
                  className="link-btn"
                  onClick={() => setIsLogin(true)}
                >
                  Faça login
                </button>
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default Login