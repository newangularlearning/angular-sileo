import { Component } from '@angular/core';
import { DemoComponent } from './demo/demo.component';
import { ToasterComponent } from './toast';

@Component({
  selector: 'app-root',
  imports: [ToasterComponent, DemoComponent],
  template: `
    <app-toaster />
    <app-demo />
  `,
})
export class App {}
