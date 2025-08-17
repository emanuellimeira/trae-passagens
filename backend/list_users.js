const { getDatabase } = require('./database/init');

function listUsers() {
  try {
    const db = getDatabase();
    
    db.all('SELECT * FROM users', (err, rows) => {
      if (err) {
        console.error('❌ Erro na consulta:', err.message);
      } else {
        console.log('Total de usuários:', rows.length);
        rows.forEach(user => {
          console.log(JSON.stringify(user, null, 2));
        });
      }
      db.close();
    });
  } catch (error) {
    console.error('❌ Erro ao listar usuários:', error.message);
  }
}

listUsers();