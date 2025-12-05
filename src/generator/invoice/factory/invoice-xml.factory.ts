import { documentTypeCodes, documentTypeName } from "../../const";
import { IDENTIFICATION_CODE_ENUM } from "../../enums";

import { Detalle, InvoiceSriBuilder } from "../models";
import { ComprobanteType } from "../types";

import { p_obtener_codigo_autorizacion, pad } from "../utils";

export class InvoiceXmlFactory {
  create(invoice: ComprobanteType): {json: InvoiceSriBuilder, claveAcceso: string} {
    // Detectar tipo de documento
    const tipoDoc = this.detectDocumentType(invoice);

    switch (tipoDoc) {
      case documentTypeCodes.factura:
        return this.createFactura(invoice);
      case documentTypeCodes.notaCredito:
        return this.createNotaCredito(invoice);
      case documentTypeCodes.comprobanteRetencion:
        return this.createComprobanteRetencion(invoice);
      default:
        throw new Error(`Tipo de documento no soportado: ${tipoDoc}`);
    }
  }

  private detectDocumentType(invoice: ComprobanteType): number {
    // Si tiene tipoDocumento explícito, usarlo
    console.log('invoice.tipoDocumento :', invoice.tipoDocumento);
    if (invoice.tipoDocumento) {
      return invoice.tipoDocumento;
    }

    // Detectar automáticamente basándose en los campos presentes
    if (invoice.infoRetencion && invoice.impuestos) {
      return documentTypeCodes.comprobanteRetencion;
    }
    if (invoice.infoNotaCredito) {
      return documentTypeCodes.notaCredito;
    }
    if (invoice.infoFactura && invoice.detalles) {
      return documentTypeCodes.factura;
    }

    // Por defecto, asumir factura para mantener compatibilidad
    return documentTypeCodes.factura;
  }

  private createFactura(invoice: ComprobanteType): {json: InvoiceSriBuilder, claveAcceso: string} {
    const {
      detalles,
      infoFactura,
      infoTributaria,
      infoAdicional,
      retenciones,
    } = invoice;
    const {
      ambiente,
      dirMatriz,
      estab,
      ptoEmi,
      razonSocial,
      ruc,
      secuencial,
      agenteRetencion,
      contribuyenteRimpe,
      nombreComercial,
    } = infoTributaria;

    const {
      dirEstablecimiento,
      identificacionComprador,
      importeTotal,
      pagos,
      propina,
      razonSocialComprador,
      tipoIdentificacionComprador,
      totalConImpuestos,
      totalDescuento,
      totalSinImpuestos,
      contribuyenteEspecial,
      direccionComprador,
      guiaRemision,
      moneda,
      obligadoContabilidad,
      fechaEmision,
      valorRetIva,
      valorRetRenta,
    } = infoFactura;
    let fechaClave = new Date(fechaEmision);
    const fechaEmisionParseada = [
      ("0" + fechaClave.getDate()).slice(-2),
      ("0" + (fechaClave.getMonth() + 1)).slice(-2),
      fechaClave.getFullYear(),
    ].join("/");

    const tipoEmision = "1"; // online u offline
    const codDoc = pad(documentTypeCodes.factura, 2); //tipo de comprobande 01 corresponde a factura

    const clave = p_obtener_codigo_autorizacion(
      fechaClave,
      documentTypeName[1],
      infoTributaria.ruc,
      infoTributaria.ambiente,
      Number(estab),
      Number(ptoEmi),
      infoTributaria.secuencial,
      null,
      Number(tipoEmision)
    );
    let claveAcceso = clave;
    const jsonFactura: InvoiceSriBuilder = {
      factura: {
        $: { id: "comprobante", version: "1.1.0" },
        infoTributaria: {
          ambiente,
          tipoEmision,
          razonSocial,
          nombreComercial,
          ruc,
          claveAcceso,
          codDoc,
          estab,
          ptoEmi,
          secuencial,
          dirMatriz,
          agenteRetencion,
          contribuyenteRimpe,
        },
        infoFactura: {
          fechaEmision: fechaEmisionParseada,
          dirEstablecimiento,
          contribuyenteEspecial,
          obligadoContabilidad,
          tipoIdentificacionComprador,
          guiaRemision,
          razonSocialComprador,
          identificacionComprador:
            tipoIdentificacionComprador ===
            IDENTIFICATION_CODE_ENUM.CONSUMIDOR_FINAL
              ? "9999999999999"
              : identificacionComprador,
          direccionComprador,
          totalSinImpuestos: totalSinImpuestos.toFixed(2),
          totalDescuento: totalDescuento.toFixed(2),
          totalConImpuestos: {
            totalImpuesto: [],
          },
          propina: propina.toFixed(2),
          importeTotal: importeTotal.toFixed(2),
          moneda: moneda || "DOLAR",
          pagos: {
            pago: [],
          },
          valorRetIva: valorRetIva != null ? valorRetIva.toFixed(2) : null,
          valorRetRenta:
            valorRetRenta != null ? valorRetRenta.toFixed(2) : null,
        },
        detalles: {
          detalle: [],
        },
        retenciones: {
          retencion: [],
        },
        infoAdicional: {
          campoAdicional: [],
        },
      },
    };

    // 1. Tomamos la lista (o único objeto) si existe
    const retencion = retenciones?.retencion;

    if (retencion) {
      for (const campo of retencion) {
        jsonFactura.factura.retenciones.retencion.push({
          codigo: campo.codigo,
          codigoPorcentaje: campo.codigoPorcentaje,
          tarifa: campo.tarifa.toFixed(2),
          valor: campo.valor.toFixed(2),
        });
      }
    } else {
      jsonFactura.factura.retenciones = null;
    }

    // 1. Tomamos la lista (o único objeto) si existe
    const campoAdicional = infoAdicional?.campoAdicional;

    if (campoAdicional) {
      for (const campo of campoAdicional) {
        jsonFactura.factura.infoAdicional.campoAdicional.push({
          $: { nombre: campo.nombre },
          _: campo.value,
        });
      }
    } else {
      jsonFactura.factura.infoAdicional = null;
    }
    for (const impuesto of totalConImpuestos.totalImpuesto) {
      jsonFactura.factura.infoFactura.totalConImpuestos.totalImpuesto.push({
        codigo: impuesto.codigo,
        codigoPorcentaje: impuesto.codigoPorcentaje.toString(),
        descuentoAdicional: impuesto.descuentoAdicional
          ? impuesto.descuentoAdicional.toFixed(2)
          : null,
        baseImponible: impuesto.baseImponible.toFixed(2),
        valor: impuesto.valor.toFixed(2),
      });
    }

    for (const pago of pagos.pago) {
      jsonFactura.factura.infoFactura.pagos.pago.push({
        formaPago: pago.formaPago,
        total: Number(pago.total).toFixed(2),
        plazo: pago.plazo,
        unidadTiempo: pago.unidadTiempo,
      });
    }
    for (const detalle of detalles.detalle) {
      const detalleFactura: Detalle = {
        codigoPrincipal: detalle.codigoPrincipal,
        codigoAuxiliar: detalle.codigoAuxiliar,
        descripcion: detalle.descripcion,
        cantidad: detalle.cantidad.toFixed(6),
        precioUnitario: Number(detalle.precioUnitario).toFixed(6),
        descuento: detalle.descuento.toFixed(2),
        precioTotalSinImpuesto: detalle.precioTotalSinImpuesto.toFixed(2),
        detallesAdicionales: { detAdicional: [] },
        impuestos: {
          impuesto: [],
        },
      };

      const detAdicionales = detalle.detallesAdicionales?.detAdicional;
      if (detAdicionales) {
        for (const det of detAdicionales) {
          detalleFactura.detallesAdicionales.detAdicional.push({
            $: { nombre: det.nombre, valor: det.valor },
          });
        }
      } else {
        detalleFactura.detallesAdicionales = null;
      }

      for (const impuesto of detalle.impuestos.impuesto) {
        detalleFactura.impuestos.impuesto.push({
          codigo: impuesto.codigo,
          codigoPorcentaje: impuesto.codigoPorcentaje.toString(),
          tarifa: impuesto.tarifa.toString(),
          baseImponible: impuesto.baseImponible.toFixed(2),
          valor: impuesto.valor.toFixed(2),
        });
      }
      jsonFactura.factura.detalles.detalle.push(detalleFactura);
    }

    return { json: jsonFactura, claveAcceso };
  }

  private createNotaCredito(invoice: ComprobanteType): {json: InvoiceSriBuilder, claveAcceso: string} {
    const { detalles, infoNotaCredito, infoTributaria, infoAdicional } =
      invoice;

    if (!infoNotaCredito || !detalles) {
      throw new Error(
        "infoNotaCredito y detalles son requeridos para nota de crédito"
      );
    }

    const {
      ambiente,
      dirMatriz,
      estab,
      ptoEmi,
      razonSocial,
      ruc,
      secuencial,
      agenteRetencion,
      contribuyenteRimpe,
      nombreComercial,
    } = infoTributaria;

    const {
      dirEstablecimiento,
      identificacionComprador,
      importeTotal,
      pagos,
      propina,
      razonSocialComprador,
      tipoIdentificacionComprador,
      totalConImpuestos,
      totalDescuento,
      totalSinImpuestos,
      contribuyenteEspecial,
      direccionComprador,
      guiaRemision,
      moneda,
      obligadoContabilidad,
      fechaEmision,
      valorRetIva,
      valorRetRenta,
      codDocModificado,
      numDocModificado,
      fechaEmisionDocSustento,
      valorModificacion,
      motivo,
    } = infoNotaCredito;

    let fechaClave = new Date(fechaEmision);
    const fechaEmisionParseada = [
      ("0" + fechaClave.getDate()).slice(-2),
      ("0" + (fechaClave.getMonth() + 1)).slice(-2),
      fechaClave.getFullYear(),
    ].join("/");

    const fechaDocSustentoParseada = [
      ("0" + new Date(fechaEmisionDocSustento).getDate()).slice(-2),
      ("0" + (new Date(fechaEmisionDocSustento).getMonth() + 1)).slice(-2),
      new Date(fechaEmisionDocSustento).getFullYear(),
    ].join("/");

    const tipoEmision = "1";
    const codDoc = pad(documentTypeCodes.notaCredito, 2);

    const claveAcceso = p_obtener_codigo_autorizacion(
      fechaClave,
      documentTypeName[documentTypeCodes.notaCredito],
      infoTributaria.ruc,
      infoTributaria.ambiente,
      Number(estab),
      Number(ptoEmi),
      infoTributaria.secuencial,
      null,
      Number(tipoEmision)
    );

    const jsonNotaCredito: InvoiceSriBuilder = {
      notaCredito: {
        $: { id: "comprobante", version: "1.1.0" },
        infoTributaria: {
          ambiente,
          tipoEmision,
          razonSocial,
          nombreComercial,
          ruc,
          claveAcceso,
          codDoc,
          estab,
          ptoEmi,
          secuencial,
          dirMatriz,
          agenteRetencion,
          contribuyenteRimpe,
        },
        infoNotaCredito: {
          fechaEmision: fechaEmisionParseada,
          dirEstablecimiento,
          tipoIdentificacionComprador,
          razonSocialComprador,
          identificacionComprador:
            tipoIdentificacionComprador ===
            IDENTIFICATION_CODE_ENUM.CONSUMIDOR_FINAL
              ? "9999999999999"
              : identificacionComprador,
          contribuyenteEspecial,
          obligadoContabilidad,
          // rise: undefined, // Campo opcional del SRI
          codDocModificado,
          numDocModificado,
          fechaEmisionDocSustento: fechaDocSustentoParseada,
          totalSinImpuestos: totalSinImpuestos.toFixed(2),
          // totalDescuento NO existe en el esquema de notas de crédito
          valorModificacion: valorModificacion.toFixed(2),
          totalConImpuestos: {
            totalImpuesto: [],
          },
          motivo,
          // moneda, pagos, valorRetIva, valorRetRenta NO existen en el esquema de notas de crédito
        },
        detalles: {
          detalle: [],
        },
        infoAdicional: {
          campoAdicional: [],
        },
      },
    };

    // Procesar campos adicionales
    const campoAdicional = infoAdicional?.campoAdicional;
    if (campoAdicional) {
      for (const campo of campoAdicional) {
        jsonNotaCredito.notaCredito!.infoAdicional.campoAdicional.push({
          $: { nombre: campo.nombre },
          _: campo.value,
        });
      }
    } else {
      jsonNotaCredito.notaCredito!.infoAdicional = null;
    }

    // Procesar impuestos
    for (const impuesto of totalConImpuestos.totalImpuesto) {
      jsonNotaCredito.notaCredito!.infoNotaCredito.totalConImpuestos.totalImpuesto.push(
        {
          codigo: impuesto.codigo,
          codigoPorcentaje: impuesto.codigoPorcentaje.toString(),
          descuentoAdicional: impuesto.descuentoAdicional
            ? impuesto.descuentoAdicional.toFixed(2)
            : null,
          baseImponible: impuesto.baseImponible.toFixed(2),
          valor: impuesto.valor.toFixed(2),
        }
      );
    }

    // Pagos NO existen en el esquema de notas de crédito del SRI

    // Procesar detalles
    for (const detalle of detalles.detalle) {
      const detalleNotaCredito: any = {
        codigoInterno: detalle.codigoPrincipal, // Para notas de crédito se llama codigoInterno
        codigoAdicional: detalle.codigoAuxiliar, // codigoAdicional (sin Auxiliar)
        descripcion: detalle.descripcion,
        cantidad: detalle.cantidad.toFixed(6),
        precioUnitario: Number(detalle.precioUnitario).toFixed(6),
        descuento: detalle.descuento.toFixed(2),
        precioTotalSinImpuesto: detalle.precioTotalSinImpuesto.toFixed(2),
        detallesAdicionales: { detAdicional: [] },
        impuestos: {
          impuesto: [],
        },
      };

      const detAdicionales = detalle.detallesAdicionales?.detAdicional;
      if (detAdicionales) {
        for (const det of detAdicionales) {
          detalleNotaCredito.detallesAdicionales!.detAdicional.push({
            $: { nombre: det.nombre, valor: det.valor },
          });
        }
      } else {
        detalleNotaCredito.detallesAdicionales = null;
      }

      for (const impuesto of detalle.impuestos.impuesto) {
        detalleNotaCredito.impuestos.impuesto.push({
          codigo: impuesto.codigo,
          codigoPorcentaje: impuesto.codigoPorcentaje.toString(),
          tarifa: impuesto.tarifa.toString(),
          baseImponible: impuesto.baseImponible.toFixed(2),
          valor: impuesto.valor.toFixed(2),
        });
      }
      jsonNotaCredito.notaCredito!.detalles.detalle.push(detalleNotaCredito);
    }

    return { json: jsonNotaCredito, claveAcceso };
  }

  private createComprobanteRetencion(
    invoice: ComprobanteType
  ): {json: InvoiceSriBuilder, claveAcceso: string} {
    console.log('invoice :', invoice);
    const { infoRetencion, infoTributaria, infoAdicional, impuestos } = invoice;

    console.log('!infoRetencion || !impuestos :', !infoRetencion || !impuestos);
    if (!infoRetencion || !impuestos) {
      throw new Error(
        "infoRetencion e impuestos son requeridos para comprobante de retención"
      );
    }

    const {
      ambiente,
      dirMatriz,
      estab,
      ptoEmi,
      razonSocial,
      ruc,
      secuencial,
      agenteRetencion,
      contribuyenteRimpe,
      nombreComercial,
    } = infoTributaria;

    const {
      fechaEmision,
      dirEstablecimiento,
      obligadoContabilidad,
      tipoIdentificacionSujetoRetenido,
      razonSocialSujetoRetenido,
      identificacionSujetoRetenido,
      direccionSujetoRetenido,
      periodoFiscal,
    } = infoRetencion;

    let fechaClave = new Date(fechaEmision);
    const fechaEmisionParseada = [
      ("0" + fechaClave.getDate()).slice(-2),
      ("0" + (fechaClave.getMonth() + 1)).slice(-2),
      fechaClave.getFullYear(),
    ].join("/");

    const tipoEmision = "1";
    const codDoc = pad(documentTypeCodes.comprobanteRetencion, 2);

    const claveAcceso = p_obtener_codigo_autorizacion(
      fechaClave,
      documentTypeName[documentTypeCodes.comprobanteRetencion],
      infoTributaria.ruc,
      infoTributaria.ambiente,
      Number(estab),
      Number(ptoEmi),
      infoTributaria.secuencial,
      null,
      Number(tipoEmision)
    );

    const jsonRetencion: InvoiceSriBuilder = {
      comprobanteRetencion: {
        $: { id: "comprobante", version: "1.0.0" },
        infoTributaria: {
          ambiente,
          tipoEmision,
          razonSocial,
          nombreComercial,
          ruc,
          claveAcceso,
          codDoc,
          estab,
          ptoEmi,
          secuencial,
          dirMatriz,
          agenteRetencion,
          contribuyenteRimpe,
        },
        infoCompRetencion: {
          fechaEmision: fechaEmisionParseada,
          dirEstablecimiento,
          obligadoContabilidad,
          tipoIdentificacionSujetoRetenido,
          razonSocialSujetoRetenido,
          identificacionSujetoRetenido:
            tipoIdentificacionSujetoRetenido ===
            IDENTIFICATION_CODE_ENUM.CONSUMIDOR_FINAL
              ? "9999999999999"
              : identificacionSujetoRetenido,
          periodoFiscal,
          // direccionSujetoRetenido NO existe en el esquema de retenciones del SRI
        },
        impuestos: {
          impuesto: [],
        },
        infoAdicional: {
          campoAdicional: [],
        },
      },
    };

    // Procesar impuestos de retención
    for (const impuesto of impuestos.impuesto) {
      // Calcular porcentaje de retención basado en el código
      let porcentajeRetener = 0;
      // Mapeo de códigos de retención a porcentajes
      const PORCENTAJES_RETENCION: Record<number, number> = {
        327: 0.2,   // RENTA_DOS_POR_MIL = 0.2%
        328: 0.3,   // RENTA_TRES_POR_MIL = 0.3%
        3: 100,     // IVA_CIENTO_POR_CIENTO = 100%
        // Agregar más según sea necesario
      };
      porcentajeRetener = PORCENTAJES_RETENCION[impuesto.codigoPorcentaje] || 0;
      
      jsonRetencion.comprobanteRetencion!.impuestos.impuesto.push({
        codigo: impuesto.codigo,
        codigoRetencion: impuesto.codigoPorcentaje,
        baseImponible: impuesto.baseImponible.toFixed(2),
        porcentajeRetener: porcentajeRetener.toFixed(2),
        valorRetenido: impuesto.valor.toFixed(2),
      });
    }

    // Procesar campos adicionales
    const campoAdicional = infoAdicional?.campoAdicional;
    if (campoAdicional) {
      for (const campo of campoAdicional) {
        jsonRetencion.comprobanteRetencion!.infoAdicional.campoAdicional.push({
          $: { nombre: campo.nombre },
          _: campo.value,
        });
      }
    } else {
      jsonRetencion.comprobanteRetencion!.infoAdicional = null;
    }

    return { json: jsonRetencion, claveAcceso };
  }
}
