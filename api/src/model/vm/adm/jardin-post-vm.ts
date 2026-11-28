import { PlanConfig } from '../../plan-config';

export type JardinPostVm = {
    id: string;
    nombreComercial: string;
    nombreSucursal: string;
    razonSocial: string;
    ruc: string;
    correoFacturacion: string;
    responsablePago: string;
    moneda: 'CLP' | 'UF';
    codigoAutorizacionDescuento: string | null;
    vigenciaCotizacion: number;
    periodo: {
        desde: string;
        hasta: string;
    };
    plan?: PlanConfig;
    usuarioNombres: string;
    usuarioApellidos: string;
    usuarioCorreo: string;
    usuarioClave: string;
    estilos: {
        rutaLogo: string;
        primary: string;
        secondary: string;
        accent: string;
    } | null;
}
