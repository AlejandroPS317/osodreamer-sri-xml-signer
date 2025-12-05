# Ejemplos de Uso

Este directorio contiene ejemplos de cómo usar la librería `osodreamer-sri-xml-signer` para generar, firmar, validar y autorizar diferentes tipos de comprobantes electrónicos.

## Ejemplos Disponibles

### 1. `usage-example.ts`
Contiene ejemplos completos para:
- **Facturas**: Generación completa de facturas electrónicas
- **Notas de Crédito**: Generación de notas de crédito con referencia a factura original
- **Comprobantes de Retención**: Generación de comprobantes de retención
- **Flujo Completo**: Ejemplo end-to-end que incluye generación, firma, validación y autorización

## Cómo Ejecutar los Ejemplos

### Opción 1: Ejecutar directamente con ts-node

```bash
# Instalar ts-node si no lo tienes
npm install -g ts-node

# Ejecutar el ejemplo
npx ts-node examples/usage-example.ts
```

### Opción 2: Compilar y ejecutar

```bash
# Compilar el proyecto
npm run build

# Ejecutar con Node
node dist/examples/usage-example.js
```

### Opción 3: Desde tu proyecto (monorepo)

```bash
# Si estás en un monorepo, puedes importar y usar directamente
import { ejemploFactura, ejemploNotaCredito } from 'osodreamer-sri-xml-signer/examples';
```

## Configuración Requerida

Para ejecutar el flujo completo (incluyendo firma), necesitas:

1. **Certificado P12**: Un certificado digital válido del SRI
2. **Variables de entorno** (opcional):
   ```bash
   export P12_CERTIFICATE_PATH="./certificate.p12"
   export P12_PASSWORD="tu-password"
   ```

## Estructura de Salida

Los ejemplos generan archivos XML en el directorio `output/`:
- `factura-sin-firmar.xml`: XML generado sin firmar
- `factura-firmada.xml`: XML firmado digitalmente

## Notas Importantes

- Los ejemplos usan el ambiente `TEST` por defecto
- Para producción, cambia `ENV_ENUM.TEST` a `ENV_ENUM.PROD`
- Asegúrate de tener los permisos correctos para acceder al certificado P12
- Los XML generados son válidos según los esquemas del SRI de Ecuador

