/**
 * Adaptador unificado IPC (Electron + PostgreSQL) / Web Browser Fallback
 * Permite operar de forma nativa sobre window.electronAPI en escritorio Windows
 * y también funcionar completamente en previsualización web sin Electron.
 */

const STORAGE_KEY = 'graficapress_erp_state_v1';
const LAN_KEY = 'graficapress_lan_config_v1';

const SEED_STATE = {
  clientes: [
    { id: 1, razon_social: 'Consumidor Final Mostrador', cuit_dni: '00-00000000-0', email: 'mostrador@local.com', telefono: '+54 11 4000-0000', direccion: 'Retiro en taller', lista_precio_id: 1, lista_codigo: 'MINORISTA', lista_nombre: 'Minorista / Público Final', limite_credito: 0 },
    { id: 2, razon_social: 'Estudio Visual Norte SRL', cuit_dni: '30-71458920-4', email: 'compras@visualnorte.com', telefono: '+54 11 5521-8840', direccion: 'Av. Cabildo 2410, CABA', lista_precio_id: 2, lista_codigo: 'GREMIO', lista_nombre: 'Mayorista / Gremio', limite_credito: 450000 },
    { id: 3, razon_social: 'Laboratorios BioSalud SA', cuit_dni: '30-68912340-9', email: 'proveedores@biosalud.com', telefono: '+54 11 4822-9100', direccion: 'Paraná 1180, Olivos', lista_precio_id: 1, lista_codigo: 'MINORISTA', lista_nombre: 'Minorista / Público Final', limite_credito: 800000 },
    { id: 4, razon_social: 'Café & Tostadores del Sur', cuit_dni: '20-32459812-3', email: 'hola@cafesur.com', telefono: '+54 11 6320-1144', direccion: 'Defensa 890, San Telmo', lista_precio_id: 1, lista_codigo: 'MINORISTA', lista_nombre: 'Minorista / Público Final', limite_credito: 150000 },
  ],
  listasPrecios: [
    { id: 1, codigo: 'MINORISTA', nombre: 'Minorista / Público Final', multiplicador: 1.0 },
    { id: 2, codigo: 'GREMIO', nombre: 'Mayorista / Gremio', multiplicador: 0.78 },
  ],
  sustratos: [
    { id: 1, codigo: 'ILU-150-65X95', nombre: 'Ilustración Brillante 150g (65x95 cm)', tipo_formato: 'PLIEGO', ancho_mm: 650, alto_mm: 950, margen_pinza_mm: 12, margen_lateral_mm: 6, gramaje_gsm: 150, costo_unitario: 185, stock_unidades: 2400 },
    { id: 2, codigo: 'ILU-300-65X95', nombre: 'Ilustración Mate 300g (65x95 cm)', tipo_formato: 'PLIEGO', ancho_mm: 650, alto_mm: 950, margen_pinza_mm: 12, margen_lateral_mm: 6, gramaje_gsm: 300, costo_unitario: 340, stock_unidades: 1800 },
    { id: 3, codigo: 'OBR-80-65X95', nombre: 'Obra Blanco 80g (65x95 cm)', tipo_formato: 'PLIEGO', ancho_mm: 650, alto_mm: 950, margen_pinza_mm: 12, margen_lateral_mm: 6, gramaje_gsm: 80, costo_unitario: 110, stock_unidades: 5000 },
    { id: 4, codigo: 'SRA3-300', nombre: 'Couché Digital 300g SRA3 (32x45 cm)', tipo_formato: 'PLIEGO', ancho_mm: 320, alto_mm: 450, margen_pinza_mm: 5, margen_lateral_mm: 5, gramaje_gsm: 300, costo_unitario: 145, stock_unidades: 3200 },
    { id: 5, codigo: 'LONA-160', nombre: 'Lona Frontlight 13oz (Bobina 160 cm)', tipo_formato: 'BOBINA', ancho_mm: 1600, alto_mm: 50000, margen_pinza_mm: 0, margen_lateral_mm: 15, gramaje_gsm: 440, costo_unitario: 2900, stock_unidades: 120 },
    { id: 6, codigo: 'VIN-137', nombre: 'Vinilo Autoadhesivo Calandrado (Bobina 137 cm)', tipo_formato: 'BOBINA', ancho_mm: 1370, alto_mm: 50000, margen_pinza_mm: 0, margen_lateral_mm: 15, gramaje_gsm: 140, costo_unitario: 3400, stock_unidades: 95 },
    { id: 7, codigo: 'DTF-60', nombre: 'Film PET DTF Transfer (Bobina 60 cm)', tipo_formato: 'BOBINA', ancho_mm: 600, alto_mm: 100000, margen_pinza_mm: 0, margen_lateral_mm: 10, gramaje_gsm: 90, costo_unitario: 4200, stock_unidades: 80 },
  ],
  maquinas: [
    { id: 1, nombre: 'Heidelberg Speedmaster SM52 (4 Colores)', tecnologia: 'OFFSET', costo_hora: 18500, costo_plancha: 6200, costo_pasada_millar: 9500, velocidad_pliegos_hora: 6000 },
    { id: 2, nombre: 'Konica Minolta AccurioPress C4070', tecnologia: 'DIGITAL', costo_hora: 9200, costo_plancha: 0, costo_pasada_millar: 14000, velocidad_pliegos_hora: 1800 },
    { id: 3, nombre: 'Plotter Roland VersaEXPRESS RF-640', tecnologia: 'GRAN_FORMATO', costo_hora: 7500, costo_plancha: 0, costo_pasada_millar: 0, velocidad_pliegos_hora: 15 },
    { id: 4, nombre: 'Impresora DTF Industrial Dual XP600', tecnologia: 'DTF', costo_hora: 6800, costo_plancha: 0, costo_pasada_millar: 0, velocidad_pliegos_hora: 12 },
    { id: 5, nombre: 'Calandra Sublimación 160 cm', tecnologia: 'SUBLIMACION', costo_hora: 7000, costo_plancha: 0, costo_pasada_millar: 0, velocidad_pliegos_hora: 25 },
  ],
  terminaciones: [
    { id: 1, nombre: 'Plastificado Mate 1 Cara', unidad: 'pliego', costo_unitario: 55, precio_unitario: 140 },
    { id: 2, nombre: 'Plastificado Brillante 1 Cara', unidad: 'pliego', costo_unitario: 50, precio_unitario: 130 },
    { id: 3, nombre: 'Laminado UV Protector', unidad: 'm2', costo_unitario: 1100, precio_unitario: 2600 },
    { id: 4, nombre: 'Barniz UV Sectorizado', unidad: 'millar', costo_unitario: 12500, precio_unitario: 26000 },
    { id: 5, nombre: 'Troquelado Especial (Sin matriz)', unidad: 'millar', costo_unitario: 9500, precio_unitario: 21000 },
    { id: 6, nombre: 'Plegado / Trazado Automático', unidad: 'millar', costo_unitario: 4200, precio_unitario: 9500 },
    { id: 7, nombre: 'Anillado Ring Wire Metálico', unidad: 'fijo', costo_unitario: 8500, precio_unitario: 18500 },
  ],
  categorias: [
    { id: 1, nombre: 'Tarjetería y Papelería', orden: 1 },
    { id: 2, nombre: 'Folletos y Catálogos', orden: 2 },
    { id: 3, nombre: 'Gran Formato y Cartelería', orden: 3 },
    { id: 4, nombre: 'Textil DTF y Sublimación', orden: 4 },
    { id: 5, nombre: 'Insumos y Merchandising', orden: 5 },
  ],
  productos: [
    { id: 1, sku: 'TAR-1000', nombre: 'Tarjetas Personales 9x5 cm 300g (x1000)', categoria_id: 1, categoria_nombre: 'Tarjetería y Papelería', unidad_venta: 'Pack x1000', costo_base: 11500, stock_actual: 45 },
    { id: 2, sku: 'FOL-A5-1000', nombre: 'Folletos A5 Ilustración 150g Full Color (x1000)', categoria_id: 2, categoria_nombre: 'Folletos y Catálogos', unidad_venta: 'Pack x1000', costo_base: 28000, stock_actual: 20 },
    { id: 3, sku: 'LON-M2', nombre: 'Lona Frontlight Impresa con Ojales', categoria_id: 3, categoria_nombre: 'Gran Formato y Cartelería', unidad_venta: 'm²', costo_base: 4200, stock_actual: 180 },
    { id: 4, sku: 'VIN-M2', nombre: 'Vinilo Impreso Corte Contorno', categoria_id: 3, categoria_nombre: 'Gran Formato y Cartelería', unidad_venta: 'm²', costo_base: 5100, stock_actual: 140 },
    { id: 5, sku: 'DTF-ML', nombre: 'Impresión DTF Textil 58 cm (Metro Lineal)', categoria_id: 4, categoria_nombre: 'Textil DTF y Sublimación', unidad_venta: 'Metro lineal', costo_base: 5400, stock_actual: 90 },
    { id: 6, sku: 'TAZ-SUB', nombre: 'Taza Cerámica Sublimada Full Color', categoria_id: 5, categoria_nombre: 'Insumos y Merchandising', unidad_venta: 'Unidad', costo_base: 2100, stock_actual: 120 },
  ],
  variantes: [
    { id: 1, producto_id: 1, nombre_variante: 'Simple Faz Sin Laminado', recargo_costo: 0, recargo_precio: 0 },
    { id: 2, producto_id: 1, nombre_variante: 'Doble Faz + Laminado Mate', recargo_costo: 3200, recargo_precio: 7500 },
    { id: 3, producto_id: 2, nombre_variante: 'Simple Faz 4/0', recargo_costo: 0, recargo_precio: 0 },
    { id: 4, producto_id: 2, nombre_variante: 'Doble Faz 4/4', recargo_costo: 7500, recargo_precio: 16000 },
    { id: 5, producto_id: 3, nombre_variante: 'Con Bolsillo y Caño', recargo_costo: 1400, recargo_precio: 3200 },
    { id: 6, producto_id: 6, nombre_variante: 'Caja Individual Regalo', recargo_costo: 450, recargo_precio: 1100 },
  ],
  precios: [
    { id: 1, producto_id: 1, lista_precio_id: 1, precio: 24500 },
    { id: 2, producto_id: 1, lista_precio_id: 2, precio: 19100 },
    { id: 3, producto_id: 2, lista_precio_id: 1, precio: 58000 },
    { id: 4, producto_id: 2, lista_precio_id: 2, precio: 45200 },
    { id: 5, producto_id: 3, lista_precio_id: 1, precio: 11500 },
    { id: 6, producto_id: 3, lista_precio_id: 2, precio: 8900 },
    { id: 7, producto_id: 4, lista_precio_id: 1, precio: 13800 },
    { id: 8, producto_id: 4, lista_precio_id: 2, precio: 10700 },
    { id: 9, producto_id: 5, lista_precio_id: 1, precio: 12900 },
    { id: 10, producto_id: 5, lista_precio_id: 2, precio: 9800 },
    { id: 11, producto_id: 6, lista_precio_id: 1, precio: 5500 },
    { id: 12, producto_id: 6, lista_precio_id: 2, precio: 4300 },
  ],
  usuarios: [
    { id: 1, username: 'admin', nombre_completo: 'Carlos Mendoza (Dirección)', rol: 'Administrador', activo: true },
    { id: 2, username: 'ventas', nombre_completo: 'Lucía Fernández (Mostrador)', rol: 'Ventas/Mostrador', activo: true },
    { id: 3, username: 'taller', nombre_completo: 'Martín Sosa (Prensa y Taller)', rol: 'Taller/Producción', activo: true },
  ],
  presupuestos: [
    { id: 1, numero: 1001, cliente_id: 2, cliente_nombre: 'Estudio Visual Norte SRL', usuario_id: 2, vendedor_nombre: 'Lucía Fernández (Mostrador)', estado: 'APROBADO', validez_dias: 15, notas: 'Catálogo anual 24 páginas tapa 300g', costo_total: 98400, total_venta: 185000, utilidad_neta: 86600, margen_porcentaje: 46.81, creado_en: new Date().toISOString() },
    { id: 2, numero: 1002, cliente_id: 3, cliente_nombre: 'Laboratorios BioSalud SA', usuario_id: 1, vendedor_nombre: 'Carlos Mendoza (Dirección)', estado: 'CONVERTIDO', validez_dias: 10, notas: 'Estuches línea pediátrica cartulina 300g', costo_total: 164000, total_venta: 312000, utilidad_neta: 148000, margen_porcentaje: 47.44, creado_en: new Date().toISOString() },
    { id: 3, numero: 1003, cliente_id: 4, cliente_nombre: 'Café & Tostadores del Sur', usuario_id: 2, vendedor_nombre: 'Lucía Fernández (Mostrador)', estado: 'ENVIADO', validez_dias: 15, notas: 'Bolsas y etiquetas adhesivas 90x60 mm', costo_total: 42000, total_venta: 79500, utilidad_neta: 37500, margen_porcentaje: 47.17, creado_en: new Date().toISOString() },
  ],
  ordenes: [
    {
      id: 1, numero: 2001, presupuesto_id: 1, cliente_id: 2, cliente_nombre: 'Estudio Visual Norte SRL',
      titulo: 'Catálogos Institucionales 24 págs.', categoria: 'Offset', estado_kanban: 'En progreso',
      prioridad: 'Alta', operario_id: 3, operario_nombre: 'Martín Sosa (Prensa y Taller)',
      sustrato_resumen: 'Ilustración 150g + Tapa 300g', medidas_resumen: '210 x 297 mm',
      acabados_resumen: 'Plastificado Mate + Plegado', cantidad: 1000,
      fecha_entrega: new Date(Date.now() + 86400000 * 2).toISOString().slice(0, 10),
      carpeta_diseno: '\\\\SERVIDOR\\TallerGrafico\\OT-2001-VisualNorte', total_ot: 185000, version_lock: 1,
      fases: [
        { id: 1, ot_id: 1, nombre_fase: 'Preprensa y CTP (4 chapas)', maquina_nombre: 'Heidelberg Speedmaster SM52 (4 Colores)', completada: true },
        { id: 2, ot_id: 1, nombre_fase: 'Impresión Offset Pliegos', maquina_nombre: 'Heidelberg Speedmaster SM52 (4 Colores)', completada: false },
        { id: 3, ot_id: 1, nombre_fase: 'Plastificado Mate y Plegado', maquina_nombre: 'Terminación', completada: false },
      ],
      checklist: [
        { id: 1, ot_id: 1, tarea: 'Verificar PDF CMYK 300 dpi y sangrado 3mm', completado: true },
        { id: 2, ot_id: 1, tarea: 'Confirmar prueba de color firmada por cliente', completado: true },
        { id: 3, ot_id: 1, tarea: 'Guillotinar pliegos al formato final', completado: false },
      ],
      comentarios: [
        { id: 1, autor_nombre: 'Lucía Fernández (Mostrador)', mensaje: 'Cliente aprobó prueba digital por WhatsApp a las 10:15.', creado_en: new Date().toISOString() },
        { id: 2, autor_nombre: 'Martín Sosa (Prensa y Taller)', mensaje: 'Chapas quemadas y montadas en SM52, arrancamos tirada hoy.', creado_en: new Date().toISOString() },
      ],
      historial: [
        { id: 1, estado_anterior: 'En preparación', estado_nuevo: 'En progreso', usuario_nombre: 'Martín Sosa (Prensa y Taller)', cambiado_en: new Date().toISOString() },
        { id: 2, estado_anterior: 'Pendiente', estado_nuevo: 'En preparación', usuario_nombre: 'Lucía Fernández (Mostrador)', cambiado_en: new Date().toISOString() },
      ],
    },
    {
      id: 2, numero: 2002, presupuesto_id: 2, cliente_id: 3, cliente_nombre: 'Laboratorios BioSalud SA',
      titulo: 'Estuches Troquelados Línea Pediátrica', categoria: 'Offset', estado_kanban: 'En preparación',
      prioridad: 'Urgente', operario_id: 3, operario_nombre: 'Martín Sosa (Prensa y Taller)',
      sustrato_resumen: 'Ilustración Mate 300g', medidas_resumen: '140 x 210 mm',
      acabados_resumen: 'Troquelado Especial + Barniz UV', cantidad: 5000,
      fecha_entrega: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
      carpeta_diseno: '\\\\SERVIDOR\\TallerGrafico\\OT-2002-BioSalud', total_ot: 312000, version_lock: 1,
      fases: [{ id: 4, ot_id: 2, nombre_fase: 'Control de Troquel y Bajada CTP', maquina_nombre: 'Heidelberg Speedmaster SM52 (4 Colores)', completada: true }],
      checklist: [{ id: 4, ot_id: 2, tarea: 'Revisar matriz de troquel en chapa', completado: true }],
      comentarios: [],
      historial: [{ id: 3, estado_anterior: 'Pendiente', estado_nuevo: 'En preparación', usuario_nombre: 'Carlos Mendoza (Dirección)', cambiado_en: new Date().toISOString() }],
    },
    {
      id: 3, numero: 2003, presupuesto_id: 3, cliente_id: 4, cliente_nombre: 'Café & Tostadores del Sur',
      titulo: 'Etiquetas Vinilo Troquelado Café Especial', categoria: 'Gran Formato', estado_kanban: 'Pendiente',
      prioridad: 'Normal', operario_id: 2, operario_nombre: 'Lucía Fernández (Mostrador)',
      sustrato_resumen: 'Vinilo Autoadhesivo 137cm', medidas_resumen: '90 x 60 mm',
      acabados_resumen: 'Laminado UV Protector', cantidad: 1500,
      fecha_entrega: new Date(Date.now() + 86400000 * 4).toISOString().slice(0, 10),
      carpeta_diseno: '\\\\SERVIDOR\\TallerGrafico\\OT-2003-CafeSur', total_ot: 79500, version_lock: 1,
      fases: [{ id: 5, ot_id: 3, nombre_fase: 'Impresión Plotter Roland', maquina_nombre: 'Plotter Roland VersaEXPRESS RF-640', completada: false }],
      checklist: [{ id: 5, ot_id: 3, tarea: 'Calibrar perfil ICC vinilo brillante', completado: false }],
      comentarios: [],
      historial: [],
    },
    {
      id: 4, numero: 2004, presupuesto_id: null, cliente_id: 1, cliente_nombre: 'Consumidor Final Mostrador',
      titulo: 'Lona Frontlight Fachada 300x120 cm', categoria: 'Gran Formato', estado_kanban: 'Finalizado',
      prioridad: 'Normal', operario_id: 3, operario_nombre: 'Martín Sosa (Prensa y Taller)',
      sustrato_resumen: 'Lona Frontlight 13oz', medidas_resumen: '3000 x 1200 mm',
      acabados_resumen: 'Soldadura perimetral y ojales', cantidad: 2,
      fecha_entrega: new Date().toISOString().slice(0, 10),
      carpeta_diseno: '\\\\SERVIDOR\\TallerGrafico\\OT-2004-Lona', total_ot: 82800, version_lock: 1,
      fases: [], checklist: [], comentarios: [], historial: [],
    },
  ],
  cajaActiva: {
    id: 1, usuario_id: 2, nombre_pc: 'MOSTRADOR-01', monto_inicial: 25000,
    total_efectivo: 49000, total_tarjeta: 24500, total_transferencia: 38700, total_cuenta_corriente: 0,
    estado: 'ABIERTA', abierta_en: new Date().toISOString(),
  },
  ventas: [
    { id: 1, numero: 5001, caja_turno_id: 1, cliente_id: 1, cliente_nombre: 'Consumidor Final Mostrador', medio_pago: 'Efectivo', total: 49000, costo_total: 23000, fecha: new Date().toISOString() },
    { id: 2, numero: 5002, caja_turno_id: 1, cliente_id: 1, cliente_nombre: 'Consumidor Final Mostrador', medio_pago: 'Tarjeta', total: 24500, costo_total: 11500, fecha: new Date().toISOString() },
    { id: 3, numero: 5003, caja_turno_id: 1, cliente_id: 4, cliente_nombre: 'Café & Tostadores del Sur', medio_pago: 'Transferencia', total: 38700, costo_total: 16200, fecha: new Date().toISOString() },
  ],
  movimientosCc: [
    { id: 1, cliente_id: 2, cliente_nombre: 'Estudio Visual Norte SRL', tipo: 'CARGO', concepto: 'OT #2001 - Catálogos Institucionales 24 págs.', importe: 185000, medio_pago: 'Cuenta Corriente', fecha: new Date().toISOString() },
    { id: 2, cliente_id: 2, cliente_nombre: 'Estudio Visual Norte SRL', tipo: 'SENA', concepto: 'Anticipo 50% transferencia bancaria', importe: 92500, medio_pago: 'Transferencia', fecha: new Date().toISOString() },
    { id: 3, cliente_id: 3, cliente_nombre: 'Laboratorios BioSalud SA', tipo: 'CARGO', concepto: 'OT #2002 - Estuches Troquelados 5.000 u.', importe: 312000, medio_pago: 'Cuenta Corriente', fecha: new Date().toISOString() },
  ],
  auditoria: [
    { id: 1, username: 'admin', nombre_completo: 'Carlos Mendoza (Dirección)', rol: 'Administrador', nombre_pc: 'SERVIDOR-PRINCIPAL', ip_pc: '192.168.1.50', inicio_en: new Date(Date.now() - 3600000).toISOString(), fin_en: null, duracion_segundos: null },
    { id: 2, username: 'ventas', nombre_completo: 'Lucía Fernández (Mostrador)', rol: 'Ventas/Mostrador', nombre_pc: 'MOSTRADOR-01', ip_pc: '192.168.1.52', inicio_en: new Date(Date.now() - 7200000).toISOString(), fin_en: new Date(Date.now() - 1800000).toISOString(), duracion_segundos: 5400 },
  ],
  config: {
    empresa_nombre: 'GráficaPress Taller Integral',
    empresa_cuit: '30-71234567-8',
    empresa_direccion: 'Av. Independencia 1845 · CABA',
    empresa_telefono: '+54 11 4305-7720',
    carpeta_compartida_raiz: '\\\\SERVIDOR\\TallerGrafico',
  },
};

let memoryState = null;
let memoryLanConfig = null;

function safeGetStorage(key) {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSetStorage(key, value) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // ignore storage quota/security errors
  }
}

function loadWebState() {
  if (memoryState) return memoryState;
  try {
    const raw = safeGetStorage(STORAGE_KEY);
    if (raw) {
      memoryState = JSON.parse(raw);
      return memoryState;
    }
  } catch {
    // ignore parse errors
  }
  memoryState = JSON.parse(JSON.stringify(SEED_STATE));
  safeSetStorage(STORAGE_KEY, JSON.stringify(memoryState));
  return memoryState;
}

function saveWebState(state) {
  memoryState = state;
  safeSetStorage(STORAGE_KEY, JSON.stringify(state));
}

const isElectron = () => typeof window !== 'undefined' && Boolean(window.electronAPI);

export const erpBridge = {
  isDesktop: isElectron,

  // Controles de Ventana
  windowMinimize: () => (isElectron() ? window.electronAPI.windowMinimize() : undefined),
  windowMaximizeToggle: () => (isElectron() ? window.electronAPI.windowMaximizeToggle() : Promise.resolve(false)),
  windowClose: () => (isElectron() ? window.electronAPI.windowClose() : undefined),
  onWindowMaximizedChange: (cb) => (isElectron() ? window.electronAPI.onWindowMaximizedChange(cb) : () => {}),

  // Red LAN y PostgreSQL
  async getLanConfig() {
    if (isElectron()) return window.electronAPI.getLanConfig();
    const raw = safeGetStorage(LAN_KEY);
    if (raw) { try { return JSON.parse(raw); } catch {} }
    return memoryLanConfig;
  },

  async testPgConnection(cfg) {
    if (isElectron()) return window.electronAPI.testPgConnection(cfg);
    if (!cfg.host || !cfg.database) {
      return { ok: false, error: 'Complete la IP del servidor y el nombre de base de datos.' };
    }
    return {
      ok: true,
      latencyMs: cfg.mode === 'server' ? 4 : 12,
      pgVersion: 'PostgreSQL 16.4 (LAN Ready)',
      database: cfg.database,
    };
  },

  async saveLanConfigAndConnect(cfg) {
    if (isElectron()) return window.electronAPI.saveLanConfigAndConnect(cfg);
    const test = await this.testPgConnection(cfg);
    if (!test.ok) return test;
    memoryLanConfig = { ...cfg, configuredAt: new Date().toISOString() };
    safeSetStorage(LAN_KEY, JSON.stringify(memoryLanConfig));
    return { ok: true };
  },

  // Auth & Auditoría
  async login({ username, password }) {
    if (isElectron()) return window.electronAPI.login({ username, password });
    const passMap = { admin: 'admin123', ventas: 'ventas123', taller: 'taller123' };
    const state = loadWebState();
    const user = state.usuarios.find((u) => u.username.toLowerCase() === username.trim().toLowerCase());
    if (!user || passMap[user.username] !== password) {
      return { ok: false, error: 'Usuario o contraseña incorrectos. (Pruebe admin/admin123)' };
    }
    const auditId = Date.now();
    state.auditoria.unshift({
      id: auditId,
      username: user.username,
      nombre_completo: user.nombre_completo,
      rol: user.rol,
      nombre_pc: 'TERMINAL-WIN11',
      ip_pc: '192.168.1.60',
      inicio_en: new Date().toISOString(),
      fin_en: null,
      duracion_segundos: null,
    });
    saveWebState(state);
    return {
      ok: true,
      user: {
        id: user.id,
        username: user.username,
        nombreCompleto: user.nombre_completo,
        rol: user.rol,
        sessionId: auditId,
        nombrePc: 'TERMINAL-WIN11',
        ipPc: '192.168.1.60',
      },
    };
  },

  async logout(sessionId) {
    if (isElectron()) return window.electronAPI.logout(sessionId);
    const state = loadWebState();
    const row = state.auditoria.find((a) => a.id === sessionId);
    if (row && !row.fin_en) {
      row.fin_en = new Date().toISOString();
      row.duracion_segundos = Math.max(1, Math.round((new Date(row.fin_en) - new Date(row.inicio_en)) / 1000));
      saveWebState(state);
    }
    return { ok: true };
  },

  async acquireLock(payload) {
    if (isElectron()) return window.electronAPI.acquireLock(payload);
    if (payload.simulateConflict) {
      return {
        lockedByOther: true,
        lockedByName: 'Lucía Fernández (Mostrador)',
        lockedByPc: 'MOSTRADOR-01',
        since: new Date().toISOString(),
      };
    }
    return { lockedByOther: false };
  },

  async releaseLock(payload) {
    if (isElectron()) return window.electronAPI.releaseLock(payload);
    return { ok: true };
  },

  async getBootstrapData() {
    if (isElectron()) return window.electronAPI.getBootstrapData();
    return loadWebState();
  },

  async savePresupuesto(payload) {
    if (isElectron()) return window.electronAPI.savePresupuesto(payload);
    const state = loadWebState();
    const cliente = state.clientes.find((c) => c.id === Number(payload.clienteId));
    const nextNum = (state.presupuestos[0]?.numero || 1000) + 1;
    const nuevo = {
      id: Date.now(),
      numero: nextNum,
      cliente_id: Number(payload.clienteId),
      cliente_nombre: cliente?.razon_social || 'Cliente',
      usuario_id: payload.usuarioId,
      vendedor_nombre: payload.vendedorNombre || 'Operador',
      estado: payload.estado || 'ENVIADO',
      validez_dias: payload.validezDias || 15,
      notas: payload.notas || '',
      costo_total: payload.costoTotal,
      total_venta: payload.totalVenta,
      utilidad_neta: payload.utilidadNeta,
      margen_porcentaje: payload.margenPorcentaje,
      items: payload.items || [],
      creado_en: new Date().toISOString(),
    };
    state.presupuestos.unshift(nuevo);
    saveWebState(state);
    return nuevo;
  },

  async convertPresupuestoToOT({ presupuestoId, usuarioId, usuarioNombre }) {
    if (isElectron()) return window.electronAPI.convertPresupuestoToOT({ presupuestoId, usuarioId, usuarioNombre });
    const state = loadWebState();
    const pr = state.presupuestos.find((p) => p.id === presupuestoId);
    if (!pr) throw new Error('Presupuesto no encontrado');
    pr.estado = 'CONVERTIDO';
    const nextOt = (state.ordenes.reduce((m, o) => Math.max(m, o.numero), 2000)) + 1;
    const first = pr.items?.[0];
    const nuevaOt = {
      id: Date.now(),
      numero: nextOt,
      presupuesto_id: pr.id,
      cliente_id: pr.cliente_id,
      cliente_nombre: pr.cliente_nombre,
      titulo: first?.descripcion || `OT Presupuesto #${pr.numero}`,
      categoria: first?.motor || 'Offset',
      estado_kanban: 'Pendiente',
      prioridad: 'Normal',
      operario_id: usuarioId,
      operario_nombre: usuarioNombre,
      sustrato_resumen: first?.sustratoNombre || 'Según presupuesto',
      medidas_resumen: first ? `${first.anchoMm} x ${first.altoMm} mm` : 'Estándar',
      acabados_resumen: pr.notas || 'Terminaciones aprobadas',
      cantidad: first?.cantidad || 1,
      fecha_entrega: new Date(Date.now() + 86400000 * 3).toISOString().slice(0, 10),
      carpeta_diseno: `\\\\SERVIDOR\\TallerGrafico\\OT-${nextOt}`,
      total_ot: pr.total_venta,
      version_lock: 1,
      fases: [{ id: Date.now() + 1, nombre_fase: 'Preprensa y Revisión', maquina_nombre: 'Preprensa', completada: false }],
      checklist: [
        { id: Date.now() + 2, tarea: 'Verificar archivo CMYK / sangrado 3mm', completado: false },
        { id: Date.now() + 3, tarea: 'Control de calidad final previo a entrega', completado: false },
      ],
      comentarios: [],
      historial: [{ id: Date.now() + 4, estado_anterior: null, estado_nuevo: 'Pendiente', usuario_nombre: usuarioNombre, cambiado_en: new Date().toISOString() }],
    };
    state.ordenes.unshift(nuevaOt);
    state.movimientosCc.unshift({
      id: Date.now() + 5,
      cliente_id: pr.cliente_id,
      cliente_nombre: pr.cliente_nombre,
      tipo: 'CARGO',
      concepto: `OT #${nextOt} (desde Presupuesto #${pr.numero})`,
      importe: pr.total_venta,
      medio_pago: 'Cuenta Corriente',
      fecha: new Date().toISOString(),
    });
    saveWebState(state);
    return nuevaOt;
  },

  async moveOTKanban({ otId, nuevoEstado, usuarioNombre }) {
    if (isElectron()) return window.electronAPI.moveOTKanban({ otId, nuevoEstado, usuarioNombre });
    const state = loadWebState();
    const ot = state.ordenes.find((o) => o.id === otId);
    if (!ot) return { ok: false };
    const ant = ot.estado_kanban;
    ot.estado_kanban = nuevoEstado;
    ot.version_lock = (ot.version_lock || 1) + 1;
    ot.historial.unshift({
      id: Date.now(),
      estado_anterior: ant,
      estado_nuevo: nuevoEstado,
      usuario_nombre: usuarioNombre,
      cambiado_en: new Date().toISOString(),
    });
    saveWebState(state);
    return { ok: true };
  },

  async toggleOTTask({ otId, table, id, value }) {
    if (isElectron()) return window.electronAPI.toggleOTTask({ table, id, value });
    const state = loadWebState();
    const ot = state.ordenes.find((o) => o.id === otId);
    if (ot) {
      if (table === 'fase') {
        const f = ot.fases.find((x) => x.id === id);
        if (f) f.completada = value;
      } else {
        const c = ot.checklist.find((x) => x.id === id);
        if (c) c.completado = value;
      }
      saveWebState(state);
    }
    return { ok: true };
  },

  async addOTComment({ otId, usuarioId, autorNombre, mensaje }) {
    if (isElectron()) return window.electronAPI.addOTComment({ otId, usuarioId, autorNombre, mensaje });
    const state = loadWebState();
    const ot = state.ordenes.find((o) => o.id === otId);
    const comment = { id: Date.now(), autor_nombre: autorNombre, mensaje, creado_en: new Date().toISOString() };
    if (ot) {
      ot.comentarios.push(comment);
      saveWebState(state);
    }
    return comment;
  },

  async createPOSVenta(payload) {
    if (isElectron()) return window.electronAPI.createPOSVenta(payload);
    const state = loadWebState();
    const cliente = state.clientes.find((c) => c.id === Number(payload.clienteId));
    const nextNum = (state.ventas[0]?.numero || 5000) + 1;
    const venta = {
      id: Date.now(),
      numero: nextNum,
      caja_turno_id: payload.cajaTurnoId,
      cliente_id: Number(payload.clienteId),
      cliente_nombre: cliente?.razon_social || 'Mostrador',
      medio_pago: payload.medioPago,
      total: payload.total,
      costo_total: payload.costoTotal,
      fecha: new Date().toISOString(),
    };
    state.ventas.unshift(venta);
    for (const item of payload.items) {
      const prod = state.productos.find((p) => p.id === item.productoId);
      if (prod) prod.stock_actual = Math.max(0, Number(prod.stock_actual) - Number(item.cantidad));
    }
    if (state.cajaActiva) {
      if (payload.medioPago === 'Efectivo') state.cajaActiva.total_efectivo += payload.total;
      else if (payload.medioPago === 'Tarjeta') state.cajaActiva.total_tarjeta += payload.total;
      else if (payload.medioPago === 'Transferencia') state.cajaActiva.total_transferencia += payload.total;
      else state.cajaActiva.total_cuenta_corriente += payload.total;
    }
    if (payload.medioPago === 'Cuenta Corriente') {
      state.movimientosCc.unshift({
        id: Date.now() + 1,
        cliente_id: Number(payload.clienteId),
        cliente_nombre: cliente?.razon_social || 'Cliente',
        tipo: 'CARGO',
        concepto: `Ticket POS #${nextNum}`,
        importe: payload.total,
        medio_pago: 'Cuenta Corriente',
        fecha: new Date().toISOString(),
      });
    }
    saveWebState(state);
    return venta;
  },

  async openOrCloseCashShift(payload) {
    if (isElectron()) return window.electronAPI.openOrCloseCashShift(payload);
    const state = loadWebState();
    if (payload.action === 'open') {
      state.cajaActiva = {
        id: Date.now(),
        usuario_id: payload.usuarioId,
        nombre_pc: 'MOSTRADOR-01',
        monto_inicial: Number(payload.montoInicial) || 0,
        total_efectivo: 0,
        total_tarjeta: 0,
        total_transferencia: 0,
        total_cuenta_corriente: 0,
        estado: 'ABIERTA',
        abierta_en: new Date().toISOString(),
      };
    } else {
      state.cajaActiva = null;
    }
    saveWebState(state);
    return state.cajaActiva;
  },

  async registerCCPayment(payload) {
    if (isElectron()) return window.electronAPI.registerCCPayment(payload);
    const state = loadWebState();
    const cliente = state.clientes.find((c) => c.id === Number(payload.clienteId));
    const mov = {
      id: Date.now(),
      cliente_id: Number(payload.clienteId),
      cliente_nombre: cliente?.razon_social || 'Cliente',
      tipo: payload.tipo,
      concepto: payload.concepto,
      importe: Number(payload.importe),
      medio_pago: payload.medioPago,
      fecha: new Date().toISOString(),
    };
    state.movimientosCc.unshift(mov);
    saveWebState(state);
    return mov;
  },

  async applyBulkPrices(updates) {
    if (isElectron()) return window.electronAPI.applyBulkPrices(updates);
    const state = loadWebState();
    for (const u of updates) {
      const existing = state.precios.find((p) => p.producto_id === u.productoId && p.lista_precio_id === u.listaPrecioId);
      if (existing) existing.precio = u.nuevoPrecio;
      else state.precios.push({ id: Date.now() + Math.random(), producto_id: u.productoId, lista_precio_id: u.listaPrecioId, precio: u.nuevoPrecio });
    }
    saveWebState(state);
    return { ok: true, count: updates.length };
  },

  async createProduct(payload) {
    if (isElectron()) return window.electronAPI.createProduct(payload);
    const state = loadWebState();
    const cat = state.categorias.find((c) => c.id === Number(payload.categoriaId));
    const prod = {
      id: Date.now(),
      sku: payload.sku,
      nombre: payload.nombre,
      categoria_id: Number(payload.categoriaId),
      categoria_nombre: cat?.nombre || 'General',
      unidad_venta: payload.unidadVenta,
      costo_base: Number(payload.costoBase),
      stock_actual: Number(payload.stockActual),
    };
    state.productos.push(prod);
    for (const pr of payload.precios || []) {
      state.precios.push({ id: Date.now() + pr.listaPrecioId, producto_id: prod.id, lista_precio_id: pr.listaPrecioId, precio: Number(pr.precio) });
    }
    saveWebState(state);
    return prod;
  },

  async openSharedFolder(folderPath) {
    if (isElectron()) return window.electronAPI.openSharedFolder(folderPath);
    return { ok: true, simulatedPath: folderPath };
  },

  async printThermalTicket(htmlContent) {
    if (isElectron()) return window.electronAPI.printThermalTicket(htmlContent);
    return { ok: true };
  },

  async runPgBackup() {
    if (isElectron()) return window.electronAPI.runPgBackup();
    return { ok: true, path: 'C:\\Backups\\printing_press_backup.sql' };
  },
};
