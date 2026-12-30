import { t } from '../../i18n/text';
import { defineChapter } from '../types';

export default defineChapter({
  id: 'itmx',
  kind: 'work',
  name: 'ITMX',
  role: t('Software engineer', 'Ingeniero de software'),
  period: t('Dec 2023 – Oct 2024', 'Dic 2023 – Oct 2024'),
  since: '2023-12',
  wod: t('Chipper: performance + automation', 'Chipper: rendimiento + automatización'),
  summary: t(
    'Modernization work: carbon tracking, automation and shared libraries.',
    'Trabajo de modernización: control de emisiones, automatización y librerías compartidas.',
  ),
  theme: 'forest',
  guide: 'ranger',
  stations: [
    {
      id: 'carbonquota',
      highlight: true,
      exercise: 'bike',
      name: 'CarbonQuota',
      prop: 'carbon-meter',
      summary: t('Carbon emissions management platform.', 'Plataforma de gestión de emisiones de carbono.'),
      wins: [
        t('73% faster table loading', 'Tablas un 73 % más rápidas'),
        t('20% faster page loads', 'Páginas un 20 % más rápidas'),
        t('10+ features', 'Más de 10 funcionalidades'),
      ],
      stack: ['sendgrid', 'pdf'],
      details: [
        t('Integrated the SendGrid API for automated email marketing.', 'Integró la API de SendGrid para automatizar el email marketing.'),
        t('Optimized site performance and table pagination.', 'Optimizó el rendimiento del sitio y la paginación de las tablas.'),
        t('Generated signed PDF documents from HTML content.', 'Generó documentos PDF firmados a partir de HTML.'),
        t('Delivered 10+ features for carbon emissions tracking and management.', 'Entregó más de 10 funcionalidades para el seguimiento y la gestión de emisiones.'),
      ],
    },
    {
      id: 'aria',
      exercise: 'code',
      name: 'Aria',
      prop: 'automation-arm',
      summary: t('From one large script to a web application.', 'De un único script enorme a una aplicación web.'),
      details: [
        t('Helped evolve a large single-script monolithic solution.', 'Ayudó a hacer evolucionar una solución monolítica de un solo script.'),
        t('Migrated the workflow to a web application to improve UX and operations.', 'Migró el flujo a una aplicación web para mejorar el uso y la operación.'),
      ],
    },
    {
      id: 'email-library',
      exercise: 'rope-climb',
      name: t('Shared email library', 'Librería de correo compartida'),
      prop: 'package-shelf',
      summary: t('One integration layer instead of a copy per repository.', 'Una sola capa de integración en vez de una copia por repositorio.'),
      stack: ['resend'],
      details: [
        t('Extracted repeated email-sending logic from several repositories into a shared library.', 'Extrajo de varios repositorios la lógica repetida de envío de correo a una librería compartida.'),
        t('Built template inheritance and extension support around Resend.', 'Añadió herencia y extensión de plantillas sobre Resend.'),
      ],
    },
  ],
});
