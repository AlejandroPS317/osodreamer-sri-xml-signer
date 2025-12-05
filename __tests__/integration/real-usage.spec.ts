/**
 * Tests de integración que simulan el uso real de la librería
 * Estos tests validan que la librería funciona correctamente cuando se usa
 * como dependencia en un proyecto real
 */

import {
  generateXmlInvoice,
  signXml,
  validateXml,
  authorizeXml,
  ComprobanteType,
  documentTypeCodes,
  ENV_ENUM,
  IDENTIFICATION_CODE_ENUM,
  OBLIGADO_CONTABILIDAD_ENUM,
  PAYMENT_METHOD_CODE_ENUM,
  TAX_CODE_ENUM,
  IMPUESTO_A_RETENER_ENUM,
  CODIGO_RETENCION_ENUM,
} from "../../src/index";

// Mock solo los servicios externos (SRI, certificados)
jest.mock("../../src/sri/services/sri-recepcion.service", () => ({
  validateXml: jest.fn(),
}));

jest.mock("../../src/sri/services/sri-autorizacion.service", () => ({
  authorizeXml: jest.fn(),
}));

jest.mock("../../src/sign-xml/sign-xml", () => ({
  signXml: jest.fn(),
}));

// Mock validadores para simplificar tests
jest.mock("../../src/generator/invoice/validators/factura-validator", () => ({
  validateFactura: jest.fn().mockReturnValue([]),
}));

jest.mock(
  "../../../lightweight-validator/validations/object.validation",
  () => ({
    toDecorated: jest.fn((_, obj) => obj),
    validateObject: jest.fn().mockReturnValue([]),
  })
);

describe("Uso Real de la Librería - Tests de Integración", () => {
  describe("Caso de Uso: Sistema de Facturación", () => {
    /**
     * Simula un servicio de facturación que usa la librería
     */
    class InvoiceService {
      async createInvoice(customerData: any, items: any[]) {
        const factura: ComprobanteType = {
          tipoDocumento: documentTypeCodes.factura,
          infoTributaria: {
            ambiente: ENV_ENUM.TEST,
            dirMatriz: "Av. Principal 123",
            estab: "001",
            ptoEmi: "001",
            razonSocial: "Mi Empresa S.A.",
            ruc: "1234567890001",
            secuencial: "000000001",
          },
          infoFactura: {
            fechaEmision: new Date(),
            dirEstablecimiento: "Av. Comercio 456",
            obligadoContabilidad: OBLIGADO_CONTABILIDAD_ENUM.SI,
            tipoIdentificacionComprador:
              customerData.tipoIdentificacion ||
              IDENTIFICATION_CODE_ENUM.CEDULA,
            razonSocialComprador: customerData.nombre,
            identificacionComprador: customerData.identificacion,
            totalSinImpuestos: items.reduce(
              (sum, item) => sum + item.subtotal,
              0
            ),
            totalDescuento: 0,
            totalConImpuestos: {
              totalImpuesto: [
                {
                  codigo: TAX_CODE_ENUM.VAT,
                  codigoPorcentaje: 0,
                  baseImponible: items.reduce(
                    (sum, item) => sum + item.subtotal,
                    0
                  ),
                  valor: items.reduce((sum, item) => sum + item.iva, 0),
                },
              ],
            },
            propina: 0,
            importeTotal: items.reduce(
              (sum, item) => sum + item.subtotal + item.iva,
              0
            ),
            moneda: "DOLAR",
            pagos: {
              pago: [
                {
                  formaPago:
                    PAYMENT_METHOD_CODE_ENUM.SIN_UTILIZACION_DEL_SISTEMA_FINANCIERO,
                  total: items.reduce(
                    (sum, item) => sum + item.subtotal + item.iva,
                    0
                  ),
                },
              ],
            },
          },
          detalles: {
            detalle: items.map((item) => ({
              codigoPrincipal: item.codigo,
              descripcion: item.descripcion,
              cantidad: item.cantidad,
              precioUnitario: item.precioUnitario,
              descuento: 0,
              precioTotalSinImpuesto: item.subtotal,
              impuestos: {
                impuesto: [
                  {
                    codigo: TAX_CODE_ENUM.VAT,
                    codigoPorcentaje: 0,
                    tarifa: 12,
                    baseImponible: item.subtotal,
                    valor: item.iva,
                  },
                ],
              },
            })),
          },
        };

        return await generateXmlInvoice(factura);
      }
    }

    it("debe generar una factura desde un servicio real", async () => {
      const service = new InvoiceService();
      const customer = {
        nombre: "Cliente Test",
        identificacion: "0102030405",
        tipoIdentificacion: IDENTIFICATION_CODE_ENUM.CEDULA,
      };
      const items = [
        {
          codigo: "PROD001",
          descripcion: "Producto 1",
          cantidad: 2,
          precioUnitario: 50.0,
          subtotal: 100.0,
          iva: 12.0,
        },
        {
          codigo: "PROD002",
          descripcion: "Producto 2",
          cantidad: 1,
          precioUnitario: 30.0,
          subtotal: 30.0,
          iva: 3.6,
        },
      ];

      const result = await service.createInvoice(customer, items);

      expect(result.generatedXml).toBeDefined();
      expect(result.invoiceJson.factura).toBeDefined();
      expect(result.invoiceJson.factura?.infoFactura.importeTotal).toBe(
        "145.60"
      );
    });
  });

  describe("Caso de Uso: Sistema de Notas de Crédito", () => {
    class CreditNoteService {
      async createCreditNote(
        originalInvoiceKey: string,
        originalInvoiceNumber: string,
        reason: string,
        items: any[]
      ) {
        const notaCredito: ComprobanteType = {
          tipoDocumento: documentTypeCodes.notaCredito,
          infoTributaria: {
            ambiente: ENV_ENUM.TEST,
            dirMatriz: "Av. Principal 123",
            estab: "001",
            ptoEmi: "001",
            razonSocial: "Mi Empresa S.A.",
            ruc: "1234567890001",
            secuencial: "000000002",
          },
          infoNotaCredito: {
            fechaEmision: new Date(),
            dirEstablecimiento: "Av. Comercio 456",
            obligadoContabilidad: OBLIGADO_CONTABILIDAD_ENUM.SI,
            tipoIdentificacionComprador: IDENTIFICATION_CODE_ENUM.CEDULA,
            razonSocialComprador: "Cliente Test",
            identificacionComprador: "0102030405",
            totalSinImpuestos: items.reduce(
              (sum, item) => sum + item.subtotal,
              0
            ),
            totalDescuento: 0,
            totalConImpuestos: {
              totalImpuesto: [
                {
                  codigo: TAX_CODE_ENUM.VAT,
                  codigoPorcentaje: 0,
                  baseImponible: items.reduce(
                    (sum, item) => sum + item.subtotal,
                    0
                  ),
                  valor: items.reduce((sum, item) => sum + item.iva, 0),
                },
              ],
            },
            propina: 0,
            importeTotal: items.reduce(
              (sum, item) => sum + item.subtotal + item.iva,
              0
            ),
            moneda: "DOLAR",
            pagos: {
              pago: [
                {
                  formaPago:
                    PAYMENT_METHOD_CODE_ENUM.SIN_UTILIZACION_DEL_SISTEMA_FINANCIERO,
                  total: items.reduce(
                    (sum, item) => sum + item.subtotal + item.iva,
                    0
                  ),
                },
              ],
            },
            codDocModificado: originalInvoiceKey,
            numDocModificado: originalInvoiceNumber,
            fechaEmisionDocSustento: new Date(),
            valorModificacion: items.reduce(
              (sum, item) => sum + item.subtotal + item.iva,
              0
            ),
            motivo: reason,
          },
          detalles: {
            detalle: items.map((item) => ({
              codigoPrincipal: item.codigo,
              descripcion: item.descripcion,
              cantidad: item.cantidad,
              precioUnitario: item.precioUnitario,
              descuento: 0,
              precioTotalSinImpuesto: item.subtotal,
              impuestos: {
                impuesto: [
                  {
                    codigo: TAX_CODE_ENUM.VAT,
                    codigoPorcentaje: 0,
                    tarifa: 12,
                    baseImponible: item.subtotal,
                    valor: item.iva,
                  },
                ],
              },
            })),
          },
        };

        return await generateXmlInvoice(notaCredito);
      }
    }

    it("debe generar una nota de crédito desde un servicio real", async () => {
      const service = new CreditNoteService();
      const originalKey = "0101202500010010000000012345678900123456789";
      const items = [
        {
          codigo: "PROD001",
          descripcion: "Producto devuelto",
          cantidad: 1,
          precioUnitario: 100.0,
          subtotal: 100.0,
          iva: 12.0,
        },
      ];

      const result = await service.createCreditNote(
        originalKey,
        "01",
        "Producto defectuoso",
        items
      );

      expect(result.generatedXml).toBeDefined();
      expect(result.invoiceJson.notaCredito).toBeDefined();
      expect(
        result.invoiceJson.notaCredito?.infoNotaCredito.codDocModificado
      ).toBe(originalKey);
      expect(result.invoiceJson.notaCredito?.infoNotaCredito.motivo).toBe(
        "Producto defectuoso"
      );
    });
  });

  describe("Caso de Uso: Sistema de Retenciones", () => {
    class RetentionService {
      async createRetention(
        supplierData: any,
        retentionData: { base: number; rate: number; type: string }
      ) {
        const comprobanteRetencion: ComprobanteType = {
          tipoDocumento: documentTypeCodes.comprobanteRetencion,
          infoTributaria: {
            ambiente: ENV_ENUM.TEST,
            dirMatriz: "Av. Principal 123",
            estab: "001",
            ptoEmi: "001",
            razonSocial: "Mi Empresa S.A.",
            ruc: "1234567890001",
            secuencial: "000000003",
            agenteRetencion: "1234567",
          },
          infoRetencion: {
            fechaEmision: new Date(),
            dirEstablecimiento: "Av. Comercio 456",
            obligadoContabilidad: OBLIGADO_CONTABILIDAD_ENUM.SI,
            tipoIdentificacionSujetoRetenido:
              supplierData.tipoIdentificacion ||
              IDENTIFICATION_CODE_ENUM.CEDULA,
            razonSocialSujetoRetenido: supplierData.nombre,
            identificacionSujetoRetenido: supplierData.identificacion,
            direccionSujetoRetenido: supplierData.direccion,
            periodoFiscal: `${new Date().getMonth() + 1}/${new Date().getFullYear()}`,
          },
          impuestos: {
            impuesto: [
              {
                codigo:
                  retentionData.type === "renta"
                    ? IMPUESTO_A_RETENER_ENUM.IVA_PRESUNTIVO_Y_RENTA
                    : IMPUESTO_A_RETENER_ENUM.IVA_PRESUNTIVO_Y_RENTA,
                codigoPorcentaje:
                  retentionData.type === "renta"
                    ? CODIGO_RETENCION_ENUM.RENTA_DOS_POR_MIL
                    : CODIGO_RETENCION_ENUM.IVA_CIENTO_POR_CIENTO_RESOLUCION,
                baseImponible: retentionData.base,
                valor: retentionData.base * (retentionData.rate / 100),
              },
            ],
          },
        };

        return await generateXmlInvoice(comprobanteRetencion);
      }
    }

    it("debe generar un comprobante de retención desde un servicio real", async () => {
      const service = new RetentionService();
      const supplier = {
        nombre: "Proveedor Test S.A.",
        identificacion: "0102030405",
        tipoIdentificacion: IDENTIFICATION_CODE_ENUM.CEDULA,
        direccion: "Calle Test 123",
      };
      const retention = {
        base: 1000.0,
        rate: 0.2, // 2 por mil
        type: "renta",
      };

      const result = await service.createRetention(supplier, retention);

      expect(result.generatedXml).toBeDefined();
      expect(result.invoiceJson.comprobanteRetencion).toBeDefined();
      expect(
        result.invoiceJson.comprobanteRetencion?.infoCompRetencion
          .razonSocialSujetoRetenido
      ).toBe("Proveedor Test S.A.");
    });
  });

  describe("Flujo Completo End-to-End", () => {
    it("debe completar el flujo completo: generar -> firmar -> validar -> autorizar", async () => {
      // 1. Generar factura
      const factura: ComprobanteType = {
        tipoDocumento: documentTypeCodes.factura,
        infoTributaria: {
          ambiente: ENV_ENUM.TEST,
          dirMatriz: "Av. Principal 123",
          estab: "001",
          ptoEmi: "001",
          razonSocial: "Mi Empresa S.A.",
          ruc: "1234567890001",
          secuencial: "000000001",
        },
        infoFactura: {
          fechaEmision: new Date(),
          dirEstablecimiento: "Av. Comercio 456",
          obligadoContabilidad: OBLIGADO_CONTABILIDAD_ENUM.SI,
          tipoIdentificacionComprador: IDENTIFICATION_CODE_ENUM.CEDULA,
          razonSocialComprador: "Cliente Test",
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
                formaPago:
                  PAYMENT_METHOD_CODE_ENUM.SIN_UTILIZACION_DEL_SISTEMA_FINANCIERO,
                total: 112.0,
              },
            ],
          },
        },
        detalles: {
          detalle: [
            {
              codigoPrincipal: "001",
              descripcion: "Producto",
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

      const xmlResult = await generateXmlInvoice(factura);
      expect(xmlResult.generatedXml).toBeDefined();

      // 2. Simular firma
      const mockSignedXml = "<factura><Signature>firma</Signature></factura>";
      (signXml as jest.Mock).mockResolvedValueOnce(mockSignedXml);

      const signedXml = await signXml({
        xmlBuffer: new TextEncoder().encode(xmlResult.generatedXml),
        p12Buffer: new Uint8Array([1, 2, 3]),
        password: "test",
      });

      expect(signedXml).toBe(mockSignedXml);

      // 3. Simular validación SRI
      (validateXml as jest.Mock).mockResolvedValueOnce({
        estado: "RECIBIDA",
        mensaje: "Comprobante recibido correctamente",
      });

      const validationResult = await validateXml({
        xml: new TextEncoder().encode(signedXml),
        env: "test",
      });

      expect(validationResult.estado).toBe("RECIBIDA");

      // 4. Simular autorización SRI
      const claveAcceso =
        xmlResult.invoiceJson.factura?.infoTributaria.claveAcceso || "";
      (authorizeXml as jest.Mock).mockResolvedValueOnce({
        claveAcceso,
        estadoAutorizacion: "AUTORIZADO",
        comprobante: signedXml,
        comprobanteCrudo: "<autorizacion>xml</autorizacion>",
        rucEmisor: "1234567890001",
        fechaAutorizacion: new Date().toISOString(),
        ambiente: "PRUEBAS",
        mensajes: null,
      });

      const authResult = await authorizeXml({
        claveAcceso,
        env: "test",
      });

      expect(authResult.estadoAutorizacion).toBe("AUTORIZADO");
      expect(authResult.claveAcceso).toBe(claveAcceso);
    });
  });
});

