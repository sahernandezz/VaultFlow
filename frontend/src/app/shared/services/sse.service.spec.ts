import { TestBed } from '@angular/core/testing';
import { SSEService } from './sse.service';
import { AuthService } from './auth.service';
import { NgZone, signal } from '@angular/core';
import { vi } from 'vitest';

describe('SSEService', () => {
  let service: SSEService;
  let authServiceMock: { token: ReturnType<typeof signal> };

  beforeEach(() => {
    localStorage.clear();
    authServiceMock = { token: signal<string | null>(null) };

    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        SSEService,
        { provide: AuthService, useValue: authServiceMock },
      ],
    });

    service = TestBed.inject(SSEService);
  });

  afterEach(() => {
    service?.ngOnDestroy();
  });

  it('debería inicializar con estado desconectado', () => {
    expect(service.connectionStatus()).toBe('disconnected');
  });

  it('debería inicializar con eventos vacíos', () => {
    expect(service.events()).toEqual([]);
  });

  it('debería devolver null para latestEvent sin eventos', () => {
    expect(service.latestEvent()).toBeNull();
  });

  it('no debería conectar sin token', () => {
    authServiceMock.token.set(null);
    service.connect();
    expect(service.connectionStatus()).toBe('disconnected');
  });

  describe('fileEvents computed', () => {
    it('debería filtrar solo eventos FILE_CLEAN y FILE_INFECTED', () => {
      service['addEvent']({ type: 'FILE_CLEAN', fileId: '1' });
      service['addEvent']({ type: 'JOB_PROGRESS' });
      service['addEvent']({ type: 'FILE_INFECTED', fileId: '2' });
      service['addEvent']({ type: 'JOB_COMPLETE' });

      expect(service.fileEvents()).toHaveLength(2);
      expect(service.fileEvents()[0].type).toBe('FILE_CLEAN');
      expect(service.fileEvents()[1].type).toBe('FILE_INFECTED');
    });
  });

  describe('jobEvents computed', () => {
    it('debería filtrar solo eventos JOB_PROGRESS y JOB_COMPLETE', () => {
      service['addEvent']({ type: 'FILE_CLEAN', fileId: '1' });
      service['addEvent']({ type: 'JOB_PROGRESS' });
      service['addEvent']({ type: 'JOB_COMPLETE' });

      expect(service.jobEvents()).toHaveLength(2);
      expect(service.jobEvents()[0].type).toBe('JOB_PROGRESS');
      expect(service.jobEvents()[1].type).toBe('JOB_COMPLETE');
    });
  });

  describe('latestEvent computed', () => {
    it('debería devolver el último evento añadido', () => {
      service['addEvent']({ type: 'FILE_CLEAN', fileId: '1' });
      service['addEvent']({ type: 'JOB_COMPLETE', detail: 'done' });

      expect(service.latestEvent()!.type).toBe('JOB_COMPLETE');
    });
  });

  describe('clearEvents', () => {
    it('debería vaciar todos los eventos y limpiar localStorage', () => {
      service['addEvent']({ type: 'FILE_CLEAN', fileId: '1' });
      service['addEvent']({ type: 'FILE_INFECTED', fileId: '2' });

      service.clearEvents();

      expect(service.events()).toEqual([]);
      expect(service.latestEvent()).toBeNull();
      expect(localStorage.getItem('vaultflow_notifications')).toBeNull();
    });
  });

  describe('persistencia en localStorage', () => {
    it('debería guardar eventos en localStorage al añadir', () => {
      service['addEvent']({ type: 'FILE_CLEAN', fileId: '1' });

      const stored = JSON.parse(localStorage.getItem('vaultflow_notifications')!);
      expect(stored).toHaveLength(1);
      expect(stored[0].fileId).toBe('1');
    });

    it('debería restaurar eventos de localStorage al inicializar', () => {
      localStorage.setItem('vaultflow_notifications', JSON.stringify([
        { type: 'FILE_CLEAN', fileId: 'saved1' },
        { type: 'FILE_INFECTED', fileId: 'saved2' },
      ]));

      TestBed.resetTestingModule();
      TestBed.configureTestingModule({
        providers: [
          SSEService,
          { provide: AuthService, useValue: authServiceMock },
        ],
      });
      const freshService = TestBed.inject(SSEService);

      expect(freshService.events()).toHaveLength(2);
      expect(freshService.events()[0].fileId).toBe('saved1');
      freshService.ngOnDestroy();
    });
  });

  describe('addEvent (private)', () => {
    it('debería mantener máximo 101 eventos (últimos 100 + nuevo)', () => {
      for (let i = 0; i < 110; i++) {
        service['addEvent']({ type: 'FILE_CLEAN', fileId: `${i}` });
      }
      expect(service.events().length).toBeLessThanOrEqual(101);
    });
  });

  describe('disconnect', () => {
    it('debería establecer estado a desconectado', () => {
      service.disconnect();
      expect(service.connectionStatus()).toBe('disconnected');
    });
  });
});

