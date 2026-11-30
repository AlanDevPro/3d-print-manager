SELECT
c.table_name AS tabla,
c.column_name AS columna,
c.data_type AS tipo_dato,
CASE WHEN pk.column_name IS NOT NULL THEN 'SI' ELSE 'NO' END AS es_pk,
COALESCE(fk.tabla_destino, '-') AS referencia_tabla_fk,
COALESCE(fk.columna_destino, '-') AS referencia_columna_fk
FROM
information_schema.columns c
LEFT JOIN (
-- Subconsulta para identificar Primary Keys
SELECT
tc.table_name,
kc.column_name
FROM
information_schema.table_constraints tc
JOIN
information_schema.key_column_usage kc
ON tc.constraint_name = kc.constraint_name
AND tc.table_schema = kc.table_schema
WHERE
tc.constraint_type = 'PRIMARY KEY'
AND tc.table_schema = 'public'
) pk ON c.table_name = pk.table_name AND c.column_name = pk.column_name
LEFT JOIN (
-- Subconsulta para identificar Foreign Keys
SELECT
tc.table_name AS tabla_origen,
kcu.column_name AS columna_origen,
ccu.table_name AS tabla_destino,
ccu.column_name AS columna_destino
FROM
information_schema.table_constraints tc
JOIN
information_schema.key_column_usage kcu
ON tc.constraint_name = kcu.constraint_name
AND tc.table_schema = kcu.table_schema
JOIN
information_schema.constraint_column_usage ccu
ON ccu.constraint_name = tc.constraint_name
AND ccu.table_schema = tc.table_schema
WHERE
tc.constraint_type = 'FOREIGN KEY'
AND tc.table_schema = 'public'
) fk ON c.table_name = fk.tabla_origen AND c.column_name = fk.columna_origen
WHERE
c.table_schema = 'public'
AND c.table_name IN (
'accesorios',
'admin_audit_log',
'catalogo_productos',
'categorias_producto',
'clientes',
'configuracion_empresa',
'cotizacion_item_accesorios',
'cotizacion_items',
'cotizaciones',
'egresos',
'empresa_miembros',
'empresas',
'filamentos',
'impresoras',
'ingresos',
'metas_financieras',
'notificaciones',
'pagos_suscripcion',
'pedido_checklist_items',
'pedido_eventos',
'pedido_impresion_intentos',
'pedido_pagos',
'pedidos',
'pedidos_archivo',
'piezas_stock',
'planes',
'plataforma_egresos',
'plataforma_metodos_cobro',
'profiles',
'purga_log',
'reglas_margen_ganancia',
'solicitudes_propietario',
'storage_cola_borrado',
'suscripciones'
)
ORDER BY
c.table_name,
c.ordinal_position;