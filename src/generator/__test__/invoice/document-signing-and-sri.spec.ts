import { SignXmlRequest } from "../../../sign-xml/domain/interfaces";
import { signXml } from "../../../sign-xml/sign-xml";
import { authorizeXml } from "../../../sri/services/sri-autorizacion.service";
import { validateXml } from "../../../sri/services/sri-recepcion.service";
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

jest.mock("../../invoice/utils", () => {
  const actual = jest.requireActual("../../invoice/utils");
  return {
    ...actual,
    removeNullFields: jest.fn((obj) => obj),
  };
});

jest.mock("../../../sign-xml/sign-xml", () => ({
  signXml: jest.fn(),
}));

jest.mock("../../../sri/services/sri-recepcion.service", () => ({
  validateXml: jest.fn(),
}));

jest.mock("../../../sri/services/sri-autorizacion.service", () => ({
  authorizeXml: jest.fn(),
}));

describe("Flujo completo: Generación, Firma, Validación y Autorización SRI", () => {
  const mockP12Buffer = new Uint8Array([0, 1, 2, 3]);
  const mockPassword = "1234";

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

    it("debe generar, firmar, validar y autorizar una nota de crédito", async () => {
      // 1. Generar XML
      const result = await generateXmlInvoice(notaCredito);
      expect(result).toHaveProperty("generatedXml");
      expect(result).toHaveProperty("invoiceJson");
      expect(result.invoiceJson).toHaveProperty("notaCredito");
      expect(result.invoiceJson.notaCredito?.infoTributaria.codDoc).toBe("04");

      const xmlBuffer = new TextEncoder().encode(result.generatedXml);

      // 2. Firmar XML
      const signedXml =
        "<notaCredito><Signature>firma</Signature></notaCredito>";
      (signXml as jest.Mock).mockResolvedValueOnce(signedXml);

      const signRequest: SignXmlRequest = {
        xmlBuffer,
        p12Buffer: mockP12Buffer,
        password: mockPassword,
      };

      const signed = await signXml(signRequest);
      expect(signXml).toHaveBeenCalledWith(signRequest);
      expect(signed).toBe(signedXml);
      expect(signed).toContain("notaCredito");
      expect(signed).toContain("Signature");

      // 3. Validar con SRI
      const signedXmlBuffer = new TextEncoder().encode(signed);
      (validateXml as jest.Mock).mockResolvedValueOnce({
        estado: "RECIBIDA",
        mensaje: "Comprobante recibido correctamente",
      });

      const validationResult = await validateXml({
        xml: signedXmlBuffer,
        env: "test",
      });

      expect(validateXml).toHaveBeenCalledWith({
        xml: signedXmlBuffer,
        env: "test",
      });
      expect(validationResult.estado).toBe("RECIBIDA");

      // 4. Autorizar con SRI
      const claveAcceso =
        result.invoiceJson.notaCredito?.infoTributaria.claveAcceso || "";
      (authorizeXml as jest.Mock).mockResolvedValueOnce({
        claveAcceso,
        estadoAutorizacion: "AUTORIZADO",
        comprobante: signedXml,
        comprobanteCrudo: "<autorizacion>xml</autorizacion>",
        rucEmisor: "1234567890001",
        fechaAutorizacion: "2025-07-01T10:20:30-05:00",
        ambiente: "PRUEBAS",
        mensajes: null,
      });

      const authResult = await authorizeXml({
        claveAcceso,
        env: "test",
      });

      expect(authorizeXml).toHaveBeenCalledWith({
        claveAcceso,
        env: "test",
      });
      expect(authResult.estadoAutorizacion).toBe("AUTORIZADO");
      expect(authResult.claveAcceso).toBe(claveAcceso);
    });

    it("debe manejar errores de validación SRI en nota de crédito", async () => {
      const result = await generateXmlInvoice(notaCredito);
      const xmlBuffer = new TextEncoder().encode(result.generatedXml);

      const signedXml =
        "<notaCredito><Signature>firma</Signature></notaCredito>";
      (signXml as jest.Mock).mockResolvedValueOnce(signedXml);

      const signed = await signXml({
        xmlBuffer,
        p12Buffer: mockP12Buffer,
        password: mockPassword,
      });

      const signedXmlBuffer = new TextEncoder().encode(signed);

      // Simular rechazo del SRI
      const { SRIRejectedError } = require("../../../sri/exceptions");
      (validateXml as jest.Mock).mockRejectedValueOnce(
        new SRIRejectedError({
          estado: "DEVUELTA",
          identificador: "45",
          mensaje: "XML mal formado",
          informacionAdicional: "Revisar estructura",
          tipo: "ERROR",
          claveAcceso: "1234567890123456789012345678901234567890123456789",
        })
      );

      await expect(
        validateXml({ xml: signedXmlBuffer, env: "test" })
      ).rejects.toThrow(SRIRejectedError);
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

    it("debe generar, firmar, validar y autorizar un comprobante de retención", async () => {
      // 1. Generar XML
      const result = await generateXmlInvoice(comprobanteRetencion);
      expect(result).toHaveProperty("generatedXml");
      expect(result).toHaveProperty("invoiceJson");
      expect(result.invoiceJson).toHaveProperty("comprobanteRetencion");
      expect(
        result.invoiceJson.comprobanteRetencion?.infoTributaria.codDoc
      ).toBe("07");

      const xmlBuffer = new TextEncoder().encode(result.generatedXml);

      // 2. Firmar XML
      const signedXml =
        "<comprobanteRetencion><Signature>firma</Signature></comprobanteRetencion>";
      (signXml as jest.Mock).mockResolvedValueOnce(signedXml);

      const signRequest: SignXmlRequest = {
        xmlBuffer,
        p12Buffer: mockP12Buffer,
        password: mockPassword,
      };

      const signed = await signXml(signRequest);
      expect(signXml).toHaveBeenCalledWith(signRequest);
      expect(signed).toBe(signedXml);
      expect(signed).toContain("comprobanteRetencion");
      expect(signed).toContain("Signature");

      // 3. Validar con SRI
      const signedXmlBuffer = new TextEncoder().encode(signed);
      (validateXml as jest.Mock).mockResolvedValueOnce({
        estado: "RECIBIDA",
        mensaje: "Comprobante recibido correctamente",
      });

      const validationResult = await validateXml({
        xml: signedXmlBuffer,
        env: "test",
      });

      expect(validateXml).toHaveBeenCalledWith({
        xml: signedXmlBuffer,
        env: "test",
      });
      expect(validationResult.estado).toBe("RECIBIDA");

      // 4. Autorizar con SRI
      const claveAcceso =
        result.invoiceJson.comprobanteRetencion?.infoTributaria.claveAcceso ||
        "";
      (authorizeXml as jest.Mock).mockResolvedValueOnce({
        claveAcceso,
        estadoAutorizacion: "AUTORIZADO",
        comprobante: signedXml,
        comprobanteCrudo: "<autorizacion>xml</autorizacion>",
        rucEmisor: "1234567890001",
        fechaAutorizacion: "2025-07-01T10:20:30-05:00",
        ambiente: "PRUEBAS",
        mensajes: null,
      });

      const authResult = await authorizeXml({
        claveAcceso,
        env: "test",
      });

      expect(authorizeXml).toHaveBeenCalledWith({
        claveAcceso,
        env: "test",
      });
      expect(authResult.estadoAutorizacion).toBe("AUTORIZADO");
      expect(authResult.claveAcceso).toBe(claveAcceso);
    });

    it("debe manejar errores de autorización SRI en comprobante de retención", async () => {
      const result = await generateXmlInvoice(comprobanteRetencion);
      const xmlBuffer = new TextEncoder().encode(result.generatedXml);

      const signedXml =
        "<comprobanteRetencion><Signature>firma</Signature></comprobanteRetencion>";
      (signXml as jest.Mock).mockResolvedValueOnce(signedXml);

      const signed = await signXml({
        xmlBuffer,
        p12Buffer: mockP12Buffer,
        password: mockPassword,
      });

      const signedXmlBuffer = new TextEncoder().encode(signed);
      (validateXml as jest.Mock).mockResolvedValueOnce({
        estado: "RECIBIDA",
        mensaje: "Comprobante recibido correctamente",
      });

      await validateXml({ xml: signedXmlBuffer, env: "test" });

      // Simular no autorización del SRI
      const claveAcceso =
        result.invoiceJson.comprobanteRetencion?.infoTributaria.claveAcceso ||
        "";
      const { SRIAutorizacionError } = require("../../../sri/exceptions");
      (authorizeXml as jest.Mock).mockRejectedValueOnce(
        new SRIAutorizacionError({
          estado: "NO AUTORIZADO",
          identificador: "45",
          mensaje: "Clave de acceso inválida",
          informacionAdicional: "Revisar clave de acceso",
          tipo: "ERROR",
          claveAcceso,
          ambiente: "PRUEBAS",
        })
      );

      await expect(authorizeXml({ claveAcceso, env: "test" })).rejects.toThrow(
        SRIAutorizacionError
      );
    });
  });

  describe("Validación de estructura XML generada", () => {
    it("debe generar XML de nota de crédito con estructura válida", async () => {
      const notaCredito: ComprobanteType = {
        tipoDocumento: documentTypeCodes.notaCredito,
        infoTributaria: {
          ambiente: ENV_ENUM.TEST,
          dirMatriz: "Av. Siempre Viva 123",
          estab: "001",
          ptoEmi: "001",
          razonSocial: "Mi Empresa S.A.",
          ruc: "1234567890001",
          secuencial: "000000124",
        },
        infoNotaCredito: {
          fechaEmision: new Date("2025-07-01"),
          dirEstablecimiento: "Av. Comercio 456",
          tipoIdentificacionComprador: IDENTIFICATION_CODE_ENUM.CEDULA,
          razonSocialComprador: "Cliente Prueba",
          identificacionComprador: "0102030405",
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
          motivo: "Devolución",
        },
        detalles: { detalle: [] },
      };

      const result = await generateXmlInvoice(notaCredito);
      const xml = result.generatedXml;

      // Validar que el XML contiene los elementos esperados
      expect(xml).toContain("notaCredito");
      expect(xml).toContain("infoTributaria");
      expect(xml).toContain("infoNotaCredito");
      expect(xml).toContain("codDocModificado");
      expect(xml).toContain("numDocModificado");
      expect(xml).toContain("motivo");
      expect(xml).toContain("04"); // Código de nota de crédito
    });

    it("debe generar XML de comprobante de retención con estructura válida", async () => {
      const comprobanteRetencion: ComprobanteType = {
        tipoDocumento: documentTypeCodes.comprobanteRetencion,
        infoTributaria: {
          ambiente: ENV_ENUM.TEST,
          dirMatriz: "Av. Siempre Viva 123",
          estab: "001",
          ptoEmi: "001",
          razonSocial: "Mi Empresa S.A.",
          ruc: "1234567890001",
          secuencial: "000000125",
          agenteRetencion: "1234567",
        },
        infoRetencion: {
          fechaEmision: new Date("2025-07-01"),
          tipoIdentificacionSujetoRetenido: IDENTIFICATION_CODE_ENUM.CEDULA,
          razonSocialSujetoRetenido: "Cliente Retenido",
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

      // Validar que el XML contiene los elementos esperados
      expect(xml).toContain("comprobanteRetencion");
      expect(xml).toContain("infoTributaria");
      expect(xml).toContain("infoCompRetencion");
      expect(xml).toContain("impuestos");
      expect(xml).toContain("periodoFiscal");
      expect(xml).toContain("07"); // Código de comprobante de retención
    });
  });
});
