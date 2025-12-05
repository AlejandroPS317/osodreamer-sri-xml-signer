/**
 * Ejemplo de uso real de la librería para generar, firmar, validar y autorizar
 * diferentes tipos de comprobantes electrónicos
 */

import {
  generateXmlInvoice,
  signXml,
  validateXml,
  authorizeXml,
  ComprobanteType,
  ENV_ENUM,
  IDENTIFICATION_CODE_ENUM,
  OBLIGADO_CONTABILIDAD_ENUM,
  PAYMENT_METHOD_CODE_ENUM,
  TAX_CODE_ENUM,
  documentTypeCodes,
  IMPUESTO_A_RETENER_ENUM,
  CODIGO_RETENCION_ENUM,
} from "../src/index";
import * as fs from "fs";
import * as path from "path";

/**
 * Ejemplo 1: Generar y firmar una Factura
 */
export async function ejemploFactura() {
  const factura: ComprobanteType = {
    tipoDocumento: documentTypeCodes.factura,
    infoTributaria: {
      ambiente: ENV_ENUM.TEST,
      dirMatriz: "Av. Principal 123",
      estab: "001",
      ptoEmi: "001",
      razonSocial: "Mi Empresa S.A.",
      nombreComercial: "Mi Comercio",
      ruc: "1234567890001",
      secuencial: "000000001",
    },
    infoFactura: {
      fechaEmision: new Date(),
      dirEstablecimiento: "Av. Comercio 456",
      obligadoContabilidad: OBLIGADO_CONTABILIDAD_ENUM.SI,
      tipoIdentificacionComprador: IDENTIFICATION_CODE_ENUM.CEDULA,
      razonSocialComprador: "Cliente Ejemplo",
      identificacionComprador: "0102030405",
      direccionComprador: "Calle Ejemplo 789",
      totalSinImpuestos: 100.0,
      totalDescuento: 0,
      totalConImpuestos: {
        totalImpuesto: [
          {
            codigo: TAX_CODE_ENUM.VAT,
            codigoPorcentaje: 0,
            baseImponible: 100.0,
            valor: 12.0,
          },
        ],
      },
      propina: 0,
      importeTotal: 112.0,
      moneda: "DOLAR",
      pagos: {
        pago: [
          {
            formaPago: PAYMENT_METHOD_CODE_ENUM.SIN_UTILIZACION_DEL_SISTEMA_FINANCIERO,
            total: 112.0,
          },
        ],
      },
    },
    detalles: {
      detalle: [
        {
          codigoPrincipal: "001",
          descripcion: "Producto de ejemplo",
          cantidad: 1,
          precioUnitario: 100.0,
          descuento: 0,
          precioTotalSinImpuesto: 100.0,
          impuestos: {
            impuesto: [
              {
                codigo: TAX_CODE_ENUM.VAT,
                codigoPorcentaje: 0,
                tarifa: 12,
                baseImponible: 100.0,
                valor: 12.0,
              },
            ],
          },
        },
      ],
    },
  };

  // 1. Generar XML
  const resultado = await generateXmlInvoice(factura);
  console.log("XML generado:", resultado.generatedXml);

  // 2. Firmar XML (requiere certificado P12)
  // const p12Buffer = fs.readFileSync("path/to/certificate.p12");
  // const signedXml = await signXml({
  //   xmlBuffer: new TextEncoder().encode(resultado.generatedXml),
  //   p12Buffer: p12Buffer,
  //   password: "password",
  // });

  // 3. Validar con SRI
  // const validationResult = await validateXml({
  //   xml: new TextEncoder().encode(signedXml),
  //   env: "test",
  // });

  // 4. Autorizar con SRI
  // const authResult = await authorizeXml({
  //   claveAcceso: resultado.invoiceJson.factura?.infoTributaria.claveAcceso || "",
  //   env: "test",
  // });

  return resultado;
}

/**
 * Ejemplo 2: Generar y firmar una Nota de Crédito
 */
export async function ejemploNotaCredito() {
  const notaCredito: ComprobanteType = {
    tipoDocumento: documentTypeCodes.notaCredito,
    infoTributaria: {
      ambiente: ENV_ENUM.TEST,
      dirMatriz: "Av. Principal 123",
      estab: "001",
      ptoEmi: "001",
      razonSocial: "Mi Empresa S.A.",
      ruc: "1234567890001",
      secuencial: "000000001",
    },
    infoNotaCredito: {
      fechaEmision: new Date(),
      dirEstablecimiento: "Av. Comercio 456",
      obligadoContabilidad: OBLIGADO_CONTABILIDAD_ENUM.SI,
      tipoIdentificacionComprador: IDENTIFICATION_CODE_ENUM.CEDULA,
      razonSocialComprador: "Cliente Ejemplo",
      identificacionComprador: "0102030405",
      totalSinImpuestos: 100.0,
      totalDescuento: 0,
      totalConImpuestos: {
        totalImpuesto: [
          {
            codigo: TAX_CODE_ENUM.VAT,
            codigoPorcentaje: 0,
            baseImponible: 100.0,
            valor: 12.0,
          },
        ],
      },
      propina: 0,
      importeTotal: 112.0,
      moneda: "DOLAR",
      pagos: {
        pago: [
          {
            formaPago: PAYMENT_METHOD_CODE_ENUM.SIN_UTILIZACION_DEL_SISTEMA_FINANCIERO,
            total: 112.0,
          },
        ],
      },
      codDocModificado: "0101202500010010000000012345678900123456789",
      numDocModificado: "01",
      fechaEmisionDocSustento: new Date(),
      valorModificacion: 12.0,
      motivo: "Devolución de productos",
    },
    detalles: {
      detalle: [
        {
          codigoPrincipal: "001",
          descripcion: "Producto devuelto",
          cantidad: 1,
          precioUnitario: 100.0,
          descuento: 0,
          precioTotalSinImpuesto: 100.0,
          impuestos: {
            impuesto: [
              {
                codigo: TAX_CODE_ENUM.VAT,
                codigoPorcentaje: 0,
                tarifa: 12,
                baseImponible: 100.0,
                valor: 12.0,
              },
            ],
          },
        },
      ],
    },
  };

  const resultado = await generateXmlInvoice(notaCredito);
  console.log("Nota de Crédito XML generado:", resultado.generatedXml);
  return resultado;
}

/**
 * Ejemplo 3: Generar y firmar un Comprobante de Retención
 */
export async function ejemploComprobanteRetencion() {
  const comprobanteRetencion: ComprobanteType = {
    tipoDocumento: documentTypeCodes.comprobanteRetencion,
    infoTributaria: {
      ambiente: ENV_ENUM.TEST,
      dirMatriz: "Av. Principal 123",
      estab: "001",
      ptoEmi: "001",
      razonSocial: "Mi Empresa S.A.",
      ruc: "1234567890001",
      secuencial: "000000001",
      agenteRetencion: "1234567",
    },
    infoRetencion: {
      fechaEmision: new Date(),
      dirEstablecimiento: "Av. Comercio 456",
      obligadoContabilidad: OBLIGADO_CONTABILIDAD_ENUM.SI,
      tipoIdentificacionSujetoRetenido: IDENTIFICATION_CODE_ENUM.CEDULA,
      razonSocialSujetoRetenido: "Cliente Retenido S.A.",
      identificacionSujetoRetenido: "0102030405",
      direccionSujetoRetenido: "Calle Ejemplo 789",
      periodoFiscal: "01/2025",
    },
    impuestos: {
      impuesto: [
        {
          codigo: IMPUESTO_A_RETENER_ENUM.IVA_PRESUNTIVO_Y_RENTA,
          codigoPorcentaje: CODIGO_RETENCION_ENUM.RENTA_DOS_POR_MIL,
          baseImponible: 1000.0,
          valor: 2.0,
        },
      ],
    },
  };

  const resultado = await generateXmlInvoice(comprobanteRetencion);
  console.log("Comprobante de Retención XML generado:", resultado.generatedXml);
  return resultado;
}

/**
 * Ejemplo completo: Flujo end-to-end para una factura
 */
export async function ejemploFlujoCompleto() {
  try {
    // 1. Generar XML
    const resultado = await ejemploFactura();

    // 2. Guardar XML sin firmar (opcional, para debugging)
    fs.writeFileSync(
      path.join(__dirname, "../output/factura-sin-firmar.xml"),
      resultado.generatedXml
    );

    // 3. Firmar XML
    // NOTA: Necesitas un certificado P12 válido
    const p12Path = process.env.P12_CERTIFICATE_PATH || "certificate.p12";
    const p12Password = process.env.P12_PASSWORD || "password";

    if (fs.existsSync(p12Path)) {
      const p12Buffer = fs.readFileSync(p12Path);
      const signedXml = await signXml({
        xmlBuffer: new TextEncoder().encode(resultado.generatedXml),
        p12Buffer: p12Buffer,
        password: p12Password,
      });

      // 4. Guardar XML firmado
      fs.writeFileSync(
        path.join(__dirname, "../output/factura-firmada.xml"),
        signedXml
      );

      // 5. Validar con SRI
      const validationResult = await validateXml({
        xml: new TextEncoder().encode(signedXml),
        env: "test",
      });

      console.log("Validación SRI:", validationResult);

      // 6. Autorizar con SRI
      const claveAcceso =
        resultado.invoiceJson.factura?.infoTributaria.claveAcceso || "";
      const authResult = await authorizeXml({
        claveAcceso,
        env: "test",
      });

      console.log("Autorización SRI:", authResult);

      return {
        xmlGenerado: resultado.generatedXml,
        xmlFirmado: signedXml,
        validacion: validationResult,
        autorizacion: authResult,
      };
    } else {
      console.warn(
        "Certificado P12 no encontrado. Solo se generó el XML sin firmar."
      );
      return {
        xmlGenerado: resultado.generatedXml,
        xmlFirmado: null,
        validacion: null,
        autorizacion: null,
      };
    }
  } catch (error) {
    console.error("Error en el flujo completo:", error);
    throw error;
  }
}

// Ejecutar ejemplos si se ejecuta directamente
if (require.main === module) {
  ejemploFactura()
    .then(() => ejemploNotaCredito())
    .then(() => ejemploComprobanteRetencion())
    .then(() => console.log("Todos los ejemplos ejecutados correctamente"))
    .catch((error) => {
      console.error("Error ejecutando ejemplos:", error);
      process.exit(1);
    });
}

