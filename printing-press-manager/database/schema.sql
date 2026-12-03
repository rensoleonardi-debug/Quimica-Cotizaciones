-- ============================================================================
-- Printing Press Manager (GráficaPress ERP) - Esquema PostgreSQL Normalizado
-- Compatible con consultas externas ODBC (Excel / Power BI)
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE SEQUENCE IF NOT EXISTS seq_presupuesto_num START 1001;
CREATE SEQUENCE IF NOT EXISTS seq_ot_num START 2001;
CREATE SEQUENCE IF NOT EXISTS seq_venta_num START 5001;
CREATE SEQUENCE IF NOT EXISTS seq_recibo_num START 3001;

CREATE TABLE IF NOT EXISTS roles (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(40) UNIQUE NOT NULL,
    descripcion TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS usuarios (
    id SERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    nombre_completo VARCHAR(120) NOT NULL,
    password_hash TEXT NOT NULL,
    rol_id INTEGER NOT NULL REFERENCES roles(id),
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS sesiones_auditoria (
    id SERIAL PRIMARY KEY,
    usuario_id INTEGER NOT NULL REFERENCES usuarios(id),
    nombre_pc VARCHAR(120) NOT NULL,
    ip_pc VARCHAR(64) NOT NULL,
    inicio_en TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    fin_en TIMESTAMPTZ,
    duracion_segundos INTEGER GENERATED ALWAYS AS (
        CASE WHEN fin_en IS NOT NULL THEN EXTRACT(EPOCH FROM (fin_en - inicio_en))::INTEGER ELSE NULL END
    ) STORED
);

CREATE TABLE IF NOT EXISTS bloqueos_edicion (
    entidad_tipo VARCHAR(32) NOT NULL,
    entidad_id INTEGER NOT NULL,
    usuario_id INTEGER NOT NULL REFERENCES usuarios(id),
    nombre_pc VARCHAR(120) NOT NULL,
    bloqueado_en TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expira_en TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '5 minutes'),
    PRIMARY KEY (entidad_tipo, entidad_id)
);

CREATE TABLE IF NOT EXISTS listas_precios (
    id SERIAL PRIMARY KEY,
    codigo VARCHAR(20) UNIQUE NOT NULL,
    nombre VARCHAR(80) NOT NULL,
    multiplicador NUMERIC(6,4) NOT NULL DEFAULT 1.0000,
    descripcion TEXT
);

CREATE TABLE IF NOT EXISTS clientes (
    id SERIAL PRIMARY KEY,
    razon_social VARCHAR(150) NOT NULL,
    cuit_dni VARCHAR(30),
    email VARCHAR(120),
    telefono VARCHAR(50),
    direccion VARCHAR(200),
    lista_precio_id INTEGER NOT NULL REFERENCES listas_precios(id),
    limite_credito NUMERIC(14,2) NOT NULL DEFAULT 0,
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS cuentas_corrientes_movimientos (
    id SERIAL PRIMARY KEY,
    cliente_id INTEGER NOT NULL REFERENCES clientes(id),
    tipo VARCHAR(20) NOT NULL CHECK (tipo IN ('CARGO', 'SENA', 'PAGO')),
    concepto VARCHAR(200) NOT NULL,
    referencia_tipo VARCHAR(32),
    referencia_id INTEGER,
    importe NUMERIC(14,2) NOT NULL,
    medio_pago VARCHAR(40) DEFAULT 'Efectivo',
    usuario_id INTEGER REFERENCES usuarios(id),
    fecha TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS categorias_productos (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(80) UNIQUE NOT NULL,
    orden INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS productos (
    id SERIAL PRIMARY KEY,
    sku VARCHAR(40) UNIQUE NOT NULL,
    nombre VARCHAR(140) NOT NULL,
    categoria_id INTEGER NOT NULL REFERENCES categorias_productos(id),
    unidad_venta VARCHAR(30) NOT NULL DEFAULT 'Unidad',
    costo_base NUMERIC(14,2) NOT NULL DEFAULT 0,
    stock_actual NUMERIC(12,2) NOT NULL DEFAULT 0,
    controla_stock BOOLEAN NOT NULL DEFAULT TRUE,
    activo BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS producto_variantes (
    id SERIAL PRIMARY KEY,
    producto_id INTEGER NOT NULL REFERENCES productos(id) ON DELETE CASCADE,
    nombre_variante VARCHAR(120) NOT NULL,
    recargo_costo NUMERIC(14,2) NOT NULL DEFAULT 0,
    recargo_precio NUMERIC(14,2) NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS precios_producto (
    id SERIAL PRIMARY KEY,
    producto_id INTEGER NOT NULL REFERENCES productos(id) ON DELETE CASCADE,
    lista_precio_id INTEGER NOT NULL REFERENCES listas_precios(id),
    precio NUMERIC(14,2) NOT NULL,
    actualizado_en TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (producto_id, lista_precio_id)
);

CREATE TABLE IF NOT EXISTS sustratos (
    id SERIAL PRIMARY KEY,
    codigo VARCHAR(30) UNIQUE NOT NULL,
    nombre VARCHAR(120) NOT NULL,
    tipo_formato VARCHAR(20) NOT NULL CHECK (tipo_formato IN ('PLIEGO', 'BOBINA')),
    ancho_mm NUMERIC(10,2) NOT NULL,
    alto_mm NUMERIC(10,2) NOT NULL,
    margen_pinza_mm NUMERIC(8,2) NOT NULL DEFAULT 10,
    margen_lateral_mm NUMERIC(8,2) NOT NULL DEFAULT 5,
    gramaje_gsm INTEGER NOT NULL DEFAULT 150,
    costo_unitario NUMERIC(14,4) NOT NULL,
    stock_unidades NUMERIC(12,2) NOT NULL DEFAULT 0,
    activo BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS maquinas (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(100) UNIQUE NOT NULL,
    tecnologia VARCHAR(30) NOT NULL CHECK (tecnologia IN ('OFFSET', 'DIGITAL', 'GRAN_FORMATO', 'DTF', 'SUBLIMACION', 'TERMINACION')),
    costo_hora NUMERIC(14,2) NOT NULL DEFAULT 0,
    costo_plancha NUMERIC(14,2) NOT NULL DEFAULT 0,
    costo_pasada_millar NUMERIC(14,2) NOT NULL DEFAULT 0,
    velocidad_pliegos_hora INTEGER NOT NULL DEFAULT 3000,
    activa BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS procesos_terminacion (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(100) UNIQUE NOT NULL,
    unidad VARCHAR(20) NOT NULL CHECK (unidad IN ('fijo', 'pliego', 'millar', 'm2')),
    costo_unitario NUMERIC(14,2) NOT NULL DEFAULT 0,
    precio_unitario NUMERIC(14,2) NOT NULL DEFAULT 0,
    activo BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS presupuestos (
    id SERIAL PRIMARY KEY,
    numero INTEGER UNIQUE NOT NULL DEFAULT nextval('seq_presupuesto_num'),
    cliente_id INTEGER NOT NULL REFERENCES clientes(id),
    usuario_id INTEGER NOT NULL REFERENCES usuarios(id),
    estado VARCHAR(30) NOT NULL DEFAULT 'BORRADOR' CHECK (estado IN ('BORRADOR', 'ENVIADO', 'APROBADO', 'CONVERTIDO', 'RECHAZADO')),
    validez_dias INTEGER NOT NULL DEFAULT 15,
    notas TEXT,
    costo_total NUMERIC(14,2) NOT NULL DEFAULT 0,
    total_venta NUMERIC(14,2) NOT NULL DEFAULT 0,
    utilidad_neta NUMERIC(14,2) NOT NULL DEFAULT 0,
    margen_porcentaje NUMERIC(6,2) NOT NULL DEFAULT 0,
    version_lock INTEGER NOT NULL DEFAULT 1,
    creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    actualizado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS presupuesto_items (
    id SERIAL PRIMARY KEY,
    presupuesto_id INTEGER NOT NULL REFERENCES presupuestos(id) ON DELETE CASCADE,
    descripcion VARCHAR(200) NOT NULL,
    motor VARCHAR(30) NOT NULL CHECK (motor IN ('OFFSET', 'DIGITAL', 'GRAN_FORMATO', 'DTF', 'SUBLIMACION')),
    sustrato_id INTEGER REFERENCES sustratos(id),
    maquina_id INTEGER REFERENCES maquinas(id),
    ancho_pieza_mm NUMERIC(10,2) NOT NULL,
    alto_pieza_mm NUMERIC(10,2) NOT NULL,
    cantidad INTEGER NOT NULL,
    poses_por_pliego INTEGER NOT NULL DEFAULT 1,
    pliegos_netos NUMERIC(12,2) NOT NULL DEFAULT 1,
    merma_porcentaje NUMERIC(6,2) NOT NULL DEFAULT 5,
    pliegos_totales NUMERIC(12,2) NOT NULL DEFAULT 1,
    aprovechamiento_pct NUMERIC(6,2) NOT NULL DEFAULT 0,
    costo_tecnico NUMERIC(14,2) NOT NULL DEFAULT 0,
    precio_unitario NUMERIC(14,4) NOT NULL DEFAULT 0,
    subtotal_venta NUMERIC(14,2) NOT NULL DEFAULT 0,
    utilidad_item NUMERIC(14,2) NOT NULL DEFAULT 0,
    escalas_json JSONB DEFAULT '[]'::jsonb
);

CREATE TABLE IF NOT EXISTS presupuesto_item_terminaciones (
    id SERIAL PRIMARY KEY,
    presupuesto_item_id INTEGER NOT NULL REFERENCES presupuesto_items(id) ON DELETE CASCADE,
    proceso_id INTEGER NOT NULL REFERENCES procesos_terminacion(id),
    costo_aplicado NUMERIC(14,2) NOT NULL,
    precio_aplicado NUMERIC(14,2) NOT NULL
);

CREATE TABLE IF NOT EXISTS ordenes_trabajo (
    id SERIAL PRIMARY KEY,
    numero INTEGER UNIQUE NOT NULL DEFAULT nextval('seq_ot_num'),
    presupuesto_id INTEGER REFERENCES presupuestos(id),
    cliente_id INTEGER NOT NULL REFERENCES clientes(id),
    titulo VARCHAR(180) NOT NULL,
    categoria VARCHAR(60) NOT NULL DEFAULT 'General',
    estado_kanban VARCHAR(30) NOT NULL DEFAULT 'Pendiente' CHECK (estado_kanban IN ('Pendiente', 'En preparación', 'En progreso', 'Finalizado')),
    prioridad VARCHAR(20) NOT NULL DEFAULT 'Normal' CHECK (prioridad IN ('Baja', 'Normal', 'Alta', 'Urgente')),
    operario_id INTEGER REFERENCES usuarios(id),
    sustrato_resumen VARCHAR(160),
    medidas_resumen VARCHAR(80),
    acabados_resumen TEXT,
    cantidad INTEGER NOT NULL DEFAULT 1,
    fecha_entrega DATE NOT NULL DEFAULT (CURRENT_DATE + 3),
    carpeta_diseno VARCHAR(300) DEFAULT '\\SERVIDOR\TallerGrafico\Trabajos',
    total_ot NUMERIC(14,2) NOT NULL DEFAULT 0,
    version_lock INTEGER NOT NULL DEFAULT 1,
    creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    actualizado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS ot_fases (
    id SERIAL PRIMARY KEY,
    ot_id INTEGER NOT NULL REFERENCES ordenes_trabajo(id) ON DELETE CASCADE,
    nombre_fase VARCHAR(100) NOT NULL,
    maquina_id INTEGER REFERENCES maquinas(id),
    completada BOOLEAN NOT NULL DEFAULT FALSE,
    orden INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS ot_checklist (
    id SERIAL PRIMARY KEY,
    ot_id INTEGER NOT NULL REFERENCES ordenes_trabajo(id) ON DELETE CASCADE,
    tarea VARCHAR(160) NOT NULL,
    completado BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS ot_comentarios (
    id SERIAL PRIMARY KEY,
    ot_id INTEGER NOT NULL REFERENCES ordenes_trabajo(id) ON DELETE CASCADE,
    usuario_id INTEGER REFERENCES usuarios(id),
    autor_nombre VARCHAR(120) NOT NULL,
    mensaje TEXT NOT NULL,
    creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS ot_historial (
    id SERIAL PRIMARY KEY,
    ot_id INTEGER NOT NULL REFERENCES ordenes_trabajo(id) ON DELETE CASCADE,
    estado_anterior VARCHAR(30),
    estado_nuevo VARCHAR(30) NOT NULL,
    usuario_nombre VARCHAR(120) NOT NULL,
    cambiado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS cajas_turnos (
    id SERIAL PRIMARY KEY,
    usuario_id INTEGER NOT NULL REFERENCES usuarios(id),
    nombre_pc VARCHAR(120) NOT NULL,
    monto_inicial NUMERIC(14,2) NOT NULL DEFAULT 0,
    total_efectivo NUMERIC(14,2) NOT NULL DEFAULT 0,
    total_tarjeta NUMERIC(14,2) NOT NULL DEFAULT 0,
    total_transferencia NUMERIC(14,2) NOT NULL DEFAULT 0,
    total_cuenta_corriente NUMERIC(14,2) NOT NULL DEFAULT 0,
    monto_cierre_declarado NUMERIC(14,2),
    estado VARCHAR(20) NOT NULL DEFAULT 'ABIERTA' CHECK (estado IN ('ABIERTA', 'CERRADA')),
    abierta_en TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    cerrada_en TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS ventas_pos (
    id SERIAL PRIMARY KEY,
    numero INTEGER UNIQUE NOT NULL DEFAULT nextval('seq_venta_num'),
    caja_turno_id INTEGER NOT NULL REFERENCES cajas_turnos(id),
    cliente_id INTEGER NOT NULL REFERENCES clientes(id),
    usuario_id INTEGER NOT NULL REFERENCES usuarios(id),
    medio_pago VARCHAR(40) NOT NULL CHECK (medio_pago IN ('Efectivo', 'Tarjeta', 'Transferencia', 'Cuenta Corriente')),
    subtotal NUMERIC(14,2) NOT NULL,
    descuento NUMERIC(14,2) NOT NULL DEFAULT 0,
    total NUMERIC(14,2) NOT NULL,
    costo_total NUMERIC(14,2) NOT NULL DEFAULT 0,
    fecha TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS venta_pos_items (
    id SERIAL PRIMARY KEY,
    venta_id INTEGER NOT NULL REFERENCES ventas_pos(id) ON DELETE CASCADE,
    producto_id INTEGER NOT NULL REFERENCES productos(id),
    variante_nombre VARCHAR(120),
    cantidad NUMERIC(12,2) NOT NULL,
    precio_unitario NUMERIC(14,2) NOT NULL,
    costo_unitario NUMERIC(14,2) NOT NULL DEFAULT 0,
    subtotal NUMERIC(14,2) NOT NULL
);

CREATE TABLE IF NOT EXISTS configuracion_sistema (
    clave VARCHAR(80) PRIMARY KEY,
    valor TEXT NOT NULL,
    actualizado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE OR REPLACE VIEW v_odbc_ventas_margen AS
SELECT
    v.numero AS nro_ticket,
    v.fecha,
    c.razon_social AS cliente,
    lp.nombre AS lista_precios,
    v.medio_pago,
    v.total AS venta_total,
    v.costo_total,
    (v.total - v.costo_total) AS utilidad_bruta,
    CASE WHEN v.total > 0 THEN ROUND(((v.total - v.costo_total) / v.total) * 100, 2) ELSE 0 END AS margen_pct
FROM ventas_pos v
JOIN clientes c ON c.id = v.cliente_id
JOIN listas_precios lp ON lp.id = c.lista_precio_id;

CREATE OR REPLACE VIEW v_odbc_produccion_ot AS
SELECT
    ot.numero AS nro_ot,
    ot.titulo,
    ot.categoria,
    ot.estado_kanban,
    ot.prioridad,
    c.razon_social AS cliente,
    u.nombre_completo AS operario,
    ot.cantidad,
    ot.fecha_entrega,
    ot.total_ot
FROM ordenes_trabajo ot
JOIN clientes c ON c.id = ot.cliente_id
LEFT JOIN usuarios u ON u.id = ot.operario_id;

CREATE OR REPLACE VIEW v_odbc_saldos_clientes AS
SELECT
    c.id AS cliente_id,
    c.razon_social,
    c.cuit_dni,
    lp.nombre AS lista_asignada,
    COALESCE(SUM(CASE WHEN m.tipo = 'CARGO' THEN m.importe ELSE 0 END), 0) AS total_cargos,
    COALESCE(SUM(CASE WHEN m.tipo IN ('SENA', 'PAGO') THEN m.importe ELSE 0 END), 0) AS total_pagos,
    COALESCE(SUM(CASE WHEN m.tipo = 'CARGO' THEN m.importe ELSE -m.importe END), 0) AS saldo_deudor
FROM clientes c
JOIN listas_precios lp ON lp.id = c.lista_precio_id
LEFT JOIN cuentas_corrientes_movimientos m ON m.cliente_id = c.id
GROUP BY c.id, c.razon_social, c.cuit_dni, lp.nombre;

CREATE OR REPLACE VIEW v_odbc_presupuestos_embudo AS
SELECT
    estado,
    COUNT(*) AS cantidad_presupuestos,
    COALESCE(SUM(total_venta), 0) AS monto_total,
    COALESCE(SUM(utilidad_neta), 0) AS utilidad_estimada
FROM presupuestos
GROUP BY estado;
