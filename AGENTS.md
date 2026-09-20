// src/features/voucher/components/VoucherTablaResumen.tsx

import { Banknote, Hash, Package, Palette, Receipt, Wrench } from "lucide-react";
import type { VoucherTablaResumenProps } from "../types/voucher.types";
import { formatBs, formatCantidadUnidad } from "../utils/voucherFormatters";
import { EncabezadoTabla } from "./shared/EncabezadoTabla";

export function VoucherTablaResumen({
  filas,
  costoDisenoTotal = 0,
  subtotal,
}: VoucherTablaResumenProps) {
  // 1. Sanitización de valores numéricos de entrada
  const numDiseno = Number(costoDisenoTotal) || 0;
  const numSubtotalPiezas = Number(subtotal) || 0;

  const tieneDiseno = numDiseno > 0;

  // 🔩 Total de accesorios (informativo): YA está contenido dentro de
  // numSubtotalPiezas, así que NO se suma otra vez al total a pagar.
  const numAccesorios = filas.reduce((acc, f) => acc + (Number(f.costoAccesorios) || 0), 0);
  const tieneAccesorios = numAccesorios > 0;

  // 2. Cálculo directo del Total a Pagar (Piezas + Diseño, sin IVA ni recargos)
  const totalCalculado = numSubtotalPiezas + numDiseno;

  return (
    <div className="mt-6 overflow-hidden rounded-xl border border-slate-200 shadow-xs">
      {/_ Tabla de Detalle de Piezas _/}
      <table className="w-full text-left text-xs">
        <thead>
          <tr className="bg-[var(--dark-bg)] font-bold uppercase tracking-wider text-white">
            <th className="px-4 py-3">
              <EncabezadoTabla icon={Package} label="Pieza" />
            </th>
            <th className="px-4 py-3 text-center">
              <EncabezadoTabla icon={Hash} label="Cantidad" align="center" />
            </th>
            <th className="px-4 py-3 text-right">
              <EncabezadoTabla icon={Banknote} label="P. Unitario" align="right" />
            </th>
            <th className="px-4 py-3 text-right">
              <EncabezadoTabla icon={Receipt} label="Importe" align="right" />
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 text-slate-700">
          {filas.map((fila, idx) => (
            <tr key={idx} className="transition hover:bg-slate-50/50">
              <td className="px-4 py-3">
                <p className="font-semibold text-slate-900">{fila.descripcion}</p>
                {/_ 🔩 Indicador de accesorios incluidos en esta pieza _/}
                {fila.accesorios && fila.accesorios.length > 0 && (
                  <p className="mt-1 flex flex-wrap items-center gap-1 text-[10px] font-normal text-sky-700">
                    <Wrench className="h-3 w-3 text-sky-500" />
                    {fila.accesorios
                      .map((a) => `${formatCantidadUnidad(a.cantidad, a.unidadMedida)} ${a.nombre}`)
                      .join(" · ")}
                  </p>
                )}
              </td>
              <td className="px-4 py-3 text-center">{fila.cantidad}</td>
              <td className="px-4 py-3 text-right">
                {formatBs(fila.precioUnitario)}
              </td>
              <td className="px-4 py-3 text-right font-bold text-slate-900">
                {formatBs(fila.total)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/_ Resumen Final de Costos (Sin Impuestos / IVA) _/}
      <div className="space-y-2 border-t border-slate-200 bg-slate-50/80 px-4 py-3">
        {/_ Servicio Adicional: Diseño y Modelado 3D _/}
        {tieneDiseno && (
          <div className="flex items-center justify-between rounded-lg border border-amber-200/60 bg-amber-50/60 px-3 py-2 text-xs text-amber-900 shadow-2xs">
            <span className="flex items-center gap-1.5 font-medium">
              <Palette className="h-3.5 w-3.5 text-amber-600" /> Diseño y Modelado 3D
            </span>
            <span className="font-semibold text-amber-950 font-mono">
              {formatBs(numDiseno)}
            </span>
          </div>
        )}

        {/_ 🔩 Accesorios y componentes (desglose informativo, incluido en Importe) _/}
        {tieneAccesorios && (
          <div className="flex items-center justify-between rounded-lg border border-sky-200/60 bg-sky-50/60 px-3 py-2 text-xs text-sky-900 shadow-2xs">
            <span className="flex items-center gap-1.5 font-medium">
              <Wrench className="h-3.5 w-3.5 text-sky-600" /> Accesorios y componentes
              <span className="text-[10px] font-normal text-sky-700">(incluido)</span>
            </span>
            <span className="font-semibold text-sky-950 font-mono">
              {formatBs(numAccesorios)}
            </span>
          </div>
        )}

        {/_ Total Final a Pagar _/}
        <div className="flex items-center justify-between rounded-lg border border-[var(--brand)]/30 bg-[var(--brand-light)] px-3 py-2.5 text-sm font-bold text-slate-900">
          <span className="flex items-center gap-1.5 text-xs uppercase tracking-wider text-[var(--brand-dark)]">
            <Receipt className="h-4 w-4" /> Total a pagar
          </span>
          <span className="text-base font-black text-[var(--brand)] font-mono">
            {formatBs(totalCalculado)}
          </span>
        </div>
      </div>
    </div>
  );
}

import { Ticket } from "lucide-react";
import type { TicketComprobanteProps } from "../../types/voucher.types";
import type { TipoMontoPago } from "../VoucherSeleccionOpciones";
import { TicketEncabezadoEmpresa } from "./TicketEncabezadoEmpresa";
import { TicketInfoPedido } from "./TicketInfoPedido";
import { TicketClienteEntrega } from "./TicketClienteEntrega";
import { TicketDetalleTrabajo } from "./TicketDetalleTrabajo";
import { TicketTotalesAnticipo } from "./TicketTotalesAnticipo";
import { TicketPagoQR } from "./TicketPagoQR";
import { TicketPagoEfectivo } from "./TicketPagoEfectivo";
import { TicketNotasLegales } from "./TicketNotasLegales";
import { TicketCodigoBarras } from "./TicketCodigoBarras";
import { TicketAcciones } from "./TicketAcciones";

interface TicketComprobanteExtraProps {
/\*_ Monto elegido por el cliente cuando el método es QR ("anticipo" 50% o "total" 100%) _/
tipoMontoPago?: TipoMontoPago | null;
}

export function TicketComprobante(props: TicketComprobanteProps & TicketComprobanteExtraProps) {
const fechaObj =
typeof props.fechaEmision === "string"
? new Date(props.fechaEmision)
: props.fechaEmision ?? new Date();

const nombreEmpresaSeguro = props.empresaNombre ?? props.empresa?.nombre ?? "EMPRESA";
const pagoVerificado = Boolean(props.verificado);

const numPiezas = Number(props.subtotalOrden) || 0;
const numEnvio = Number(props.costoEnvio) || 0;
const numDiseno = Number(props.costoDiseno) || 0;
const totalCalculado = numPiezas + numEnvio + numDiseno;

// 🔩 Total de accesorios de la orden — solo informativo,
// ya incluido dentro de numPiezas (props.subtotalOrden).
const costoAccesoriosOrden = props.filasComprobante.reduce(
(acc, f) => acc + (Number(f.costoAccesorios) || 0),
0
);

const esPagoTotalQR = props.metodoPago === "qr" && props.tipoMontoPago === "total";
const porcentajeAnticipo = esPagoTotalQR ? 100 : 50;
const anticipoCalculado = (totalCalculado \* porcentajeAnticipo) / 100;
const saldoCalculado = totalCalculado - anticipoCalculado;
const mostrarDesglose = !esPagoTotalQR;

return (
<div className="space-y-4">
<div className="flex items-center justify-between">
<p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-900">
<Ticket className="h-4 w-4 text-[var(--brand)]" /> 3. Tu comprobante de pedido
</p>
</div>

      <div className="relative mx-auto max-w-md space-y-4">
        <div className="overflow-hidden rounded-2xl bg-white shadow-md ring-1 ring-slate-200">
          <TicketEncabezadoEmpresa
            empresaNombre={nombreEmpresaSeguro}
            empresa={props.empresa ?? undefined}
            voucherData={props.voucherData ?? undefined}
          />

          <TicketInfoPedido
            codigoPedido={props.codigoPedido ?? "S/N"}
            fechaEmision={fechaObj}
            atendidoPor={props.atendidoPor}
          />

          <TicketClienteEntrega
            nombreCliente={props.nombreCliente ?? ""}
            clienteDocumento={props.clienteDocumento}
            clienteTelefono={props.clienteTelefono}
            tipoEntrega={props.tipoEntrega}
          />

          <TicketDetalleTrabajo filas={props.filasComprobante} />

          <TicketTotalesAnticipo
            metodoEnvio={props.tipoEntrega ?? undefined}
            costoEnvio={props.costoEnvio}
            costoDiseno={props.costoDiseno}
            costoAccesorios={costoAccesoriosOrden}
            subtotalOrden={props.subtotalOrden}
            montoAnticipo={anticipoCalculado}
            montoSaldo={saldoCalculado}
            porcentajeAnticipo={porcentajeAnticipo}
            mostrarDesglose={mostrarDesglose}
          />

          <TicketPagoQR
            visible={props.metodoPago === "qr"}
            qrImagenSrc={props.qrImagenSrc ?? ""}
            comprobanteArchivo={props.comprobanteArchivo}
            verificado={pagoVerificado}
          />

          <TicketPagoEfectivo
            visible={props.metodoPago === "efectivo"}
            pedidoConfirmadoEfectivo={props.pedidoConfirmadoEfectivo}
            verificado={pagoVerificado}
            montoAnticipo={totalCalculado * 0.5}
            empresaNombre={nombreEmpresaSeguro}
            direccionLocal={props.direccionLocal ?? ""}
          />

          <TicketNotasLegales notas={props.notasLegales ?? []} />
          <TicketCodigoBarras codigoPedido={props.codigoPedido ?? "S/N"} />
        </div>

        {!pagoVerificado && (
          <TicketAcciones
            metodoPago={props.metodoPago}
            tipoMontoPago={props.tipoMontoPago}
            comprobanteArchivo={props.comprobanteArchivo}
            pedidoConfirmadoEfectivo={props.pedidoConfirmadoEfectivo}
            fileInputRef={props.fileInputRef}
            onComprobanteChange={props.onComprobanteChange}
            onSeleccionarComprobante={props.onSeleccionarComprobante}
            onConfirmarEfectivo={props.onConfirmarEfectivo}
            onCambiarOpciones={props.onCambiarOpciones}
          />
        )}
      </div>
    </div>

);
}

import { Banknote, FileText, Hash, Package, Receipt, Box, Palette, Wrench } from "lucide-react";
import type { FilaVoucher } from "../../types/voucher.types";
import { formatBs, formatCantidadUnidad } from "../../utils/voucherFormatters";
import { EncabezadoTabla } from "../shared/EncabezadoTabla";

interface TicketDetalleTrabajoProps {
filas: FilaVoucher[];
}

export function TicketDetalleTrabajo({ filas }: TicketDetalleTrabajoProps) {
return (
<div className="relative border-b-2 border-dashed border-slate-300 px-6 py-3">
<span className="absolute -left-3 top-1/2 h-6 w-6 -translate-y-1/2 rounded-full bg-slate-50" />
<span className="absolute -right-3 top-1/2 h-6 w-6 -translate-y-1/2 rounded-full bg-slate-50" />

      <p className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-900">
        <FileText className="h-3.5 w-3.5 text-[var(--brand)]" />
        Detalle del trabajo (Impresión 3D)
      </p>

      <table className="w-full text-left text-xs">
        <thead>
          <tr className="text-[10px] uppercase tracking-wider text-slate-400">
            <th className="pb-1.5 font-semibold">
              <EncabezadoTabla icon={Hash} label="Cant." />
            </th>
            <th className="pb-1.5 font-semibold">
              <EncabezadoTabla icon={Package} label="Descripción" />
            </th>
            <th className="pb-1.5 text-right font-semibold">
              <EncabezadoTabla icon={Banknote} label="Unit." align="right" />
            </th>
            <th className="pb-1.5 text-right font-semibold">
              <EncabezadoTabla icon={Receipt} label="Total" align="right" />
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {filas.map((fila, idx) => {
            const materialTexto = fila.material || "Sin material";
            const colorTexto = fila.color || "Sin color";

            return (
              <tr key={idx} className="align-top">
                <td className="py-2 pr-1 font-mono text-slate-500">{fila.cantidad}x</td>
                <td className="py-2 pr-2">
                  <div className="flex flex-wrap items-center gap-1.5 text-xs">
                    {/* Nombre de la pieza */}
                    <span className="font-semibold text-slate-900">
                      {fila.descripcion}
                    </span>

                    {/* Material */}
                    <span className="inline-flex items-center gap-1 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                      <Box className="h-3 w-3 text-amber-600" />
                      {materialTexto}
                    </span>

                    {/* Color y su viñeta Hexadecimal */}
                    <span className="inline-flex items-center gap-1 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                      <Palette className="h-3 w-3 text-[var(--brand)]" />
                      {colorTexto}
                      {fila.colorHex && (
                        <span className="inline-flex items-center gap-1 font-mono text-[9px] text-slate-400">
                          <span
                            className="inline-block h-2.5 w-2.5 rounded-full border border-slate-300 shadow-xs"
                            style={{ backgroundColor: fila.colorHex }}
                            title={fila.colorHex}
                          />
                        </span>
                      )}
                    </span>

                    {/* 🔩 Accesorios aplicados a esta pieza, con cantidad y unidad de medida */}
                    {fila.accesorios?.map((acc) => (
                      <span
                        key={acc.id}
                        className="inline-flex items-center gap-1 rounded bg-sky-50 px-1.5 py-0.5 text-[10px] font-medium text-sky-700"
                        title={acc.descripcion ?? undefined}
                      >
                        <Wrench className="h-3 w-3 text-sky-600" />
                        {formatCantidadUnidad(acc.cantidad, acc.unidadMedida)} {acc.nombre}
                        <span className="font-mono text-[9px] text-sky-500">
                          ({formatBs(acc.costoTotal)})
                        </span>
                      </span>
                    ))}
                  </div>
                </td>
                <td className="py-2 text-right font-mono text-slate-600">
                  {formatBs(fila.precioUnitario)}
                </td>
                <td className="py-2 text-right font-mono font-bold text-slate-900">
                  {formatBs(fila.total)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>

);
}

// src/features/voucher/components/ticket/TicketTotalesAnticipo.tsx

import { Receipt, Truck, Paintbrush, Layers, Wrench } from "lucide-react";
import { formatBs } from "../../utils/voucherFormatters";

interface TicketTotalesAnticipoProps {
metodoEnvio?: string | null;
costoEnvio?: number | string;
costoDiseno?: number | string;
costoAccesorios?: number | string;
subtotalOrden: number | string;
montoAnticipo?: number | string;
porcentajeAnticipo?: number | string;
montoSaldo?: number | string;
/\*_ false cuando el cliente eligió pagar el 100% por QR: oculta el desglose anticipo/saldo _/
mostrarDesglose?: boolean;
}

export function TicketTotalesAnticipo({
metodoEnvio,
costoEnvio = 0,
costoDiseno = 0,
costoAccesorios = 0,
subtotalOrden,
montoAnticipo,
porcentajeAnticipo = 50,
montoSaldo,
mostrarDesglose = true,
}: TicketTotalesAnticipoProps) {
const numPiezas = Number(subtotalOrden) || 0;
const numEnvio = Number(costoEnvio) || 0;
const numDiseno = Number(costoDiseno) || 0;
const numAccesorios = Number(costoAccesorios) || 0;
const numPorcentaje = Number(porcentajeAnticipo) || 50;

const totalCalculado = numPiezas + numEnvio + numDiseno;

const numAnticipo =
montoAnticipo !== undefined && montoAnticipo !== null
? Number(montoAnticipo)
: (totalCalculado \* numPorcentaje) / 100;

const numSaldo =
montoSaldo !== undefined && montoSaldo !== null
? Number(montoSaldo)
: totalCalculado - numAnticipo;

const tieneEnvio = numEnvio > 0 || Boolean(metodoEnvio);
const tieneDiseno = numDiseno > 0;
const tieneAccesorios = numAccesorios > 0;

return (
<div className="px-6 py-3 space-y-1.5 text-xs">
<div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-slate-600">
<span className="flex items-center gap-1.5">
<Layers className="h-3.5 w-3.5 text-slate-400" />
<span>Trabajo / Piezas</span>
</span>
<span className="font-mono font-medium text-slate-900">
{formatBs(numPiezas)}
</span>
</div>

      {tieneDiseno && (
        <div className="flex items-center justify-between rounded-lg bg-amber-50/60 border border-amber-200/50 px-3 py-2 text-amber-900">
          <span className="flex items-center gap-1.5 font-medium">
            <Paintbrush className="h-3.5 w-3.5 text-amber-600" />
            <span>Servicio de Diseño</span>
          </span>
          <span className="font-mono font-semibold text-amber-950">
            {formatBs(numDiseno)}
          </span>
        </div>
      )}

      {/* 🔩 Accesorios y componentes: desglose informativo — ya está
          contenido dentro de "Trabajo / Piezas", no se suma de nuevo. */}
      {tieneAccesorios && (
        <div className="flex flex-col gap-0.5">
          <div className="flex items-center justify-between rounded-lg bg-sky-50/60 border border-sky-200/50 px-3 py-2 text-sky-900">
            <span className="flex items-center gap-1.5 font-medium">
              <Wrench className="h-3.5 w-3.5 text-sky-600" />
              <span>Accesorios y componentes</span>
            </span>
            <span className="font-mono font-semibold text-sky-950">
              {formatBs(numAccesorios)}
            </span>
          </div>
          <p className="px-1 text-[9px] text-slate-400">
            Incluido dentro de &quot;Trabajo / Piezas&quot;.
          </p>
        </div>
      )}

      {tieneEnvio && (
        <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-slate-600">
          <span className="flex items-center gap-1.5">
            <Truck className="h-3.5 w-3.5 text-slate-400" />
            <span>
              Envío{metodoEnvio ? ` (${metodoEnvio})` : " a domicilio"}
            </span>
          </span>
          <span className="font-mono font-medium text-slate-900">
            {formatBs(numEnvio)}
          </span>
        </div>
      )}

      <div className="flex items-center justify-between rounded-lg border border-[var(--brand)]/30 bg-[var(--brand-light)] px-3 py-2.5 font-bold text-slate-900 mt-2">
        <span className="flex items-center gap-1.5 text-xs uppercase tracking-wider text-[var(--brand-dark)]">
          <Receipt className="h-4 w-4" /> Total a pagar
        </span>
        <span className="font-mono text-base font-black text-[var(--brand)]">
          {formatBs(totalCalculado)}
        </span>
      </div>

      {mostrarDesglose && (
        <div className="mt-2 rounded-lg bg-[var(--dark-bg)] px-3 py-2.5 text-white shadow-sm">
          <div className="flex justify-between font-bold">
            <span>Anticipo requerido ({numPorcentaje}%)</span>
            <span className="font-mono">{formatBs(numAnticipo)}</span>
          </div>
          <div className="mt-1 flex justify-between text-slate-300">
            <span>Saldo pendiente a la entrega</span>
            <span className="font-mono font-medium">{formatBs(numSaldo)}</span>
          </div>
        </div>
      )}
    </div>

);
}

si tengo este codigo tiene errores por que me esta mostrando directamente el precio_total de mi pieza lo que esta mal por que me esta mostrando
pieza A: importe: 116,95 Bs
pieza B: importe: 89,70 Bs
y ademas si esta sumando tambien mi precio_personalizacion 80bs
y tambien se esta sumando tambien mi Accesorios y componentes
(incluido): 53 bs
y mi total seria 286.65 Bs lo que esta mal solo deberia ser
mi PRECIO TOTAL ESTIMADO: 206,42 Bs

pieza A: importe deberia mostrarme mi importe de la pieza sin incluir en esa pieza ni precios Diseño y Modelado 3D ni precios Accesorios y componentes
(incluido) mi importe solo deberia ser 16.99 bs y para mi pieza B:12.37 bs

pasa lo mismo con mi TicketDetalleTrabajo.tsx y TicketTotalesAnticipo.tsx

quiero que me des mis codigos completos para que esten adaptados correctamente a mi codigos considerando que tengo este codigo:
// src/features/voucher/services/getCotizacionPorToken.ts
import { supabaseServer } from "@/lib/supabaseServer"; // 🔒 USAR SIEMPRE EL CLIENTE DEL SERVIDOR
import type {
CotizacionPublica,
PiezaDetalle,
EmpresaInfo,
VoucherData,
FilamentoInfo,
AccesorioAplicado,
} from "../types/voucher.types";

interface DBFilamento {
id: string;
material: string;
color: string;
color_hex?: string | null;
marca?: string | null;
}

// 🔩 Catálogo de accesorio (tabla `accesorios`)
interface DBAccesorioCatalogo {
nombre: string;
descripcion?: string | null;
unidad_medida?: string | null;
}

// 🔩 Renglón de la tabla puente `cotizacion_item_accesorios`
interface DBCotizacionItemAccesorio {
id: string;
accesorio_id: string;
cantidad: number;
costo_unitario_aplicado: number;
costo_total_accesorio: number; // columna GENERATED
accesorios: DBAccesorioCatalogo | DBAccesorioCatalogo[] | null;
}

interface DBCotizacionItem {
id: string;
nombre_pieza: string | null;
cantidad: number | null;
peso_gramos: number | null;
tiempo_impresion_horas: number | null;
tiempo_preparacion_minutos: number | null;
tiempo_postprocesado_minutos: number | null;
costo_material: number | null;
costo_energia: number | null;
costo_amortizacion: number | null;
costo_mantenimiento: number | null;
costo_mano_obra: number | null;
costo_subtotal_item: number | null;
filamento_id?: string | null;
imagen_url?: string | null;
filamentos: DBFilamento | DBFilamento[] | null;
cotizacion_item_accesorios?: DBCotizacionItemAccesorio[] | null;
}

interface DBConfiguracionEmpresa {
qr_pago_url?: string | null;
qr_pago_titular?: string | null;
}

interface DBEmpresa {
id: string;
nombre_comercial?: string | null;
razon_social?: string | null;
logo_url?: string | null;
garantia?: string | null;
sitio_web?: string | null;
nit?: string | null;
whatsapp?: string | null;
direccion_fiscal?: string | null;
instagram?: string | null;
facebook?: string | null;
ciudad?: string | null;
ubicacion_url?: string | null;
configuracion_empresa?: DBConfiguracionEmpresa | DBConfiguracionEmpresa[] | null;
}

// 🔩 Mapea los renglones de cotizacion_item_accesorios a AccesorioAplicado[]
function mapearAccesoriosPieza(item: DBCotizacionItem): AccesorioAplicado[] {
const raw = item.cotizacion_item_accesorios ?? [];
return raw.map((a) => {
const catalogo = Array.isArray(a.accesorios) ? a.accesorios[0] : a.accesorios;
return {
id: a.id,
accesorioId: a.accesorio_id,
nombre: catalogo?.nombre || "Accesorio",
descripcion: catalogo?.descripcion || null,
cantidad: Number(a.cantidad) || 0,
unidadMedida: catalogo?.unidad_medida || "unidad",
costoUnitario: Number(a.costo_unitario_aplicado) || 0,
costoTotal: Number(a.costo_total_accesorio) || 0,
};
});
}

function mapearPiezaItem(
item: DBCotizacionItem,
costoDirectoTotal: number,
costoFallosTotal: number,
montoGananciaTotal: number,
montoImpuestoTotal: number,
costoDisenoTotal: number // 🆕 Parámetro para prorratear correctamente el diseño
): PiezaDetalle {
const cantidad = Number(item.cantidad) || 1;

// Subtotal SIN mano de obra (así se guarda en costo_subtotal_item)
const subtotalSinManoObra = Number(item.costo_subtotal_item) || 0;

// 🔧 item.costo_mano_obra viene guardado como valor unitario
const manoObraPieza = (Number(item.costo_mano_obra) || 0) \* cantidad;

// 🔧 Base real: incluye materiales, energía, amortización, mantenimiento Y la mano de obra
const subtotalDirecto = subtotalSinManoObra + manoObraPieza;

const proporcionPct = costoDirectoTotal > 0 ? subtotalDirecto / costoDirectoTotal : 0;
const costoFallosPieza = costoFallosTotal _ proporcionPct;
const montoGananciaPieza = montoGananciaTotal _ proporcionPct;
const personalizacionPieza = costoDisenoTotal _ proporcionPct; // 🆕 Prorrateo de diseño
const impuestoPieza = montoImpuestoTotal _ proporcionPct;

const costoBasePieza = subtotalDirecto + costoFallosPieza;

// 🔩 Accesorios de esta pieza
const accesorios = mapearAccesoriosPieza(item);
const costoAccesoriosTotal = accesorios.reduce((acc, a) => acc + a.costoTotal, 0);

const precioTotalPieza =
subtotalDirecto > 0
? costoBasePieza + montoGananciaPieza + personalizacionPieza + impuestoPieza + costoAccesoriosTotal // 🆕 Se incluye diseño y accesorios
: subtotalDirecto;

const rawFilamento = Array.isArray(item.filamentos)
? item.filamentos[0]
: item.filamentos;

const filamento: FilamentoInfo | null =
rawFilamento && rawFilamento.material
? {
id: rawFilamento.id,
material: rawFilamento.material,
color: rawFilamento.color,
color_hex: rawFilamento.color_hex || null,
marca: rawFilamento.marca || null,
}
: null;

return {
id: item.id,
nombre_pieza: item.nombre_pieza || "Pieza sin nombre",
cantidad,
precio_total_pieza: precioTotalPieza,
imagen_url: item.imagen_url || null,
peso_gramos: item.peso_gramos ? Number(item.peso_gramos) : null,
tiempo_impresion_horas: item.tiempo_impresion_horas ? Number(item.tiempo_impresion_horas) : null,
tiempo_preparacion_minutos: item.tiempo_preparacion_minutos ? Number(item.tiempo_preparacion_minutos) : null,
tiempo_postprocesado_minutos: item.tiempo_postprocesado_minutos ? Number(item.tiempo_postprocesado_minutos) : null,
filamento_id: item.filamento_id || filamento?.id || null,
filamento,
accesorios,
costo_accesorios_total: costoAccesoriosTotal,
costo_material: Number(item.costo_material) || 0,
costo_mano_obra: manoObraPieza, // Mostramos la mano de obra total del ítem
costo_depreciacion: Number(item.costo_amortizacion) || 0,
costo_energia: Number(item.costo_energia) || 0,
costo_mantenimiento: Number(item.costo_mantenimiento) || 0,
subtotal_directo: subtotalDirecto,
proporcion_pct: proporcionPct \* 100,
costo_fallos_pieza: costoFallosPieza,
costo_base_pieza: costoBasePieza,
monto_ganancia_pieza: montoGananciaPieza,
};
}

export async function getCotizacionPorToken(token: string): Promise<CotizacionPublica | null> {
try {
// 🔒 Usamos supabaseServer para saltarnos las restricciones RLS con permisos de servidor
const { data, error } = await supabaseServer
.from("cotizaciones")
.select(`         id,
        created_at,
        codigo_cotizacion,
        cliente_nombre,
        cliente_contacto,
        costo_directo_total,
        costo_indirecto_total,
        costo_fallos_total,
        costo_diseno_total,
        subtotal_costo_base,
        monto_ganancia,
        monto_impuesto,
        precio_final,
        margen_ganancia_aplicado_pct,
        estado,
        notas,
        imagen_referencia_url,
        voucher_data,
        empresa:empresas (
          id,
          nombre_comercial,
          razon_social,
          logo_url,
          garantia,
          sitio_web,
          nit,
          whatsapp,
          direccion_fiscal,
          instagram,
          facebook,
          ciudad,
          ubicacion_url,
          configuracion_empresa (
            qr_pago_url,
            qr_pago_titular
          )
        ),
        cotizacion_items (
          id,
          nombre_pieza,
          cantidad,
          peso_gramos,
          tiempo_impresion_horas,
          tiempo_preparacion_minutos,
          tiempo_postprocesado_minutos,
          costo_material,
          costo_energia,
          costo_amortizacion,
          costo_mantenimiento,
          costo_mano_obra,
          costo_subtotal_item,
          filamento_id,
          imagen_url,
          filamentos (
            id,
            material,
            color,
            color_hex,
            marca
          ),
          cotizacion_item_accesorios (
            id,
            accesorio_id,
            cantidad,
            costo_unitario_aplicado,
            costo_total_accesorio,
            accesorios (
              nombre,
              descripcion,
              unidad_medida
            )
          )
        )
      `)
.eq("token_publico", token)
.single();

    if (error || !data) {
      console.error("[Voucher Service] Error al consultar la cotización:", error);
      return null;
    }

    const voucherDataObj = (data.voucher_data as VoucherData) || null;

    const costoDirectoTotal = Number(data.costo_directo_total) || 0;
    const costoFallosTotal = Number(data.costo_fallos_total) || 0;
    const montoGananciaTotal = Number(data.monto_ganancia) || 0;
    const montoImpuestoTotal = Number(data.monto_impuesto) || 0;
    const costoDisenoTotal = Number(data.costo_diseno_total) || 0; // 🆕 Extracción del diseño total

    const rawItems = (data.cotizacion_items as unknown as DBCotizacionItem[]) || [];
    const piezasMapeadas = rawItems.map((item) =>
      mapearPiezaItem(
        item,
        costoDirectoTotal,
        costoFallosTotal,
        montoGananciaTotal,
        montoImpuestoTotal,
        costoDisenoTotal // 🆕 Se pasa el costo de diseño al mapeador
      )
    );

    const rawEmpresa = (Array.isArray(data.empresa) ? data.empresa[0] : data.empresa) as DBEmpresa | null;

    const rawConfig = rawEmpresa
      ? (Array.isArray(rawEmpresa.configuracion_empresa)
          ? rawEmpresa.configuracion_empresa[0]
          : rawEmpresa.configuracion_empresa)
      : null;

    const empresaMapeada: EmpresaInfo | null = rawEmpresa
      ? {
          id: rawEmpresa.id,
          nombre: rawEmpresa.nombre_comercial || rawEmpresa.razon_social || "Empresa",
          nombre_comercial: rawEmpresa.nombre_comercial,
          razon_social: rawEmpresa.razon_social,
          logo_url: rawEmpresa.logo_url,
          garantia: rawEmpresa.garantia,
          sitio_web: rawEmpresa.sitio_web,
          nit: rawEmpresa.nit,
          telefono: rawEmpresa.whatsapp || null,
          whatsapp_url: rawEmpresa.whatsapp ? `https://wa.me/${rawEmpresa.whatsapp}` : null,
          direccion: rawEmpresa.direccion_fiscal || null,
          ciudad: rawEmpresa.ciudad || null,
          instagram_url: rawEmpresa.instagram || null,
          facebook_url: rawEmpresa.facebook || null,
          ubicacion_url: rawEmpresa.ubicacion_url || null,
          qr_pago_url: rawConfig?.qr_pago_url || null,
          qr_pago_titular: rawConfig?.qr_pago_titular || null,
        }
      : null;

    return {
      id: data.id,
      creado_en: data.created_at,
      codigo_cotizacion: data.codigo_cotizacion ? String(data.codigo_cotizacion) : null,
      precio_final: Number(data.precio_final) || 0,
      monto_impuesto: data.monto_impuesto ? Number(data.monto_impuesto) : null,
      costo_diseno_total: costoDisenoTotal,
      costo_directo_total: costoDirectoTotal,
      costo_indirecto_total: Number(data.costo_indirecto_total) || 0,
      costo_fallos_total: costoFallosTotal,
      subtotal_costo_base: Number(data.subtotal_costo_base) || 0,
      monto_ganancia: montoGananciaTotal,
      margen_ganancia_aplicado_pct: Number(data.margen_ganancia_aplicado_pct) || 0,
      cliente_nombre: data.cliente_nombre || null,
      cliente_contacto: data.cliente_contacto || null,
      estado: data.estado || null,
      notas: data.notas || null,
      imagen_referencia_url: data.imagen_referencia_url || voucherDataObj?.productImageUri || null,
      piezas: piezasMapeadas,
      empresa: empresaMapeada,
      voucher_data: voucherDataObj,
    };

} catch (err) {
console.error("[Voucher Service] Excepción no controlada:", err);
return null;
}
}

import type { RefObject, ChangeEvent } from "react";

export type TipoEntrega = "recoger" | "domicilio";
export type MetodoPago = "efectivo" | "qr";
export type TipoMontoPago = "anticipo" | "total";
export type EstadoPagoPedido = "sin_pagar" | "anticipo" | "pagado";
export type TipoPagoRegistro = "anticipo" | "pago_final";
export type Tema = "rosa" | "morado";
export type TabId = "general" | string;

// ==========================================
// DTOs & Interfaces de Pago / Pedido
// ==========================================

export interface CrearPedidoDesdeCotizacionDTO {
cotizacionId: string;
empresaId: string;
clienteId?: string | null;
envioTipo?: TipoEntrega | string | null;
creadoPor?: string | null;
piezaDescripcion: string;
pagoTotal: number;
pagoAnticipoPct?: number;
}

export interface ActualizarOpcionesPedidoDTO {
envioTipo?: TipoEntrega | string | null;
envioCosto?: number | null;
pagoTotal?: number | null;
pagoAnticipoPct?: number;
envioDireccion?: string | null;
envioUbicacionUrl?: string | null;
}

export interface RegistrarPagoPedidoDTO {
tipo: TipoPagoRegistro;
metodo: MetodoPago;
comprobanteUrl?: string | null;
montoEsperado?: number;
}

export interface PedidoExistente {
id: string;
estado: string;
envio_tipo: string | null;
envio_costo: number | null;
envio_direccion: string | null;
envio_ubicacion_url: string | null;
pago_total: number | null;
pago_monto_cobrado: number | null;
pago_estado: EstadoPagoPedido | string | null;
}

export interface UltimoPago {
id: string;
metodo: MetodoPago;
tipo: TipoPagoRegistro | string;
monto: number;
comprobante_url: string | null;
verificado: boolean;
}

// ==========================================
// Dominios Principales (Filamento, Accesorios, Pieza, Empresa)
// ==========================================

export interface FilamentoInfo {
id: string;
material: string;
color: string;
color_hex?: string | null;
marca?: string | null;
}

/\*\*

- 🔩 Accesorio aplicado a una pieza (proviene de cotizacion_item_accesorios
- - su catálogo accesorios). costoTotal ya viene calculado por la columna
- generada `costo_total_accesorio` (cantidad _ costo_unitario_aplicado).
  _/
  export interface AccesorioAplicado {
  id: string;
  accesorioId: string;
  nombre: string;
  descripcion?: string | null;
  cantidad: number;
  unidadMedida: string;
  costoUnitario: number;
  costoTotal: number;
  }

export interface PiezaDetalle {
id: string;
nombre_pieza: string;
cantidad: number;
precio_total_pieza: number;
imagen_url?: string | null;

filamento_id?: string | null;
filamento?: FilamentoInfo | null;

// 🔩 Accesorios aplicados a esta pieza (ya incluidos dentro de
// precio_total_pieza / costo_subtotal_item — ver mapearPiezaItem)
accesorios: AccesorioAplicado[];
costo_accesorios_total: number;

peso_gramos?: number | null;
tiempo_impresion_horas?: number | null;
tiempo_preparacion_minutos?: number | null;
tiempo_postprocesado_minutos?: number | null;

costo_material: number;
costo_mano_obra: number;
costo_depreciacion: number;
costo_energia: number;
costo_mantenimiento: number;
subtotal_directo: number;
proporcion_pct: number;
costo_fallos_pieza: number;
costo_base_pieza: number;
monto_ganancia_pieza: number;
}

export interface EmpresaInfo {
id: string;
nombre: string;
nombre_comercial?: string | null;
razon_social?: string | null;
logo_url?: string | null;
garantia?: string | null;
sitio_web?: string | null;
nit?: string | null;
telefono?: string | null;
direccion?: string | null;
ciudad?: string | null;
whatsapp_url?: string | null;
tiktok_url?: string | null;
instagram_url?: string | null;
facebook_url?: string | null;
ubicacion_url?: string | null;
qr_pago_url?: string | null;
qr_pago_titular?: string | null;
}

export interface VoucherPolicy {
label: string;
text: string;
}

export interface VoucherData {
documentTitle?: string | null;
companyTagline?: string | null;
validityLabel?: string | null;
footerNote?: string | null;
logoUri?: string | null;
productImageUri?: string | null;
policies?: VoucherPolicy[] | null;
garantiaDias?: number | null;
notasLegales?: string[] | null;
}

export interface CotizacionPublica {
id: string;
creado_en: string;
codigo_cotizacion?: string | null;
precio_final: number;
monto_impuesto?: number | null;
porcentaje_impuesto?: number | null;
costo_diseno_total: number;
costo_directo_total: number;
costo_indirecto_total: number;
costo_fallos_total: number;
subtotal_costo_base: number;
monto_ganancia: number;
margen_ganancia_aplicado_pct: number;
cliente_nombre?: string | null;
cliente_contacto?: string | null;
estado?: string | null;
notas?: string | null;
imagen_referencia_url?: string | null;
piezas: PiezaDetalle[];
empresa?: EmpresaInfo | null;
voucher_data?: VoucherData | null;
}

export interface FilaVoucher {
pieza: PiezaDetalle;
descripcion: string;
cantidad: number;
precioUnitario: number;
total: number;
material: string;
color: string;
colorHex?: string | null;
materialColor: string;
detalleTecnico?: string | null;

// 🔩 Desglose de accesorios de esta fila/pieza (informativo — ya incluido en `total`)
accesorios: AccesorioAplicado[];
costoAccesorios: number;
}

// ==========================================
// Props de Componentes
// ==========================================

export interface VoucherPublicoProps {
cotizacion: CotizacionPublica;
onAceptarPedido?: () => void;
onCancelarPedido?: () => void;
clienteNombre?: string;
clienteDocumento?: string;
clienteTelefono?: string;
atendidoPor?: string;
numeroPedido?: string;
qrPagoUri?: string;
ubicacionLocal?: string;
ubicacionMapsUrl?: string;
onSubirComprobante?: (archivo: File) => void;
onConfirmarPedidoEfectivo?: () => void;
instagramUrl?: string;
whatsappUrl?: string;
facebookUrl?: string;
tiktokUrl?: string;
}

export interface VoucherTablaResumenProps {
filas: FilaVoucher[];
costoDisenoTotal?: number | null;
subtotal: number;
montoImpuesto: number;
total: number;
}

export interface VoucherHeaderProps {
empresaNombre?: string | null;
empresa?: EmpresaInfo | null;
voucherData?: VoucherData | null;
creadoEn?: string;
tema: Tema;
onAlternarTema: () => void;
}

export interface TicketComprobanteProps {
empresa?: EmpresaInfo | null;
empresaNombre?: string | null;
voucherData?: VoucherData | null;
codigoPedido?: string | null;
fechaEmision?: Date | string;
atendidoPor?: string;
nombreCliente?: string | null;
clienteDocumento?: string;
clienteTelefono?: string;
tipoEntrega: TipoEntrega | null;
filasComprobante: FilaVoucher[];
subtotalOrden: number;
montoImpuestoOrden: number;
costoEnvio: number;
costoDiseno?: number | string;
totalConEnvio: number;
montoAnticipo: number;
montoSaldo: number;
metodoPago: MetodoPago | null;
tipoMontoPago?: TipoMontoPago | null;
qrImagenSrc?: string | null;
comprobanteArchivo: File | null;
pedidoConfirmadoEfectivo: boolean;
verificado?: boolean;
direccionLocal?: string | null;
notasLegales?: string[] | null;
fileInputRef: RefObject<HTMLInputElement>;
onSeleccionarComprobante: () => void;
onComprobanteChange: (
e: ChangeEvent<HTMLInputElement>,
tipoMontoPago?: TipoMontoPago | null
) => void;
onConfirmarEfectivo: () => void;
onCambiarOpciones: () => void;
}

//src/features/voucher/utils/voucherFormatters.ts
import type { PiezaDetalle, FilaVoucher } from "../types/voucher.types";

export function formatBs(monto: number): string {
const numero = new Intl.NumberFormat("es-BO", {
minimumFractionDigits: 2,
maximumFractionDigits: 2,
}).format(monto);
return `${numero} Bs`;
}

export function formatFecha(iso?: string): string {
if (!iso) return formatFecha(new Date().toISOString());
try {
return new Date(iso).toLocaleDateString("es-BO", {
day: "numeric",
month: "long",
year: "numeric",
});
} catch {
return iso;
}
}

export function formatFechaHora(fecha: Date): string {
const fechaTexto = fecha.toLocaleDateString("es-BO", {
day: "2-digit",
month: "2-digit",
year: "numeric",
});
const horaTexto = fecha.toLocaleTimeString("es-BO", {
hour: "2-digit",
minute: "2-digit",
hour12: false,
});
return `${fechaTexto} · ${horaTexto}`;
}

/\*\*

- 🔩 Formatea cantidad + unidad de medida de un accesorio de forma legible.
- Ej: (2, "unidad") -> "2 unidades" | (1.5, "metro") -> "1.5 metro"
  \*/
  export function formatCantidadUnidad(cantidad: number, unidadMedida?: string | null): string {
  const unidad = (unidadMedida || "unidad").trim().toLowerCase();
  if (unidad === "unidad") {
  return `${cantidad} ${cantidad === 1 ? "unidad" : "unidades"}`;
  }
  return `${cantidad} ${unidad}`;
  }

export function detalleTecnicoPieza(p: PiezaDetalle): string | null {
const partes: string[] = [];
if (typeof p.peso_gramos === "number" && p.peso_gramos > 0) {
partes.push(`Peso: ~${p.peso_gramos}g`);
}
if (typeof p.tiempo_impresion_horas === "number" && p.tiempo_impresion_horas > 0) {
partes.push(`Tiempo: ${p.tiempo_impresion_horas}h`);
}
return partes.length > 0 ? partes.join(" · ") : null;
}

export function mapearPiezaAFilaVoucher(pieza: PiezaDetalle): FilaVoucher {
const material = pieza.filamento?.material || "PLA";
const color = pieza.filamento?.color || "Estándar";
const colorHex = pieza.filamento?.color_hex || null;

return {
pieza,
descripcion: pieza.nombre_pieza,
cantidad: pieza.cantidad,
precioUnitario: pieza.cantidad > 0 ? pieza.precio_total_pieza / pieza.cantidad : 0,
total: pieza.precio_total_pieza,
material,
color,
colorHex,
materialColor: `${material} - ${color}`,
detalleTecnico: detalleTecnicoPieza(pieza),
accesorios: pieza.accesorios ?? [],
costoAccesorios: pieza.costo_accesorios_total ?? 0,
};
}

export function mapearPiezasAFilasVoucher(piezas: PiezaDetalle[]): FilaVoucher[] {
if (!Array.isArray(piezas)) return [];
return piezas.map(mapearPiezaAFilaVoucher);
}

y tengo este codigo para calcular cotizacion en mi app:
import {
ConfiguracionEmpresa,
CotizacionMultiItemInput,
DesglosePiezaResultado,
ReglaMargenGanancia,
ResultadoCotizacion,
} from "../types";

function obtenerMargenAplicable(
reglaMargenId?: string,
config?: ConfiguracionEmpresa,
reglasMargen?: ReglaMargenGanancia[],
margenOverridePct?: number,
): number {
if (
margenOverridePct !== undefined &&
margenOverridePct !== null &&
!isNaN(Number(margenOverridePct))
) {
return Number(margenOverridePct);
}

if (reglaMargenId && reglasMargen && reglasMargen.length > 0) {
const reglaSeleccionada = reglasMargen.find(
(regla) => regla.id === reglaMargenId,
);
if (
reglaSeleccionada &&
reglaSeleccionada.margen_ganancia_pct !== undefined
) {
return Number(reglaSeleccionada.margen_ganancia_pct);
}
}

return Number(config?.margen_ganancia_defecto_pct ?? 30);
}

export function calcularCotizacion(
item: CotizacionMultiItemInput,
config: ConfiguracionEmpresa,
reglasMargen?: ReglaMargenGanancia[],
margenGananciaOverridePct?: number,
): ResultadoCotizacion {
const {
piezas,
tiempo_preparacion_minutos = 0,
tiempo_postprocesado_minutos = 0,
impresora,
filamento,
porcentaje_riesgo = 0,
precio_personalizacion = 0,
regla_margen_id,
} = item;

if (!piezas || piezas.length === 0) {
throw new Error("Debes agregar al menos una pieza para cotizar.");
}

// --------------------------------------------------------------------
// Tarifas base (compartidas por todas las piezas)
// --------------------------------------------------------------------
const capacidadRollo = Number(filamento?.capacidad_rollo_gramos || 0);
const costoCompraFilamento = Number(filamento?.costo_compra || 0);
const tasaHoraHombre = Number(config?.costo_mano_obra_hora || 0);
const vidaUtilHoras = Number(impresora?.vida_util_horas || 0);
const costoCompraImpresora = Number(impresora?.costo_compra || 0);
const potenciaKw = Number(impresora?.potencia_watts || 0) / 1000;
const costoKwh = Number(config?.costo_kwh || 0);

const horasTrabajoManual =
((Number(tiempo_preparacion_minutos) || 0) +
(Number(tiempo_postprocesado_minutos) || 0)) /
60;

// --------------------------------------------------------------------
// 1. COSTOS DIRECTOS POR PIEZA (Material, Depreciación y Energía - SIN mano de obra)
// + costo de accesorio propio de la pieza (si tiene), calculado APARTE.
// --------------------------------------------------------------------
const piezasCalculadas = piezas.map((p, idx) => {
const id = p.id || `pieza-${idx + 1}`;
const cantidadNum = Math.max(1, Number(p.cantidad) || 1);
const pesoGramosNum = Number(p.peso_gramos) || 0;
const horasImpresionTotal =
(Number(p.tiempo_impresion_horas) || 0) +
(Number(p.tiempo_impresion_minutos) || 0) / 60;

    const costo_material_a =
      capacidadRollo > 0
        ? pesoGramosNum * (costoCompraFilamento / capacidadRollo)
        : 0;

    const depreciacion_c =
      vidaUtilHoras > 0
        ? horasImpresionTotal * (costoCompraImpresora / vidaUtilHoras)
        : 0;

    const costo_energia_d = potenciaKw * horasImpresionTotal * costoKwh;

    const costo_subtotal_unit =
      costo_material_a + depreciacion_c + costo_energia_d;

    // 🔩 Accesorio de la pieza (opcional): costo_unitario_accesorio * cantidad
    // de ESTA pieza únicamente. No entra al costo directo ni recibe riesgo/
    // utilidad, igual que el precio de personalización.
    const tieneAccesorio = Boolean(
      p.tiene_accesorio && p.accesorio_nombre?.trim(),
    );
    const costoUnitarioAccesorio = tieneAccesorio
      ? Number(p.accesorio_costo_unitario) || 0
      : 0;
    const costoAccesorioTotalPieza = costoUnitarioAccesorio * cantidadNum;

    return {
      id,
      nombre_pieza: p.nombre_pieza || `Pieza ${idx + 1}`,
      cantidad: cantidadNum,
      peso_gramos: pesoGramosNum,
      tiempo_impresion_horas: Number(p.tiempo_impresion_horas) || 0,
      tiempo_impresion_minutos: Number(p.tiempo_impresion_minutos) || 0,
      costo_material_unit: costo_material_a,
      costo_amortizacion_unit: depreciacion_c,
      costo_energia_unit: costo_energia_d,
      costo_subtotal_unit,
      costo_material: costo_material_a * cantidadNum,
      costo_depreciacion: depreciacion_c * cantidadNum,
      costo_energia: costo_energia_d * cantidadNum,
      subtotal_directo_pieza: costo_subtotal_unit * cantidadNum,
      tiene_accesorio: tieneAccesorio,
      accesorio_nombre: tieneAccesorio ? p.accesorio_nombre!.trim() : undefined,
      accesorio_descripcion: tieneAccesorio
        ? p.accesorio_descripcion?.trim() || undefined
        : undefined,
      costo_accesorio_unit: costoUnitarioAccesorio,
      costo_accesorio_total: costoAccesorioTotalPieza,
    };

});

// --------------------------------------------------------------------
// 2. MANO DE OBRA: Costo FIJO del proyecto (calculado una sola vez)
// --------------------------------------------------------------------
const costo_mano_obra_total = horasTrabajoManual \* tasaHoraHombre;

const sumaSubtotalesPiezas = piezasCalculadas.reduce(
(acc, p) => acc + p.subtotal_directo_pieza,
0,
);

const subtotal_costo_directo_total =
sumaSubtotalesPiezas + costo_mano_obra_total;

const cantidadTotalUnidades = piezasCalculadas.reduce(
(acc, p) => acc + p.cantidad,
0,
);
const pesoTotalGramos = piezasCalculadas.reduce(
(acc, p) => acc + p.peso_gramos \* p.cantidad,
0,
);

// Suma de accesorios de TODAS las piezas que los tengan. Es un costo
// aparte: no forma parte del costo directo ni de la base de riesgo/utilidad.
const costoAccesoriosTotalProyecto = piezasCalculadas.reduce(
(acc, p) => acc + p.costo_accesorio_total,
0,
);

// --------------------------------------------------------------------
// 3. RIESGO (una sola vez, sobre el costo directo total)
// --------------------------------------------------------------------
const porcentajeRiesgoAplicado =
porcentaje_riesgo > 0
? porcentaje_riesgo
: Number(config?.tasa_fallo_defecto_pct || 0);
const fondo_riesgo_total =
subtotal_costo_directo_total \* (porcentajeRiesgoAplicado / 100);

const costo_base_total = subtotal_costo_directo_total + fondo_riesgo_total;

// --------------------------------------------------------------------
// 4. UTILIDAD, PERSONALIZACIÓN y ACCESORIOS (una sola vez, sobre el total)
// --------------------------------------------------------------------
const porcentajeUtilidad = obtenerMargenAplicable(
regla_margen_id,
config,
reglasMargen,
margenGananciaOverridePct,
);

const utilidad_h = porcentajeUtilidad / 100;
if (utilidad_h >= 1) {
throw new Error(
"El porcentaje de utilidad no puede ser igual o mayor al 100%.",
);
}

const precio_venta_base_total =
utilidad_h > 0 ? costo_base_total / (1 - utilidad_h) : costo_base_total;

const personalizacionNum = Number(precio_personalizacion) || 0;

// El costo de accesorios se suma directo al precio final, igual que la
// personalización: no recibe riesgo ni utilidad, es un costo aparte.
const precio_final_total =
precio_venta_base_total + personalizacionNum + costoAccesoriosTotalProyecto;

const monto_ganancia_total = precio_venta_base_total - costo_base_total;

// --------------------------------------------------------------------
// 5. Prorrateo informativo por pieza (Mano de obra, riesgo, utilidad, etc.)
// El costo de accesorio NO se prorratea: pertenece 100% a su propia pieza.
// --------------------------------------------------------------------
const piezasResultado: DesglosePiezaResultado[] = piezasCalculadas.map(
(p) => {
const proporcion =
sumaSubtotalesPiezas > 0
? p.subtotal_directo_pieza / sumaSubtotalesPiezas
: 0;

      const costo_mano_obra_pieza = costo_mano_obra_total * proporcion;
      const costo_fallos_pieza = fondo_riesgo_total * proporcion;
      const costo_base_pieza =
        p.subtotal_directo_pieza + costo_mano_obra_pieza + costo_fallos_pieza;
      const monto_ganancia_pieza = monto_ganancia_total * proporcion;
      const precio_personalizacion_pieza = personalizacionNum * proporcion;

      // El accesorio de esta pieza (si lo tiene) se suma directo, sin prorratear.
      const precio_total_pieza =
        costo_base_pieza +
        monto_ganancia_pieza +
        precio_personalizacion_pieza +
        p.costo_accesorio_total;

      return {
        ...p,
        costo_mano_obra: costo_mano_obra_pieza,
        costo_mano_obra_unit:
          p.cantidad > 0 ? costo_mano_obra_pieza / p.cantidad : 0,
        proporcion_pct: proporcion * 100,
        costo_fallos_pieza,
        costo_base_pieza,
        monto_ganancia_pieza,
        precio_personalizacion_pieza,
        precio_total_pieza,
        precio_unitario_pieza:
          p.cantidad > 0 ? precio_total_pieza / p.cantidad : 0,
      };
    },

);

// --------------------------------------------------------------------
// 6. RETORNO DE TOTALES Y DESGLOSE GLOBAL
// --------------------------------------------------------------------
const costoMaterialTotal = piezasCalculadas.reduce(
(a, p) => a + p.costo_material,
0,
);
const costoDepreciacionTotal = piezasCalculadas.reduce(
(a, p) => a + p.costo_depreciacion,
0,
);
const costoEnergiaTotal = piezasCalculadas.reduce(
(a, p) => a + p.costo_energia,
0,
);

return {
nombre_pieza: piezasCalculadas[0]?.nombre_pieza,
cantidad: cantidadTotalUnidades,
peso_gramos: pesoTotalGramos,
precio_por_pieza:
cantidadTotalUnidades > 0
? precio_final_total / cantidadTotalUnidades
: 0,
costo_total_proyecto: precio_final_total,
costo_directo_total: subtotal_costo_directo_total,
costo_indirecto_total: 0,
costo_fallos_total: fondo_riesgo_total,
subtotal_costo_base: costo_base_total,
monto_ganancia: monto_ganancia_total,
monto_impuesto: 0,
precio_final: precio_final_total,
margen_ganancia_aplicado_pct: porcentajeUtilidad,
precio_personalizacion: personalizacionNum,
costo_adicional_accesorios: costoAccesoriosTotalProyecto,
piezas: piezasResultado,
desglose: {
costo_material_unit:
cantidadTotalUnidades > 0
? costoMaterialTotal / cantidadTotalUnidades
: 0,
costo_filamento_unit:
cantidadTotalUnidades > 0
? costoMaterialTotal / cantidadTotalUnidades
: 0,
costo_energia_unit:
cantidadTotalUnidades > 0
? costoEnergiaTotal / cantidadTotalUnidades
: 0,
costo_amortizacion_unit:
cantidadTotalUnidades > 0
? costoDepreciacionTotal / cantidadTotalUnidades
: 0,
costo_mantenimiento_unit: 0,
costo_mano_obra_unit:
cantidadTotalUnidades > 0
? costo_mano_obra_total / cantidadTotalUnidades
: 0,
costo_subtotal_unit:
cantidadTotalUnidades > 0
? subtotal_costo_directo_total / cantidadTotalUnidades
: 0,
costo_subtotal_item: subtotal_costo_directo_total,
costo_material: costoMaterialTotal,
costo_energia: costoEnergiaTotal,
costo_depreciacion: costoDepreciacionTotal,
costo_mano_obra: costo_mano_obra_total,
costo_fallos: fondo_riesgo_total,
costo_accesorios: costoAccesoriosTotalProyecto,
subtotal_costo_base: costo_base_total,
subtotal_costo_directo: subtotal_costo_directo_total,
costo_total_unidad:
cantidadTotalUnidades > 0
? costo_base_total / cantidadTotalUnidades
: 0,
precio_unidad_sugerido:
cantidadTotalUnidades > 0
? precio_final_total / cantidadTotalUnidades
: 0,
precio_total_sugerido: precio_final_total,
margen_aplicado_pct: porcentajeUtilidad,
},
};
}
