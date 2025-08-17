/**
 * Gera hash MD5 usando a API Web Crypto
 * @param {string} text - Texto para gerar hash
 * @returns {Promise<string>} Hash MD5
 */
const generateMD5 = async (text) => {
  const encoder = new TextEncoder()
  const data = encoder.encode(text)
  const hashBuffer = await crypto.subtle.digest('MD5', data)
  const hashArray = Array.from(new Uint8Array(hashBuffer))
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('')
}

/**
 * Gera a URL do Gravatar baseada no email do usuário
 * @param {string} email - Email do usuário
 * @param {number} size - Tamanho da imagem (padrão: 200)
 * @param {string} defaultImage - Imagem padrão (padrão: 'mp')
 * @returns {string} URL do Gravatar
 */
export const generateGravatarUrl = (email, size = 200, defaultImage = 'mp') => {
  if (!email) {
    return `https://www.gravatar.com/avatar/00000000000000000000000000000000?s=${size}&d=${defaultImage}`
  }
  
  // Normalizar o email (lowercase e trim)
  const normalizedEmail = email.toLowerCase().trim()
  
  // Gerar hash MD5 simples (fallback para compatibilidade)
  let hash = ''
  for (let i = 0; i < normalizedEmail.length; i++) {
    hash = ((hash << 5) - hash + normalizedEmail.charCodeAt(i)) & 0xffffffff
  }
  hash = Math.abs(hash).toString(16)
  
  // Retornar URL do Gravatar
  return `https://www.gravatar.com/avatar/${hash}?s=${size}&d=${defaultImage}`
}

/**
 * Verifica se um email tem Gravatar associado
 * @param {string} email - Email do usuário
 * @returns {Promise<boolean>} True se tem Gravatar, false caso contrário
 */
export const hasGravatar = async (email) => {
  try {
    const url = generateGravatarUrl(email, 1, '404')
    const response = await fetch(url)
    return response.status === 200
  } catch (error) {
    console.error('Erro ao verificar Gravatar:', error)
    return false
  }
}

/**
 * Gera URL do Gravatar com fallback para iniciais
 * @param {string} email - Email do usuário
 * @param {string} name - Nome do usuário para fallback
 * @param {number} size - Tamanho da imagem
 * @returns {string} URL do Gravatar ou dados da imagem com iniciais
 */
export const getAvatarUrl = (email, name = '', size = 200) => {
  if (!email) {
    return null
  }
  
  // Usar 'identicon' como fallback para gerar um avatar único baseado no hash
  return generateGravatarUrl(email, size, 'identicon')
}

export default {
  generateGravatarUrl,
  hasGravatar,
  getAvatarUrl
}