-- GA Arquitetura e Interiores — schema Supabase (Projeto 2)
-- Como usar: no painel do Supabase, vá em SQL Editor > New query,
-- cole este arquivo inteiro e clique em Run.
-- Depois crie o bucket `imagens` em Storage (público) — ver final do arquivo.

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
  created_at timestamptz not null default now()
);

-- Tabela de clientes — link do Drive + senha SOMENTE de teste
-- ATENÇÃO: a coluna password aqui é só para migrar os dados de teste.
-- Em produção, NÃO use senha em texto claro: use Supabase Auth
-- (uma conta por cliente) e remova esta coluna.
create table if not exists public.clients (
  id text primary key,
  name text not null,
  project text not null default '',
  "driveUrl" text not null default '',
  password text not null default '',
  created_at timestamptz not null default now()
);

-- Leitura pública (site precisa ler projetos/clientes sem login)
alter table public.projects enable row level security;
alter table public.clients enable row level security;

drop policy if exists "Leitura pública de projetos" on public.projects;
create policy "Leitura pública de projetos"
  on public.projects for select using (true);

drop policy if exists "Leitura pública de clientes" on public.clients;
create policy "Leitura pública de clientes"
  on public.clients for select using (true);

-- Escrita SÓ para usuário logado (admin).
-- Depois de criar o usuário admin em Authentication > Users,
-- o /admin vai usar esse login para inserir/editar/apagar.
drop policy if exists "Escrita só para admin logado" on public.projects;
create policy "Escrita só para admin logado"
  on public.projects for all using (auth.role() = 'authenticated');

drop policy if exists "Escrita só para admin logado" on public.clients;
create policy "Escrita só para admin logado"
  on public.clients for all using (auth.role() = 'authenticated');

-- Índices úteis
create index if not exists projects_slug_idx on public.projects (slug);
create index if not exists projects_order_idx on public.projects ("order");

-- Storage: crie o bucket pelo painel (Storage > New bucket):
--   Nome: imagens
--   Public bucket: ON (marcado)
-- Depois, em Storage > Policies do bucket `imagens`, crie:
--   - SELECT público (todo mundo pode ver as fotos)
--   - INSERT/UPDATE/DELETE só para usuário logado (admin faz upload)
-- O upload do /admin vai enviar o arquivo para esse bucket e
-- guardar só a URL pública em cover/gallery.
