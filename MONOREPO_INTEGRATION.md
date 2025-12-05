# Integración en Monorepo

Esta guía explica cómo integrar `osodreamer-sri-xml-signer` como un paquete local en tu monorepo.

## Opciones de Integración

### Opción 1: Usar como Paquete Local (Recomendado para desarrollo)

#### Para pnpm (workspace)

1. **Agregar al `pnpm-workspace.yaml`** en la raíz del monorepo:

```yaml
packages:
  - 'packages/*'
  - 'libs/osodreamer-sri-xml-signer'  # Ruta a esta librería
```

2. **En el `package.json` de tu aplicación**, agregar:

```json
{
  "dependencies": {
    "osodreamer-sri-xml-signer": "workspace:*"
  }
}
```

3. **Instalar dependencias**:

```bash
pnpm install
```

#### Para npm workspaces

1. **En el `package.json` raíz del monorepo**:

```json
{
  "workspaces": [
    "packages/*",
    "libs/osodreamer-sri-xml-signer"
  ]
}
```

2. **En el `package.json` de tu aplicación**:

```json
{
  "dependencies": {
    "osodreamer-sri-xml-signer": "*"
  }
}
```

3. **Instalar dependencias**:

```bash
npm install
```

### Opción 2: Usar como Paquete Link (Desarrollo rápido)

```bash
# En el directorio de la librería
npm link

# En tu aplicación
npm link osodreamer-sri-xml-signer
```

### Opción 3: Usar desde archivo .tgz (Testing)

```bash
# Construir el paquete
npm run build
npm pack

# En tu aplicación, instalar desde el .tgz
npm install ../osodreamer-sri-xml-signer/osodreamer-sri-xml-signer-0.1.1.tgz
```

## Estructura Recomendada del Monorepo

```
monorepo/
├── packages/
│   ├── api/                    # Tu aplicación principal
│   │   └── package.json        # Depende de osodreamer-sri-xml-signer
│   └── web/
├── libs/
│   └── osodreamer-sri-xml-signer/  # Esta librería
│       ├── package.json
│       ├── src/
│       └── dist/
└── pnpm-workspace.yaml         # o package.json con workspaces
```

## Ejemplo de Uso en tu Aplicación

```typescript
// En tu aplicación (packages/api/src/invoice.service.ts)
import {
  generateXmlInvoice,
  signXml,
  validateXml,
  authorizeXml,
  ComprobanteType,
  documentTypeCodes,
  ENV_ENUM,
  // ... otros tipos
} from 'osodreamer-sri-xml-signer';

export class InvoiceService {
  async createInvoice(data: InvoiceData) {
    // 1. Generar XML
    const comprobante: ComprobanteType = {
      tipoDocumento: documentTypeCodes.factura,
      // ... datos de la factura
    };
    
    const xmlResult = await generateXmlInvoice(comprobante);
    
    // 2. Firmar
    const signedXml = await signXml({
      xmlBuffer: new TextEncoder().encode(xmlResult.generatedXml),
      p12Buffer: this.certificateBuffer,
      password: this.certificatePassword,
    });
    
    // 3. Validar con SRI
    await validateXml({
      xml: new TextEncoder().encode(signedXml),
      env: ENV_ENUM.PROD,
    });
    
    // 4. Autorizar
    const authResult = await authorizeXml({
      claveAcceso: xmlResult.invoiceJson.factura?.infoTributaria.claveAcceso || '',
      env: ENV_ENUM.PROD,
    });
    
    return authResult;
  }
  
  async createCreditNote(originalInvoiceKey: string, reason: string) {
    const notaCredito: ComprobanteType = {
      tipoDocumento: documentTypeCodes.notaCredito,
      // ... datos de la nota de crédito
      infoNotaCredito: {
        // ...
        codDocModificado: originalInvoiceKey,
        motivo: reason,
      },
    };
    
    return await generateXmlInvoice(notaCredito);
  }
  
  async createRetention(data: RetentionData) {
    const retencion: ComprobanteType = {
      tipoDocumento: documentTypeCodes.comprobanteRetencion,
      // ... datos del comprobante de retención
    };
    
    return await generateXmlInvoice(retencion);
  }
}
```

## Scripts Útiles para el Monorepo

### En el `package.json` raíz:

```json
{
  "scripts": {
    "build:xml-signer": "cd libs/osodreamer-sri-xml-signer && npm run build",
    "test:xml-signer": "cd libs/osodreamer-sri-xml-signer && npm test",
    "dev:xml-signer": "cd libs/osodreamer-sri-xml-signer && npm run dev"
  }
}
```

### Para Turbo (si usas Turborepo):

```json
// turbo.json
{
  "pipeline": {
    "build": {
      "dependsOn": ["^build"],
      "outputs": ["dist/**"]
    },
    "test": {
      "dependsOn": ["build"]
    }
  }
}
```

## Testing en el Monorepo

### Crear tests de integración en tu aplicación:

```typescript
// packages/api/src/__tests__/invoice.integration.spec.ts
import { generateXmlInvoice, documentTypeCodes } from 'osodreamer-sri-xml-signer';

describe('Invoice Integration', () => {
  it('should generate factura XML', async () => {
    const factura = {
      tipoDocumento: documentTypeCodes.factura,
      // ... datos de prueba
    };
    
    const result = await generateXmlInvoice(factura);
    
    expect(result.generatedXml).toBeDefined();
    expect(result.invoiceJson.factura).toBeDefined();
  });
  
  it('should generate nota de crédito XML', async () => {
    const notaCredito = {
      tipoDocumento: documentTypeCodes.notaCredito,
      // ... datos de prueba
    };
    
    const result = await generateXmlInvoice(notaCredito);
    
    expect(result.generatedXml).toBeDefined();
    expect(result.invoiceJson.notaCredito).toBeDefined();
  });
  
  it('should generate comprobante de retención XML', async () => {
    const retencion = {
      tipoDocumento: documentTypeCodes.comprobanteRetencion,
      // ... datos de prueba
    };
    
    const result = await generateXmlInvoice(retencion);
    
    expect(result.generatedXml).toBeDefined();
    expect(result.invoiceJson.comprobanteRetencion).toBeDefined();
  });
});
```

## Troubleshooting

### Problema: "Cannot find module 'osodreamer-sri-xml-signer'"

**Solución:**
1. Asegúrate de que la librería está en el workspace
2. Ejecuta `pnpm install` o `npm install` en la raíz
3. Verifica que el `package.json` de la librería tiene `"main"`, `"module"` y `"types"` correctos

### Problema: Cambios no se reflejan

**Solución:**
1. Reconstruye la librería: `npm run build` en la librería
2. Reinicia el servidor de desarrollo
3. Si usas `workspace:*`, los cambios deberían reflejarse automáticamente

### Problema: Errores de tipos TypeScript

**Solución:**
1. Verifica que `dist/index.d.ts` existe después de `npm run build`
2. Reinicia el servidor de TypeScript en tu IDE
3. Verifica que `tsconfig.json` incluye la librería en `paths` si es necesario

## Próximos Pasos

1. **Agregar la librería a tu monorepo** usando una de las opciones arriba
2. **Crear tests de integración** en tu aplicación
3. **Implementar los servicios** que usen la librería
4. **Validar con datos reales** en ambiente de pruebas del SRI

