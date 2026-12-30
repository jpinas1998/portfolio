import { t } from '../../i18n/text';
import { defineChapter } from '../types';

export default defineChapter({
  id: 'havana',
  kind: 'work',
  name: t('Havana', 'La Habana'),
  role: t('Engineer / Lecturer', 'Ingeniero / Profesor'),
  period: t('2020 – 2023', '2020 – 2023'),
  since: '2020-07',
  wod: t('Benchmark: impact under pressure', 'Benchmark: impacto bajo presión'),
  summary: t(
    'Where it started: teaching, public health systems and software used at national scale.',
    'Donde empezó todo: docencia, sistemas de salud pública y software usado a escala nacional.',
  ),
  theme: 'havana',
  guide: 'student',
  stations: [
    {
      id: 'cujae',
      exercise: 'class',
      name: t('CUJAE lecturer', 'Profesor en la CUJAE'),
      prop: 'blackboard',
      summary: t('Computer, telecommunications and mechanical engineering faculties.', 'Facultades de ingeniería informática, telecomunicaciones y mecánica.'),
      org: t('Technological University of Havana (CUJAE)', 'Universidad Tecnológica de La Habana (CUJAE)'),
      role: t('University lecturer', 'Profesor universitario'),
      place: t('Havana, Cuba', 'La Habana, Cuba'),
      period: t('Nov 2021 – Nov 2023', 'Nov 2021 – Nov 2023'),
      details: [
        t('Taught Calculus I, Calculus III and Numerical Methods.', 'Impartió Cálculo I, Cálculo III y Métodos Numéricos.'),
        t('Reviewed theses and served on internship evaluation panels.', 'Revisó tesis y formó parte de tribunales de prácticas.'),
      ],
    },
    {
      id: 'gemalab',
      exercise: 'handstand',
      name: t('Gemalab PCR flow', 'Gemalab: flujo de PCR'),
      prop: 'pcr-lab',
      summary: t('Sample workflow for the molecular genetics laboratory.', 'Flujo de muestras del laboratorio de genética molecular.'),
      org: t('Hermanos Ameijeiras Hospital', 'Hospital Hermanos Ameijeiras'),
      role: t('Software engineer', 'Ingeniero de software'),
      place: t('Havana, Cuba', 'La Habana, Cuba'),
      period: t('Jun 2021 – Oct 2021', 'Jun 2021 – Oct 2021'),
      wins: [t('Reports 3x faster', 'Informes 3 veces más rápidos')],
      details: [
        t('Designed, developed and deployed a system to manage PCR sample flow.', 'Diseñó, desarrolló y desplegó un sistema para gestionar el flujo de muestras PCR.'),
        t('Reduced processing time and data-entry errors while tripling report speed.', 'Redujo los tiempos y los errores de registro, y triplicó la velocidad de los informes.'),
      ],
    },
    {
      id: 'cola-cu',
      highlight: true,
      exercise: 'jumping-jacks',
      name: 'Cola.cu',
      prop: 'queue-gate',
      summary: t('Queue control for COVID-19 prevention.', 'Control de colas para prevenir la COVID-19.'),
      org: t('Union of Computer Scientists of Cuba', 'Unión de Informáticos de Cuba'),
      role: t('Software engineer', 'Ingeniero de software'),
      place: t('Cuba', 'Cuba'),
      period: t('Jul 2020 – Jul 2021', 'Jul 2020 – Jul 2021'),
      wins: [t('1.5M+ people processed', 'Más de 1,5 millones de personas')],
      details: [
        t('Designed and built a queue-control system that processed more than 1.5 million people in Havana.', 'Diseñó y creó un sistema de control de colas que atendió a más de 1,5 millones de personas en La Habana.'),
        t('Developed the module that unified the daily queues generated at national scale.', 'Desarrolló el módulo que unificaba las colas diarias generadas en todo el país.'),
      ],
    },
  ],
});
