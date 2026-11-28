-- =====================================================================
-- seed.sql : datos de prueba (ejecutar DESPUÉS de schema.sql)
-- Las fechas de las citas son relativas a hoy para que siempre sean válidas.
-- =====================================================================

insert into public.servicios (nombre, descripcion, duracion_min, precio_desde) values
  ('Limpieza dental',      'Eliminación de sarro y placa para mantener encías y dientes sanos.', 45,  600),
  ('Revisión general',     'Valoración completa de dientes y encías con plan de tratamiento.',   30,  400),
  ('Ortodoncia',           'Colocación y seguimiento de brackets para alinear los dientes.',     60, 1500),
  ('Endodoncia',           'Tratamiento de conductos para salvar piezas dentales dañadas.',      90, 2800),
  ('Blanqueamiento',       'Aclarado dental profesional en una sola sesión.',                    60, 1800),
  ('Extracción',           'Retiro de piezas dentales dañadas o muelas del juicio.',             45,  900),
  ('Resina (empaste)',     'Reparación de caries con resina del color de tu diente.',            45,  700),
  ('Urgencia dental',      'Atención prioritaria por dolor, fractura o inflamación.',            30,  500)
on conflict (nombre) do nothing;

insert into public.citas (paciente, telefono, correo, fecha, hora, servicio_id, motivo)
select v.paciente, v.telefono, v.correo, current_date + v.dias, v.hora::time, s.id, v.motivo
from (values
  ('María Fernanda López',  '6140000001', 'maria.lopez@example.com',  1, '09:00', 'Limpieza dental',  'Limpieza semestral'),
  ('Carlos Hernández',      '6140000002', 'carlos.h@example.com',     1, '11:00', 'Revisión general', 'Primera consulta'),
  ('Ana Sofía Ramírez',     '6140000003', 'ana.ramirez@example.com',  2, '10:00', 'Ortodoncia',       'Ajuste de brackets'),
  ('Luis Alberto Torres',   '6140000004', 'luis.torres@example.com',  2, '16:00', 'Endodoncia',       'Dolor en molar inferior'),
  ('Daniela Ortiz',         '6140000005', 'daniela.ortiz@example.com',3, '12:00', 'Blanqueamiento',    null),
  ('Jorge Medina',          '6140000006', 'jorge.medina@example.com', 4, '08:00', 'Resina (empaste)', 'Caries en premolar')
) as v(paciente, telefono, correo, dias, hora, servicio, motivo)
join public.servicios s on s.nombre = v.servicio;
