# GA Arquitetura e Interiores — Projeto 2 (CÓPIA DE TESTE)

⚠️ **Isto é uma cópia de TESTE.** O site oficial (https://www.arquitetagioalbuquerque.com.br/)
e o repositório oficial `KiroSanz/Arq-Giovanna-Albuquerque` **não foram tocados**.
Este projeto vive só nesta pasta, para testar a nova versão sem risco de apagar nada.

## O que é

Reescrita do site da Giovanna Albuquerque (GA Arquitetura e Interiores) em
**Next.js (React, App Router, TypeScript)**. O visual foi mantido: logo terracota,
cores `#d56a40` / `#ece9e0`, fontes Poppins e Mulish.

A diferença principal: os projetos **não são mais HTML fixo**. Eles vivem numa
única fonte de dados (`data/projects.json`), e a home, o `/projetos` e o detalhe
de cada projeto leem dessa mesma lista. Adicionar um projeto no `/admin` faz
ele aparecer sozinho na home e em `/projetos` — sem editar código.

## Como rodar

Pré-requisitos: Node.js 18+ e npm (já instalados no PC do Icaro).

```bash
cd ga-arquitetura-v2
npm install
npm run dev
```

Abra http://localhost:3000 no navegador.

Para a versão de produção (teste local): `npm run build` e depois `npm start`.

## Rotas

| Rota | O que faz |
| --- | --- |
| `/` | Home: hero + portfólio em destaque + Sobre + Contato |
| `/projetos` | Lista de todos os projetos, com filtro Residencial / Comercial / Interiores |
| `/projetos/[slug]` | Página de um projeto, com galeria de fotos |
| `/clientes` | Área do Cliente redesenhada: cabeçalho com os 3 passos, busca por nome/projeto, cartões com foto, status e área do projeto vinculado, botão do Drive e “Ver meu projeto” |
| `/clientes/[id]` | Vista dedicada de um cliente: projeto vinculado (capa, descrição, status, área, galeria) + seção da pasta no Drive |
| `/admin` | Admin de teste: adicionar/editar/excluir projetos e clientes |

## Contato — formulário Formspree (igual ao site original)

A home termina com a seção **“RECEBA SEU ORÇAMENTO”** (`#formulario`, fundo `#ece9e0`), igual ao site original:

- Campos: Nome completo, E-mail, Cidade, Celular, Mensagem — os mesmos nomes (`nome`, `email`, `cidade`, `celular`, `mensagem`).
- Envio para o **Formspree do site original: `https://formspree.io/f/xvgkbkab`** (o mesmo endpoint do `index.html` antigo, `id="contact-form"`, `method="POST"`). As mensagens caem na caixa do Formspree que a Giovanna já usava — confira lá se o formulário está ativo e qual e-mail recebe as mensagens.
- O envio é feito via fetch (não sai do site): mostra “Mensagem enviada!” quando dá certo, e avisa para tentar de novo ou chamar no WhatsApp quando falha. O `action`/`method` originais continuam no `<form>` como fallback.
- Abaixo do botão fica o link para o WhatsApp e o Instagram, e o menu tem o link **Contato** (`/#formulario`), como no original.
- O rodapé também foi refeito igual ao original: linha terracota no topo, logo, **ENDEREÇO** centralizado em terracota (Av. Dr. Américo Figueiredo, Nº 3656, sala 02 — Júlio Mesquita Filho — CEP 18053-000 — Sorocaba/SP) e ícones Instagram, WhatsApp e LinkedIn.

## Como usar o /admin para adicionar um projeto

1. Abra http://localhost:3000/admin (o /admin não aparece no menu do site — é só pela URL)
2. Na aba **Projetos**, preencha: título, categoria, status, área em m², cliente vinculado, cidade/UF, ano, descrição, URL da capa e as fotos da galeria.
   - **Status:** “Em projeto”, “Em andamento” ou “Concluído”. Ele aparece como selo colorido na lista do admin e na página do projeto.
   - **Área:** número em m² (opcional). Aparece na página do projeto como “Área: X m²”.
   - **Cliente vinculado:** digite o nome do cliente ou escolha um já cadastrado (a lista sugere os clientes da aba Clientes). Aparece na lista do admin e na página do projeto.
   - **Fotos — duas formas:** (a) **Enviar do computador:** clique em “Enviar fotos do computador”, escolha uma ou várias imagens (máx. 2 MB cada). Elas aparecem como miniaturas de prévia e entram na galeria. (b) **Por URL:** cole uma URL por linha no campo Galeria (ex.: `/img/mw-1.jpg`). Os dois métodos podem ser misturados; para remover uma foto da prévia, clique no ×.
   - Marque **“Aparece na home”** se o projeto for destaque.
3. Clique em **Adicionar projeto**. Ele já aparece na home (se marcado) e em `/projetos`.
4. Para editar, clique em **Editar** na lista; para tirar do ar, **Excluir**.
5. **Buscar / filtrar:** acima da lista de projetos há busca por título, cidade ou cliente, filtro por categoria e filtro por status.

> **Com Supabase configurado e login feito no /admin:** as fotos enviadas vão para o Storage (bucket `imagens`, máx. 10 MB cada) e a galeria guarda só a URL pública — sem o limite do localStorage. O que você salva vai para o banco e aparece em todos os navegadores.
>
> **Sem Supabase / sem login (modo local):** as fotos enviadas ficam guardadas como data URL (base64) no **localStorage deste navegador**, que tem limite de ~5 MB. Use fotos pequenas/comprimidas e poucas por projeto — se passar do limite, o navegador recusa salvar e o admin avisa. O que você salva fica só neste navegador. Para deixar a mudança permanente no código sem Supabase: clique em **“Exportar JSON”** (aba Exportar / Dados), abra o arquivo baixado e copie a lista de `projects` para `data/projects.json` e a de `clients` para `data/clients.json`. Depois rode `npm run build` de novo para conferir. Se você enviou fotos, o JSON exportado pode ficar grande (data URLs) — prefira URLs de imagem.

## Como funciona a página do Cliente (/clientes)

A `/clientes` foi redesenhada como uma “Área do Cliente” de verdade, com o
mesmo visual do site (terracota `#d56a40`, creme, Poppins/Mulish):

- **Cabeçalho + 3 passos:** 1) encontre seu nome, 2) abra sua pasta no Drive,
  3) arquivos sempre atualizados (DWG, PDF, renders, plantas).
- **Busca:** por nome do cliente ou nome do projeto, com contador de resultados.
- **Cartão de cada cliente:** foto de capa do projeto vinculado, nome, projeto,
  categoria, cidade/ano, **status** (selo colorido: Em projeto / Em andamento /
  Concluído) e **área em m²** quando cadastrados. Sem projeto vinculado, aparece
  um cartão neutro com o nome do projeto e o aviso de que a pasta no Drive já
  está disponível.
- **“Ver meu projeto”:** abre a vista dedicada `/clientes/[id]`, com capa,
  descrição, status, área, galeria do projeto vinculado e uma seção escura
  “Sua pasta no Google Drive”, explicando que DWG/PDFs vivem no Drive.
- **Vínculo cliente ↔ projeto:** o site procura o projeto pelo `clientName`
  cadastrado no /admin (campo “Cliente vinculado”); se não houver, procura um
  projeto cujo título seja igual ao campo “Projeto” do cliente
  (função `findLinkedProject` em `src/lib/data.ts`). Para vincular, basta
  preencher o “Cliente vinculado” no projeto, no /admin.

### Senha do cliente — como testar

- No /admin, aba **Clientes**, cadastre o cliente com: nome, projeto, o **link da pasta dele
  no Google Drive** (o link de pasta, tipo `https://drive.google.com/drive/folders/...`) e, se quiser, uma **senha**.
- Em `/clientes`, o cliente busca o nome dele:
  - **Sem senha:** o botão “Abrir minha pasta no Drive” aparece direto.
  - **Com senha:** aparece um campo de senha; só depois de digitar a senha certa o botão do Drive aparece — e a vista “Ver meu projeto” (`/clientes/[id]`) também pede a senha antes de mostrar o projeto e o Drive.
- **Teste pronto:** o cliente de exemplo **Ótica Conexão dos Óculos** já vem com senha de teste **`teste123`**. Abra `/clientes`, digite a senha nele (ou abra `/clientes/cliente-otica` direto) e veja o desbloqueio. O outro exemplo, **Família MW**, não tem senha e abre direto.
- Como o link aponta para a **pasta** (e não para um arquivo copiado), tudo que
  o escritório mexer no Drive — DWG, PDF, renders, plantas — já aparece
  atualizado para o cliente, sem precisar tocar no site.
- Os 2 clientes que vêm no projeto são **EXEMPLOS** com links falsos
  (`EXEMPLO-MW`, `EXEMPLO-OTICA`). Troque pelos clientes reais no /admin.
- Dica de privacidade: no Drive, deixe cada pasta compartilhada só com o
  cliente certo (ou “qualquer pessoa com o link”, se preferir).

> ⚠️ **A senha do cliente é SÓ PARA TESTE e não protege de verdade.** A checagem é feita no navegador e a senha fica guardada em texto claro nos dados — qualquer pessoa que inspecionar o site vê a senha e o link. Ela serve só para demonstrar o fluxo e desencorajar acesso casual. Em produção, use login de verdade (Supabase Auth) e nunca guarde senha em texto claro.

## Dados de exemplo (seed)

Os 9 projetos reais do site original já vêm cadastrados em `data/projects.json`,
com as fotos originais (comprimidas para o teste, em `public/img/`), todos com
status “Concluído” (padrão — mude no /admin quando quiser):

Residência MW, Residência CL, Área Social LC, Quarto RP, Ótica Conexão dos
Óculos, Quarto VA, Tabelionato Carvalho, Residência Cavalcante e Residência VB.

## Supabase — como ligar (projeto real já criado)

O projeto Supabase do Icaro já existe (`Projeto KiroSanz`, URL pública
`https://jkcsncueznjtachqykt.supabase.co`), as tabelas já foram criadas com
`supabase/schema.sql` e o bucket público `imagens` já foi criado. O código
já está ligado ao Supabase — falta só preencher as chaves no PC e rodar o seed:

### 1. Criar o `.env.local` (no PC, nunca commitar nem mandar no chat)

```bash
cp .env.example .env.local
```

Edite o `.env.local` e preencha (pegue os valores em Supabase > Settings > API):

```
NEXT_PUBLIC_SUPABASE_URL=https://jkcsncueznjtachqykt.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=sua-chave-anon-aqui
```

- Use **só a chave `anon public`** — nunca a `service_role` no site.
- Sem essas duas variáveis, o site continua funcionando com o seed JSON +
  localStorage (modo local), sem quebrar nada.
- Depois de criar/editar o `.env.local`, **reinicie o `npm run dev`** — o Next.js só lê o `.env.local` na hora de subir.

### 2. Popular o banco — rodar o `supabase/seed.sql`

1. No painel do Supabase, vá em **SQL Editor > New query**.
2. Abra `supabase/seed.sql`, copie tudo e cole lá, clique em **Run**.
3. Ele insere os 9 projetos reais e os 2 clientes de EXEMPLO. Pode rodar de
   novo sem duplicar: é `INSERT ... ON CONFLICT (id) DO UPDATE`.
4. Confira em **Table Editor > projects** (tem que ter 9 linhas) e **clients** (2 linhas).

> O seed foi validado aqui num Postgres em memória: tabelas + seed passam,
> re-rodar o seed não duplica nada. Ele **não** foi executado contra o projeto
> real — só o Icaro roda ele no painel do Supabase.

### 3. Entrar no /admin (login do Supabase Auth)

1. Rode `npm run dev` e abra http://localhost:3000/admin.
2. Com o Supabase configurado, aparece a tela **“Admin — Entrar”**. Entre com
   o e-mail e a senha do usuário admin criado em **Supabase > Authentication >
   Users** (o Icaro já criou esse usuário).
3. Logado, o banner verde avisa “Conectado ao Supabase” e tudo que você
   salvar (projeto/cliente, criar/editar/excluir) vai para o banco — e aparece
   na home, em `/projetos` e em `/clientes` em qualquer navegador.
4. O botão **“Usar só local (sem Supabase)”** libera o admin sem login — aí
   nada vai para o banco, fica só no navegador (banner amarelo avisa).
5. Para sair, use **Sair** no menu lateral do admin.

> Sem Supabase configurado, o admin abre direto em modo local, como antes.

### 4. Upload de fotos para o Storage

- Logado no admin, “Enviar fotos do computador” manda cada imagem para o
  bucket público `imagens` (máx. 10 MB cada) e guarda a URL pública na galeria.
- Sem Supabase / sem login, o upload volta a ser data URL no navegador
  (máx. 2 MB cada, limite total ~5 MB no localStorage).
- As políticas do bucket estão descritas no final de `supabase/schema.sql`:
  leitura pública, escrita só para usuário logado. Se o upload falhar com
  erro de permissão, confira as políticas do bucket em Storage > `imagens` > Policies.

### 5. Como o site lê os dados agora

- As páginas (`/`, `/projetos`, `/projetos/[slug]`, `/clientes`,
  `/clientes/[id]`) tentam o Supabase primeiro (`loadProjectsAsync` /
  `loadClientsAsync` em `src/lib/data.ts`); se não estiver configurado ou a
  consulta falhar, caem para o seed JSON + localStorage.
- O admin usa `saveProjectToSupabase` / `deleteProjectFromSupabase` (e os
  equivalentes de cliente) quando está logado; sem login, salva só local.
- A leitura pública do site usa a política RLS “Leitura pública”; a escrita
  exige usuário autenticado (`auth.role() = 'authenticated'`).

## O que ainda NÃO foi feito

1. **Autenticação de cliente com Supabase Auth:** a senha do cliente continua
   sendo só de teste (texto claro, checagem no navegador). Em produção, crie
   uma conta por cliente no Supabase Auth e remova a coluna `password` da
   tabela `clients` — nunca guarde senha em texto claro.
2. **Publicar na Vercel** (plano gratuito) e apontar o domínio
   `arquitetagioalbuquerque.com.br` para lá — só quando o teste estiver
   aprovado. Na Vercel, cadastre as mesmas variáveis `NEXT_PUBLIC_SUPABASE_URL`
   e `NEXT_PUBLIC_SUPABASE_ANON_KEY` nas configurações do projeto.
3. **Remover os dados de exemplo** (clientes com links `EXEMPLO-*` e senha
   `teste123`) e cadastrar os clientes reais no /admin, com os links de Drive
   verdadeiros.
