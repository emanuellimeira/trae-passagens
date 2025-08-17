const { getDatabase } = require('./database/init');
const bcrypt = require('bcryptjs');

async function createTestUser() {
  try {
    const db = getDatabase();
    const hashedPassword = await bcrypt.hash('123456', 12);
    
    const stmt = db.prepare(`
      INSERT INTO users (email, password, name, provider, verified, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    
    const result = stmt.run(
      'usuario.login.teste@email.com',
      hashedPassword,
      'Usuario Teste',
      'email',
      false,
      new Date().toISOString()
    );
    
    stmt.finalize();
    console.log('✅ Usuario criado com ID:', result.lastInsertRowid);
    db.close();
  } catch (error) {
    console.error('❌ Erro ao criar usuário:', error.message);
  }
}

createTestUser();