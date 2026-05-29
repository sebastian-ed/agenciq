# Agency Feedback Intelligence

Sistema web para agencias de viajes orientado a capturar feedback real de clientes y convertirlo en información accionable: satisfacción, fricciones comerciales, confianza, esfuerzo de compra y oportunidades de nuevos productos.

La aplicación tiene dos frentes claramente separados:

1. **Encuesta pública**: una vista rápida para que cualquier cliente responda desde celular sin login.
2. **Backoffice privado**: panel con login para ver indicadores, hallazgos, respuestas, reportes, exportaciones y editor de encuesta.

---

## Qué resuelve

Las agencias suelen tomar decisiones de producto por intuición: “la gente pide X”, “el problema es precio”, “faltan paquetes”, “la atención está bien”. Esta app fuerza una disciplina mejor: convertir comentarios dispersos en evidencia comparable.

La encuesta estándar captura pocas variables, pero de alto valor:

- etapa del cliente: postventa, comparación, pérdida comercial o exploración;
- tipo de cliente;
- tipo de viaje buscado;
- calidad de atención;
- claridad de información;
- confianza transmitida;
- esfuerzo para resolver la consulta o compra;
- principal fricción;
- área prioritaria de mejora;
- producto u oportunidad demandada;
- percepción de precio;
- NPS;
- comentario abierto breve.

No busca hacer una encuesta larga. Busca obtener señal útil con baja fricción.

---

## Archivos incluidos

| Archivo | Descripción |
|---|---|
| `index.html` | Estructura de la app: vista pública, login y panel privado |
| `styles.css` | Diseño sobrio, responsive, accesible y sin estética genérica de “AI startup” |
| `app.js` | Lógica completa: Supabase, encuesta pública, dashboard, editor, exportaciones |
| `supabase.js` | Configuración de Supabase para completar con tu proyecto nuevo |
| `schema.sql` | Base de datos, RLS, policies, trigger de alta de agencia y perfiles |
| `netlify.toml` | Configuración simple para Netlify |

---

## Configuración en Supabase

### 1. Crear proyecto nuevo

Creá un proyecto nuevo en Supabase. Esta app debe usar sus propias credenciales, no las del proyecto anterior.

### 2. Ejecutar SQL

Abrí **SQL Editor** en Supabase y ejecutá completo el archivo:

```sql
schema.sql
```

Esto crea:

- `agencies`
- `profiles`
- `survey_schemas`
- `survey_responses`
- funciones helper
- trigger de creación automática de agencia/perfil
- policies RLS para separar acceso público y privado

### 3. Configurar Authentication

En Supabase:

- Authentication → Providers → Email habilitado.
- Si activás confirmación por email, el usuario deberá confirmar antes de entrar.
- En URL Configuration, agregá la URL de tu GitHub Pages o Netlify.

### 4. Completar `supabase.js`

Reemplazá:

```js
window.SUPABASE_URL = "https://TU-PROYECTO.supabase.co";
window.SUPABASE_ANON_KEY = "TU_ANON_KEY_PUBLICA";
```

con los datos de tu proyecto.

**No uses la service_role key en frontend. Nunca.** La service_role permite saltear RLS y debe quedar fuera del navegador.

---

## Uso

### Crear agencia

1. Abrí la app.
2. En “Crear cuenta inicial”, cargá:
   - nombre de agencia;
   - slug público;
   - email administrador;
   - contraseña.
3. La app crea automáticamente:
   - agencia en `agencies`;
   - perfil admin en `profiles`.

### Link público de encuesta

El link se genera así:

```txt
https://tu-dominio.com/#s/slug-de-la-agencia
```

Ejemplo:

```txt
https://tu-dominio.com/#s/viajes-del-sur
```

Ese link puede usarse en:

- WhatsApp postventa;
- QR en local;
- email de cierre;
- mensaje posterior a cotización;
- campañas para validar nuevos productos.

### Editar encuesta

En el panel privado:

1. Ir a **Encuesta**.
2. Abrir **Diseñar encuesta**.
3. Editar textos, opciones o reordenar preguntas.
4. Agregar campos si hace falta.
5. Guardar.

Los campos base no se pueden eliminar porque alimentan el dashboard y los hallazgos.

### Exportar datos

En **Respuestas**:

- Exportar CSV.
- Exportar JSON.

En **Reportes**:

- Descargar reporte JSON.
- Imprimir / PDF.
- Descargar dashboard PDF.

---

## Diseño UX aplicado

La interfaz está pensada como herramienta profesional B2B, no como landing decorativa.

Decisiones principales:

- **Encuesta pública separada del backoffice**: el cliente no ve navegación administrativa ni elementos innecesarios.
- **Pocas preguntas, pero estructuradas**: satisfacción sola no sirve; se cruza con fricción, confianza, esfuerzo y demanda latente.
- **Campos base protegidos**: permite personalizar sin romper KPIs.
- **Hallazgos determinísticos**: la app no inventa insights; resume frecuencias, promedios y señales reales.
- **Diseño editorial sobrio**: fondo neutro, grilla clara, color acento único y componentes compactos.
- **Mobile-first real en la encuesta pública**: botones grandes, escalas rápidas y formularios sin ruido.
- **Backoffice denso pero legible**: prioriza información útil sobre impacto visual.

---

## Despliegue

### GitHub Pages

1. Crear repositorio.
2. Subir todos los archivos al root.
3. Settings → Pages.
4. Source: `Deploy from branch`.
5. Branch: `main` / root.

### Netlify

1. Subir el repo.
2. Build command: vacío.
3. Publish directory: `.`
4. El `netlify.toml` ya está incluido.

---

## Prueba rápida

Para probar localmente:

```bash
python -m http.server 8080
```

Abrir:

```txt
http://localhost:8080
```

Para la encuesta pública:

```txt
http://localhost:8080/#s/tu-slug
```

---

## Nota operativa

No agregues preguntas “por las dudas”. Cada pregunta extra aumenta abandono y baja la calidad de la muestra. Si una pregunta no cambia una decisión de producto, atención, precio o comunicación, no debería estar.
