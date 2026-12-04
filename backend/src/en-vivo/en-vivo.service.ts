import { Injectable, Logger, OnApplicationBootstrap, OnModuleDestroy } from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import type { ChangeStream } from 'mongodb';
import { Connection } from 'mongoose';
import { filter, interval, map, merge, Observable, Subject, takeUntil } from 'rxjs';

export interface Cambio {
  tipo: 'envios' | 'solicitudes';
  guia: string;
}

// MongoDB avisa cada vez que cambia un documento (change stream) y este
// servicio reparte el aviso a las páginas abiertas. No hay que preguntar
// cada pocos segundos si algo cambió.
@Injectable()
export class EnVivoService implements OnApplicationBootstrap, OnModuleDestroy {
  private readonly cambios = new Subject<Cambio>();
  private readonly cierre = new Subject<void>();
  private flujo?: ChangeStream;
  private reintento?: NodeJS.Timeout;

  constructor(@InjectConnection() private readonly conexion: Connection) {}

  onApplicationBootstrap() {
    this.escuchar();
  }

  private escuchar() {
    this.flujo = this.conexion.db!.watch(
      [
        {
          $match: {
            'ns.coll': { $in: ['envios', 'solicitudes'] },
            operationType: { $in: ['insert', 'update'] },
          },
        },
        // Solo sale la guía: los datos personales no viajan en el aviso
        { $project: { 'ns.coll': 1, 'fullDocument.guia': 1 } },
      ],
      { fullDocument: 'updateLookup' },
    );
    this.flujo.on('change', (cambio) => {
      if (!('fullDocument' in cambio) || !cambio.fullDocument) return;
      this.cambios.next({
        tipo: (cambio as { ns: { coll: Cambio['tipo'] } }).ns.coll,
        guia: cambio.fullDocument.guia,
      });
    });
    this.flujo.on('error', (error) => {
      new Logger('EnVivo').warn(`Se cortó el aviso de cambios: ${error.message}`);
      this.flujo?.close().catch(() => {});
      this.reintento = setTimeout(() => this.escuchar(), 5000);
    });
  }

  // Con guía, solo los cambios de ese paquete; sin guía, todos
  avisos(guia?: string): Observable<{ type?: string; data: object | string }> {
    return merge(
      this.cambios.pipe(
        filter((c) => !guia || c.guia === guia),
        map((data) => ({ data })),
      ),
      // Mantiene abierta la conexión cuando no hay novedades
      interval(25_000).pipe(map(() => ({ type: 'pulso', data: 'ok' }))),
    ).pipe(takeUntil(this.cierre));
  }

  async onModuleDestroy() {
    clearTimeout(this.reintento);
    this.cierre.next();
    await this.flujo?.close();
  }
}
