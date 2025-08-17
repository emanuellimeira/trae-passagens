const crypto = require('crypto')

/**
 * Gera URL do Gravatar baseada no email do usuário
 * @param {string} email - Email do usuário
 * @param {number} size - Tamanho da imagem (padrão: 200)
 * @param {string} defaultImage - Imagem padrão (padrão: 'identicon')
 * @returns {string} URL do Gravatar
 */
function generateGravatarUrl(email, size = 200, defaultImage = 'identicon') {
  if (!email) {
    return `https://www.gravatar.com/avatar/00000000000000000000000000000000?s=${size}&d=${defaultImage}`
  }

  // Normalizar email (lowercase e trim)
  const normalizedEmail = email.toLowerCase().trim()
  
  // Gerar hash MD5 do email
  const hash = crypto.createHash('md5').update(normalizedEmail).digest('hex')
  
  // Construir URL do Gravatar
  return `https://www.gravatar.com/avatar/${hash}?s=${size}&d=${defaultImage}`
}

/**
 * Atualiza o avatar do usuário com URL do Gravatar
 * @param {Object} user - Objeto do usuário
 * @returns {Object} Usuário com avatar atualizado
 */
function updateUserAvatar(user) {
  if (!user) return user
  
  // Se não tem avatar ou é do Google, usar Gravatar
  if (!user.avatar || user.avatar.includes('googleusercontent.com')) {
    user.avatar = generateGravatarUrl(user.email)
  }
  
  return user
}

module.exports = {
  generateGravatarUrl,
  updateUserAvatar
}