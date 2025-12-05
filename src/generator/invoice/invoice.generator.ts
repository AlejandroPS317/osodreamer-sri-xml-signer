import { InvoiceXmlFactory } from "./factory";

import { Builder } from "xml2js";
import { removeNullFields } from "./utils";
import { validateFactura } from "./validators/factura-validator";

import {
  toDecorated,
  validateObject,
} from "../../lightweight-validator/validations/object.validation";
import { ValidationException } from "../exceptions/validation.exception";
import { ResponseGenerateXmlModel } from "./models";
import { ComprobanteModel } from "./models/comprobante.model";
import { ComprobanteType } from "./types/comprobante.type";

export async function generateXmlInvoice(
  invoice: ComprobanteType
): Promise<ResponseGenerateXmlModel> {
  try {
  const user = toDecorated(ComprobanteModel, invoice);
  
  const errorsObject = validateObject(user);

  // Validar según el tipo de documento
  // Por ahora, solo validamos facturas con el validador existente
  // Para otros tipos, solo validamos la estructura del objeto
  const errorsValidate = invoice.infoFactura ? validateFactura(invoice) : [];
  const errors = [...errorsObject, ...errorsValidate];
  

  if (errors.length > 0) {
    throw new ValidationException(errors);
  }

  const documento = new InvoiceXmlFactory().create(invoice);
  
  const cleaned = removeNullFields(documento.json);
  const xml = new Builder({ renderOpts: { pretty: true } }).buildObject(
    cleaned
  );
  
  return {
    generatedXml: xml,
    invoiceJson: cleaned,
    claveAcceso: documento.claveAcceso,
  };
  } catch (error) {
    console.log('error :', error);
    throw error;
  }
}
