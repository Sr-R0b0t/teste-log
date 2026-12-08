# Site de logs — Netlify + Render + Neon

O frontend fica no Netlify, a API Node/Express e Socket.IO no Render, e os registros no Neon PostgreSQL.

## 1. Criar o banco Neon
1. Crie uma conta em https://neon.tech/ e um projeto PostgreSQL.
2. Copie a connection string (formato `postgresql://...`).
3. Guarde-a: será usada como variável `DATABASE_URL` no Render.
4. A tabela `messages` é criada automaticamente pelo servidor.

## 2. Publicar o backend no Render
1. Envie esta pasta para um repositório GitHub.
2. No Render, selecione New > Web Service e conecte o repositório.
3. Build Command: `npm install`
4. Start Command: `npm start`
5. Configure as variáveis de ambiente:
   - `DATABASE_URL` = connection string do Neon
   - `ADMIN_TOKEN` = crie uma senha longa e aleatória (mínimo 16 caracteres)
   - `FRONTEND_URL` = temporariamente `http://localhost:3000` (você atualizará depois de publicar o Netlify)
5. Escolha a instância Free para teste e publique.
6. Copie a URL do serviço, por exemplo `https://meu-backend.onrender.com`.
7. Teste `https://SUA-URL-RENDER/health`, que deve responder `{"ok":true}`.

Observação: instâncias gratuitas do Render podem dormir após inatividade e demorar para responder ao primeiro acesso. O banco Neon mantém os registros.

## 3. Publicar o frontend no Netlify
1. No arquivo `public/config.js`, substitua `https://COLOQUE-SUA-URL-DO-RENDER.onrender.com` pela URL real do Render, sem barra no final.
2. No Netlify, selecione Add new site > Import an existing project e conecte o mesmo repositório GitHub.
3. Build command: deixe vazio.
4. Publish directory: `public`.
5. Publique o site.
6. Copie a URL do Netlify e adicione-a na variável `FRONTEND_URL` do Render. Se mudar essa variável, faça novo deploy/restart no Render.

## 4. Usar
- Página pública: `https://SEU-SITE.netlify.app/`
- Painel: `https://SEU-SITE.netlify.app/admin.html`
- Senha do painel: o valor que você definiu em `ADMIN_TOKEN` no Render.

## Personalização do CSS
O arquivo `public/styles.css` mantém a imagem de fundo enviada no pedido. Se o endereço da imagem deixar de funcionar, substitua a URL no `background-image`.

## Privacidade e segurança
- O site registra somente mensagens enviadas, não cada tecla digitada.
- Não coleta nome, IP ou dados do dispositivo pela lógica da aplicação.
- O painel exige o token de administrador; nunca coloque esse token em `config.js` ou no código público.
- Informe ao visitante a finalidade da coleta e o prazo de retenção. Não solicite senhas, dados bancários ou informações sensíveis.
- Para uso real, considere autenticação individual, proteção anti-spam mais robusta, política de privacidade e rotina de backup.
