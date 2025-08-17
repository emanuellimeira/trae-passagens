import React, { useState } from 'react'
import { useAuth } from '../../contexts/AuthContext'
import { UserCircleIcon, PencilIcon, CheckIcon, XMarkIcon } from '@heroicons/react/24/outline'

const UserProfile = ({ isOpen, onClose }) => {
  const { user, updateProfile, logout } = useAuth()
  const [isEditing, setIsEditing] = useState(false)
  const [formData, setFormData] = useState({
    name: user?.name || '',
    email: user?.email || ''
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    setSuccess('')

    const result = await updateProfile(formData)
    
    if (result.success) {
      setSuccess('Perfil atualizado com sucesso!')
      setIsEditing(false)
      setTimeout(() => setSuccess(''), 3000)
    } else {
      setError(result.error)
    }
    
    setLoading(false)
  }

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    })
  }

  const handleCancel = () => {
    setFormData({
      name: user?.name || '',
      email: user?.email || ''
    })
    setIsEditing(false)
    setError('')
    setSuccess('')
  }

  const handleLogout = async () => {
    await logout()
    onClose()
  }

  const getProviderBadge = (provider) => {
    if (!provider || provider === 'local') return null
    
    const badges = {
      google: { name: 'Google', color: 'bg-red-100 text-red-800' },
      microsoft: { name: 'Microsoft', color: 'bg-blue-100 text-blue-800' },
      facebook: { name: 'Facebook', color: 'bg-blue-100 text-blue-800' },
      apple: { name: 'Apple', color: 'bg-gray-100 text-gray-800' }
    }
    
    const badge = badges[provider]
    if (!badge) return null
    
    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${badge.color}`}>
        {badge.name}
      </span>
    )
  }

  if (!isOpen || !user) return null

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-md w-full max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center p-6 border-b">
          <h2 className="text-2xl font-bold text-gray-900">Meu Perfil</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <XMarkIcon className="w-6 h-6" />
          </button>
        </div>

        <div className="p-6">
          {/* Avatar e informações básicas */}
          <div className="flex flex-col items-center mb-6">
            {user.avatar ? (
              <img
                src={user.avatar}
                alt={user.name}
                className="w-20 h-20 rounded-full object-cover mb-3"
              />
            ) : (
              <UserCircleIcon className="w-20 h-20 text-gray-400 mb-3" />
            )}
            <h3 className="text-xl font-semibold text-gray-900">{user.name}</h3>
            <p className="text-gray-600">{user.email}</p>
            {getProviderBadge(user.provider) && (
              <div className="mt-2">
                {getProviderBadge(user.provider)}
              </div>
            )}
          </div>

          {/* Mensagens de feedback */}
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-4">
              {error}
            </div>
          )}

          {success && (
            <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg mb-4">
              {success}
            </div>
          )}

          {/* Formulário de edição */}
          {isEditing ? (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-2">
                  Nome Completo
                </label>
                <input
                  type="text"
                  id="name"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Seu nome completo"
                />
              </div>

              <div>
                <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
                  Email
                </label>
                <input
                  type="email"
                  id="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  required
                  disabled={user.provider !== 'local'}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-gray-100 disabled:cursor-not-allowed"
                  placeholder="seu@email.com"
                />
                {user.provider !== 'local' && (
                  <p className="text-xs text-gray-500 mt-1">
                    Email não pode ser alterado para contas sociais
                  </p>
                )}
              </div>

              <div className="flex gap-3">
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium flex items-center justify-center gap-2"
                >
                  <CheckIcon className="w-4 h-4" />
                  {loading ? 'Salvando...' : 'Salvar'}
                </button>
                <button
                  type="button"
                  onClick={handleCancel}
                  className="flex-1 bg-gray-200 text-gray-800 py-2 px-4 rounded-lg hover:bg-gray-300 transition-colors font-medium flex items-center justify-center gap-2"
                >
                  <XMarkIcon className="w-4 h-4" />
                  Cancelar
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-4">
              <button
                onClick={() => setIsEditing(true)}
                className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg hover:bg-blue-700 transition-colors font-medium flex items-center justify-center gap-2"
              >
                <PencilIcon className="w-4 h-4" />
                Editar Perfil
              </button>

              <div className="border-t pt-4">
                <h4 className="text-sm font-medium text-gray-700 mb-2">Informações da Conta</h4>
                <div className="space-y-2 text-sm text-gray-600">
                  <div className="flex justify-between">
                    <span>Tipo de conta:</span>
                    <span className="font-medium">
                      {user.provider === 'local' ? 'Email/Senha' : 'Social'}
                    </span>
                  </div>
                  {user.provider !== 'local' && (
                    <div className="flex justify-between">
                      <span>Provedor:</span>
                      <span className="font-medium capitalize">{user.provider}</span>
                    </div>
                  )}
                </div>
              </div>

              <button
                onClick={handleLogout}
                className="w-full bg-red-600 text-white py-3 px-4 rounded-lg hover:bg-red-700 transition-colors font-medium"
              >
                Sair da Conta
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default UserProfile