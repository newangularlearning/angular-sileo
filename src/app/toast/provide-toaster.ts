import { EnvironmentProviders, makeEnvironmentProviders } from '@angular/core';
import { TOASTER_CONFIG } from './toast.tokens';
import { ToasterConfig } from './toast.types';

export function provideToaster(config: ToasterConfig = {}): EnvironmentProviders {
  return makeEnvironmentProviders([{ provide: TOASTER_CONFIG, useValue: config }]);
}
