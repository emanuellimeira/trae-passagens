const { getDatabase } = require('./database/init');

function checkUser() {
  try {
    const db = getDatabase();
    const stmt = db.prepare('SELECT * FROM users WHERE email = ?');
    const user = stmt.get('usuario.login.teste@email.com');
    stmt.finalize();
    
    console.log('Usuario encontrado:', JSON.stringify(user, null, 2));
    db.close();
  } catch (error) {
    console.error('❌ Erro ao verificar usuário:', error.message);
  }
}

checkUser();