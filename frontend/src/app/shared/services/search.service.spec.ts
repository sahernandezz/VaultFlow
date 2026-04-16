import { TestBed } from '@angular/core/testing';
import { SearchService } from './search.service';

describe('SearchService', () => {
  let service: SearchService;

  beforeEach(() => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [SearchService],
    });
    service = TestBed.inject(SearchService);
  });

  it('debería inicializar con query vacío', () => {
    expect(service.query()).toBe('');
  });

  it('debería establecer el query con setQuery', () => {
    service.setQuery('test.pdf');
    expect(service.query()).toBe('test.pdf');
  });

  it('debería limpiar el query con clear', () => {
    service.setQuery('test.pdf');
    service.clear();
    expect(service.query()).toBe('');
  });

  it('debería actualizar el query múltiples veces', () => {
    service.setQuery('first');
    expect(service.query()).toBe('first');

    service.setQuery('second');
    expect(service.query()).toBe('second');
  });
});

