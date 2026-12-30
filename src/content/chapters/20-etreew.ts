import { t } from '../../i18n/text';
import { defineChapter } from '../types';

export default defineChapter({
  id: 'etreew',
  kind: 'work',
  name: 'Etreew',
  role: t('Development team lead / Software engineer', 'Líder del equipo de desarrollo / Ingeniero de software'),
  period: t('Nov 2024 – Present', 'Nov 2024 – Actualidad'),
  since: '2024-11',
  wod: t('For time: team lead + platform build', 'For time: liderar equipo + construir plataforma'),
  summary: t(
    'Leading a team, testing in the field and building the platform a solar company runs on.',
    'Dirigir un equipo, probar sobre el terreno y construir la plataforma con la que trabaja una empresa solar.',
  ),
  theme: 'solar',
  guide: 'technician',
  stations: [
    {
      id: 'voltia',
      highlight: true,
      exercise: 'boss',
      name: t('Voltia platform', 'Plataforma Voltia'),
      prop: 'solar-array',
      summary: t('From an operational need to production software for a solar energy company.', 'De una necesidad operativa a software en producción para una empresa de energía solar.'),
      wins: [t('Team lead', 'Líder del equipo'), t('Product discovery', 'Definición de producto')],
      stack: ['drf', 'vue', 'postgresql', 'rbac', 'docker', 'nginx'],
      details: [
        t('Captures requirements directly from company operations and translates them into functional product requirements.', 'Recoge las necesidades directamente de la operación de la empresa y las convierte en requisitos funcionales.'),
        t('Designs and implements those workflows across the product, from architecture to production.', 'Diseña e implementa esos flujos en todo el producto, de la arquitectura a producción.'),
        t('Leads the development team by planning and assigning work, then reviewing each implementation.', 'Dirige el equipo de desarrollo: planifica, asigna el trabajo y revisa cada implementación.'),
        t('Mentors the developer on the team through pairing, technical guidance and code review.', 'Forma al desarrollador del equipo con programación en pareja, orientación técnica y revisión de código.'),
        t('Designed role-based access control with differentiated permissions for multiple client profiles.', 'Diseñó el control de acceso por roles, con permisos distintos para cada perfil de cliente.'),
        t('Integrated external systems to keep inventory synchronized in real time.', 'Integró sistemas externos para mantener el inventario sincronizado en tiempo real.'),
      ],
    },
    {
      id: 'lebana',
      exercise: 'wall-ball',
      name: 'Lebana',
      prop: 'migration-ship',
      summary: t('Product modernization and a complete server migration.', 'Modernización del producto y migración completa de servidores.'),
      wins: [t('Monolith to microservices', 'De monolito a microservicios'), t('Full server migration', 'Migración completa de servidores')],
      stack: ['microservices', 'nginx', 'docker', 'actions', 'cicd'],
      details: [
        t('Ships new business requirements into production.', 'Lleva a producción los nuevos requisitos del negocio.'),
        t('Redesigned the customer-facing application for performance and usability.', 'Rediseñó la aplicación de cara al cliente para ganar rendimiento y usabilidad.'),
        t('Led a migration from monolith to microservices.', 'Dirigió la migración de un monolito a microservicios.'),
        t('Migrated the complete server environment, including Nginx configuration and production routing.', 'Migró todo el entorno de servidores, con la configuración de Nginx y el enrutado de producción.'),
        t('Containerized deployment with Docker and automated delivery through GitHub Actions CI/CD.', 'Desplegó en contenedores Docker y automatizó la entrega con CI/CD en GitHub Actions.'),
      ],
    },
    {
      id: 'sites',
      exercise: 'box-jumps',
      name: t('Corporate sites', 'Webs corporativas'),
      prop: 'browser-wall',
      summary: t('Three company websites, designed and deployed end to end.', 'Tres webs de empresa, diseñadas y desplegadas de principio a fin.'),
      stack: ['docker', 'nginx'],
      details: [
        t('Built and deployed CosmasTitle, Sendigo Finance and Atlantic Basin Energy.', 'Creó y desplegó CosmasTitle, Sendigo Finance y Atlantic Basin Energy.'),
        t('Packaged environments with Docker and routed multiple domains through Nginx.', 'Empaquetó los entornos con Docker y enrutó varios dominios con Nginx.'),
      ],
      links: [
        { label: 'CosmasTitle', href: 'https://cosmastitle.com' },
        { label: 'Sendigo Finance', href: 'https://sendigofinance.com' },
        { label: 'Atlantic Basin Energy', href: 'https://atlanticbasinenergy.com' },
      ],
    },
  ],
});
