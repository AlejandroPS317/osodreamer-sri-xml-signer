/**
 * Tests de integración que validan el flujo completo con datos reales
 * Estos tests validan la estructura XML generada, formato válido, y preparación para SRI
 */

import { DOMParser, Element as XMLElement } from "@xmldom/xmldom";
import { documentTypeCodes } from "../../const";
import {
  CODIGO_RETENCION_ENUM,
  ENV_ENUM,
  IDENTIFICATION_CODE_ENUM,
  IMPUESTO_A_RETENER_ENUM,
  OBLIGADO_CONTABILIDAD_ENUM,
  PAYMENT_METHOD_CODE_ENUM,
  TAX_CODE_ENUM,
} from "../../enums";
import { generateXmlInvoice } from "../../invoice/invoice.generator";
import { ComprobanteType } from "../../invoice/types";

// Solo mockeamos validadores para evitar validaciones complejas en tests
jest.mock("../../invoice/validators/factura-validator", () => ({
  validateFactura: jest.fn().mockReturnValue([]),
}));

jest.mock(
  "../../../lightweight-validator/validations/object.validation",
  () => ({
    toDecorated: jest.fn((_, obj) => obj),
    validateObject: jest.fn().mockReturnValue([]),
  })
);

describe("Tests de Integración - Validación Real de XML Generado", () => {
  /**
   * Helper para validar que un XML es válido y parseable
   */
  function validateXmlStructure(xml: string): {
    isValid: boolean;
    rootElement: string | null;
    errors: string[];
  } {
    const errors: string[] = [];
    let rootElement: string | null = null;

    try {
      const parser = new DOMParser({
        errorHandler: (level, msg) => {
          if (level === "error" || level === "fatalError") {
            errors.push(msg);
          }
        },
      });

      const doc = parser.parseFromString(xml, "text/xml");
      rootElement = doc.documentElement?.nodeName || null;

      // Verificar si hay errores de parsing
      const parserErrors = doc.getElementsByTagName("parsererror");
      if (parserErrors.length > 0) {
        errors.push("XML parsing errors detected");
      }
    } catch (error: any) {
      errors.push(`Failed to parse XML: ${error.message}`);
    }

    return {
      isValid: errors.length === 0,
      rootElement,
      errors,
    };
  }

  /**
   * Helper para extraer elementos del XML
   */
  function extractXmlElements(xml: string, elementName: string): XMLElement[] {
    const parser = new DOMParser();
    const doc = parser.parseFromString(xml, "text/xml");
    const elements = doc.getElementsByTagName(elementName);
    return Array.from(elements) as XMLElement[];
  }

  /**
   * Helper para obtener el valor de un elemento
   */
  function getElementValue(xml: string, elementName: string): string | null {
    const elements = extractXmlElements(xml, elementName);
    return elements.length > 0 ? elements[0].textContent : null;
  }

  describe("Nota de Crédito - Validación Real", () => {
    const notaCredito: ComprobanteType = {
      tipoDocumento: documentTypeCodes.notaCredito,
      infoTributaria: {
        ambiente: ENV_ENUM.TEST,
        dirMatriz: "Av. Siempre Viva 123",
        estab: "001",
        ptoEmi: "001",
        razonSocial: "Mi Empresa S.A.",
        nombreComercial: "Mi Comercio",
        ruc: "1234567890001",
        secuencial: "000000124",
      },
      infoNotaCredito: {
        fechaEmision: new Date("2025-07-01"),
        dirEstablecimiento: "Av. Comercio 456",
        obligadoContabilidad: OBLIGADO_CONTABILIDAD_ENUM.NO,
        tipoIdentificacionComprador: IDENTIFICATION_CODE_ENUM.CEDULA,
        razonSocialComprador: "Cliente Prueba",
        identificacionComprador: "0102030405",
        direccionComprador: "Calle Falsa 789",
        totalSinImpuestos: 100,
        totalDescuento: 0,
        totalConImpuestos: {
          totalImpuesto: [
            {
              codigo: TAX_CODE_ENUM.VAT,
              codigoPorcentaje: 0,
              baseImponible: 100,
              valor: 12,
            },
          ],
        },
        propina: 0,
        importeTotal: 112,
        moneda: "DOLAR",
        pagos: {
          pago: [
            {
              formaPago:
                PAYMENT_METHOD_CODE_ENUM.SIN_UTILIZACION_DEL_SISTEMA_FINANCIERO,
              total: 112,
            },
          ],
        },
        codDocModificado: "0101202500010010000000012345678900123456789",
        numDocModificado: "01",
        fechaEmisionDocSustento: new Date("2025-06-15"),
        valorModificacion: 12,
        motivo: "Devolución de productos defectuosos",
      },
      detalles: {
        detalle: [
          {
            codigoPrincipal: "001",
            codigoAuxiliar: "001-1",
            descripcion: "Producto devuelto",
            cantidad: 1,
            precioUnitario: 100,
            descuento: 0,
            precioTotalSinImpuesto: 100,
            impuestos: {
              impuesto: [
                {
                  codigo: TAX_CODE_ENUM.VAT,
                  codigoPorcentaje: 0,
                  tarifa: 12,
                  baseImponible: 100,
                  valor: 12,
                },
              ],
            },
          },
        ],
      },
    };

    it("debe generar XML válido y parseable para nota de crédito", async () => {
      const result = await generateXmlInvoice(notaCredito);
      const validation = validateXmlStructure(result.generatedXml);

      expect(validation.isValid).toBe(true);
      expect(validation.errors).toHaveLength(0);
      expect(validation.rootElement).toBe("notaCredito");
    });

    it("debe contener todos los elementos requeridos para nota de crédito", async () => {
      const result = await generateXmlInvoice(notaCredito);
      const xml = result.generatedXml;

      // Validar elementos principales
      expect(xml).toContain("<notaCredito");
      expect(xml).toContain("<infoTributaria>");
      expect(xml).toContain("<infoNotaCredito>");
      expect(xml).toContain("<detalles>");

      // Validar campos específicos de nota de crédito
      expect(getElementValue(xml, "codDoc")).toBe("04");
      expect(getElementValue(xml, "codDocModificado")).toBe(
        "0101202500010010000000012345678900123456789"
      );
      expect(getElementValue(xml, "numDocModificado")).toBe("01");
      expect(getElementValue(xml, "motivo")).toBe(
        "Devolución de productos defectuosos"
      );
      expect(getElementValue(xml, "valorModificacion")).toBe("12.00");
    });

    it("debe tener estructura correcta de infoTributaria", async () => {
      const result = await generateXmlInvoice(notaCredito);
      const xml = result.generatedXml;

      expect(getElementValue(xml, "ruc")).toBe("1234567890001");
      expect(getElementValue(xml, "razonSocial")).toBe("Mi Empresa S.A.");
      expect(getElementValue(xml, "estab")).toBe("001");
      expect(getElementValue(xml, "ptoEmi")).toBe("001");
      expect(getElementValue(xml, "secuencial")).toBe("000000124");
      expect(getElementValue(xml, "ambiente")).toBe("1");
      expect(getElementValue(xml, "tipoEmision")).toBe("1");
    });

    it("debe tener claveAcceso generada correctamente", async () => {
      const result = await generateXmlInvoice(notaCredito);
      const claveAcceso = getElementValue(result.generatedXml, "claveAcceso");

      expect(claveAcceso).toBeTruthy();
      expect(claveAcceso?.length).toBe(49); // La clave de acceso siempre tiene 49 caracteres
      // El código de documento está en las posiciones 10-11 (formato DDMMYYYY + 2 dígitos del código)
      // Formato: DDMMYYYY + codDoc (2) + ruc (13) + ...
      expect(claveAcceso?.substring(8, 10)).toBe("04"); // Código de nota de crédito (después de fecha DDMMYYYY)
    });

    it("debe tener detalles con estructura correcta", async () => {
      const result = await generateXmlInvoice(notaCredito);
      const xml = result.generatedXml;

      const detalles = extractXmlElements(xml, "detalle");
      expect(detalles.length).toBe(1);

      const detalle = detalles[0];
      expect(
        detalle.getElementsByTagName("codigoPrincipal")[0].textContent
      ).toBe("001");
      expect(detalle.getElementsByTagName("descripcion")[0].textContent).toBe(
        "Producto devuelto"
      );
      expect(detalle.getElementsByTagName("cantidad")[0].textContent).toBe(
        "1.000000"
      );
    });
  });

  describe("Comprobante de Retención - Validación Real", () => {
    const comprobanteRetencion: ComprobanteType = {
      tipoDocumento: documentTypeCodes.comprobanteRetencion,
      infoTributaria: {
        ambiente: ENV_ENUM.TEST,
        dirMatriz: "Av. Siempre Viva 123",
        estab: "001",
        ptoEmi: "001",
        razonSocial: "Mi Empresa S.A.",
        nombreComercial: "Mi Comercio",
        ruc: "1234567890001",
        secuencial: "000000125",
        agenteRetencion: "1234567",
      },
      infoRetencion: {
        fechaEmision: new Date("2025-07-01"),
        dirEstablecimiento: "Av. Comercio 456",
        obligadoContabilidad: OBLIGADO_CONTABILIDAD_ENUM.NO,
        tipoIdentificacionSujetoRetenido: IDENTIFICATION_CODE_ENUM.CEDULA,
        razonSocialSujetoRetenido: "Cliente Retenido S.A.",
        identificacionSujetoRetenido: "0102030405",
        direccionSujetoRetenido: "Calle Falsa 789",
        periodoFiscal: "07/2025",
      },
      impuestos: {
        impuesto: [
          {
            codigo: IMPUESTO_A_RETENER_ENUM.IVA_PRESUNTIVO_Y_RENTA,
            codigoPorcentaje: CODIGO_RETENCION_ENUM.RENTA_DOS_POR_MIL,
            baseImponible: 1000,
            valor: 2,
          },
        ],
      },
    };

    it("debe generar XML válido y parseable para comprobante de retención", async () => {
      const result = await generateXmlInvoice(comprobanteRetencion);
      const validation = validateXmlStructure(result.generatedXml);

      expect(validation.isValid).toBe(true);
      expect(validation.errors).toHaveLength(0);
      expect(validation.rootElement).toBe("comprobanteRetencion");
    });

    it("debe contener todos los elementos requeridos para comprobante de retención", async () => {
      const result = await generateXmlInvoice(comprobanteRetencion);
      const xml = result.generatedXml;

      // Validar elementos principales
      expect(xml).toContain("<comprobanteRetencion");
      expect(xml).toContain("<infoTributaria>");
      expect(xml).toContain("<infoCompRetencion>");
      expect(xml).toContain("<impuestos>");

      // Validar código de documento
      expect(getElementValue(xml, "codDoc")).toBe("07");
    });

    it("debe tener estructura correcta de infoCompRetencion", async () => {
      const result = await generateXmlInvoice(comprobanteRetencion);
      const xml = result.generatedXml;

      expect(getElementValue(xml, "razonSocialSujetoRetenido")).toBe(
        "Cliente Retenido S.A."
      );
      expect(getElementValue(xml, "identificacionSujetoRetenido")).toBe(
        "0102030405"
      );
      expect(getElementValue(xml, "periodoFiscal")).toBe("07/2025");
      expect(getElementValue(xml, "tipoIdentificacionSujetoRetenido")).toBe(
        "05"
      );
    });

    it("debe tener impuestos con estructura correcta", async () => {
      const result = await generateXmlInvoice(comprobanteRetencion);
      const xml = result.generatedXml;

      const impuestos = extractXmlElements(xml, "impuesto");
      expect(impuestos.length).toBe(1);

      const impuesto = impuestos[0];
      expect(impuesto.getElementsByTagName("codigo")[0].textContent).toBe("4");
      expect(
        impuesto.getElementsByTagName("codigoPorcentaje")[0].textContent
      ).toBe("327");
      expect(
        impuesto.getElementsByTagName("baseImponible")[0].textContent
      ).toBe("1000.00");
      expect(impuesto.getElementsByTagName("valor")[0].textContent).toBe(
        "2.00"
      );
    });

    it("debe tener claveAcceso generada correctamente", async () => {
      const result = await generateXmlInvoice(comprobanteRetencion);
      const claveAcceso = getElementValue(result.generatedXml, "claveAcceso");

      expect(claveAcceso).toBeTruthy();
      expect(claveAcceso?.length).toBe(49);
      // El código de documento está en las posiciones 8-9 (después de fecha DDMMYYYY)
      expect(claveAcceso?.substring(8, 10)).toBe("07"); // Código de comprobante de retención
    });

    it("debe incluir agenteRetencion cuando está presente", async () => {
      const result = await generateXmlInvoice(comprobanteRetencion);
      const agenteRetencion = getElementValue(
        result.generatedXml,
        "agenteRetencion"
      );

      expect(agenteRetencion).toBe("1234567");
    });
  });

  describe("Validación de Formato para SRI", () => {
    it("debe generar XML con formato válido para envío al SRI (nota de crédito)", async () => {
      const notaCredito: ComprobanteType = {
        tipoDocumento: documentTypeCodes.notaCredito,
        infoTributaria: {
          ambiente: ENV_ENUM.TEST,
          dirMatriz: "Av. Test 123",
          estab: "001",
          ptoEmi: "001",
          razonSocial: "Test S.A.",
          ruc: "1234567890001",
          secuencial: "000000001",
        },
        infoNotaCredito: {
          fechaEmision: new Date("2025-07-01"),
          dirEstablecimiento: "Test",
          tipoIdentificacionComprador: IDENTIFICATION_CODE_ENUM.CEDULA,
          razonSocialComprador: "Cliente",
          identificacionComprador: "0102030405",
          totalSinImpuestos: 100,
          totalDescuento: 0,
          totalConImpuestos: { totalImpuesto: [] },
          propina: 0,
          importeTotal: 100,
          moneda: "DOLAR",
          pagos: { pago: [] },
          codDocModificado: "0101202500010010000000012345678900123456789",
          numDocModificado: "01",
          fechaEmisionDocSustento: new Date("2025-06-15"),
          valorModificacion: 0,
          motivo: "Test",
        },
        detalles: { detalle: [] },
      };

      const result = await generateXmlInvoice(notaCredito);
      const xml = result.generatedXml;

      // Validar que el XML puede ser convertido a buffer para envío
      const xmlBuffer = new TextEncoder().encode(xml);
      expect(xmlBuffer.length).toBeGreaterThan(0);

      // Validar que contiene declaración XML
      expect(xml).toMatch(/^<\?xml version=/);

      // Validar que no tiene caracteres inválidos
      expect(xml).not.toContain("\x00");
      expect(xml).not.toContain("\x08");
    });

    it("debe generar XML con formato válido para envío al SRI (comprobante de retención)", async () => {
      const comprobanteRetencion: ComprobanteType = {
        tipoDocumento: documentTypeCodes.comprobanteRetencion,
        infoTributaria: {
          ambiente: ENV_ENUM.TEST,
          dirMatriz: "Av. Test 123",
          estab: "001",
          ptoEmi: "001",
          razonSocial: "Test S.A.",
          ruc: "1234567890001",
          secuencial: "000000001",
        },
        infoRetencion: {
          fechaEmision: new Date("2025-07-01"),
          tipoIdentificacionSujetoRetenido: IDENTIFICATION_CODE_ENUM.CEDULA,
          razonSocialSujetoRetenido: "Cliente",
          identificacionSujetoRetenido: "0102030405",
          periodoFiscal: "07/2025",
        },
        impuestos: {
          impuesto: [
            {
              codigo: IMPUESTO_A_RETENER_ENUM.IVA_PRESUNTIVO_Y_RENTA,
              codigoPorcentaje: CODIGO_RETENCION_ENUM.RENTA_DOS_POR_MIL,
              baseImponible: 1000,
              valor: 2,
            },
          ],
        },
      };

      const result = await generateXmlInvoice(comprobanteRetencion);
      const xml = result.generatedXml;

      // Validar que el XML puede ser convertido a buffer para envío
      const xmlBuffer = new TextEncoder().encode(xml);
      expect(xmlBuffer.length).toBeGreaterThan(0);

      // Validar que contiene declaración XML
      expect(xml).toMatch(/^<\?xml version=/);

      // Validar estructura básica
      const validation = validateXmlStructure(xml);
      expect(validation.isValid).toBe(true);
    });
  });

  describe("Validación de Datos Numéricos y Formato", () => {
    it("debe formatear correctamente los valores numéricos en nota de crédito", async () => {
      const notaCredito: ComprobanteType = {
        tipoDocumento: documentTypeCodes.notaCredito,
        infoTributaria: {
          ambiente: ENV_ENUM.TEST,
          dirMatriz: "Test",
          estab: "001",
          ptoEmi: "001",
          razonSocial: "Test",
          ruc: "1234567890001",
          secuencial: "000000001",
        },
        infoNotaCredito: {
          fechaEmision: new Date("2025-07-01"),
          dirEstablecimiento: "Test",
          tipoIdentificacionComprador: IDENTIFICATION_CODE_ENUM.CEDULA,
          razonSocialComprador: "Cliente",
          identificacionComprador: "0102030405",
          totalSinImpuestos: 123.456,
          totalDescuento: 5.789,
          totalConImpuestos: {
            totalImpuesto: [
              {
                codigo: TAX_CODE_ENUM.VAT,
                codigoPorcentaje: 0,
                baseImponible: 100.123,
                valor: 12.456,
              },
            ],
          },
          propina: 1.234,
          importeTotal: 130.9,
          moneda: "DOLAR",
          pagos: { pago: [] },
          codDocModificado: "0101202500010010000000012345678900123456789",
          numDocModificado: "01",
          fechaEmisionDocSustento: new Date("2025-06-15"),
          valorModificacion: 10.567,
          motivo: "Test",
        },
        detalles: { detalle: [] },
      };

      const result = await generateXmlInvoice(notaCredito);
      const xml = result.generatedXml;

      // Validar formato de decimales (2 decimales)
      expect(getElementValue(xml, "totalSinImpuestos")).toMatch(/^\d+\.\d{2}$/);
      expect(getElementValue(xml, "importeTotal")).toMatch(/^\d+\.\d{2}$/);
      expect(getElementValue(xml, "valorModificacion")).toMatch(/^\d+\.\d{2}$/);
    });
  });
});
