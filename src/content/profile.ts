import { t } from '../i18n/text';

export const SITE_URL = 'https://portfolio-jpinas.vercel.app';

export const profile = {
  name: 'Joaquín Pina Socorro',
  title: t('Development team lead and backend engineer', 'Líder de equipo de desarrollo e ingeniero backend'),
  location: t('A Coruña, Spain', 'A Coruña, España'),
  email: 'jpinas1998@gmail.com',
  linkedin: 'https://www.linkedin.com/in/jpinas1998-software-engineer/',
  github: 'https://github.com/jpinas1998',
  summary: t(
    '5+ years building web products and data-driven platforms with Python, Django REST Framework, PostgreSQL, MongoDB, ClickHouse, AWS, GCP, Docker and CI/CD.',
    'Más de 5 años creando productos web y plataformas de datos con Python, Django REST Framework, PostgreSQL, MongoDB, ClickHouse, AWS, GCP, Docker y CI/CD.',
  ),
  /** What the game says before the first step. */
  journey: {
    title: t('From Havana to today', 'De La Habana a hoy'),
    text: t(
      'Every stop is something I have done. Train, keep the bugs away and read it.',
      'Cada parada es algo que he hecho. Entrena, quítate los bugs de encima y léelo.',
    ),
  },
  languages: [
    { name: t('Spanish', 'Español'), level: t('native', 'nativo') },
    { name: t('English', 'Inglés'), level: t('B2, professional working proficiency', 'B2, competencia profesional') },
  ],
};

/** Kept apart from the profile, and in pieces, so that no page ever ships it in its HTML. */
export const readPhone = (): string => ['+34', '641', '156', '176'].join(' ');
