import '@fontsource-variable/archivo/wdth.css';
import { createApp } from 'vue';
import App from './App.vue';
import './estilos.css';
import { router } from './router';

createApp(App).use(router).mount('#app');
