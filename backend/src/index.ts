import { crearApp } from './app';
import { env } from './config/env';

const app = crearApp();

app.listen(env.PORT, () => {
  console.log(`[SITBI] API escuchando en http://localhost:${env.PORT}/api/v1`);
});
