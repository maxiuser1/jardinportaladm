import { Component, computed, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { form, FormRoot, FormField } from '@angular/forms/signals';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { MatCardModule } from '@angular/material/card';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatCheckboxModule } from '@angular/material/checkbox';

import { EDITAR_JARDIN_DEFAULT, EditarJardinForm } from './editar-jardin.types';
import { editarJardinSchema } from './editar-jardin.schema';
import { Errores } from '../../../../lib/components/errores/errores';
import { LogoUpload } from '../../shared/logo-upload/logo-upload';
import { environment } from '../../../../environments/environment';
import { JardinDetalleVm } from '@model/vm/adm/jardin-detalle-vm';
import { construirPlanPorDefecto, PlanCodigo, PlanConfig, PlanModulos, resolverPlanJardin } from '@model/plan-config';

const NOMBRES_MESES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
];

@Component({
  selector: 'app-editar-jardin',
  imports: [
    CommonModule,
    RouterModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatSelectModule,
    MatCardModule,
    MatProgressBarModule,
    MatProgressSpinnerModule,
    MatSlideToggleModule,
    MatCheckboxModule,
    FormRoot,
    FormField,
    Errores,
    LogoUpload,
  ],
  templateUrl: './editar-jardin.html',
  styleUrl: './editar-jardin.scss',
})
export class EditarJardin implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private http = inject(HttpClient);

  jardinId = this.route.snapshot.params['id'];
  model = signal<EditarJardinForm>(EDITAR_JARDIN_DEFAULT);
  cargando = signal(false);
  cargandoInicial = signal(true);
  guardandoLogo = signal(false);
  logoGuardado = signal(false);

  planConfig = signal<PlanConfig>(construirPlanPorDefecto('ESTANDAR'));

  readonly planesDisponibles: { codigo: PlanCodigo; nombre: string; resumen: string }[] = [
    { codigo: 'BASICO', nombre: 'BÁSICO', resumen: 'Hasta 50 niños y 1 sucursal. Módulos base sin Emisión DTE.' },
    { codigo: 'LITE', nombre: 'LITE', resumen: 'Hasta 75 niños y 3 sucursales. Incluye Emisión DTE (sin facturación integrada) y Servicios Adicionales.' },
    { codigo: 'ESTANDAR', nombre: 'ESTÁNDAR', resumen: 'Sin límite de niños ni sucursales. Incluye todos los módulos y Emisión DTE con facturación integrada.' },
  ];

  readonly modulosLista: { key: keyof PlanModulos; label: string; icon: string }[] = [
    { key: 'sucursales', label: 'Sucursales', icon: 'storefront' },
    { key: 'precios', label: 'Precios', icon: 'payments' },
    { key: 'cotizaciones', label: 'Bandeja de cotizaciones', icon: 'search' },
    { key: 'nuevaCotizacion', label: 'Nueva cotización', icon: 'add_circle_outline' },
    { key: 'ninos', label: 'Niños', icon: 'child_care' },
    { key: 'asistencia', label: 'Asistencia', icon: 'checklist' },
    { key: 'emisionDte', label: 'Emisión DTE', icon: 'receipt_long' },
    { key: 'serviciosAdicionales', label: 'Servicios adicionales', icon: 'room_service' },
  ];

  onPlanCodigoChange(codigo: PlanCodigo) {
    this.planConfig.set(construirPlanPorDefecto(codigo));
  }

  restaurarValoresPorDefectoPlan() {
    this.planConfig.set(construirPlanPorDefecto(this.planConfig().codigo));
  }

  onToggleSinLimiteNinos(sinLimite: boolean) {
    const def = construirPlanPorDefecto(this.planConfig().codigo);
    this.planConfig.update(p => ({
      ...p,
      limiteNinos: sinLimite ? null : (def.limiteNinos ?? 50),
    }));
  }

  onLimiteNinosInput(event: Event) {
    const val = parseInt((event.target as HTMLInputElement).value, 10);
    this.planConfig.update(p => ({
      ...p,
      limiteNinos: isNaN(val) || val < 1 ? 1 : val,
    }));
  }

  onToggleSinLimiteSucursales(sinLimite: boolean) {
    const def = construirPlanPorDefecto(this.planConfig().codigo);
    this.planConfig.update(p => ({
      ...p,
      limiteSucursales: sinLimite ? null : (def.limiteSucursales ?? 1),
    }));
  }

  onLimiteSucursalesInput(event: Event) {
    const val = parseInt((event.target as HTMLInputElement).value, 10);
    this.planConfig.update(p => ({
      ...p,
      limiteSucursales: isNaN(val) || val < 1 ? 1 : val,
    }));
  }

  onToggleFacturacionIntegrada(activa: boolean) {
    this.planConfig.update(p => ({
      ...p,
      facturacionIntegrada: activa,
    }));
  }

  onToggleModulo(key: keyof PlanModulos, activo: boolean) {
    this.planConfig.update(p => ({
      ...p,
      modulos: {
        ...p.modulos,
        [key]: activo,
      },
    }));
  }

  form = form(this.model, editarJardinSchema);

  // Opciones de selección para el periodo
  dias = Array.from({ length: 31 }, (_, i) => i + 1);

  mesesInicio = NOMBRES_MESES.map((nombre, index) => ({
    valor: index + 1,
    nombre: `${String(index + 1).padStart(2, '0')} - ${nombre}`
  }));

  mesesFin = [
    ...NOMBRES_MESES.map((nombre, index) => ({
      valor: index + 1,
      nombre: `${String(index + 1).padStart(2, '0')} - ${nombre}`
    })),
    ...NOMBRES_MESES.map((nombre, index) => ({
      valor: index + 13,
      nombre: `${String(index + 1).padStart(2, '0')} - ${nombre} (Año Siguiente)`
    }))
  ];

  diaDesde = signal<number>(1);
  mesDesde = signal<number>(1);
  diaHasta = signal<number>(31);
  mesHasta = signal<number>(12);

  esPeriodoTraslapado = computed(() => {
    return this.mesHasta() > 12 || this.mesHasta() < this.mesDesde();
  });

  actualizarPeriodoDesde() {
    const dd = String(this.diaDesde()).padStart(2, '0');
    const mm = String(this.mesDesde()).padStart(2, '0');
    this.form.periodoDesde().value.set(`${dd}-${mm}`);
  }

  actualizarPeriodoHasta() {
    const dd = String(this.diaHasta()).padStart(2, '0');
    const mesReal = ((this.mesHasta() - 1) % 12) + 1;
    const mm = String(mesReal).padStart(2, '0');
    this.form.periodoHasta().value.set(`${dd}-${mm}`);
  }

  onDiaDesdeChange(dia: number) {
    this.diaDesde.set(dia);
    this.actualizarPeriodoDesde();
  }

  onMesDesdeChange(mes: number) {
    this.mesDesde.set(mes);
    this.actualizarPeriodoDesde();
  }

  onDiaHastaChange(dia: number) {
    this.diaHasta.set(dia);
    this.actualizarPeriodoHasta();
  }

  onMesHastaChange(mes: number) {
    this.mesHasta.set(mes);
    this.actualizarPeriodoHasta();
  }

  async onLogoUrlChange(url: string) {
    this.form.estilosRutaLogo().value.set(url);
    this.logoGuardado.set(false);
    this.guardandoLogo.set(true);
    try {
      await firstValueFrom(
        this.http.patch(`${environment.api}adm/jardines/${this.jardinId}`, {
          estilos: {
            rutaLogo: url.trim(),
          },
        })
      );
      this.logoGuardado.set(true);
    } catch (err) {
      console.error('Error al guardar la URL del logo en el jardín:', err);
    } finally {
      this.guardandoLogo.set(false);
    }
  }

  onColorChange(field: 'estilosPrimary' | 'estilosSecondary' | 'estilosAccent', event: Event) {
    const input = event.target as HTMLInputElement;
    this.form[field]().value.set(input.value);
  }

  async ngOnInit() {
    try {
      const response = await firstValueFrom(
        this.http.get<{ vm: JardinDetalleVm }>(
          `${environment.api}adm/jardines/${this.jardinId}`
        )
      );
      if (response && response.vm) {
        const vm = response.vm;
        const periodoDesde = vm.periodo?.desde || '01-01';
        const periodoHasta = vm.periodo?.hasta || '31-12';

        const [dDesdeStr, mDesdeStr] = periodoDesde.split('-');
        const [dHastaStr, mHastaStr] = periodoHasta.split('-');

        const dDesde = parseInt(dDesdeStr, 10) || 1;
        const mDesde = parseInt(mDesdeStr, 10) || 1;
        const dHasta = parseInt(dHastaStr, 10) || 31;
        let mHasta = parseInt(mHastaStr, 10) || 12;

        if (mHasta < mDesde) {
          mHasta += 12; // Traslapado al año siguiente
        }

        this.diaDesde.set(dDesde);
        this.mesDesde.set(mDesde);
        this.diaHasta.set(dHasta);
        this.mesHasta.set(mHasta);

        this.model.set({
          nombreComercial: vm.nombreComercial,
          razonSocial: vm.razonSocial,
          ruc: vm.ruc,
          correoFacturacion: vm.correoFacturacion,
          responsablePago: vm.responsablePago,
          moneda: vm.moneda,
          codigoAutorizacionDescuento: vm.codigoAutorizacionDescuento || '',
          vigenciaCotizacion: vm.vigenciaCotizacion,
          periodoDesde,
          periodoHasta,
          estilosRutaLogo: vm.estilos?.rutaLogo || '',
          estilosPrimary: vm.estilos?.primary || '#4f46e5',
          estilosSecondary: vm.estilos?.secondary || '#0f172a',
          estilosAccent: vm.estilos?.accent || '#22c55e',
        });

        this.planConfig.set(resolverPlanJardin({ plan: vm.plan, planVigente: vm.planVigente }));
      }
    } catch (err) {
      console.error('Error al cargar datos del jardín:', err);
    } finally {
      this.cargandoInicial.set(false);
    }
  }

  async onSubmit(event: Event) {
    event.preventDefault();

    if (!this.form().valid() || this.cargando()) {
      return;
    }

    this.cargando.set(true);
    try {
      const raw = this.model();
      const payload = {
        nombreComercial: raw.nombreComercial,
        razonSocial: raw.razonSocial,
        ruc: raw.ruc,
        correoFacturacion: raw.correoFacturacion,
        responsablePago: raw.responsablePago,
        moneda: raw.moneda,
        codigoAutorizacionDescuento: raw.codigoAutorizacionDescuento.trim(),
        vigenciaCotizacion: raw.vigenciaCotizacion,
        periodo: {
          desde: raw.periodoDesde,
          hasta: raw.periodoHasta,
        },
        plan: this.planConfig(),
        estilos: {
          rutaLogo: raw.estilosRutaLogo.trim(),
          primary: raw.estilosPrimary || '#4f46e5',
          secondary: raw.estilosSecondary || '#0f172a',
          accent: raw.estilosAccent || '#22c55e',
        },
      };

      await firstValueFrom(
        this.http.patch(
          `${environment.api}adm/jardines/${this.jardinId}`,
          payload
        )
      );
      this.router.navigate(['/jardines']);
    } catch (err) {
      console.error('Error al actualizar el jardín:', err);
    } finally {
      this.cargando.set(false);
    }
  }
}
