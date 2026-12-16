import { PlanConfig } from '../../plan-config';

export type JardinPatchVm = {
    nombreComercial?: string;
    razonSocial?: string;
    ruc?: string;
    correoFacturacion?: string;
    responsablePago?: string;
    moneda?: 'CLP' | 'UF';
    vigenciaCotizacion?: number;
    periodo?: {
        desde: string;
        hasta: string;
    };
    codigoAutorizacionDescuento?: string | null;
    plan?: PlanConfig;
    estilos?: {
        rutaLogo?: string;
        primary?: string;
        secondary?: string;
        accent?: string;
    };
}
