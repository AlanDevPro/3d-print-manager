// src/features/cotizacion/hooks/useValidacionSecuencial.ts
import { useMemo } from "react";

import {
  validarSecuenciaCotizacion,
  type EntradaValidacionSecuencia,
  type ResultadoValidacionSecuencial,
} from "@/features/cotizacion/utils/validarSecuenciaCotizacion";

export type EntradaValidacion = EntradaValidacionSecuencia;

export function useValidacionSecuencial(
  entrada: EntradaValidacionSecuencia,
): ResultadoValidacionSecuencial {
  const { form, piezas, impresoras, reglasMargen, esPersonalizado } = entrada;

  return useMemo(
    () =>
      validarSecuenciaCotizacion({
        form,
        piezas,
        impresoras,
        reglasMargen,
        esPersonalizado,
      }),
    [form, piezas, impresoras, reglasMargen, esPersonalizado],
  );
}
