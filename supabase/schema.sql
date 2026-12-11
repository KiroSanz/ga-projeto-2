-- GA Arquitetura e Interiores — schema Supabase (Projeto 2)
-- Como usar: no painel do Supabase, vá em SQL Editor > New query,
-- cole este arquivo inteiro e clique em Run.
-- Pode rodar de novo sem quebrar nada: os ALTERs usam IF NOT EXISTS
-- e as policies são recriadas com DROP + CREATE.
-- Depois crie o bucket `imagens` em Storage (público) — ver final do arquivo.
--
-- PASSOS QUE FALTAM NO PAINEL (depois de rodar este SQL):
--   1. Authentication > Users > Add user: crie UM usuário para cada
--      cliente, com o MESMO e-mail cadastrado na tabela `clients`.
--      Marque "Auto Confirm User" para ele já poder logar.
--   2. Table Editor > clients: em cada cliente, cole o UUID do usuário
--      (copie em Authentication > Users, coluna UID) na coluna `user_id`.
--      Sem isso o cliente loga mas o site não acha o projeto dele —
--      o login cai no fallback pelo e-mail, que só funciona se o e-mail
--      da tabela for igual ao do usuário.
--   3. Se houver outro admin, adicione o e-mail dele em
--      src/lib/auth/admin-auth.ts (lista ADMIN_EMAILS) e nas policies
--      de admin abaixo, e faça o deploy. Admins atuais:
--      snhodeicaro@gmail.com e giovanna.arquitetando@gmail.com.

-- Tabela de projetos — mesmos campos de src/lib/data.ts
create table if not exists public.projects (
  id text primary key,
  slug text unique not null,
  title text not null,
  category text not null default 'Interiores',
  location text not null default '',
  year int not null default extract(year from now()),
  description text not null default '',
  cover text not null default '',
  gallery text[] not null default '{}',
  featured boolean not null default false,
  "order" int not null default 99,
  status text not null default 'Concluído'
    check (status in ('Em projeto', 'Em andamento', 'Concluído')),
  "areaM2" numeric,
  "clientName" text not null default '',
  -- Visibilidade pública: o projeto só aparece no site se "showPublic"
  -- estiver marcado no /admin, independente do andamento (status).
  "showPublic" boolean not null default false,
  created_at timestamptz not null default now()
);

-- Migração: coluna de visibilidade pública em bancos já criados.
-- Na criação da coluna, os projetos já concluídos nascem marcados
-- (continuam aparecendo como antes); depois disso, quem manda é a
-- marcação no /admin — rodar este SQL de novo não remarca nada.
do $$
begin
  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'projects' and column_name = 'showPublic'
  ) then
    alter table public.projects add column "showPublic" boolean not null default false;
    update public.projects set "showPublic" = true where status = 'Concluído';
  end if;
end $$;

-- Tabela de clientes — login de verdade via Supabase Auth.
--   email   (obrigatório): e-mail de login do cliente. Tem que ser igual
--           ao e-mail do usuário criado em Authentication > Users.
--   user_id (FK para auth.users): vínculo entre o login e a linha do
--           cliente. É ele que diz qual projeto o cliente pode ver.
--   password: coluna ANTIGA, só para migração. Não é mais usada pelo
--           site — a senha vive só no Supabase Auth. Não preencha.
create table if not exists public.clients (
  id text primary key,
  name text not null,
  project text not null default '',
  "driveUrl" text not null default '',
  email text not null default '',
  user_id uuid unique references auth.users (id) on delete set null,
  password text not null default '',
  -- Andamento do projeto (PRIVADO — só o cliente vê na Área do Cliente).
  -- Fica aqui, e não em projects, porque projects tem leitura pública.
  stage text,
  progress int check (progress is null or (progress >= 0 and progress <= 100)),
  "currentWork" text,
  "nextSteps" text,
  forecast text,
  "progressUpdatedAt" timestamptz,
  created_at timestamptz not null default now()
);

-- Migração para bancos já criados com o schema antigo:
alter table public.clients add column if not exists email text not null default '';
alter table public.clients add column if not exists user_id uuid references auth.users (id) on delete set null;
alter table public.clients add column if not exists stage text;
alter table public.clients add column if not exists progress int;
alter table public.clients add column if not exists "currentWork" text;
alter table public.clients add column if not exists "nextSteps" text;
alter table public.clients add column if not exists forecast text;
alter table public.clients add column if not exists "progressUpdatedAt" timestamptz;
-- Um login só pode estar vinculado a um cliente (NULLs repetidos são permitidos).
create unique index if not exists clients_user_id_unique_idx on public.clients (user_id);

-- Leitura pública de projetos (o site precisa ler sem login).
alter table public.projects enable row level security;
alter table public.clients enable row level security;

drop policy if exists "Leitura pública de projetos" on public.projects;
create policy "Leitura pública de projetos"
  on public.projects for select using (true);

-- Clientes NÃO têm leitura pública: sem login, ninguém vê nome, e-mail
-- nem link do Drive de nenhum cliente.
drop policy if exists "Leitura pública de clientes" on public.clients;

-- Cliente vê o próprio registro (o login dele só enxerga a linha dele).
drop policy if exists "Cliente vê próprio registro" on public.clients;
create policy "Cliente vê próprio registro"
  on public.clients for select using (auth.uid() = user_id);

-- Admin vê todos os clientes (precisa listar e editar no /admin).
-- Para adicionar outro admin, acrescente outro OR com o e-mail dele
-- (e na lista ADMIN_EMAILS em src/lib/auth/admin-auth.ts).
drop policy if exists "Admin vê todos os clientes" on public.clients;
create policy "Admin vê todos os clientes"
  on public.clients for select using (
    (auth.jwt() ->> 'email') in ('snhodeicaro@gmail.com', 'giovanna.arquitetando@gmail.com')
  );

-- Escrita SÓ para o admin (e-mail na lista). Antes era qualquer usuário
-- autenticado — inclusive cliente — o que deixava o /admin desprotegido.
drop policy if exists "Escrita só para admin logado" on public.projects;
create policy "Escrita só para admin logado"
  on public.projects for all using (
    (auth.jwt() ->> 'email') in ('snhodeicaro@gmail.com', 'giovanna.arquitetando@gmail.com')
  ) with check (
    (auth.jwt() ->> 'email') in ('snhodeicaro@gmail.com', 'giovanna.arquitetando@gmail.com')
  );
drop policy if exists "Escrita só para admin logado" on public.clients;
create policy "Escrita só para admin logado"
  on public.clients for all using (
    (auth.jwt() ->> 'email') in ('snhodeicaro@gmail.com', 'giovanna.arquitetando@gmail.com')
  ) with check (
    (auth.jwt() ->> 'email') in ('snhodeicaro@gmail.com', 'giovanna.arquitetando@gmail.com')
  );

-- Índices úteis
create index if not exists projects_slug_idx on public.projects (slug);
create index if not exists projects_order_idx on public.projects ("order");
create index if not exists clients_email_idx on public.clients (email);
create index if not exists clients_user_id_idx on public.clients (user_id);

-- Storage: crie o bucket pelo painel (Storage > New bucket):
--   Nome: imagens
--   Public bucket: ON (marcado)
-- Depois, em Storage > Policies do bucket `imagens`, crie:
--   - SELECT público (todo mundo pode ver as fotos)
--   - INSERT/UPDATE/DELETE só para usuário logado (admin faz upload)
-- O upload do /admin vai enviar o arquivo para esse bucket e
-- guardar só a URL pública em cover/gallery.
