export type PlanCodigo = 'BASICO' | 'LITE' | 'ESTANDAR';

export type PlanModulos = {
    sucursales: boolean;
    precios: boolean;
    cotizaciones: boolean;
    nuevaCotizacion: boolean;
    ninos: boolean;
    asistencia: boolean;
    emisionDte: boolean;
    serviciosAdicionales: boolean;
};

export type PlanConfig = {
    codigo: PlanCodigo;
    facturacionIntegrada: boolean;
    limiteNinos: number | null;
    limiteSucursales: number | null;
    modulos: PlanModulos;
};

export const PLAN_DEFAULTS: Record<PlanCodigo, Omit<PlanConfig, 'codigo'>> = {
    BASICO: {
        facturacionIntegrada: false,
        limiteNinos: 50,
        limiteSucursales: 1,
        modulos: {
            sucursales: true,
            precios: true,
            cotizaciones: true,
            nuevaCotizacion: true,
            ninos: true,
            asistencia: true,
            emisionDte: false,
            serviciosAdicionales: false,
        },
    },
    LITE: {
        facturacionIntegrada: false,
        limiteNinos: 75,
        limiteSucursales: 3,
        modulos: {
            sucursales: true,
            precios: true,
            cotizaciones: true,
            nuevaCotizacion: true,
            ninos: true,
            asistencia: true,
            emisionDte: true,
            serviciosAdicionales: true,
        },
    },
    ESTANDAR: {
        facturacionIntegrada: true,
        limiteNinos: null,
        limiteSucursales: null,
        modulos: {
            sucursales: true,
            precios: true,
            cotizaciones: true,
            nuevaCotizacion: true,
            ninos: true,
            asistencia: true,
            emisionDte: true,
            serviciosAdicionales: true,
        },
    },
};

export function normalizarPlanCodigo(valor?: string | null): PlanCodigo {
    if (!valor) return 'ESTANDAR';
    const upper = valor.toUpperCase().trim();
    if (upper === 'BASICO' || upper.includes('BASIC')) return 'BASICO';
    if (upper === 'LITE') return 'LITE';
    if (upper === 'ESTANDAR' || upper.includes('PREMIUM') || upper.includes('FULL') || upper === 'DEMO') return 'ESTANDAR';
    return 'ESTANDAR';
}

export function construirPlanPorDefecto(codigo: PlanCodigo): PlanConfig {
    const def = PLAN_DEFAULTS[codigo] || PLAN_DEFAULTS.ESTANDAR;
    return {
        codigo,
        facturacionIntegrada: def.facturacionIntegrada,
        limiteNinos: def.limiteNinos,
        limiteSucursales: def.limiteSucursales,
        modulos: { ...def.modulos },
    };
}

export function resolverPlanJardin(jardin?: { plan?: Partial<PlanConfig> | null; planVigente?: string | null } | null): PlanConfig {
    const codigoBase = normalizarPlanCodigo(jardin?.plan?.codigo || jardin?.planVigente);
    const defecto = construirPlanPorDefecto(codigoBase);

    if (!jardin?.plan) {
        return defecto;
    }

    const p = jardin.plan;
    return {
        codigo: normalizarPlanCodigo(p.codigo || codigoBase),
        facturacionIntegrada: typeof p.facturacionIntegrada === 'boolean' ? p.facturacionIntegrada : defecto.facturacionIntegrada,
        limiteNinos: p.limiteNinos !== undefined ? p.limiteNinos : defecto.limiteNinos,
        limiteSucursales: p.limiteSucursales !== undefined ? p.limiteSucursales : defecto.limiteSucursales,
        modulos: {
            sucursales: typeof p.modulos?.sucursales === 'boolean' ? p.modulos.sucursales : defecto.modulos.sucursales,
            precios: typeof p.modulos?.precios === 'boolean' ? p.modulos.precios : defecto.modulos.precios,
            cotizaciones: typeof p.modulos?.cotizaciones === 'boolean' ? p.modulos.cotizaciones : defecto.modulos.cotizaciones,
            nuevaCotizacion: typeof p.modulos?.nuevaCotizacion === 'boolean' ? p.modulos.nuevaCotizacion : defecto.modulos.nuevaCotizacion,
            ninos: typeof p.modulos?.ninos === 'boolean' ? p.modulos.ninos : defecto.modulos.ninos,
            asistencia: typeof p.modulos?.asistencia === 'boolean' ? p.modulos.asistencia : defecto.modulos.asistencia,
            emisionDte: typeof p.modulos?.emisionDte === 'boolean' ? p.modulos.emisionDte : defecto.modulos.emisionDte,
            serviciosAdicionales: typeof p.modulos?.serviciosAdicionales === 'boolean' ? p.modulos.serviciosAdicionales : defecto.modulos.serviciosAdicionales,
        },
    };
}
