-- ============================================================================
-- Printing Press Manager - Datos Iniciales de Industria Gráfica
-- ============================================================================

INSERT INTO roles (nombre, descripcion) VALUES
('Administrador', 'Control total del sistema, costos, usuarios, respaldos y configuración LAN'),
('Ventas/Mostrador', 'Cotizador híbrido, punto de venta POS, caja y cuentas corrientes'),
('Taller/Producción', 'Tablero Kanban de órdenes de trabajo, fases de máquina y checklists')
ON CONFLICT (nombre) DO NOTHING;

INSERT INTO usuarios (username, nombre_completo, password_hash, rol_id) VALUES
('admin', 'Carlos Mendoza (Dirección)', 'scrypt:11223344556677889900aabbccddeeff:669690f2117306aca8456a3d063d88b9a791c2f835832759d629bbaf190923c56094cededb182d9579ca29d897a2bd07127bbdcfaec9275e221b78acc741201c', (SELECT id FROM roles WHERE nombre='Administrador')),
('ventas', 'Lucía Fernández (Mostrador)', 'scrypt:223344556677889900aabbccddeeff11:b694a5d8a2df7d98baf8721c3bfee037cff8d2abb78dcf6e926e2841744c85f0a7a262d4e82a3efe96a2c2cebca4276e19162f774e093f5be4c0f7a1ae9fb370', (SELECT id FROM roles WHERE nombre='Ventas/Mostrador')),
('taller', 'Martín Sosa (Prensa y Taller)', 'scrypt:3344556677889900aabbccddeeff1122:e8ad13fd5c75ee546e86945c688b5355184d6ef3ee93e6910748eddf3acaf3e2faf3ea1b1d3446c99b78726bf75ca4124e1b015c2f66ffd629299b12fb76cea9', (SELECT id FROM roles WHERE nombre='Taller/Producción'))
ON CONFLICT (username) DO NOTHING;

INSERT INTO listas_precios (codigo, nombre, multiplicador, descripcion) VALUES
('MINORISTA', 'Minorista / Público Final', 1.0000, 'Tarifa estándar mostrador y clientes directos'),
('GREMIO', 'Mayorista / Gremio', 0.7800, 'Tarifa preferencial para diseñadores, agencias e imprentas colegas')
ON CONFLICT (codigo) DO NOTHING;

INSERT INTO clientes (razon_social, cuit_dni, email, telefono, direccion, lista_precio_id, limite_credito) VALUES
('Consumidor Final Mostrador', '00-00000000-0', 'mostrador@local.com', '+54 11 4000-0000', 'Retiro en taller', (SELECT id FROM listas_precios WHERE codigo='MINORISTA'), 0),
('Estudio Visual Norte SRL', '30-71458920-4', 'compras@visualnorte.com', '+54 11 5521-8840', 'Av. Cabildo 2410, CABA', (SELECT id FROM listas_precios WHERE codigo='GREMIO'), 450000),
('Laboratorios BioSalud SA', '30-68912340-9', 'proveedores@biosalud.com', '+54 11 4822-9100', 'Paraná 1180, Olivos', (SELECT id FROM listas_precios WHERE codigo='MINORISTA'), 800000),
('Café & Tostadores del Sur', '20-32459812-3', 'hola@cafesur.com', '+54 11 6320-1144', 'Defensa 890, San Telmo', (SELECT id FROM listas_precios WHERE codigo='MINORISTA'), 150000)
ON CONFLICT DO NOTHING;

INSERT INTO sustratos (codigo, nombre, tipo_formato, ancho_mm, alto_mm, margen_pinza_mm, margen_lateral_mm, gramaje_gsm, costo_unitario, stock_unidades) VALUES
('ILU-150-65X95', 'Ilustración Brillante 150g (65x95 cm)', 'PLIEGO', 650, 950, 12, 6, 150, 185.00, 2400),
('ILU-300-65X95', 'Ilustración Mate 300g (65x95 cm)', 'PLIEGO', 650, 950, 12, 6, 300, 340.00, 1800),
('OBR-80-65X95', 'Obra Blanco 80g (65x95 cm)', 'PLIEGO', 650, 950, 12, 6, 80, 110.00, 5000),
('SRA3-300', 'Couché Digital 300g SRA3 (32x45 cm)', 'PLIEGO', 320, 450, 5, 5, 300, 145.00, 3200),
('LONA-160', 'Lona Frontlight 13oz (Bobina 160 cm)', 'BOBINA', 1600, 50000, 0, 15, 440, 2900.00, 120),
('VIN-137', 'Vinilo Autoadhesivo Calandrado (Bobina 137 cm)', 'BOBINA', 1370, 50000, 0, 15, 140, 3400.00, 95),
('DTF-60', 'Film PET DTF Transfer (Bobina 60 cm)', 'BOBINA', 600, 100000, 0, 10, 90, 4200.00, 80)
ON CONFLICT (codigo) DO NOTHING;

INSERT INTO maquinas (nombre, tecnologia, costo_hora, costo_plancha, costo_pasada_millar, velocidad_pliegos_hora) VALUES
('Heidelberg Speedmaster SM52 (4 Colores)', 'OFFSET', 18500, 6200, 9500, 6000),
('Konica Minolta AccurioPress C4070', 'DIGITAL', 9200, 0, 14000, 1800),
('Plotter Roland VersaEXPRESS RF-640', 'GRAN_FORMATO', 7500, 0, 0, 15),
('Impresora DTF Industrial Dual XP600', 'DTF', 6800, 0, 0, 12),
('Calandra Sublimación 160 cm', 'SUBLIMACION', 7000, 0, 0, 25)
ON CONFLICT (nombre) DO NOTHING;

INSERT INTO procesos_terminacion (nombre, unidad, costo_unitario, precio_unitario) VALUES
('Plastificado Mate 1 Cara', 'pliego', 55.00, 140.00),
('Plastificado Brillante 1 Cara', 'pliego', 50.00, 130.00),
('Laminado UV Protector', 'm2', 1100.00, 2600.00),
('Barniz UV Sectorizado', 'millar', 12500.00, 26000.00),
('Troquelado Especial (Sin matriz)', 'millar', 9500.00, 21000.00),
('Plegado / Trazado Automático', 'millar', 4200.00, 9500.00),
('Anillado Ring Wire Metálico', 'fijo', 8500.00, 18500.00)
ON CONFLICT (nombre) DO NOTHING;

INSERT INTO categorias_productos (nombre, orden) VALUES
('Tarjetería y Papelería', 1),
('Folletos y Catálogos', 2),
('Gran Formato y Cartelería', 3),
('Textil DTF y Sublimación', 4),
('Insumos y Merchandising', 5)
ON CONFLICT (nombre) DO NOTHING;

INSERT INTO productos (sku, nombre, categoria_id, unidad_venta, costo_base, stock_actual, controla_stock) VALUES
('TAR-1000', 'Tarjetas Personales 9x5 cm 300g (x1000)', (SELECT id FROM categorias_productos WHERE nombre='Tarjetería y Papelería'), 'Pack x1000', 11500, 45, TRUE),
('FOL-A5-1000', 'Folletos A5 Ilustración 150g Full Color (x1000)', (SELECT id FROM categorias_productos WHERE nombre='Folletos y Catálogos'), 'Pack x1000', 28000, 20, TRUE),
('LON-M2', 'Lona Frontlight Impresa con Ojales', (SELECT id FROM categorias_productos WHERE nombre='Gran Formato y Cartelería'), 'm²', 4200, 180, TRUE),
('VIN-M2', 'Vinilo Impreso Corte Contorno', (SELECT id FROM categorias_productos WHERE nombre='Gran Formato y Cartelería'), 'm²', 5100, 140, TRUE),
('DTF-ML', 'Impresión DTF Textil 58 cm (Metro Lineal)', (SELECT id FROM categorias_productos WHERE nombre='Textil DTF y Sublimación'), 'Metro lineal', 5400, 90, TRUE),
('TAZ-SUB', 'Taza Cerámica Sublimada Full Color', (SELECT id FROM categorias_productos WHERE nombre='Insumos y Merchandising'), 'Unidad', 2100, 120, TRUE)
ON CONFLICT (sku) DO NOTHING;

INSERT INTO producto_variantes (producto_id, nombre_variante, recargo_costo, recargo_precio) VALUES
((SELECT id FROM productos WHERE sku='TAR-1000'), 'Simple Faz Sin Laminado', 0, 0),
((SELECT id FROM productos WHERE sku='TAR-1000'), 'Doble Faz + Laminado Mate', 3200, 7500),
((SELECT id FROM productos WHERE sku='FOL-A5-1000'), 'Simple Faz 4/0', 0, 0),
((SELECT id FROM productos WHERE sku='FOL-A5-1000'), 'Doble Faz 4/4', 7500, 16000),
((SELECT id FROM productos WHERE sku='LON-M2'), 'Con Bolsillo y Caño', 1400, 3200),
((SELECT id FROM productos WHERE sku='TAZ-SUB'), 'Caja Individual Regalo', 450, 1100);

INSERT INTO precios_producto (producto_id, lista_precio_id, precio)
SELECT p.id, lp.id,
    CASE
        WHEN p.sku='TAR-1000' AND lp.codigo='MINORISTA' THEN 24500
        WHEN p.sku='TAR-1000' AND lp.codigo='GREMIO' THEN 19100
        WHEN p.sku='FOL-A5-1000' AND lp.codigo='MINORISTA' THEN 58000
        WHEN p.sku='FOL-A5-1000' AND lp.codigo='GREMIO' THEN 45200
        WHEN p.sku='LON-M2' AND lp.codigo='MINORISTA' THEN 11500
        WHEN p.sku='LON-M2' AND lp.codigo='GREMIO' THEN 8900
        WHEN p.sku='VIN-M2' AND lp.codigo='MINORISTA' THEN 13800
        WHEN p.sku='VIN-M2' AND lp.codigo='GREMIO' THEN 10700
        WHEN p.sku='DTF-ML' AND lp.codigo='MINORISTA' THEN 12900
        WHEN p.sku='DTF-ML' AND lp.codigo='GREMIO' THEN 9800
        WHEN p.sku='TAZ-SUB' AND lp.codigo='MINORISTA' THEN 5500
        ELSE 4300
    END
FROM productos p CROSS JOIN listas_precios lp
ON CONFLICT (producto_id, lista_precio_id) DO NOTHING;

INSERT INTO cuentas_corrientes_movimientos (cliente_id, tipo, concepto, importe, medio_pago, usuario_id) VALUES
((SELECT id FROM clientes WHERE razon_social='Estudio Visual Norte SRL'), 'CARGO', 'OT #2001 - Catálogos Institucionales 24 págs.', 185000, 'Cuenta Corriente', 1),
((SELECT id FROM clientes WHERE razon_social='Estudio Visual Norte SRL'), 'SENA', 'Anticipo 50% transferencia bancaria', 92500, 'Transferencia', 2),
((SELECT id FROM clientes WHERE razon_social='Laboratorios BioSalud SA'), 'CARGO', 'OT #2002 - Estuches Troquelados 5.000 u.', 312000, 'Cuenta Corriente', 1);

INSERT INTO presupuestos (cliente_id, usuario_id, estado, validez_dias, notas, costo_total, total_venta, utilidad_neta, margen_porcentaje) VALUES
((SELECT id FROM clientes WHERE razon_social='Estudio Visual Norte SRL'), 2, 'APROBADO', 15, 'Catálogo anual 24 páginas tapa 300g', 98400, 185000, 86600, 46.81),
((SELECT id FROM clientes WHERE razon_social='Laboratorios BioSalud SA'), 1, 'CONVERTIDO', 10, 'Estuches línea pediátrica cartulina 300g', 164000, 312000, 148000, 47.44),
((SELECT id FROM clientes WHERE razon_social='Café & Tostadores del Sur'), 2, 'ENVIADO', 15, 'Bolsas y etiquetas adhesivas 90x60 mm', 42000, 79500, 37500, 47.17);

INSERT INTO ordenes_trabajo (presupuesto_id, cliente_id, titulo, categoria, estado_kanban, prioridad, operario_id, sustrato_resumen, medidas_resumen, acabados_resumen, cantidad, fecha_entrega, carpeta_diseno, total_ot) VALUES
(1, (SELECT id FROM clientes WHERE razon_social='Estudio Visual Norte SRL'), 'Catálogos Institucionales 24 págs.', 'Offset', 'En progreso', 'Alta', 3, 'Ilustración 150g + Tapa 300g', '210 x 297 mm', 'Plastificado Mate + Plegado', 1000, CURRENT_DATE + 2, '\\SERVIDOR\TallerGrafico\OT-2001-VisualNorte', 185000),
(2, (SELECT id FROM clientes WHERE razon_social='Laboratorios BioSalud SA'), 'Estuches Troquelados Línea Pediátrica', 'Offset', 'En preparación', 'Urgente', 3, 'Ilustración Mate 300g', '140 x 210 mm', 'Troquelado Especial + Barniz UV', 5000, CURRENT_DATE + 1, '\\SERVIDOR\TallerGrafico\OT-2002-BioSalud', 312000),
(3, (SELECT id FROM clientes WHERE razon_social='Café & Tostadores del Sur'), 'Etiquetas Vinilo Troquelado Café Especial', 'Gran Formato', 'Pendiente', 'Normal', 2, 'Vinilo Autoadhesivo 137cm', '90 x 60 mm', 'Laminado UV Protector', 1500, CURRENT_DATE + 4, '\\SERVIDOR\TallerGrafico\OT-2003-CafeSur', 79500),
(NULL, (SELECT id FROM clientes WHERE razon_social='Consumidor Final Mostrador'), 'Lona Frontlight Fachada 300x120 cm', 'Gran Formato', 'Finalizado', 'Normal', 3, 'Lona Frontlight 13oz', '3000 x 1200 mm', 'Soldadura perimetral y ojales', 2, CURRENT_DATE, '\\SERVIDOR\TallerGrafico\OT-2004-Lona', 82800);

INSERT INTO ot_fases (ot_id, nombre_fase, maquina_id, completada, orden) VALUES
(1, 'Preprensa y CTP (4 chapas)', (SELECT id FROM maquinas WHERE tecnologia='OFFSET'), TRUE, 1),
(1, 'Impresión Offset Pliegos', (SELECT id FROM maquinas WHERE tecnologia='OFFSET'), FALSE, 2),
(1, 'Plastificado Mate y Plegado', NULL, FALSE, 3),
(2, 'Control de Troquel y Bajada CTP', (SELECT id FROM maquinas WHERE tecnologia='OFFSET'), TRUE, 1),
(3, 'Impresión Plotter Roland', (SELECT id FROM maquinas WHERE tecnologia='GRAN_FORMATO'), FALSE, 1);

INSERT INTO ot_checklist (ot_id, tarea, completado) VALUES
(1, 'Verificar PDF CMYK 300 dpi y sangrado 3mm', TRUE),
(1, 'Confirmar prueba de color firmada por cliente', TRUE),
(1, 'Guillotinar pliegos al formato final', FALSE),
(2, 'Revisar matriz de troquel en chapa', TRUE),
(3, 'Calibrar perfil ICC vinilo brillante', FALSE);

INSERT INTO ot_comentarios (ot_id, usuario_id, autor_nombre, mensaje) VALUES
(1, 2, 'Lucía Fernández (Mostrador)', 'Cliente aprobó prueba digital por WhatsApp a las 10:15.'),
(1, 3, 'Martín Sosa (Prensa y Taller)', 'Chapas quemadas y montadas en SM52, arrancamos tirada hoy.');

INSERT INTO ot_historial (ot_id, estado_anterior, estado_nuevo, usuario_nombre) VALUES
(1, 'Pendiente', 'En preparación', 'Lucía Fernández (Mostrador)'),
(1, 'En preparación', 'En progreso', 'Martín Sosa (Prensa y Taller)'),
(2, 'Pendiente', 'En preparación', 'Carlos Mendoza (Dirección)');

INSERT INTO cajas_turnos (usuario_id, nombre_pc, monto_inicial, total_efectivo, total_tarjeta, total_transferencia, total_cuenta_corriente, estado) VALUES
(2, 'MOSTRADOR-01', 25000, 49000, 24500, 38700, 0, 'ABIERTA');

INSERT INTO ventas_pos (caja_turno_id, cliente_id, usuario_id, medio_pago, subtotal, descuento, total, costo_total) VALUES
(1, 1, 2, 'Efectivo', 49000, 0, 49000, 23000),
(1, 1, 2, 'Tarjeta', 24500, 0, 24500, 11500),
(1, 4, 2, 'Transferencia', 38700, 0, 38700, 16200);

INSERT INTO configuracion_sistema (clave, valor) VALUES
('empresa_nombre', 'GráficaPress Taller Integral'),
('empresa_cuit', '30-71234567-8'),
('empresa_direccion', 'Av. Independencia 1845 · CABA'),
('empresa_telefono', '+54 11 4305-7720'),
('carpeta_compartida_raiz', '\\SERVIDOR\TallerGrafico'),
('iva_default', '21')
ON CONFLICT (clave) DO NOTHING;
