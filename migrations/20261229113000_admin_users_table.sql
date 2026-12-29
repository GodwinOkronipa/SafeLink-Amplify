-- Create authorized admin users table (no passwords stored here; authentication is handled by AWS Amplify Gen 3 Auth)
create table if not exists public.admin_users (
  email text primary key,
  role text not null default 'admin',
  display_name text not null default 'SafeMeds Admin',
  created_at timestamptz not null default now()
);

alter table public.admin_users enable row level security;

insert into public.admin_users (email, role, display_name)
values ('godwinokronipa1@gmail.com', 'admin', 'Godwin Okronipa')
on conflict (email) do nothing;
