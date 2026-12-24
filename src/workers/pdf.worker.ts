import * as Comlink from 'comlink';
import { pdfApi } from '@/engines/pdf/api';

Comlink.expose(pdfApi);
