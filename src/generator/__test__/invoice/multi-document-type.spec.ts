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
import { InvoiceXmlFactory } from "../../invoice/factory";
import { ComprobanteType } from "../../invoice/types";

describe("InvoiceXmlFactory - Múltiples Tipos de Documentos", () => {
  let factory: InvoiceXmlFactory;

  beforeEach(() => {
    factory = new InvoiceXmlFactory();
  });

  describe("Factura", () => {
    const factura: ComprobanteType = {
      tipoDocumento: documentTypeCodes.factura,
      infoTributaria: {
        ambiente: ENV_ENUM.TEST,
        dirMatriz: "Av. Siempre Viva 123",
        estab: "001",
        ptoEmi: "001",
        razonSocial: "Mi Empresa S.A.",
        nombreComercial: "Mi Comercio",
        ruc: "1234567890001",
        secuencial: "000000123",
      },
      infoFactura: {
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
      },
      detalles: {
        detalle: [
          {
            codigoPrincipal: "001",
            codigoAuxiliar: "001-1",
            descripcion: "Producto de prueba",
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

    it("debe generar una factura correctamente", () => {
      const result = factory.create(factura);

      expect(result).toHaveProperty("factura");
      expect(result.factura).toBeDefined();
      expect(result.factura?.infoTributaria.codDoc).toBe("01");
      expect(result.factura?.infoFactura).toBeDefined();
      expect(result.factura?.detalles).toBeDefined();
    });
  });

  describe("Nota de Crédito", () => {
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

    it("debe generar una nota de crédito correctamente", () => {
      const result = factory.create(notaCredito);

      expect(result).toHaveProperty("notaCredito");
      expect(result.notaCredito).toBeDefined();
      expect(result.notaCredito?.infoTributaria.codDoc).toBe("04");
      expect(result.notaCredito?.infoNotaCredito).toBeDefined();
      expect(result.notaCredito?.infoNotaCredito.motivo).toBe(
        "Devolución de productos defectuosos"
      );
      expect(result.notaCredito?.infoNotaCredito.codDocModificado).toBe(
        "0101202500010010000000012345678900123456789"
      );
      expect(result.notaCredito?.detalles).toBeDefined();
    });
  });

  describe("Comprobante de Retención", () => {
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

    it("debe generar un comprobante de retención correctamente", () => {
      const result = factory.create(comprobanteRetencion);

      expect(result).toHaveProperty("comprobanteRetencion");
      expect(result.comprobanteRetencion).toBeDefined();
      expect(result.comprobanteRetencion?.infoTributaria.codDoc).toBe("07");
      expect(result.comprobanteRetencion?.infoCompRetencion).toBeDefined();
      expect(
        result.comprobanteRetencion?.infoCompRetencion.razonSocialSujetoRetenido
      ).toBe("Cliente Retenido S.A.");
      expect(result.comprobanteRetencion?.infoCompRetencion.periodoFiscal).toBe(
        "07/2025"
      );
      expect(result.comprobanteRetencion?.impuestos).toBeDefined();
      expect(result.comprobanteRetencion?.impuestos.impuesto.length).toBe(1);
    });
  });

  describe("Detección automática de tipo", () => {
    it("debe detectar factura automáticamente", () => {
      const factura: ComprobanteType = {
        infoTributaria: {
          ambiente: ENV_ENUM.TEST,
          dirMatriz: "Av. Siempre Viva 123",
          estab: "001",
          ptoEmi: "001",
          razonSocial: "Mi Empresa S.A.",
          ruc: "1234567890001",
          secuencial: "000000123",
        },
        infoFactura: {
          fechaEmision: new Date("2025-07-01"),
          dirEstablecimiento: "Sucursal",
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
        },
        detalles: { detalle: [] },
      };

      const result = factory.create(factura);
      expect(result.factura).toBeDefined();
    });

    it("debe detectar comprobante de retención automáticamente", () => {
      const retencion: ComprobanteType = {
        infoTributaria: {
          ambiente: ENV_ENUM.TEST,
          dirMatriz: "Av. Siempre Viva 123",
          estab: "001",
          ptoEmi: "001",
          razonSocial: "Mi Empresa S.A.",
          ruc: "1234567890001",
          secuencial: "000000125",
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

      const result = factory.create(retencion);
      expect(result.comprobanteRetencion).toBeDefined();
    });
  });
});
