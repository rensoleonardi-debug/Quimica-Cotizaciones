# Printing Press Manager (GráficaPress ERP)

Sistema integral de gestión, cotización híbrida, imposición visual, producción Kanban, punto de venta (POS) y cuentas corrientes diseñado específicamente para **imprentas y talleres gráficos** en Windows 10/11 (64 bits), bajo arquitectura **Cliente-Servidor en red local (LAN)** con **PostgreSQL** e interfaz nativa estilo **Windows 11 Fluent Design / WinUI 3**.

---

## Arquitectura del Sistema

- **Frontend:** React 18 + Vite + Tailwind CSS + Lucide React (sistema visual WinUI 3: material Mica, NavigationView con indicador vertical de acento, CommandBar, InfoBar, barra de título personalizada de 32px y soporte completo Claro/Oscuro).
- **Escritorio (Electron):** Ventana sin marco nativo (`titleBarStyle: 'hidden'`), efecto Mica en Windows 11, comunicación segura `contextBridge` / IPC, apertura directa de carpetas compartidas de diseño en el Explorador de Windows, impresión térmica de 80 mm y respaldos automáticos con `pg_dump`.
- **Base de Datos (PostgreSQL):** Esquema relacional normalizado, secuencias atómicas para numeración de presupuestos/OT/ventas, bloqueo optimista multi-usuario en tiempo real y vistas SQL preparadas para conexión externa vía **ODBC** desde **Microsoft Excel** o **Power BI**.

---

## Guía de Instalación en Red Local (LAN)

### 1. Instalación en la PC Servidor Principal
1. Instala **PostgreSQL 15 o 16 (64 bits)** en la PC principal del taller o administración.
2. Durante la instalación, define una contraseña para el usuario `postgres` y deja el puerto predeterminado `5432`.
3. Abre `pg_hba.conf` (en `C:\Program Files\PostgreSQL\16\data\pg_hba.conf`) y habilita el acceso desde tu red local LAN agregando:
   ```
   host    all    all    192.168.1.0/24    scram-sha-256
   ```
4. En `postgresql.conf`, verifica que `listen_addresses = '*'`.
5. Crea la base de datos `printing_press_db` y ejecuta los scripts ubicados en `database/`:
   ```bash
   psql -U postgres -c "CREATE DATABASE printing_press_db;"
   psql -U postgres -d printing_press_db -f database/schema.sql
   psql -U postgres -d printing_press_db -f database/seed.sql
   ```
6. Ejecuta **Printing Press Manager**, selecciona **Servidor Principal** en el asistente de primer inicio, ingresa los datos locales (`127.0.0.1:5432`) y prueba la conectividad.

### 2. Instalación en Terminales Cliente (Mostrador / Taller / Diseño)
1. Asegúrate de que el Firewall de Windows del Servidor Principal permita el puerto TCP `5432` en la red privada.
2. Instala **Printing Press Manager** en cada PC cliente (Windows 10/11 64-bit).
3. En el asistente de primer inicio, selecciona **Terminal Cliente**, introduce la **IP LAN del Servidor Principal** (ej. `192.168.1.50`), puerto `5432`, base `printing_press_db` y credenciales.
4. Haz clic en **Probar conexión** y guarda la configuración.

### 3. Conexión ODBC para Excel y Power BI
1. Instala el controlador oficial **psqlODBC (x64)** en la PC administrativa.
2. Crea un DSN apuntando a la IP del servidor y base `printing_press_db`.
3. Consulta directamente las vistas preconfiguradas:
   - `v_odbc_ventas_margen`
   - `v_odbc_produccion_ot`
   - `v_odbc_saldos_clientes`
   - `v_odbc_presupuestos_embudo`

---

## Credenciales Iniciales de Prueba
- **Administrador:** usuario `admin` / clave `admin123`
- **Ventas / Mostrador:** usuario `ventas` / clave `ventas123`
- **Taller / Producción:** usuario `taller` / clave `taller123`

---

## Desarrollo y Compilación (.exe)

```bash
# 1. Instalar dependencias
npm install

# 2. Ejecutar en modo desarrollo (Vite + Electron)
npm run dev

# 3. Compilar instalador Windows (.exe NSIS x64)
npm run build:win
```
El instalador generado quedará disponible en la carpeta `release/`.


---

## Publicación en GitHub Pages (Vista Web)

Al descomprimir `printing-press-manager.zip` y subir los archivos a la raíz de tu repositorio en GitHub:
1. El repositorio incluye el flujo automático `.github/workflows/deploy.yml` para **GitHub Actions** (`Settings -> Pages -> Source: GitHub Actions`).
2. Además incluye la carpeta compilada `docs/` lista para usar si prefieres seleccionar `Deploy from a branch -> main -> /docs` (o incluso `/(root)`, ya que `index.html` redirige automáticamente a `docs/` en `github.io` si no se usó Actions).
