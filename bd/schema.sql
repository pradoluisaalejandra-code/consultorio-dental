-- =====================================================================
-- Sistema de Reservación para Consultorio Dental
-- schema.sql : estructura, validaciones (backend) y seguridad (RLS)
-- Motor: PostgreSQL 15 (Supabase)
-- Ejecutar primero este archivo y después seed.sql
-- =====================================================================

-- ---------- Tablas ----------

create table if not exists public.servicios (
  id            serial primary key,
  nombre        text    not null unique check (char_length(nombre) between 3 and 80),
  descripcion   text    not null check (char_length(descripcion) <= 300),
  duracion_min  integer not null default 60 check (duracion_min > 0),
  precio_desde  numeric(10,2) check (precio_desde >= 0),
  activo        boolean not null default true
);

create table if not exists public.citas (
  id           bigint generated always as identity primary key,
  paciente     text    not null check (char_length(trim(paciente)) between 3 and 100),
  telefono     text    not null check (telefono ~ '^[0-9]{10}$'),
  correo       text    not null check (correo ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$'),
  fecha        date    not null,
  hora         time    not null,
  servicio_id  integer not null references public.servicios(id),
  motivo       text    check (char_length(motivo) <= 300),
  estado       text    not null default 'programada'
               check (estado in ('programada', 'cancelada')),
  creada_en    timestamptz not null default now()
);

-- Evita que dos citas programadas ocupen el mismo horario
create unique index if not exists citas_horario_unico
  on public.citas (fecha, hora) where estado = 'programada';

create index if not exists citas_fecha_idx on public.citas (fecha);

-- ---------- Validación en el servidor (trigger) ----------
-- Reglas: no fechas pasadas, jornada de 08:00 a 18:00 (última cita 17:00),
-- horas en punto.

create or replace function public.validar_cita()
returns trigger
language plpgsql
as $$
declare
  ahora timestamp := now() at time zone 'America/Chihuahua';
begin
  if new.estado = 'programada'
     and (tg_op = 'INSERT'
          or new.fecha is distinct from old.fecha
          or new.hora  is distinct from old.hora) then

    if new.fecha < ahora::date then
      raise exception 'La fecha seleccionada no es válida: ya pasó.';
    end if;

    if new.fecha = ahora::date and new.hora <= ahora::time then
      raise exception 'La hora seleccionada no es válida: ya pasó.';
    end if;

    if new.hora < time '08:00'
       or new.hora > time '17:00'
       or extract(minute from new.hora) <> 0 then
      raise exception 'El horario debe estar dentro de la jornada laboral (08:00 a 18:00).';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_validar_cita on public.citas;
create trigger trg_validar_cita
  before insert or update on public.citas
  for each row execute function public.validar_cita();

-- ---------- Horarios ocupados (sin exponer datos de pacientes) ----------

create or replace function public.horas_ocupadas(p_fecha date)
returns table (hora time)
language sql
stable
security definer
set search_path = public
as $$
  select c.hora
  from public.citas c
  where c.fecha = p_fecha and c.estado = 'programada';
$$;

revoke all on function public.horas_ocupadas(date) from public;
grant execute on function public.horas_ocupadas(date) to anon, authenticated;

-- ---------- Seguridad: Row Level Security ----------

alter table public.servicios enable row level security;
alter table public.citas     enable row level security;

-- Catálogo: lectura pública de servicios activos
create policy "catalogo publico"
  on public.servicios for select
  to anon, authenticated
  using (activo);

-- Personal autenticado administra servicios
create policy "personal gestiona servicios"
  on public.servicios for all
  to authenticated
  using (true) with check (true);

-- Pacientes (sin sesión) solo pueden CREAR citas; no pueden leerlas
create policy "paciente crea cita"
  on public.citas for insert
  to anon, authenticated
  with check (estado = 'programada');

-- Solo personal autenticado consulta y modifica (reagendar / cancelar)
create policy "personal consulta citas"
  on public.citas for select
  to authenticated
  using (true);

create policy "personal modifica citas"
  on public.citas for update
  to authenticated
  using (true) with check (true);

-- ---------- Permisos de la API (necesarios en proyectos nuevos de Supabase) ----------
-- Los permisos base se otorgan aquí; RLS decide después qué filas puede ver o modificar cada rol.

grant usage on schema public to anon, authenticated;

grant select on public.servicios to anon, authenticated;
grant insert, update, delete on public.servicios to authenticated;

grant insert on public.citas to anon, authenticated;
grant select, update on public.citas to authenticated;

grant execute on function public.horas_ocupadas(date) to anon, authenticated;
