import { IDENTIFICATION_CODE_ENUM } from "../../enums";
import { ValidationException } from "../../exceptions";
import { generateXmlInvoice } from "../../invoice/invoice.generator";

// Mocks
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

jest.mock("../../invoice/factory", () => ({
  InvoiceXmlFactory: jest.fn().mockImplementation(() => ({
    create: jest.fn().mockReturnValue({
      factura: {
        infoTributaria: {
          razonSocial: "Empresa de Prueba",
        },
        infoFactura: {
          fechaEmision: "01/07/2025",
        },
      },
    }),
  })),
}));

jest.mock("./../../invoice/utils", () => ({
  removeNullFields: jest.fn((obj) => obj), // simula limpieza
}));

describe("generateXmlInvoice", () => {
  const baseInvoice: any = {
    infoTributaria: {
      ambiente: 1,
      dirMatriz: "Matriz",
      estab: "001",
      ptoEmi: "001",
      razonSocial: "Empresa de Prueba",
      nombreComercial: "Comercial",
      ruc: "1234567890001",
      secuencial: "000000123",
      codDoc: "05",
      tipoEmision: 1,
    },
    infoFactura: {
      fechaEmision: new Date("2025-07-01"),
      dirEstablecimiento: "Sucursal",
      tipoIdentificacionComprador: IDENTIFICATION_CODE_ENUM.CEDULA,
      razonSocialComprador: "Cliente Prueba",
      identificacionComprador: "0999999999",
      totalSinImpuestos: 100,
      totalConImpuestos: { totalImpuesto: [] },
      importeTotal: 112,
      moneda: "DOLAR",
    },
    detalles: { detalle: [] },
  };

  it("debe generar un XML correctamente si no hay errores", async () => {
    const result = await generateXmlInvoice(baseInvoice as any);
    console.log("result :", result);

    expect(result).toHaveProperty("generatedXml");
    expect(result).toHaveProperty("invoiceJson");
    expect(typeof result.generatedXml).toBe("string");
    expect(result.invoiceJson).toHaveProperty("factura");
    expect(result.invoiceJson.factura.infoTributaria.razonSocial).toBe(
      "Empresa de Prueba"
    );
  });

  it("debe lanzar ValidationException si hay errores de validación", async () => {
    const {
      validateObject,
    } = require("../../../lightweight-validator/validations/object.validation");
    validateObject.mockReturnValueOnce(["campo requerido"]);

    await expect(generateXmlInvoice(baseInvoice)).rejects.toThrow(
      ValidationException
    );
  });

  describe("Nota de Crédito", () => {
    const baseNotaCredito: any = {
      tipoDocumento: 4,
      infoTributaria: {
        ambiente: 1,
        dirMatriz: "Matriz",
        estab: "001",
        ptoEmi: "001",
        razonSocial: "Empresa de Prueba",
        nombreComercial: "Comercial",
        ruc: "1234567890001",
        secuencial: "000000124",
        tipoEmision: 1,
      },
      infoNotaCredito: {
        fechaEmision: new Date("2025-07-01"),
        dirEstablecimiento: "Sucursal",
        tipoIdentificacionComprador: IDENTIFICATION_CODE_ENUM.CEDULA,
        razonSocialComprador: "Cliente Prueba",
        identificacionComprador: "0999999999",
        totalSinImpuestos: 100,
        totalDescuento: 0,
        totalConImpuestos: { totalImpuesto: [] },
        propina: 0,
        importeTotal: 112,
        moneda: "DOLAR",
        pagos: { pago: [] },
        codDocModificado: "0101202500010010000000012345678900123456789",
        numDocModificado: "01",
        fechaEmisionDocSustento: new Date("2025-06-15"),
        valorModificacion: 12,
        motivo: "Devolución de productos",
      },
      detalles: { detalle: [] },
    };

    it("debe generar un XML de nota de crédito correctamente", async () => {
      const { InvoiceXmlFactory } = require("../../invoice/factory");
      InvoiceXmlFactory.mockImplementation(() => ({
        create: jest.fn().mockReturnValue({
          notaCredito: {
            infoTributaria: {
              razonSocial: "Empresa de Prueba",
            },
            infoNotaCredito: {
              fechaEmision: "01/07/2025",
              motivo: "Devolución de productos",
            },
          },
        }),
      }));

      const result = await generateXmlInvoice(baseNotaCredito as any);

      expect(result).toHaveProperty("generatedXml");
      expect(result).toHaveProperty("invoiceJson");
      expect(typeof result.generatedXml).toBe("string");
      expect(result.invoiceJson).toHaveProperty("notaCredito");
    });
  });

  describe("Comprobante de Retención", () => {
    const baseRetencion: any = {
      tipoDocumento: 7,
      infoTributaria: {
        ambiente: 1,
        dirMatriz: "Matriz",
        estab: "001",
        ptoEmi: "001",
        razonSocial: "Empresa de Prueba",
        nombreComercial: "Comercial",
        ruc: "1234567890001",
        secuencial: "000000125",
        agenteRetencion: "1234567",
        tipoEmision: 1,
      },
      infoRetencion: {
        fechaEmision: new Date("2025-07-01"),
        dirEstablecimiento: "Sucursal",
        tipoIdentificacionSujetoRetenido: IDENTIFICATION_CODE_ENUM.CEDULA,
        razonSocialSujetoRetenido: "Cliente Retenido",
        identificacionSujetoRetenido: "0999999999",
        periodoFiscal: "07/2025",
      },
      impuestos: {
        impuesto: [
          {
            codigo: 1, // IMPUESTO_A_RETENER_ENUM
            codigoPorcentaje: 1, // CODIGO_RETENCION_ENUM
            baseImponible: 1000,
            valor: 100,
          },
        ],
      },
    };

    it("debe generar un XML de comprobante de retención correctamente", async () => {
      const { InvoiceXmlFactory } = require("../../invoice/factory");
      InvoiceXmlFactory.mockImplementation(() => ({
        create: jest.fn().mockReturnValue({
          comprobanteRetencion: {
            infoTributaria: {
              razonSocial: "Empresa de Prueba",
            },
            infoCompRetencion: {
              fechaEmision: "01/07/2025",
              periodoFiscal: "07/2025",
            },
            impuestos: {
              impuesto: [],
            },
          },
        }),
      }));

      const result = await generateXmlInvoice(baseRetencion as any);

      expect(result).toHaveProperty("generatedXml");
      expect(result).toHaveProperty("invoiceJson");
      expect(typeof result.generatedXml).toBe("string");
      expect(result.invoiceJson).toHaveProperty("comprobanteRetencion");
    });
  });
});
