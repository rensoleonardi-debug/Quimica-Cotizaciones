const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');
const { spawn } = require('child_process');

let pool = null;
let currentConfig = null;

function getLocalLanIp() {
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name] || []) {
      if (iface.family === 'IPv4' && !iface.internal) {
        return iface.address;
      }
    }
  }
  return '127.0.0.1';
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const dk = crypto.scryptSync(password, Buffer.from(salt, 'hex'), 64).toString('hex');
  return `scrypt:${salt}:${dk}`;
}

function verifyPassword(password, storedHash) {
  if (!storedHash || !storedHash.startsWith('scrypt:')) return false;
  const [, saltHex, hashHex] = storedHash.split(':');
  const dk = crypto.scryptSync(password, Buffer.from(saltHex, 'hex'), 64);
  const storedBuf = Buffer.from(hashHex, 'hex');
  if (dk.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(dk, storedBuf);
}

async function testConnection(cfg) {
  const testPool = new Pool({
    host: cfg.host || '127.0.0.1',
    port: Number(cfg.port) || 5432,
    database: cfg.database || 'printing_press_db',
    user: cfg.user || 'postgres',
    password: cfg.password || '',
    connectionTimeoutMillis: 4500,
    max: 2,
  });
  try {
    const start = Date.now();
    const res = await testPool.query('SELECT version() AS pg_version, current_database() AS db_name');
    const latencyMs = Date.now() - start;
    return {
      ok: true,
      latencyMs,
      pgVersion: res.rows[0].pg_version,
      database: res.rows[0].db_name,
    };
  } catch (error) {
    return { ok: false, error: error.message };
  } finally {
    await testPool.end().catch(() => {});
  }
}

async function initializePool(cfg) {
  if (pool) {
    await pool.end().catch(() => {});
  }
  currentConfig = {
    mode: cfg.mode || 'server',
    host: cfg.host || '127.0.0.1',
    port: Number(cfg.port) || 5432,
    database: cfg.database || 'printing_press_db',
    user: cfg.user || 'postgres',
    password: cfg.password || '',
  };
  pool = new Pool({
    host: currentConfig.host,
    port: currentConfig.port,
    database: currentConfig.database,
    user: currentConfig.user,
    password: currentConfig.password,
    max: 15,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 5000,
  });
  return pool.query('SELECT 1');
}

async function provisionDatabaseSchema(schemaDir) {
  if (!pool) throw new Error('Pool PostgreSQL no inicializado');
  const schemaPath = path.join(schemaDir, 'schema.sql');
  const seedPath = path.join(schemaDir, 'seed.sql');
  const schemaSql = fs.readFileSync(schemaPath, 'utf-8');
  const seedSql = fs.readFileSync(seedPath, 'utf-8');
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(schemaSql);
    await client.query(seedSql);
    await client.query('COMMIT');
    return { ok: true };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

function requirePool() {
  if (!pool) {
    throw new Error('Base de datos no conectada. Complete el asistente de red LAN.');
  }
  return pool;
}

async function loginUser({ username, password }) {
  const db = requirePool();
  const res = await db.query(
    `SELECT u.id, u.username, u.nombre_completo, u.password_hash, u.activo, r.nombre AS rol
     FROM usuarios u
     JOIN roles r ON r.id = u.rol_id
     WHERE LOWER(u.username) = LOWER($1)`,
    [username.trim()]
  );
  if (res.rows.length === 0) {
    return { ok: false, error: 'Usuario o contraseña incorrectos.' };
  }
  const user = res.rows[0];
  if (!user.activo) {
    return { ok: false, error: 'El usuario se encuentra desactivado.' };
  }
  if (!verifyPassword(password, user.password_hash)) {
    return { ok: false, error: 'Usuario o contraseña incorrectos.' };
  }
  const pcName = os.hostname();
  const ipPc = getLocalLanIp();
  const auditRes = await db.query(
    `INSERT INTO sesiones_auditoria (usuario_id, nombre_pc, ip_pc)
     VALUES ($1, $2, $3) RETURNING id, inicio_en`,
    [user.id, pcName, ipPc]
  );
  return {
    ok: true,
    user: {
      id: user.id,
      username: user.username,
      nombreCompleto: user.nombre_completo,
      rol: user.rol,
      sessionId: auditRes.rows[0].id,
      nombrePc: pcName,
      ipPc,
    },
  };
}

async function logoutSession(sessionId) {
  if (!pool || !sessionId) return { ok: true };
  await pool.query(
    `UPDATE sesiones_auditoria SET fin_en = NOW() WHERE id = $1 AND fin_en IS NULL`,
    [sessionId]
  );
  return { ok: true };
}

async function acquireOptimisticLock({ entidadTipo, entidadId, usuarioId }) {
  const db = requirePool();
  const pcName = os.hostname();
  await db.query(`DELETE FROM bloqueos_edicion WHERE expira_en < NOW()`);
  const existing = await db.query(
    `SELECT b.*, u.nombre_completo
     FROM bloqueos_edicion b
     JOIN usuarios u ON u.id = b.usuario_id
     WHERE b.entidad_tipo = $1 AND b.entidad_id = $2`,
    [entidadTipo, entidadId]
  );
  if (existing.rows.length > 0 && existing.rows[0].usuario_id !== usuarioId) {
    return {
      lockedByOther: true,
      lockedByName: existing.rows[0].nombre_completo,
      lockedByPc: existing.rows[0].nombre_pc,
      since: existing.rows[0].bloqueado_en,
    };
  }
  await db.query(
    `INSERT INTO bloqueos_edicion (entidad_tipo, entidad_id, usuario_id, nombre_pc, bloqueado_en, expira_en)
     VALUES ($1, $2, $3, $4, NOW(), NOW() + INTERVAL '5 minutes')
     ON CONFLICT (entidad_tipo, entidad_id)
     DO UPDATE SET usuario_id = $3, nombre_pc = $4, bloqueado_en = NOW(), expira_en = NOW() + INTERVAL '5 minutes'`,
    [entidadTipo, entidadId, usuarioId, pcName]
  );
  return { lockedByOther: false };
}

async function releaseOptimisticLock({ entidadTipo, entidadId, usuarioId }) {
  if (!pool) return { ok: true };
  await pool.query(
    `DELETE FROM bloqueos_edicion WHERE entidad_tipo = $1 AND entidad_id = $2 AND usuario_id = $3`,
    [entidadTipo, entidadId, usuarioId]
  );
  return { ok: true };
}

async function getBootstrapData() {
  const db = requirePool();
  const [
    clientes, listas, sustratos, maquinas, terminaciones,
    categorias, productos, variantes, precios, usuarios,
    presupuestos, ordenes, cajaActiva, ventas, movimientosCc, auditoria, config
  ] = await Promise.all([
    db.query(`SELECT c.*, lp.codigo AS lista_codigo, lp.nombre AS lista_nombre FROM clientes c JOIN listas_precios lp ON lp.id = c.lista_precio_id WHERE c.activo = TRUE ORDER BY c.id`),
    db.query(`SELECT * FROM listas_precios ORDER BY id`),
    db.query(`SELECT * FROM sustratos WHERE activo = TRUE ORDER BY id`),
    db.query(`SELECT * FROM maquinas WHERE activa = TRUE ORDER BY id`),
    db.query(`SELECT * FROM procesos_terminacion WHERE activo = TRUE ORDER BY id`),
    db.query(`SELECT * FROM categorias_productos ORDER BY orden, id`),
    db.query(`SELECT p.*, c.nombre AS categoria_nombre FROM productos p JOIN categorias_productos c ON c.id = p.categoria_id WHERE p.activo = TRUE ORDER BY p.id`),
    db.query(`SELECT * FROM producto_variantes ORDER BY id`),
    db.query(`SELECT * FROM precios_producto ORDER BY id`),
    db.query(`SELECT u.id, u.username, u.nombre_completo, r.nombre AS rol, u.activo FROM usuarios u JOIN roles r ON r.id = u.rol_id ORDER BY u.id`),
    db.query(`SELECT pr.*, c.razon_social AS cliente_nombre, u.nombre_completo AS vendedor_nombre FROM presupuestos pr JOIN clientes c ON c.id = pr.cliente_id JOIN usuarios u ON u.id = pr.usuario_id ORDER BY pr.id DESC`),
    db.query(`SELECT ot.*, c.razon_social AS cliente_nombre, u.nombre_completo AS operario_nombre FROM ordenes_trabajo ot JOIN clientes c ON c.id = ot.cliente_id LEFT JOIN usuarios u ON u.id = ot.operario_id ORDER BY ot.id DESC`),
    db.query(`SELECT * FROM cajas_turnos WHERE estado = 'ABIERTA' ORDER BY id DESC LIMIT 1`),
    db.query(`SELECT v.*, c.razon_social AS cliente_nombre FROM ventas_pos v JOIN clientes c ON c.id = v.cliente_id ORDER BY v.id DESC LIMIT 100`),
    db.query(`SELECT m.*, c.razon_social AS cliente_nombre FROM cuentas_corrientes_movimientos m JOIN clientes c ON c.id = m.cliente_id ORDER BY m.id DESC LIMIT 200`),
    db.query(`SELECT s.*, u.username, u.nombre_completo, r.nombre AS rol FROM sesiones_auditoria s JOIN usuarios u ON u.id = s.usuario_id JOIN roles r ON r.id = u.rol_id ORDER BY s.id DESC LIMIT 100`),
    db.query(`SELECT * FROM configuracion_sistema`),
  ]);

  const otIds = ordenes.rows.map((o) => o.id);
  let fases = [];
  let checklist = [];
  let comentarios = [];
  let historial = [];
  if (otIds.length > 0) {
    const [fRes, cRes, mRes, hRes] = await Promise.all([
      db.query(`SELECT f.*, m.nombre AS maquina_nombre FROM ot_fases f LEFT JOIN maquinas m ON m.id = f.maquina_id WHERE f.ot_id = ANY($1) ORDER BY f.orden, f.id`, [otIds]),
      db.query(`SELECT * FROM ot_checklist WHERE ot_id = ANY($1) ORDER BY id`, [otIds]),
      db.query(`SELECT * FROM ot_comentarios WHERE ot_id = ANY($1) ORDER BY creado_en ASC`, [otIds]),
      db.query(`SELECT * FROM ot_historial WHERE ot_id = ANY($1) ORDER BY cambiado_en DESC`, [otIds]),
    ]);
    fases = fRes.rows;
    checklist = cRes.rows;
    comentarios = mRes.rows;
    historial = hRes.rows;
  }

  return {
    clientes: clientes.rows,
    listasPrecios: listas.rows,
    sustratos: sustratos.rows,
    maquinas: maquinas.rows,
    terminaciones: terminaciones.rows,
    categorias: categorias.rows,
    productos: productos.rows,
    variantes: variantes.rows,
    precios: precios.rows,
    usuarios: usuarios.rows,
    presupuestos: presupuestos.rows,
    ordenes: ordenes.rows.map((ot) => ({
      ...ot,
      fases: fases.filter((f) => f.ot_id === ot.id),
      checklist: checklist.filter((c) => c.ot_id === ot.id),
      comentarios: comentarios.filter((m) => m.ot_id === ot.id),
      historial: historial.filter((h) => h.ot_id === ot.id),
    })),
    cajaActiva: cajaActiva.rows[0] || null,
    ventas: ventas.rows,
    movimientosCc: movimientosCc.rows,
    auditoria: auditoria.rows,
    config: Object.fromEntries(config.rows.map((r) => [r.clave, r.valor])),
  };
}

async function savePresupuesto(payload) {
  const db = requirePool();
  const client = await db.connect();
  try {
    await client.query('BEGIN');
    const prRes = await client.query(
      `INSERT INTO presupuestos (cliente_id, usuario_id, estado, validez_dias, notas, costo_total, total_venta, utilidad_neta, margen_porcentaje)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING *`,
      [
        payload.clienteId,
        payload.usuarioId,
        payload.estado || 'BORRADOR',
        payload.validezDias || 15,
        payload.notas || '',
        payload.costoTotal,
        payload.totalVenta,
        payload.utilidadNeta,
        payload.margenPorcentaje,
      ]
    );
    const pr = prRes.rows[0];
    for (const item of payload.items || []) {
      const itRes = await client.query(
        `INSERT INTO presupuesto_items
         (presupuesto_id, descripcion, motor, sustrato_id, maquina_id, ancho_pieza_mm, alto_pieza_mm, cantidad, poses_por_pliego, pliegos_netos, merma_porcentaje, pliegos_totales, aprovechamiento_pct, costo_tecnico, precio_unitario, subtotal_venta, utilidad_item, escalas_json)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18)
         RETURNING id`,
        [
          pr.id,
          item.descripcion,
          item.motor,
          item.sustratoId || null,
          item.maquinaId || null,
          item.anchoMm,
          item.altoMm,
          item.cantidad,
          item.posesPorPliego,
          item.pliegosNetos,
          item.mermaPct,
          item.pliegosTotales,
          item.aprovechamientoPct,
          item.costoTecnico,
          item.precioUnitario,
          item.subtotalVenta,
          item.utilidadItem,
          JSON.stringify(item.escalas || []),
        ]
      );
      for (const term of item.terminaciones || []) {
        await client.query(
          `INSERT INTO presupuesto_item_terminaciones (presupuesto_item_id, proceso_id, costo_aplicado, precio_aplicado)
           VALUES ($1, $2, $3, $4)`,
          [itRes.rows[0].id, term.id, term.costoAplicado, term.precioAplicado]
        );
      }
    }
    await client.query('COMMIT');
    return pr;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function convertPresupuestoToOT({ presupuestoId, usuarioId, usuarioNombre, operarioId }) {
  const db = requirePool();
  const client = await db.connect();
  try {
    await client.query('BEGIN');
    const prRes = await client.query(`SELECT * FROM presupuestos WHERE id = $1`, [presupuestoId]);
    if (prRes.rows.length === 0) throw new Error('Presupuesto no encontrado');
    const pr = prRes.rows[0];
    const itemsRes = await client.query(
      `SELECT pi.*, s.nombre AS sustrato_nombre
       FROM presupuesto_items pi
       LEFT JOIN sustratos s ON s.id = pi.sustrato_id
       WHERE pi.presupuesto_id = $1`,
      [presupuestoId]
    );
    const first = itemsRes.rows[0];
    const titulo = first ? first.descripcion : `Trabajo Presupuesto #${pr.numero}`;
    const categoria = first ? first.motor : 'Offset';
    const sustratoResumen = first?.sustrato_nombre || 'Según especificación';
    const medidasResumen = first ? `${first.ancho_pieza_mm} x ${first.alto_pieza_mm} mm` : 'A medida';
    const otRes = await client.query(
      `INSERT INTO ordenes_trabajo
       (presupuesto_id, cliente_id, titulo, categoria, estado_kanban, prioridad, operario_id, sustrato_resumen, medidas_resumen, acabados_resumen, cantidad, carpeta_diseno, total_ot)
       VALUES ($1,$2,$3,$4,'Pendiente','Normal',$5,$6,$7,$8,$9,$10,$11)
       RETURNING *`,
      [
        pr.id,
        pr.cliente_id,
        titulo,
        categoria,
        operarioId || usuarioId,
        sustratoResumen,
        medidasResumen,
        pr.notas || 'Terminaciones estándar de presupuesto',
        first ? first.cantidad : 1,
        `\\\\SERVIDOR\\TallerGrafico\\OT-PR-${pr.numero}`,
        pr.total_venta,
      ]
    );
    const ot = otRes.rows[0];
    await client.query(`UPDATE presupuestos SET estado = 'CONVERTIDO', actualizado_en = NOW() WHERE id = $1`, [pr.id]);
    await client.query(
      `INSERT INTO ot_historial (ot_id, estado_anterior, estado_nuevo, usuario_nombre) VALUES ($1, NULL, 'Pendiente', $2)`,
      [ot.id, usuarioNombre]
    );
    await client.query(
      `INSERT INTO ot_checklist (ot_id, tarea, completado) VALUES
       ($1, 'Verificar archivo original CMYK / trazados', FALSE),
       ($1, 'Confirmar stock de sustrato asignado', FALSE),
       ($1, 'Control de calidad final previo a entrega', FALSE)`,
      [ot.id]
    );
    await client.query(
      `INSERT INTO cuentas_corrientes_movimientos (cliente_id, tipo, concepto, referencia_tipo, referencia_id, importe, medio_pago, usuario_id)
       VALUES ($1, 'CARGO', $2, 'OT', $3, $4, 'Cuenta Corriente', $5)`,
      [pr.cliente_id, `OT #${ot.numero} (desde Presupuesto #${pr.numero})`, ot.id, pr.total_venta, usuarioId]
    );
    await client.query('COMMIT');
    return ot;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function moveOTKanban({ otId, nuevoEstado, usuarioNombre, expectedVersion }) {
  const db = requirePool();
  const client = await db.connect();
  try {
    await client.query('BEGIN');
    const cur = await client.query(`SELECT estado_kanban, version_lock FROM ordenes_trabajo WHERE id = $1 FOR UPDATE`, [otId]);
    if (cur.rows.length === 0) throw new Error('OT no encontrada');
    if (expectedVersion && cur.rows[0].version_lock !== expectedVersion) {
      throw new Error('CONFLICT_VERSION: Otro terminal modificó esta Orden de Trabajo.');
    }
    const anterior = cur.rows[0].estado_kanban;
    await client.query(
      `UPDATE ordenes_trabajo SET estado_kanban = $1, version_lock = version_lock + 1, actualizado_en = NOW() WHERE id = $2`,
      [nuevoEstado, otId]
    );
    await client.query(
      `INSERT INTO ot_historial (ot_id, estado_anterior, estado_nuevo, usuario_nombre) VALUES ($1, $2, $3, $4)`,
      [otId, anterior, nuevoEstado, usuarioNombre]
    );
    await client.query('COMMIT');
    return { ok: true };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function toggleOTTask({ table, id, value }) {
  const db = requirePool();
  if (table === 'fase') {
    await db.query(`UPDATE ot_fases SET completada = $1 WHERE id = $2`, [value, id]);
  } else if (table === 'checklist') {
    await db.query(`UPDATE ot_checklist SET completado = $1 WHERE id = $2`, [value, id]);
  }
  return { ok: true };
}

async function addOTComment({ otId, usuarioId, autorNombre, mensaje }) {
  const db = requirePool();
  const res = await db.query(
    `INSERT INTO ot_comentarios (ot_id, usuario_id, autor_nombre, mensaje) VALUES ($1, $2, $3, $4) RETURNING *`,
    [otId, usuarioId, autorNombre, mensaje]
  );
  return res.rows[0];
}

async function createPOSVenta(payload) {
  const db = requirePool();
  const client = await db.connect();
  try {
    await client.query('BEGIN');
    const vRes = await client.query(
      `INSERT INTO ventas_pos (caja_turno_id, cliente_id, usuario_id, medio_pago, subtotal, descuento, total, costo_total)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
      [
        payload.cajaTurnoId,
        payload.clienteId,
        payload.usuarioId,
        payload.medioPago,
        payload.subtotal,
        payload.descuento || 0,
        payload.total,
        payload.costoTotal,
      ]
    );
    const venta = vRes.rows[0];
    for (const item of payload.items) {
      await client.query(
        `INSERT INTO venta_pos_items (venta_id, producto_id, variante_nombre, cantidad, precio_unitario, costo_unitario, subtotal)
         VALUES ($1,$2,$3,$4,$5,$6,$7)`,
        [venta.id, item.productoId, item.varianteNombre || '', item.cantidad, item.precioUnitario, item.costoUnitario, item.subtotal]
      );
      await client.query(
        `UPDATE productos SET stock_actual = GREATEST(0, stock_actual - $1) WHERE id = $2 AND controla_stock = TRUE`,
        [item.cantidad, item.productoId]
      );
    }
    const colMap = {
      'Efectivo': 'total_efectivo',
      'Tarjeta': 'total_tarjeta',
      'Transferencia': 'total_transferencia',
      'Cuenta Corriente': 'total_cuenta_corriente',
    };
    const col = colMap[payload.medioPago] || 'total_efectivo';
    await client.query(
      `UPDATE cajas_turnos SET ${col} = ${col} + $1 WHERE id = $2`,
      [payload.total, payload.cajaTurnoId]
    );
    if (payload.medioPago === 'Cuenta Corriente') {
      await client.query(
        `INSERT INTO cuentas_corrientes_movimientos (cliente_id, tipo, concepto, referencia_tipo, referencia_id, importe, medio_pago, usuario_id)
         VALUES ($1, 'CARGO', $2, 'VENTA_POS', $3, $4, 'Cuenta Corriente', $5)`,
        [payload.clienteId, `Ticket POS #${venta.numero}`, venta.id, payload.total, payload.usuarioId]
      );
    }
    await client.query('COMMIT');
    return venta;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function openOrCloseCashShift(payload) {
  const db = requirePool();
  if (payload.action === 'open') {
    const res = await db.query(
      `INSERT INTO cajas_turnos (usuario_id, nombre_pc, monto_inicial, estado)
       VALUES ($1, $2, $3, 'ABIERTA') RETURNING *`,
      [payload.usuarioId, os.hostname(), payload.montoInicial || 0]
    );
    return res.rows[0];
  }
  const res = await db.query(
    `UPDATE cajas_turnos SET estado = 'CERRADA', monto_cierre_declarado = $1, cerrada_en = NOW()
     WHERE id = $2 RETURNING *`,
    [payload.montoDeclarado || 0, payload.cajaId]
  );
  return res.rows[0];
}

async function registerCuentaCorrientePayment(payload) {
  const db = requirePool();
  const res = await db.query(
    `INSERT INTO cuentas_corrientes_movimientos (cliente_id, tipo, concepto, importe, medio_pago, usuario_id)
     VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
    [payload.clienteId, payload.tipo, payload.concepto, payload.importe, payload.medioPago, payload.usuarioId]
  );
  return res.rows[0];
}

async function applyBulkCatalogPrices(updates) {
  const db = requirePool();
  const client = await db.connect();
  try {
    await client.query('BEGIN');
    for (const u of updates) {
      await client.query(
        `INSERT INTO precios_producto (producto_id, lista_precio_id, precio, actualizado_en)
         VALUES ($1, $2, $3, NOW())
         ON CONFLICT (producto_id, lista_precio_id)
         DO UPDATE SET precio = $3, actualizado_en = NOW()`,
        [u.productoId, u.listaPrecioId, u.nuevoPrecio]
      );
    }
    await client.query('COMMIT');
    return { ok: true, count: updates.length };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function createProduct(payload) {
  const db = requirePool();
  const client = await db.connect();
  try {
    await client.query('BEGIN');
    const pRes = await client.query(
      `INSERT INTO productos (sku, nombre, categoria_id, unidad_venta, costo_base, stock_actual, controla_stock)
       VALUES ($1,$2,$3,$4,$5,$6,TRUE) RETURNING *`,
      [payload.sku, payload.nombre, payload.categoriaId, payload.unidadVenta, payload.costoBase, payload.stockActual]
    );
    const prod = pRes.rows[0];
    for (const pr of payload.precios || []) {
      await client.query(
        `INSERT INTO precios_producto (producto_id, lista_precio_id, precio) VALUES ($1,$2,$3)`,
        [prod.id, pr.listaPrecioId, pr.precio]
      );
    }
    await client.query('COMMIT');
    return prod;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

function runPgDumpBackup(outputFilePath) {
  return new Promise((resolve, reject) => {
    if (!currentConfig) {
      return reject(new Error('No hay configuración de PostgreSQL activa.'));
    }
    const env = { ...process.env, PGPASSWORD: currentConfig.password || '' };
    const args = [
      '-h', currentConfig.host,
      '-p', String(currentConfig.port),
      '-U', currentConfig.user,
      '-F', 'p',
      '-f', outputFilePath,
      currentConfig.database,
    ];
    const proc = spawn('pg_dump', args, { env });
    let stderr = '';
    proc.stderr.on('data', (d) => { stderr += d.toString(); });
    proc.on('error', (err) => reject(new Error(`No se encontró pg_dump en el PATH: ${err.message}`)));
    proc.on('close', (code) => {
      if (code === 0) resolve({ ok: true, path: outputFilePath });
      else reject(new Error(`pg_dump finalizó con código ${code}: ${stderr}`));
    });
  });
}

module.exports = {
  hashPassword,
  verifyPassword,
  testConnection,
  initializePool,
  provisionDatabaseSchema,
  loginUser,
  logoutSession,
  acquireOptimisticLock,
  releaseOptimisticLock,
  getBootstrapData,
  savePresupuesto,
  convertPresupuestoToOT,
  moveOTKanban,
  toggleOTTask,
  addOTComment,
  createPOSVenta,
  openOrCloseCashShift,
  registerCuentaCorrientePayment,
  applyBulkCatalogPrices,
  createProduct,
  runPgDumpBackup,
};
