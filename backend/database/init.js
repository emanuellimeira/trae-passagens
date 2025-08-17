const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, 'flights.db');

function initDatabase() {
  return new Promise((resolve, reject) => {
    const db = new sqlite3.Database(dbPath, (err) => {
      if (err) {
        console.error('Erro ao conectar com o banco de dados:', err);
        reject(err);
        return;
      }
      console.log('✅ Conectado ao banco de dados SQLite');
    });

    // Criar tabelas
    db.serialize(() => {
      // Tabela de usuários
      db.run(`
        CREATE TABLE IF NOT EXISTS users (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          email TEXT UNIQUE NOT NULL,
          password TEXT,
          name TEXT NOT NULL,
          avatar TEXT,
          provider TEXT DEFAULT 'email',
          google_id TEXT UNIQUE,
          microsoft_id TEXT UNIQUE,
          facebook_id TEXT UNIQUE,
          apple_id TEXT UNIQUE,
          verified BOOLEAN DEFAULT FALSE,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `);

      // Tabela de voos
      db.run(`
        CREATE TABLE IF NOT EXISTS flights (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          origin TEXT NOT NULL,
          destination TEXT NOT NULL,
          departure_date TEXT NOT NULL,
          return_date TEXT,
          airline TEXT,
          price REAL NOT NULL,
          currency TEXT DEFAULT 'BRL',
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `);

      // Tabela de monitoramento
      db.run(`
        CREATE TABLE IF NOT EXISTS monitoring (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id INTEGER,
          origin TEXT NOT NULL,
          destination TEXT NOT NULL,
          departure_date TEXT NOT NULL,
          return_date TEXT,
          max_price REAL,
          email TEXT,
          active BOOLEAN DEFAULT 1,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        )
      `);

      // Tabela de logs administrativos
      db.run(`
        CREATE TABLE IF NOT EXISTS admin_logs (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id INTEGER,
          action TEXT NOT NULL,
          description TEXT,
          ip_address TEXT,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (user_id) REFERENCES users(id)
        )
      `);

      // Tabela de alertas
      db.run(`
        CREATE TABLE IF NOT EXISTS alerts (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          monitoring_id INTEGER,
          origin TEXT NOT NULL,
          destination TEXT NOT NULL,
          current_price REAL NOT NULL,
          max_price REAL NOT NULL,
          savings REAL DEFAULT 0,
          flight_details TEXT,
          email TEXT NOT NULL,
          message TEXT NOT NULL,
          sent BOOLEAN DEFAULT 0,
          sent_at DATETIME,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (monitoring_id) REFERENCES monitoring (id)
        )
      `);

      // Tabela de histórico de preços
      db.run(`
        CREATE TABLE IF NOT EXISTS price_history (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          origin TEXT NOT NULL,
          destination TEXT NOT NULL,
          departure_date TEXT NOT NULL,
          price REAL NOT NULL,
          airline TEXT,
          timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `, (err) => {
        if (err) {
          console.error('Erro ao criar tabelas:', err);
          reject(err);
        } else {
          console.log('✅ Tabelas criadas/verificadas com sucesso');
          resolve(db);
        }
      });
    });
  });
}

function getDatabase() {
  return new sqlite3.Database(dbPath);
}

module.exports = {
  initDatabase,
  getDatabase
};