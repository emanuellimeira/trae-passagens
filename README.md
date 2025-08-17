# 🛫 Trae Passagens - Sistema de Monitoramento de Preços de Voos

Um sistema completo para busca e monitoramento de preços de passagens aéreas, desenvolvido com React e Node.js.

## 🚀 Funcionalidades

### ✈️ Busca de Voos
- Pesquisa de voos por origem, destino e data
- Integração com APIs de voos (Amadeus, Skyscanner)
- Histórico de pesquisas
- Rotas populares

### 📊 Monitoramento de Preços
- Criação de alertas de preço para rotas específicas
- Monitoramento automático a cada 30 minutos
- Notificações por email quando preços atingem o valor desejado
- Gerenciamento de monitoramentos ativos

### 🔔 Sistema de Alertas
- Alertas automáticos por email
- Histórico de alertas enviados
- Estatísticas de economia
- Relatórios diários

### 📈 Dashboard
- Gráficos de tendências de preços
- Estatísticas de uso
- Histórico de atividades
- Métricas de economia

## 🛠️ Tecnologias Utilizadas

### Frontend
- **React 18** - Biblioteca para interface de usuário
- **Material-UI (MUI)** - Componentes de interface
- **React Router** - Roteamento
- **React Query** - Gerenciamento de estado e cache
- **React Hook Form** - Formulários
- **Vite** - Build tool e dev server
- **Axios** - Cliente HTTP

### Backend
- **Node.js** - Runtime JavaScript
- **Express.js** - Framework web
- **SQLite** - Banco de dados
- **Nodemailer** - Envio de emails
- **node-cron** - Agendamento de tarefas
- **bcryptjs** - Criptografia
- **jsonwebtoken** - Autenticação JWT
- **helmet** - Segurança
- **express-rate-limit** - Rate limiting

## 📦 Instalação e Configuração

### Pré-requisitos
- Node.js 16+ 
- npm ou yarn

### 1. Clone o repositório
```bash
git clone <url-do-repositorio>
cd trae-passagens
```

### 2. Instale as dependências
```bash
# Instalar dependências do projeto principal
npm install

# Instalar dependências do backend
cd backend
npm install

# Instalar dependências do frontend
cd ../frontend
npm install
```

### 3. Configuração do Backend

Crie um arquivo `.env` no diretório `backend/` com as seguintes variáveis:

```env
# Configurações do Servidor
PORT=3001
NODE_ENV=development
FRONTEND_URL=http://localhost:3000

# Configurações de Email
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=seu-email@gmail.com
EMAIL_PASS=sua-senha-de-app
EMAIL_FROM=seu-email@gmail.com

# APIs de Voos (opcional - usa dados mock se não configurado)
AMADEUS_API_KEY=sua-chave-amadeus
AMADEUS_API_SECRET=seu-secret-amadeus
SKYSCANNER_API_KEY=sua-chave-skyscanner

# Segurança
JWT_SECRET=seu-jwt-secret-muito-seguro
BCRYPT_ROUNDS=12

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
```

### 4. Executar o projeto

```bash
# No diretório raiz, executar ambos os servidores
npm run dev
```

Ou executar separadamente:

```bash
# Backend (porta 3001)
npm run dev:backend

# Frontend (porta 3000)
npm run dev:frontend
```

## 🌐 Acesso

- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:3001
- **Health Check**: http://localhost:3001/health

## 📚 API Endpoints

### Voos
- `GET /api/flights/search` - Buscar voos
- `GET /api/flights/price-history` - Histórico de preços
- `GET /api/flights/popular-routes` - Rotas populares

### Monitoramento
- `GET /api/monitoring` - Listar monitoramentos
- `POST /api/monitoring` - Criar monitoramento
- `PUT /api/monitoring/:id` - Atualizar monitoramento
- `DELETE /api/monitoring/:id` - Deletar monitoramento
- `POST /api/monitoring/check-prices` - Verificar preços

### Alertas
- `GET /api/alerts` - Listar alertas
- `POST /api/alerts/send-pending` - Enviar alertas pendentes
- `PUT /api/alerts/:id/sent` - Marcar como enviado
- `DELETE /api/alerts/:id` - Deletar alerta
- `GET /api/alerts/stats` - Estatísticas

## 🔧 Scripts Disponíveis

```bash
# Desenvolvimento
npm run dev              # Executar frontend e backend
npm run dev:frontend     # Apenas frontend
npm run dev:backend      # Apenas backend

# Produção
npm run build           # Build do frontend
npm start               # Executar em produção

# Testes
npm test                # Executar testes
```

## 🗄️ Estrutura do Banco de Dados

### Tabelas

- **flights** - Dados de voos pesquisados
- **monitoring** - Monitoramentos ativos
- **alerts** - Alertas gerados
- **price_history** - Histórico de preços

## ⚙️ Funcionalidades Automáticas

### Tarefas Agendadas
- **Verificação de preços**: A cada 30 minutos
- **Limpeza de dados**: Diariamente às 02:00
- **Relatórios**: Diariamente às 08:00
- **Backup**: Diariamente às 03:00

## 🔒 Segurança

- Rate limiting para APIs
- Helmet para headers de segurança
- Validação de dados de entrada
- Sanitização de queries SQL
- CORS configurado

## 📱 Responsividade

O frontend é totalmente responsivo e funciona em:
- Desktop
- Tablet
- Mobile

## 🤝 Contribuição

1. Fork o projeto
2. Crie uma branch para sua feature (`git checkout -b feature/AmazingFeature`)
3. Commit suas mudanças (`git commit -m 'Add some AmazingFeature'`)
4. Push para a branch (`git push origin feature/AmazingFeature`)
5. Abra um Pull Request

## 📄 Licença

Este projeto está sob a licença MIT. Veja o arquivo `LICENSE` para mais detalhes.

## 📞 Suporte

Para suporte, entre em contato através do email: suporte@traepassagens.com

---

**Desenvolvido com ❤️ usando React e Node.js**